import { useEffect, useRef, type MutableRefObject } from "react";
import * as Cesium from "cesium";
import type { DemoLocation, GeocoderResult, ImageryComparison, SavedLocation } from "../types";
import { getMarkerClusterStyle } from "../lib/marker-clustering";

export type LayerId = "imagery" | "terrain" | "roads" | "buildings" | "cameras" | "devices" | "vehicles" | "drones" | "incidents" | "geofences" | "weather" | "history" | "locations";
export type LayerVisibility = Record<LayerId, boolean>;

type Coordinate = [longitude: number, latitude: number];

interface GlobeViewProps {
  locations: DemoLocation[];
  savedLocations: SavedLocation[];
  searchPoint?: GeocoderResult;
  layers: LayerVisibility;
  selectedId?: string;
  sceneDate: string;
  comparison: ImageryComparison;
  measurementPoints: Coordinate[];
  roadTileBaseUrl?: string;
  viewerRef: MutableRefObject<Cesium.Viewer | null>;
  onSelect: (locationId?: string) => void;
  onGlobeClick: (coordinate: Coordinate) => void;
  onCoordinateHover: (coordinate?: Coordinate) => void;
  onImageryError: () => void;
  onRoadsError: () => void;
}

const categoryLayer: Record<DemoLocation["category"], LayerId> = {
  camera: "cameras",
  device: "devices",
  vehicle: "vehicles",
  drone: "drones",
  incident: "incidents",
};

const markerColors: Record<DemoLocation["category"], string> = {
  camera: "#55e8f4",
  device: "#7da8ff",
  vehicle: "#9b8bff",
  drone: "#b3a1ff",
  incident: "#ff625f",
};

function nasaImageryProvider(date: string, onError: () => void) {
  const url = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
  const provider = new Cesium.UrlTemplateImageryProvider({
    url,
    maximumLevel: 9,
    credit: new Cesium.Credit(`NASA GIBS · MODIS Terra Corrected Reflectance · ${date} · historical`),
  });
  provider.errorEvent.addEventListener(onError);
  return provider;
}

function addLocationEntity(
  source: Cesium.CustomDataSource,
  id: string,
  label: string,
  longitude: number,
  latitude: number,
  colorHex: string,
  selected: boolean,
  sourceMode: string,
  description?: string,
) {
  const color = Cesium.Color.fromCssColorString(colorHex);
  source.entities.add({
    id,
    name: label,
    description: description ?? label,
    position: Cesium.Cartesian3.fromDegrees(longitude, latitude, 100),
    point: {
      pixelSize: selected ? 15 : 10,
      color,
      outlineColor: Cesium.Color.fromCssColorString("#07111b"),
      outlineWidth: selected ? 3 : 2,
      scaleByDistance: new Cesium.NearFarScalar(1_000_000, 1.45, 20_000_000, 0.7),
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: {
      text: label.toUpperCase(),
      font: "600 10px Inter, sans-serif",
      fillColor: Cesium.Color.fromCssColorString("#d9faff"),
      outlineColor: Cesium.Color.fromCssColorString("#050a12"),
      outlineWidth: 3,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cesium.Cartesian2(14, -3),
      distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5_000_000),
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    properties: { sourceMode },
  });
}

export function GlobeView({
  locations,
  savedLocations,
  searchPoint,
  layers,
  selectedId,
  sceneDate,
  comparison,
  measurementPoints,
  roadTileBaseUrl,
  viewerRef,
  onSelect,
  onGlobeClick,
  onCoordinateHover,
  onImageryError,
  onRoadsError,
}: GlobeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const demoDataRef = useRef<Cesium.CustomDataSource | null>(null);
  const savedDataRef = useRef<Cesium.CustomDataSource | null>(null);
  const searchDataRef = useRef<Cesium.CustomDataSource | null>(null);
  const measurementRef = useRef<Cesium.CustomDataSource | null>(null);
  const imageryLayersRef = useRef<Cesium.ImageryLayer[]>([]);
  const roadsLayerRef = useRef<Cesium.ImageryLayer | null>(null);
  const roadUrlRef = useRef<string | undefined>(undefined);
  const roadsErrorReportedRef = useRef(false);
  const callbacksRef = useRef({ onSelect, onGlobeClick, onCoordinateHover, onImageryError, onRoadsError });
  callbacksRef.current = { onSelect, onGlobeClick, onCoordinateHover, onImageryError, onRoadsError };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const viewer = new Cesium.Viewer(container, {
      animation: false,
      baseLayerPicker: false,
      baseLayer: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      timeline: false,
      infoBox: false,
      selectionIndicator: false,
      scene3DOnly: true,
      shouldAnimate: false,
      requestRenderMode: true,
      maximumRenderTimeChange: Number.POSITIVE_INFINITY,
      useBrowserRecommendedResolution: false,
    });
    viewerRef.current = viewer;
    viewer.resolutionScale = Math.min(window.devicePixelRatio || 1, window.matchMedia("(max-width: 600px)").matches ? 1 : 1.25);
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#050a12");
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#07121d");
    viewer.scene.globe.enableLighting = true;
    viewer.scene.globe.showGroundAtmosphere = true;
    viewer.scene.globe.depthTestAgainstTerrain = false;
    viewer.scene.globe.maximumScreenSpaceError = window.matchMedia("(max-width: 600px)").matches ? 3.5 : 2.25;

    const demoData = new Cesium.CustomDataSource("fictional-demo-records");
    demoData.clustering.enabled = true;
    demoData.clustering.pixelRange = 48;
    demoData.clustering.minimumClusterSize = 3;
    demoData.clustering.clusterEvent.addEventListener((entities, cluster) => {
      const style = getMarkerClusterStyle(entities.length);
      cluster.label.show = true;
      cluster.label.text = style.label;
      cluster.label.font = "600 12px Inter, sans-serif";
      cluster.label.fillColor = Cesium.Color.fromCssColorString("#061116");
      cluster.label.showBackground = true;
      cluster.label.backgroundColor = Cesium.Color.fromCssColorString(style.color);
      cluster.label.backgroundPadding = new Cesium.Cartesian2(8, 5);
      cluster.billboard.show = false;
      cluster.point.show = true;
      cluster.point.pixelSize = style.pixelSize;
      cluster.point.color = Cesium.Color.fromCssColorString(style.color);
      cluster.point.outlineColor = Cesium.Color.fromCssColorString("#07111b");
      cluster.point.outlineWidth = 2;
    });
    const savedData = new Cesium.CustomDataSource("authorized-postgis-locations");
    const searchData = new Cesium.CustomDataSource("photon-search-result");
    const measurementData = new Cesium.CustomDataSource("measurements");
    demoDataRef.current = demoData;
    savedDataRef.current = savedData;
    searchDataRef.current = searchData;
    measurementRef.current = measurementData;
    void viewer.dataSources.add(demoData);
    void viewer.dataSources.add(savedData);
    void viewer.dataSources.add(searchData);
    void viewer.dataSources.add(measurementData);
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(5, 18, 25_000_000),
      orientation: { heading: Cesium.Math.toRadians(8), pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
    });

    const clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    clickHandler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const hit = viewer.scene.pick(movement.position);
      const pickedId = hit?.id && typeof hit.id === "object" ? (hit.id as Cesium.Entity).id : hit?.id;
      if (typeof pickedId === "string" && (pickedId.startsWith("demo-") || pickedId.startsWith("photon:") || pickedId.startsWith("saved-location:"))) {
        callbacksRef.current.onSelect(pickedId);
        return;
      }
      const cartesian = viewer.camera.pickEllipsoid(movement.position, viewer.scene.globe.ellipsoid);
      if (!cartesian) return;
      const position = Cesium.Cartographic.fromCartesian(cartesian);
      const coordinate: Coordinate = [Cesium.Math.toDegrees(position.longitude), Cesium.Math.toDegrees(position.latitude)];
      callbacksRef.current.onSelect(undefined);
      callbacksRef.current.onCoordinateHover(coordinate);
      callbacksRef.current.onGlobeClick(coordinate);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    clickHandler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
      const cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid);
      if (!cartesian) {
        callbacksRef.current.onCoordinateHover(undefined);
        return;
      }
      const position = Cesium.Cartographic.fromCartesian(cartesian);
      callbacksRef.current.onCoordinateHover([Cesium.Math.toDegrees(position.longitude), Cesium.Math.toDegrees(position.latitude)]);
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    const resizeObserver = new ResizeObserver(() => {
      viewer.resize();
      const mobile = window.matchMedia("(max-width: 600px)").matches;
      viewer.resolutionScale = Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.25);
      viewer.scene.globe.maximumScreenSpaceError = mobile ? 3.5 : 2.25;
      viewer.scene.requestRender();
    });
    resizeObserver.observe(container);
    viewer.scene.requestRender();

    return () => {
      resizeObserver.disconnect();
      clickHandler.destroy();
      viewerRef.current = null;
      demoDataRef.current = null;
      savedDataRef.current = null;
      searchDataRef.current = null;
      measurementRef.current = null;
      imageryLayersRef.current = [];
      roadsLayerRef.current = null;
      roadUrlRef.current = undefined;
      if (!viewer.isDestroyed()) viewer.destroy();
    };
  }, [viewerRef]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    for (const layer of imageryLayersRef.current) viewer.imageryLayers.remove(layer, true);
    imageryLayersRef.current = [];

    if (layers.imagery) {
      if (layers.history) {
        const beforeLayer = viewer.imageryLayers.addImageryProvider(nasaImageryProvider(comparison.beforeDate, () => callbacksRef.current.onImageryError()));
        const afterLayer = viewer.imageryLayers.addImageryProvider(nasaImageryProvider(comparison.afterDate, () => callbacksRef.current.onImageryError()));
        beforeLayer.splitDirection = Cesium.SplitDirection.LEFT;
        afterLayer.splitDirection = Cesium.SplitDirection.RIGHT;
        imageryLayersRef.current = [beforeLayer, afterLayer];
        viewer.scene.splitPosition = comparison.split;
      } else {
        const baseLayer = viewer.imageryLayers.addImageryProvider(nasaImageryProvider(sceneDate, () => callbacksRef.current.onImageryError()));
        imageryLayersRef.current = [baseLayer];
      }
    }
    if (layers.roads && roadsLayerRef.current) viewer.imageryLayers.raiseToTop(roadsLayerRef.current);

    viewer.scene.requestRender();
  }, [comparison.afterDate, comparison.beforeDate, comparison.split, layers.history, layers.imagery, layers.roads, sceneDate, viewerRef]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;
    const baseUrl = roadTileBaseUrl?.replace(/\/+$/, "");

    if (!layers.roads || !baseUrl) {
      if (roadsLayerRef.current) viewer.imageryLayers.remove(roadsLayerRef.current, true);
      roadsLayerRef.current = null;
      roadUrlRef.current = undefined;
      viewer.scene.requestRender();
      return;
    }

    if (!roadsLayerRef.current || roadUrlRef.current !== baseUrl) {
      if (roadsLayerRef.current) viewer.imageryLayers.remove(roadsLayerRef.current, true);
      const provider = new Cesium.UrlTemplateImageryProvider({
        url: `${baseUrl}/{z}/{x}/{y}.png`,
        maximumLevel: 19,
        credit: new Cesium.Credit("© OpenStreetMap contributors · https://www.openstreetmap.org/copyright"),
      });
      provider.errorEvent.addEventListener(() => {
        if (roadsErrorReportedRef.current) return;
        roadsErrorReportedRef.current = true;
        callbacksRef.current.onRoadsError();
      });
      roadsLayerRef.current = viewer.imageryLayers.addImageryProvider(provider);
      roadUrlRef.current = baseUrl;
      roadsErrorReportedRef.current = false;
    }

    if (roadsLayerRef.current) {
      roadsLayerRef.current.show = true;
      roadsLayerRef.current.alpha = layers.history ? 0.45 : 0.82;
      viewer.imageryLayers.raiseToTop(roadsLayerRef.current);
    }
    viewer.scene.requestRender();
  }, [layers.history, layers.roads, roadTileBaseUrl, viewerRef]);

  useEffect(() => {
    const dataSource = demoDataRef.current;
    const viewer = viewerRef.current;
    if (!dataSource) return;
    dataSource.entities.removeAll();
    for (const location of locations) {
      if (!layers[categoryLayer[location.category]]) continue;
      addLocationEntity(dataSource, location.id, location.label, location.longitude, location.latitude, markerColors[location.category], location.id === selectedId, "simulated");
    }
    viewer?.scene.requestRender();
  }, [layers, locations, selectedId, viewerRef]);

  useEffect(() => {
    const dataSource = savedDataRef.current;
    const viewer = viewerRef.current;
    if (!dataSource) return;
    dataSource.entities.removeAll();
    if (layers.locations) {
      for (const location of savedLocations) {
        const id = `saved-location:${location.id}`;
        addLocationEntity(dataSource, id, location.name, location.longitude, location.latitude, "#9b8bff", selectedId === id, location.source_mode, location.description);
      }
    }
    viewer?.scene.requestRender();
  }, [layers.locations, savedLocations, selectedId, viewerRef]);

  useEffect(() => {
    const dataSource = searchDataRef.current;
    const viewer = viewerRef.current;
    if (!dataSource) return;
    dataSource.entities.removeAll();
    if (searchPoint) {
      const id = `photon:${searchPoint.id}`;
      addLocationEntity(dataSource, id, searchPoint.label, searchPoint.longitude, searchPoint.latitude, "#52e7f5", selectedId === id, "historical-geocoder-result", searchPoint.precision);
    }
    viewer?.scene.requestRender();
  }, [searchPoint, selectedId, viewerRef]);

  useEffect(() => {
    const measurementData = measurementRef.current;
    const viewer = viewerRef.current;
    if (!measurementData) return;
    measurementData.entities.removeAll();
    if (measurementPoints.length === 0) {
      viewer?.scene.requestRender();
      return;
    }
    const positions = Cesium.Cartesian3.fromDegreesArray(measurementPoints.flat());
    measurementData.entities.add({
      id: "measurement-line",
      polyline: { positions, width: 2, material: Cesium.Color.fromCssColorString("#52e7f5"), clampToGround: true },
    });
    measurementPoints.forEach(([longitude, latitude], index) => {
      measurementData.entities.add({
        id: `measurement-point-${index}`,
        position: Cesium.Cartesian3.fromDegrees(longitude, latitude, 120),
        point: { pixelSize: 8, color: Cesium.Color.fromCssColorString("#52e7f5"), outlineColor: Cesium.Color.WHITE, outlineWidth: 1, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: String(index + 1), font: "600 10px Inter, sans-serif", fillColor: Cesium.Color.WHITE, pixelOffset: new Cesium.Cartesian2(0, -14), disableDepthTestDistance: Number.POSITIVE_INFINITY },
      });
    });
    if (measurementPoints.length >= 3) {
      measurementData.entities.add({
        id: "measurement-area",
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(positions),
          material: Cesium.Color.fromCssColorString("#52e7f5").withAlpha(0.14),
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString("#52e7f5"),
          height: 0,
        },
      });
    }
    viewer?.scene.requestRender();
  }, [measurementPoints, viewerRef]);

  return <div className="cesium-container" ref={containerRef} aria-label="Interactive 3D Earth showing fictional DEMO MODE records, external search results and authorized organization locations" role="region" onMouseLeave={() => callbacksRef.current.onCoordinateHover(undefined)} />;
}

import { useEffect, useRef, type MutableRefObject } from "react";
import * as Cesium from "cesium";
import type { DemoLocation } from "../types";

export type LayerId = "imagery" | "terrain" | "roads" | "buildings" | "cameras" | "devices" | "vehicles" | "drones" | "incidents" | "geofences" | "weather" | "history";
export type LayerVisibility = Record<LayerId, boolean>;

type Coordinate = [longitude: number, latitude: number];

interface GlobeViewProps {
  locations: DemoLocation[];
  layers: LayerVisibility;
  selectedId?: string;
  sceneDate: string;
  measurementPoints: Coordinate[];
  viewerRef: MutableRefObject<Cesium.Viewer | null>;
  onSelect: (locationId?: string) => void;
  onGlobeClick: (coordinate: Coordinate) => void;
  onCoordinateHover: (coordinate?: Coordinate) => void;
  onImageryError: () => void;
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

export function GlobeView({ locations, layers, selectedId, sceneDate, measurementPoints, viewerRef, onSelect, onGlobeClick, onCoordinateHover, onImageryError }: GlobeViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const entitiesRef = useRef<Cesium.CustomDataSource | null>(null);
  const measurementRef = useRef<Cesium.CustomDataSource | null>(null);
  const imageryRef = useRef<Cesium.ImageryLayer | null>(null);
  const callbacksRef = useRef({ onSelect, onGlobeClick, onCoordinateHover, onImageryError });
  callbacksRef.current = { onSelect, onGlobeClick, onCoordinateHover, onImageryError };

  useEffect(() => {
    if (!containerRef.current) return;
    const viewer = new Cesium.Viewer(containerRef.current, {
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
      requestRenderMode: false,
    });
    viewerRef.current = viewer;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#050a12");
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#07121d");
    viewer.scene.globe.enableLighting = true;
    viewer.scene.globe.showGroundAtmosphere = true;
    viewer.scene.globe.depthTestAgainstTerrain = false;

    const imageUrl = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${sceneDate}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`;
    const imageryProvider = new Cesium.UrlTemplateImageryProvider({
      url: imageUrl,
      maximumLevel: 9,
      credit: new Cesium.Credit("NASA GIBS · MODIS Terra Corrected Reflectance · historical daily image"),
    });
    imageryProvider.errorEvent.addEventListener(() => callbacksRef.current.onImageryError());
    imageryRef.current = viewer.imageryLayers.addImageryProvider(imageryProvider);

    const markerData = new Cesium.CustomDataSource("authorized-demo-records");
    const measurementData = new Cesium.CustomDataSource("measurements");
    entitiesRef.current = markerData;
    measurementRef.current = measurementData;
    void viewer.dataSources.add(markerData);
    void viewer.dataSources.add(measurementData);
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(5, 18, 25_000_000),
      orientation: { heading: Cesium.Math.toRadians(8), pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 },
    });

    const clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    clickHandler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const hit = viewer.scene.pick(movement.position);
      const pickedId = hit?.id && typeof hit.id === "object" ? (hit.id as Cesium.Entity).id : hit?.id;
      if (typeof pickedId === "string" && pickedId.startsWith("demo-")) {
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

    const resizeObserver = new ResizeObserver(() => viewer.resize());
    resizeObserver.observe(containerRef.current);
    return () => {
      resizeObserver.disconnect();
      clickHandler.destroy();
      viewerRef.current = null;
      entitiesRef.current = null;
      measurementRef.current = null;
      imageryRef.current = null;
      if (!viewer.isDestroyed()) viewer.destroy();
    };
  }, [sceneDate, viewerRef]);

  useEffect(() => {
    const dataSource = entitiesRef.current;
    if (!dataSource) return;
    dataSource.entities.removeAll();
    for (const location of locations) {
      if (!layers[categoryLayer[location.category]]) continue;
      const selected = location.id === selectedId;
      const color = Cesium.Color.fromCssColorString(markerColors[location.category]);
      dataSource.entities.add({
        id: location.id,
        name: location.label,
        position: Cesium.Cartesian3.fromDegrees(location.longitude, location.latitude, 100),
        point: {
          pixelSize: selected ? 15 : 10,
          color,
          outlineColor: Cesium.Color.fromCssColorString("#07111b"),
          outlineWidth: selected ? 3 : 2,
          scaleByDistance: new Cesium.NearFarScalar(1_000_000, 1.45, 20_000_000, 0.7),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: location.label.toUpperCase(),
          font: "600 10px Inter, sans-serif",
          fillColor: Cesium.Color.fromCssColorString("#d9faff"),
          outlineColor: Cesium.Color.fromCssColorString("#050a12"),
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(14, -3),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5_000_000),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        properties: { sourceMode: "simulated", category: location.category },
      });
    }
  }, [layers, locations, selectedId]);

  useEffect(() => {
    const measurementData = measurementRef.current;
    if (!measurementData) return;
    measurementData.entities.removeAll();
    if (measurementPoints.length === 0) return;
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
  }, [measurementPoints]);

  useEffect(() => {
    if (imageryRef.current) imageryRef.current.show = layers.imagery;
  }, [layers.imagery]);

  return <div className="cesium-container" ref={containerRef} aria-label="Interactive 3D Earth showing fictional demonstration records" role="region" onMouseLeave={() => callbacksRef.current.onCoordinateHover(undefined)} />;
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Cesium from "cesium";
import { Activity, Bookmark, Check, ChevronDown, Crosshair, Database, Layers3, LocateFixed, LoaderCircle, MapPin, Maximize2, Minimize2, Minus, Plus, RotateCcw, Ruler, Satellite, ShieldAlert, Signal, X } from "lucide-react";
import { GlobeView, type LayerId, type LayerVisibility } from "../components/GlobeView";
import type { ShellContext } from "../components/AppShell";
import { apiFetch } from "../lib/api";
import type { DemoLocation, GeocoderResult, GeocoderSearchResponse, GlobeLayerConfiguration, ImageryComparison, OrganizationAccess, OrganizationsResponse, SavedLocation, SavedLocationsResponse } from "../types";

type Coordinate = [longitude: number, latitude: number];

const initialLayers: LayerVisibility = {
  imagery: true, terrain: false, roads: false, buildings: false,
  cameras: true, devices: true, vehicles: true, drones: true,
  incidents: true, geofences: false, weather: false, history: false, locations: true,
};

const layerGroups: Array<{ heading: string; items: Array<{ id: LayerId; label: string }> }> = [
  { heading: "BASE MAP", items: [{ id: "imagery", label: "NASA GIBS satellite imagery" }, { id: "terrain", label: "Terrain elevation" }, { id: "roads", label: "OpenStreetMap road map" }, { id: "buildings", label: "3D buildings" }] },
  { heading: "AUTHORIZED SOURCES", items: [{ id: "locations", label: "Saved organization locations" }, { id: "cameras", label: "Cameras · demo" }, { id: "devices", label: "Devices · demo" }, { id: "vehicles", label: "Vehicles · demo" }, { id: "drones", label: "Drones · demo" }, { id: "incidents", label: "Incidents · demo" }, { id: "geofences", label: "Geofences" }] },
  { heading: "CONTEXT", items: [{ id: "weather", label: "Weather" }, { id: "history", label: "Dated imagery comparison" }] },
];

const categoryIcon: Record<DemoLocation["category"], string> = { camera: "CAM", device: "DEV", vehicle: "VEH", drone: "UAV", incident: "INC" };
const EMPTY_LOCATIONS: DemoLocation[] = [];
const EMPTY_SAVED_LOCATIONS: SavedLocation[] = [];
const EMPTY_ORGANIZATIONS: OrganizationAccess[] = [];
const ORGANIZATION_STORAGE_KEY = "gods-eye-selected-organization";

function formatCoordinate(value: number, positive: string, negative: string) {
  return `${Math.abs(value).toFixed(4)}° ${value >= 0 ? positive : negative}`;
}

function parseCoordinateQuery(query: string): Coordinate | undefined {
  const match = query.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (!match) return undefined;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return undefined;
  return [longitude, latitude];
}

function formatArea(points: Coordinate[]) {
  const radius = 6_378_137;
  let sum = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [lon1, lat1] = points[index];
    const [lon2, lat2] = points[(index + 1) % points.length];
    sum += Cesium.Math.toRadians(lon2 - lon1) * (2 + Math.sin(Cesium.Math.toRadians(lat1)) + Math.sin(Cesium.Math.toRadians(lat2)));
  }
  const areaSquareMeters = Math.abs(sum * radius * radius / 2);
  return areaSquareMeters >= 1_000_000 ? `${(areaSquareMeters / 1_000_000).toFixed(2)} km²` : `${Math.round(areaSquareMeters).toLocaleString()} m²`;
}

function priorYear(date: string) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCFullYear(value.getUTCFullYear() - 1);
  return value.toISOString().slice(0, 10);
}

function dateIsValid(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function organizationLabel(organization: OrganizationAccess) {
  return organization.organization?.name ?? "Organization";
}

export function GlobalPage() {
  const { overview, imagery, session, isSessionLoading, isOverviewLoading, isOverviewError, isImageryLoading, isImageryError, searchRequest } = useOutletContext<ShellContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const mapStageRef = useRef<HTMLDivElement>(null);
  const cursorCoordinateRef = useRef<Coordinate | undefined>(undefined);
  const locationsRef = useRef<DemoLocation[]>(EMPTY_LOCATIONS);
  const savedLocationsRef = useRef<SavedLocation[]>(EMPTY_SAVED_LOCATIONS);
  const [layers, setLayers] = useState<LayerVisibility>(initialLayers);
  const [selectedId, setSelectedId] = useState<string>();
  const [cursorCoordinate, setCursorCoordinate] = useState<Coordinate | undefined>(undefined);
  const [layerPanelOpen, setLayerPanelOpen] = useState(true);
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [searchPanelOpen, setSearchPanelOpen] = useState(false);
  const [datePanelOpen, setDatePanelOpen] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurementPoints, setMeasurementPoints] = useState<Coordinate[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [geocoderResults, setGeocoderResults] = useState<GeocoderResult[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("gods-eye-demo-saved") ?? "[]") as string[]; }
    catch { return []; }
  });
  const [organizationId, setOrganizationId] = useState(() => {
    try { return localStorage.getItem(ORGANIZATION_STORAGE_KEY) ?? ""; }
    catch { return ""; }
  });
  const [comparisonDates, setComparisonDates] = useState<{ beforeDate: string; afterDate: string }>({ beforeDate: "", afterDate: "" });
  const [comparisonSplit, setComparisonSplit] = useState(0.5);
  const [savePending, setSavePending] = useState(false);
  const [saveError, setSaveError] = useState("");

  const locations = overview?.locations ?? EMPTY_LOCATIONS;
  const sceneDate = imagery?.sampleDate ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const beforeDate = comparisonDates.beforeDate || priorYear(sceneDate);
  const afterDate = comparisonDates.afterDate || sceneDate;
  const comparison: ImageryComparison = { beforeDate, afterDate, split: comparisonSplit };

  const organizationsQuery = useQuery({
    queryKey: ["organizations", session?.user?.id],
    queryFn: () => apiFetch<OrganizationsResponse>("/api/v1/organizations"),
    enabled: Boolean(session?.user),
    retry: false,
  });
  const organizations = organizationsQuery.data?.organizations ?? EMPTY_ORGANIZATIONS;
  const currentOrganization = organizations.find((organization) => organization.organization_id === organizationId);
  const savedLocationsQuery = useQuery({
    queryKey: ["organization-locations", session?.user?.id, organizationId],
    queryFn: () => apiFetch<SavedLocationsResponse>(`/api/v1/organizations/${encodeURIComponent(organizationId)}/locations`),
    enabled: Boolean(session?.user && organizationId && currentOrganization?.status === "active"),
    retry: false,
  });
  const savedLocations = savedLocationsQuery.data?.locations ?? EMPTY_SAVED_LOCATIONS;
  const layerConfigurationQuery = useQuery({
    queryKey: ["globe-layer-configuration"],
    queryFn: () => apiFetch<GlobeLayerConfiguration>("/api/v1/globe/layers"),
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const roadConfiguration = layerConfigurationQuery.data?.roads;
  const roadLayerAvailable = roadConfiguration?.status === "available" && Boolean(roadConfiguration.tileBaseUrl);
  const selectedDemo = locations.find((item) => item.id === selectedId);
  const selectedSaved = savedLocations.find((item) => `saved-location:${item.id}` === selectedId);
  const selectedGeocoder = geocoderResults.find((item) => `photon:${item.id}` === selectedId);
  const selectedCoordinate = selectedDemo
    ? [selectedDemo.longitude, selectedDemo.latitude] as Coordinate
    : selectedSaved
      ? [selectedSaved.longitude, selectedSaved.latitude] as Coordinate
      : selectedGeocoder
        ? [selectedGeocoder.longitude, selectedGeocoder.latitude] as Coordinate
        : undefined;
  const searchPoint = selectedGeocoder;
  const visibleLayerCount = Object.values(layers).filter(Boolean).length;
  const demoSaved = selectedDemo ? savedIds.includes(selectedDemo.id) : false;
  const measurementResult = useMemo(() => {
    if (measurementPoints.length < 2) return undefined;
    if (measurementPoints.length === 2) {
      const start = Cesium.Cartographic.fromDegrees(...measurementPoints[0]);
      const end = Cesium.Cartographic.fromDegrees(...measurementPoints[1]);
      const distance = new Cesium.EllipsoidGeodesic(start, end).surfaceDistance;
      return distance >= 1_000 ? `DISTANCE · ${(distance / 1_000).toFixed(2)} KM` : `DISTANCE · ${Math.round(distance)} M`;
    }
    return `AREA · ${formatArea(measurementPoints)} · ${measurementPoints.length} POINTS`;
  }, [measurementPoints]);

  locationsRef.current = locations;
  savedLocationsRef.current = savedLocations;

  useEffect(() => {
    if (!session?.user) {
      setOrganizationId("");
      try { localStorage.removeItem(ORGANIZATION_STORAGE_KEY); } catch { /* Storage can be unavailable in private browsing. */ }
      return;
    }
    if (organizationsQuery.isLoading || organizationsQuery.isError) return;
    if (!organizations.length) {
      setOrganizationId("");
      try { localStorage.removeItem(ORGANIZATION_STORAGE_KEY); } catch { /* Storage can be unavailable in private browsing. */ }
      return;
    }
    if (!organizations.some((organization) => organization.organization_id === organizationId && organization.status === "active")) {
      const nextOrganizationId = organizations.find((organization) => organization.status === "active")?.organization_id ?? "";
      setOrganizationId(nextOrganizationId);
      try {
        if (nextOrganizationId) localStorage.setItem(ORGANIZATION_STORAGE_KEY, nextOrganizationId);
        else localStorage.removeItem(ORGANIZATION_STORAGE_KEY);
      } catch { /* Storage can be unavailable in private browsing. */ }
    }
  }, [organizationId, organizations, organizationsQuery.isError, organizationsQuery.isLoading, session?.user]);

  useEffect(() => {
    if (!searchRequest) return;
    const controller = new AbortController();
    const query = searchRequest.query.trim();
    setSubmittedQuery(query);
    setSearchError("");
    setSearchLoading(false);
    setGeocoderResults([]);
    setSelectedId(undefined);
    setSearchMessage("");
    setSaveError("");

    const coordinate = parseCoordinateQuery(query);
    if (coordinate) {
      const [longitude, latitude] = coordinate;
      viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, 1_200_000), duration: 1.4 });
      setSearchPanelOpen(false);
      const rounded: Coordinate = [Number(longitude.toFixed(4)), Number(latitude.toFixed(4))];
      cursorCoordinateRef.current = rounded;
      setCursorCoordinate(rounded);
      setSearchMessage(`Coordinates parsed locally; no external geocoder request · ${formatCoordinate(latitude, "N", "S")} · ${formatCoordinate(longitude, "E", "W")}`);
      return () => controller.abort();
    }

    const savedMatch = savedLocationsRef.current.find((location) => location.name.toLowerCase().includes(query.toLowerCase()));
    if (savedMatch) {
      const id = `saved-location:${savedMatch.id}`;
      viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(savedMatch.longitude, savedMatch.latitude, 750_000), duration: 1.4 });
      setSelectedId(id);
      setSearchPanelOpen(false);
      setSearchMessage(`${savedMatch.name} · saved organization location · ${currentOrganization?.organization.name ?? "authorized database record"}`);
      return () => controller.abort();
    }

    const demoMatch = locationsRef.current.find((location) => location.label.toLowerCase().includes(query.toLowerCase()));
    if (demoMatch) {
      viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(demoMatch.longitude, demoMatch.latitude, 750_000), duration: 1.4 });
      setSelectedId(demoMatch.id);
      setSearchPanelOpen(false);
      setSearchMessage(`${demoMatch.label} · fictional demonstration location`);
      return () => controller.abort();
    }

    setSearchPanelOpen(true);
    setSearchLoading(true);
    setSearchMessage("Submitted place/address query is being sent to Photon / OpenStreetMap. Do not search confidential or sensitive location information.");
    void apiFetch<GeocoderSearchResponse>(`/api/v1/globe/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setGeocoderResults(response.results);
        if (response.results.length === 0) setSearchError("Photon returned no place results. Try a more specific query or enter latitude, longitude; coordinates are handled locally.");
        else setSearchMessage(`${response.results.length} provider result${response.results.length === 1 ? "" : "s"} from Photon / OpenStreetMap · select one to inspect.`);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setSearchError(error instanceof Error ? error.message : "Place search failed. Enter coordinates to search locally.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearchLoading(false);
      });
    return () => controller.abort();
  }, [currentOrganization?.organization.name, searchRequest]);

  const handleCoordinateHover = useCallback((coordinate?: Coordinate) => {
    if (!coordinate) {
      cursorCoordinateRef.current = undefined;
      setCursorCoordinate(undefined);
      return;
    }
    const rounded: Coordinate = [Number(coordinate[0].toFixed(4)), Number(coordinate[1].toFixed(4))];
    const previous = cursorCoordinateRef.current;
    if (previous?.[0] === rounded[0] && previous[1] === rounded[1]) return;
    cursorCoordinateRef.current = rounded;
    setCursorCoordinate(rounded);
  }, []);

  const handleGlobeClick = useCallback((coordinate: Coordinate) => {
    handleCoordinateHover(coordinate);
    if (!measureMode) {
      setSelectedId(undefined);
      return;
    }
    setMeasurementPoints((current) => [...current, coordinate]);
    setSearchMessage("");
  }, [handleCoordinateHover, measureMode]);

  function toggleMeasurement() {
    if (measureMode) {
      setMeasureMode(false);
      setSearchMessage(measurementResult ?? "Measurement mode off.");
      return;
    }
    setMeasurementPoints([]);
    setMeasureMode(true);
    setSearchMessage("Measurement mode: click two points for distance or three or more points for approximate area.");
  }

  function layerAvailable(id: LayerId) {
    if (id === "roads") return roadLayerAvailable;
    return !["terrain", "buildings", "geofences", "weather"].includes(id);
  }

  function layerSetupReason(id: LayerId) {
    if (id === "roads") return roadConfiguration?.reason ?? (layerConfigurationQuery.isLoading ? "Checking the road-tile endpoint…" : "Road-tile configuration is unavailable. Retry the layer status check.");
    if (id === "terrain" || id === "buildings") return "Awaiting operator-configured Cesium ion content; no token is configured.";
    if (id === "weather") return "Awaiting a licensed weather-provider configuration.";
    if (id === "geofences") return "Geofence overlays are not implemented yet.";
    return "This layer is unavailable.";
  }

  function toggleLayer(id: LayerId) {
    if (!layerAvailable(id)) {
      if (id === "roads" && layerConfigurationQuery.isError) void layerConfigurationQuery.refetch();
      setSearchMessage(`${layerGroups.flatMap((group) => group.items).find((item) => item.id === id)?.label ?? "Layer"}: ${layerSetupReason(id)}`);
      return;
    }
    setLayers((current) => ({ ...current, [id]: !current[id] }));
    setSearchMessage("");
  }

  function toggleSavedDemo() {
    if (!selectedDemo) return;
    const next = demoSaved ? savedIds.filter((id) => id !== selectedDemo.id) : [...savedIds, selectedDemo.id];
    setSavedIds(next);
    try { localStorage.setItem("gods-eye-demo-saved", JSON.stringify(next)); } catch { /* Demo bookmarks are optional local state. */ }
  }

  function selectGeocoderResult(result: GeocoderResult) {
    setSelectedId(`photon:${result.id}`);
    setSearchPanelOpen(false);
    viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(result.longitude, result.latitude, 320_000), duration: 1.4 });
    setSearchMessage(`${result.label} · Photon / OpenStreetMap result · ${result.precision}`);
  }

  async function saveGeocoderResult() {
    if (!selectedGeocoder) return;
    setSaveError("");
    if (!session?.user) {
      setSearchMessage("Sign in before saving a location to an organization.");
      navigate("/login");
      return;
    }
    if (!organizationId || !currentOrganization) {
      setSearchMessage("Create or join an organization before saving locations.");
      navigate("/admin");
      return;
    }
    setSavePending(true);
    try {
      const response = await apiFetch<{ locationId: string }>(`/api/v1/organizations/${encodeURIComponent(organizationId)}/locations`, {
        method: "POST",
        body: JSON.stringify({
          name: selectedGeocoder.label.slice(0, 160),
          description: "",
          longitude: selectedGeocoder.longitude,
          latitude: selectedGeocoder.latitude,
          sourceProvider: "Photon / OpenStreetMap",
          sourceMode: "geocoder",
          attribution: "© OpenStreetMap contributors",
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ["organization-locations", session?.user?.id, organizationId] });
      setSelectedId(`saved-location:${response.locationId}`);
      setSearchMessage(`Saved ${selectedGeocoder.label.slice(0, 160)} to ${currentOrganization.organization.name}.`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Location could not be saved.");
    } finally {
      setSavePending(false);
    }
  }

  function applyDateComparison() {
    const before = comparisonDates.beforeDate || priorYear(sceneDate);
    const after = comparisonDates.afterDate || sceneDate;
    if (!dateIsValid(before) || !dateIsValid(after) || before >= after || after > sceneDate) {
      setSearchMessage(`Choose two different valid imagery dates in chronological order, no later than the checked sample date ${sceneDate}.`);
      return;
    }
    setLayers((current) => ({ ...current, history: true }));
    setDatePanelOpen(false);
    setSearchMessage(`NASA GIBS MODIS Terra historical comparison requested · ${before} vs ${after}. Tile availability can vary by date and region.`);
  }

  function toggleMapFullscreen() {
    const stage = mapStageRef.current;
    if (!stage) return;
    if (mapFullscreen && document.fullscreenElement !== stage) {
      setMapFullscreen(false);
      return;
    }
    if (document.fullscreenElement === stage) {
      void document.exitFullscreen().catch(() => setMapFullscreen(false));
      return;
    }
    if (document.fullscreenElement) {
      void document.exitFullscreen()
        .then(() => stage.requestFullscreen())
        .then(() => setMapFullscreen(true))
        .catch(() => setMapFullscreen(true));
      return;
    }
    if (typeof stage.requestFullscreen === "function") {
      void stage.requestFullscreen().then(() => setMapFullscreen(true)).catch(() => setMapFullscreen(true));
      return;
    }
    setMapFullscreen((current) => !current);
  }

  useEffect(() => {
    const updateFullscreen = () => setMapFullscreen(document.fullscreenElement === mapStageRef.current);
    const exitFallbackWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) setMapFullscreen(false);
    };
    document.addEventListener("fullscreenchange", updateFullscreen);
    document.addEventListener("keydown", exitFallbackWithEscape);
    return () => {
      document.removeEventListener("fullscreenchange", updateFullscreen);
      document.removeEventListener("keydown", exitFallbackWithEscape);
    };
  }, []);

  function flyHome() {
    viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(5, 18, 25_000_000), duration: 1.25 });
  }

  function zoomIn() {
    const viewer = viewerRef.current;
    if (viewer) viewer.camera.zoomIn(viewer.camera.positionCartographic.height * 0.38);
  }

  function zoomOut() {
    const viewer = viewerRef.current;
    if (viewer) viewer.camera.zoomOut(viewer.camera.positionCartographic.height * 0.38);
  }

  function resetOrientation() {
    const viewer = viewerRef.current;
    if (viewer) {
      viewer.scene.camera.setView({ orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 } });
      viewer.scene.requestRender();
    }
  }

  const activeRoadStatus = roadLayerAvailable ? "CONFIGURED" : roadConfiguration?.status === "error" ? "ERROR" : "AWAITING";
  const savedLocationsStatus = isSessionLoading ? "CHECKING" : !session?.user ? "SIGN IN" : organizationsQuery.isLoading ? "LOADING" : organizationsQuery.isError ? "ERROR" : !currentOrganization ? "NO ORG" : savedLocationsQuery.isLoading ? "LOADING" : savedLocationsQuery.isError ? "ERROR" : savedLocationsQuery.isSuccess ? "AUTHORIZED" : "CHECKING";
  const savedLocationsStatusClass = savedLocationsQuery.isSuccess ? "good" : savedLocationsQuery.isError || organizationsQuery.isError ? "error" : "pending";
  const imagerySampleStatus = imagery?.status === "connected" ? "SAMPLE TILE OK" : imagery?.status === "disconnected" ? "SAMPLE TILE UNAVAILABLE" : imagery?.status === "error" || isImageryError ? "CHECK FAILED" : isImageryLoading ? "CHECKING SAMPLE" : "STATUS UNKNOWN";
  const imagerySampleClass = imagery?.status === "connected" ? "good" : imagery?.status === "error" || imagery?.status === "disconnected" || isImageryError ? "error" : "pending";

  return (
    <section className="global-layout" aria-label="Global intelligence">
      <div className="map-column">
        <div className={`map-stage${mapFullscreen ? " is-fullscreen" : ""}`} ref={mapStageRef}>
          <GlobeView
            locations={locations}
            savedLocations={savedLocations}
            searchPoint={searchPoint}
            layers={layers}
            selectedId={selectedId}
            sceneDate={sceneDate}
            comparison={comparison}
            measurementPoints={measurementPoints}
            roadTileBaseUrl={roadLayerAvailable ? roadConfiguration?.tileBaseUrl : undefined}
            viewerRef={viewerRef}
            onSelect={setSelectedId}
            onGlobeClick={handleGlobeClick}
            onCoordinateHover={handleCoordinateHover}
            onImageryError={() => setSearchMessage("A NASA GIBS tile failed for this view/date. Imagery remains historical; choose another date or view.")}
            onRoadsError={() => setSearchMessage("The OpenStreetMap road tile request failed. The globe remains available; check the configured endpoint or network.")}
          />

          <div className="map-heading">
            <div className="eyebrow"><span className="eyebrow-line" /> GLOBAL INTELLIGENCE <span className="heading-divider">/</span> WORLD VIEW</div>
            <h1>Earth operations</h1>
            <p>Authorized locations, geographic search and historical context</p>
          </div>

          <div className="map-source-chip">
            <span className={`health-dot ${imagery?.status === "connected" ? "is-ok" : imagery?.status === "disconnected" || imagery?.status === "error" ? "is-error" : "is-unknown"}`} />
            <div><strong>NASA EARTHDATA GIBS</strong><small>{layers.history ? `${beforeDate}  ← / →  ${afterDate} · HISTORICAL` : `MODIS TERRA · HISTORICAL · ${sceneDate}`}</small></div>
            <span className="source-tag">{imagery?.status === "connected" ? "SAMPLE OK" : imagery?.status === "disconnected" ? "NO SAMPLE" : imagery?.status === "error" || isImageryError ? "CHECK ERROR" : isImageryLoading ? "CHECKING" : "UNKNOWN"}</span>
          </div>

          <div className="map-actions">
            <button className={`map-action${measureMode ? " active" : ""}`} type="button" onClick={toggleMeasurement} title="Toggle distance or area measurement"><Ruler size={15} /><span>{measureMode ? "FINISH MEASURE" : "MEASURE"}</span></button>
            <button className={`map-action${layerPanelOpen ? " active" : ""}`} type="button" onClick={() => setLayerPanelOpen((value) => !value)} title="Toggle map layer panel"><Layers3 size={15} /><span>LAYERS <b>{visibleLayerCount.toString().padStart(2, "0")}</b></span></button>
          </div>
          {measurementResult && <div className="measurement-result"><Crosshair size={13} />{measurementResult}<button className="bare-icon" type="button" onClick={() => { setMeasurementPoints([]); setMeasureMode(false); }} aria-label="Clear measurement"><X size={13} /></button></div>}

          {searchPanelOpen && <div className="map-search-panel glass-panel" aria-label="Place search results" aria-live="polite">
            <div className="panel-heading"><div><span className="eyebrow">EXTERNAL GEOCODER · PHOTON</span><strong>Place search</strong></div><button className="bare-icon" type="button" onClick={() => setSearchPanelOpen(false)} aria-label="Close place search results"><X size={15} /></button></div>
            <p className="search-disclosure">Submitted query sent to Photon / OpenStreetMap. Do not submit confidential or sensitive location information.</p>
            <div className="search-submitted-query"><span>QUERY</span><b>{submittedQuery}</b></div>
            {searchLoading && <div className="search-state"><LoaderCircle size={14} className="spin-icon" /> SEARCHING PHOTON…</div>}
            {searchError && <div className="search-error" role="alert">{searchError}</div>}
            {!searchLoading && geocoderResults.map((result) => <button className="search-result-row" key={result.id} type="button" role="option" aria-selected={selectedId === `photon:${result.id}`} onClick={() => selectGeocoderResult(result)}>
              <MapPin size={14} /><span><strong>{result.label}</strong><small>{result.precision} · {formatCoordinate(result.latitude, "N", "S")} · {formatCoordinate(result.longitude, "E", "W")}</small></span><ChevronDown size={12} className="result-chevron" />
            </button>)}
            {geocoderResults.length > 0 && <div className="search-attribution">© OpenStreetMap contributors · Photon search results</div>}
          </div>}

          {layerPanelOpen && <div className="layer-panel glass-panel">
            <div className="panel-heading"><div><span className="eyebrow">MAP CONFIGURATION</span><strong>Visible layers</strong></div><button className="bare-icon" type="button" onClick={() => setLayerPanelOpen(false)} aria-label="Close map layers"><X size={15} /></button></div>
            {layerGroups.map((group) => <div className="layer-group" key={group.heading}>
              <span className="layer-group-heading">{group.heading}</span>
              {group.items.map((layer) => {
                const available = layerAvailable(layer.id);
                return <button className={`layer-row${layers[layer.id] ? " selected" : ""}`} type="button" key={layer.id} onClick={() => toggleLayer(layer.id)} title={!available ? layerSetupReason(layer.id) : layer.label}>
                  <span className={`layer-check${layers[layer.id] ? " checked" : ""}`}>{layers[layer.id] && <Check size={11} />}</span>
                  <span className="layer-label">{layer.label}</span>
                  {!available && <span className="layer-lock">{layer.id === "roads" && layerConfigurationQuery.isLoading ? "CHECK" : "SETUP"}</span>}
                </button>;
              })}
            </div>)}
            <div className="layer-panel-foot"><span className="source-mode-dot" /> FICTIONAL DEMO RECORDS ARE ISOLATED</div>
          </div>}

          <div className="globe-controls">
            <button type="button" onClick={zoomIn} aria-label="Zoom in"><Plus size={17} /></button>
            <button type="button" onClick={zoomOut} aria-label="Zoom out"><Minus size={17} /></button>
            <span className="control-rule" />
            <button type="button" onClick={flyHome} aria-label="Return to global view" title="Return to global view"><LocateFixed size={16} /></button>
            <button type="button" onClick={toggleMapFullscreen} aria-label={mapFullscreen ? "Exit full-screen Earth view" : "Expand Earth to full screen"} title={mapFullscreen ? "Exit full screen" : "Full-screen Earth"}>{mapFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
            <button type="button" onClick={resetOrientation} aria-label="Reset map orientation"><RotateCcw size={15} /></button>
          </div>

          {layers.roads && roadLayerAvailable && <div className="map-road-attribution">© OpenStreetMap contributors</div>}
          <div className="coordinate-chip"><Crosshair size={12} /><span>WGS 84</span><b>{selectedCoordinate ? `${formatCoordinate(selectedCoordinate[1], "N", "S")} · ${formatCoordinate(selectedCoordinate[0], "E", "W")}` : cursorCoordinate ? `${formatCoordinate(cursorCoordinate[1], "N", "S")} · ${formatCoordinate(cursorCoordinate[0], "E", "W")}` : "TAP OR HOVER FOR COORDINATES"}</b></div>
          <div className="map-legend"><span><i className="legend-camera" /> DEMO</span><span><i className="legend-device" /> ASSET</span><span><i className="legend-incident" /> EVENT</span>{layers.locations && savedLocations.length > 0 && <span><i className="legend-saved" /> SAVED</span>}</div>
          {searchMessage && <div className="map-feedback" role="status">{searchMessage}<button type="button" className="bare-icon" onClick={() => setSearchMessage("")} aria-label="Dismiss message"><X size={13} /></button></div>}
          {isOverviewLoading && <div className="map-loading">INITIALIZING DEMONSTRATION SOURCES…</div>}
          {isOverviewError && <div className="map-loading error">DEMO API UNAVAILABLE · RELOAD TO RETRY</div>}
        </div>

        <div className="map-timebar">
          <div className="timebar-title"><span className="timebar-icon"><Satellite size={14} /></span><div><strong>{layers.history ? "DATED SCENE COMPARISON" : "IMAGERY FRAME"}</strong><small>MODIS TERRA · NASA GIBS · HISTORICAL, NOT LIVE</small></div></div>
          <div className="timebar-track"><span className="timebar-date">{layers.history ? beforeDate : sceneDate}</span><div className="timebar-line"><i /></div><span className="timebar-date">{layers.history ? afterDate : "Archive view"}</span></div>
          <button className="timebar-action" type="button" onClick={() => setDatePanelOpen((value) => !value)} aria-expanded={datePanelOpen} aria-label="Choose two dated NASA GIBS imagery scenes"><ChevronDown size={14} /> {layers.history ? "EDIT DATES" : "COMPARE DATES"}</button>
        </div>
        {datePanelOpen && <div className="date-range-panel glass-panel">
          <div className="panel-heading"><div><span className="eyebrow">NASA GIBS · HISTORICAL</span><strong>Compare two dates</strong></div><button className="bare-icon" type="button" onClick={() => setDatePanelOpen(false)} aria-label="Close imagery date controls"><X size={15} /></button></div>
          <p>Each half requests a dated MODIS Terra scene. Tile availability can vary by date and location; neither scene is live.</p>
          <label>EARLIER SCENE<input type="date" value={beforeDate} max={sceneDate} onChange={(event) => setComparisonDates((current) => ({ ...current, beforeDate: event.target.value }))} /></label>
          <label>LATER SCENE<input type="date" value={afterDate} max={sceneDate} onChange={(event) => setComparisonDates((current) => ({ ...current, afterDate: event.target.value }))} /></label>
          {layers.history && <label className="split-control">SPLIT POSITION <input type="range" min="0.1" max="0.9" step="0.01" value={comparisonSplit} onChange={(event) => setComparisonSplit(Number(event.target.value))} /></label>}
          <small>For the clearest comparison, turn off the road-map overlay. Source: NASA Earthdata GIBS · MODIS Terra.</small>
          <button className="save-location-button" type="button" onClick={applyDateComparison}><Satellite size={14} /> APPLY IMAGERY COMPARISON</button>
        </div>}
      </div>

      <aside className="intel-panel" aria-label="Contextual intelligence">
        <div className="intel-head"><div><span className="eyebrow">SITUATIONAL CONTEXT</span><h2>Field picture</h2></div><span className="demo-pill">DEMO</span></div>
        <div className="intel-subhead"><span>SIMULATED ASSET FEED</span><span><span className="tiny-amber-dot" /> ISOLATED</span></div>
        <div className="metric-strip">
          <div><strong>{locations.length.toString().padStart(2, "0")}</strong><span>DEMO ASSETS</span></div>
          <div><strong>{overview?.events.length.toString().padStart(2, "0") ?? "–"}</strong><span>DEMO EVENTS</span></div>
          <div><strong>{savedLocations.length.toString().padStart(2, "0")}</strong><span>SAVED PLACES</span></div>
        </div>

        <div className="intel-section-head"><span>RECENT EVENTS · SIMULATED</span><Link to="/events">VIEW ALL <ChevronDown size={12} /></Link></div>
        <div className="event-list">
          {(overview?.events ?? []).slice(0, 4).map((event) => <button key={event.id} className="event-row" type="button" onClick={() => { const match = locations.find((item) => item.label === event.location); setSelectedId(match?.id); if (match) viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(match.longitude, match.latitude, 900_000), duration: 1.2 }); }}>
            <span className={`event-severity ${event.severity}`}><ShieldAlert size={14} /></span>
            <span className="event-copy"><strong>{event.title}</strong><small>{event.location} · SIMULATED</small></span>
            <time>{new Date(event.occurredAt).toLocaleTimeString([], { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false })}Z</time>
          </button>)}
          {overview && overview.events.length === 0 && <div className="empty-events">No demo events returned.</div>}
        </div>

        <div className="intel-section-head source-heading"><span>PROVIDER STATUS</span><span className="source-count">03</span></div>
        <div className="provider-card">
          <div className="provider-icon"><Satellite size={17} /></div>
          <div className="provider-copy"><strong>NASA Earthdata GIBS</strong><small>One server-checked sample tile · not full-scene verification</small></div>
          <span className={`status-text ${imagerySampleClass}`}>{imagerySampleStatus}</span>
          <div className="provider-meta"><span>Scene date</span><b>{sceneDate}</b><span>Checked</span><b>{imagery?.checkedAt ? new Date(imagery.checkedAt).toLocaleTimeString([], { timeZone: "UTC", hour: "2-digit", minute: "2-digit" }) + " UTC" : "—"}</b></div>
          <div className="provider-attribution">NASA Global Imagery Browse Services (GIBS) · MODIS Terra corrected reflectance. Historical, not live. Server status checks one sample tile; browser tile availability may vary.</div>
        </div>
        <div className="provider-card quiet-provider">
          <div className="provider-icon subdued"><MapPin size={16} /></div>
          <div className="provider-copy"><strong>OpenStreetMap roads</strong><small>{roadConfiguration?.tileBaseUrl ? "Viewport raster tiles" : "Tile endpoint configuration"}</small></div>
          <span className={`status-text ${roadLayerAvailable ? "good" : "pending"}`}>{activeRoadStatus}</span>
          <div className="provider-meta full"><span>Layer</span><b>{roadLayerAvailable ? "Configured" : roadConfiguration?.reason ?? "Checking"}</b><span>Use</span><b>Visible map viewport only</b></div>
          <div className="provider-attribution">Interactive tiles only. No prefetch, bulk download or offline package. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>. <a href="https://operations.osmfoundation.org/policies/tiles/" target="_blank" rel="noreferrer">Tile usage policy</a>.</div>
          {layerConfigurationQuery.isError && <button className="small-action" type="button" onClick={() => void layerConfigurationQuery.refetch()}>RETRY STATUS CHECK</button>}
        </div>
        <div className="provider-card quiet-provider">
          <div className="provider-icon subdued"><Signal size={16} /></div>
          <div className="provider-copy"><strong>PostGIS / authorized feeds</strong><small>Supabase tenant locations · simulated assets</small></div>
          <span className={`status-text ${savedLocationsStatusClass}`}>{savedLocationsStatus}</span>
          <div className="provider-meta full"><span>Organization</span><b>{currentOrganization?.organization.name ?? (session?.user ? "No active organization" : "Not signed in")}</b><span>Demo feed</span><b>Fictional · isolated</b></div>
        </div>

        <div className="selected-record">
          <div className="intel-section-head"><span>SELECTED RECORD</span>{selectedDemo && <button type="button" onClick={toggleSavedDemo} aria-label={demoSaved ? "Unsave demo location" : "Save demo location"}><Bookmark size={14} fill={demoSaved ? "currentColor" : "none"} /></button>}</div>
          {selectedDemo ? <>
            <div className="record-title-row"><span className={`record-code ${selectedDemo.category}`}>{categoryIcon[selectedDemo.category]}</span><div><strong>{selectedDemo.label}</strong><small>FICTIONAL DEMONSTRATION RECORD</small></div></div>
            <p className="record-summary">{selectedDemo.summary}</p>
            <div className="record-meta"><span>STATUS</span><b>{selectedDemo.status}</b><span>OBSERVED</span><b>{new Date(selectedDemo.observedAt).toLocaleTimeString([], { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false })} UTC</b></div>
            <button className={`save-location-button${demoSaved ? " saved" : ""}`} type="button" onClick={toggleSavedDemo}>{demoSaved ? <Check size={14} /> : <Bookmark size={14} />}{demoSaved ? "SAVED IN THIS DEMO" : "SAVE DEMO LOCATION"}</button>
          </> : selectedGeocoder ? <>
            <div className="record-title-row"><span className="record-code geocoder"><MapPin size={14} /></span><div><strong>{selectedGeocoder.label}</strong><small>PHOTON / OPENSTREETMAP SEARCH RESULT</small></div></div>
            <p className="record-summary">Provider result precision: <b>{selectedGeocoder.precision}</b>. This is a geocoder response, not a device observation, asset record or imagery scene.</p>
            <div className="record-meta"><span>LATITUDE</span><b>{selectedGeocoder.latitude.toFixed(5)}</b><span>LONGITUDE</span><b>{selectedGeocoder.longitude.toFixed(5)}</b></div>
            {session?.user && <label className="admin-org-select map-org-select">SAVE TO ORGANIZATION
              <select value={organizationId} onChange={(event) => { setOrganizationId(event.target.value); try { localStorage.setItem(ORGANIZATION_STORAGE_KEY, event.target.value); } catch { /* Organization selection is recoverable. */ } }} disabled={organizationsQuery.isLoading || organizations.length === 0}>
                {organizations.length === 0 && <option value="">No active organization</option>}
                {organizations.filter((item) => item.status === "active").map((organization) => <option key={organization.organization_id} value={organization.organization_id}>{organizationLabel(organization)}</option>)}
              </select>
            </label>}
            <button className="save-location-button" type="button" onClick={() => void saveGeocoderResult()} disabled={savePending || (Boolean(session?.user) && (!organizationId || !currentOrganization))}>
              {savePending ? <LoaderCircle size={14} className="spin-icon" /> : <Database size={14} />}
              {!session?.user ? "SIGN IN TO SAVE" : !organizationId ? "CREATE / JOIN ORGANIZATION" : savePending ? "SAVING TO POSTGIS…" : "SAVE TO ORGANIZATION"}
            </button>
            {saveError && <div className="form-message error" role="alert">{saveError}</div>}
          </> : selectedSaved ? <>
            <div className="record-title-row"><span className="record-code saved"><MapPin size={14} /></span><div><strong>{selectedSaved.name}</strong><small>AUTHORIZED ORGANIZATION LOCATION</small></div></div>
            <p className="record-summary">{selectedSaved.description || "No description provided."}</p>
            <div className="record-meta"><span>SOURCE MODE</span><b>{selectedSaved.source_mode.toUpperCase()}</b><span>SAVED</span><b>{new Date(selectedSaved.created_at).toLocaleDateString()}</b><span>LATITUDE</span><b>{selectedSaved.latitude.toFixed(5)}</b><span>LONGITUDE</span><b>{selectedSaved.longitude.toFixed(5)}</b></div>
            <p className="provider-attribution">{selectedSaved.source_provider ?? "User-created location"}{selectedSaved.attribution ? ` · ${selectedSaved.attribution}` : ""} · {currentOrganization?.organization.name ?? "authorized organization"}</p>
          </> : <div className="selection-empty"><div className="selection-crosshair"><Crosshair size={20} /></div><strong>Select a map marker</strong><span>Provider results, organization-saved PostGIS locations and fictional demo records are identified by source.</span></div>}
          {savedLocationsQuery.isError && <div className="form-message error" role="alert">Organization locations could not be loaded. Sign in again or retry from this panel.</div>}
          {savedLocationsQuery.isError && <button className="small-action" type="button" onClick={() => void savedLocationsQuery.refetch()}>RETRY SAVED LOCATIONS</button>}
          {session?.user && !organizationsQuery.isLoading && organizations.length === 0 && <div className="empty-admin-list">No active organization membership. <Link to="/admin">Open organization administration</Link>.</div>}
          {isSessionLoading && <div className="empty-admin-list">Checking sign-in status…</div>}
        </div>

        <div className="intel-panel-foot"><Activity size={13} /><span>RULES ENGINE</span><b>LOCAL DEMO ONLY</b></div>
      </aside>
    </section>
  );
}

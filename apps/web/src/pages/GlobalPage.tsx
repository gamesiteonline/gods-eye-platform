import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import * as Cesium from "cesium";
import { Activity, Bookmark, Check, ChevronDown, Crosshair, Layers3, LocateFixed, Minus, Plus, RotateCcw, Ruler, Satellite, ShieldAlert, Signal, X } from "lucide-react";
import { GlobeView, type LayerId, type LayerVisibility } from "../components/GlobeView";
import type { ShellContext } from "../components/AppShell";
import type { DemoLocation } from "../types";

type Coordinate = [longitude: number, latitude: number];

const initialLayers: LayerVisibility = {
  imagery: true, terrain: false, roads: false, buildings: false,
  cameras: true, devices: true, vehicles: true, drones: true,
  incidents: true, geofences: false, weather: false, history: false,
};

const layerGroups: Array<{ heading: string; items: Array<{ id: LayerId; label: string; available: boolean }> }> = [
  { heading: "BASE MAP", items: [{ id: "imagery", label: "Satellite imagery · NASA GIBS", available: true }, { id: "terrain", label: "Terrain elevation", available: false }, { id: "roads", label: "Road network", available: false }, { id: "buildings", label: "3D buildings", available: false }] },
  { heading: "AUTHORIZED SOURCES", items: [{ id: "cameras", label: "Cameras", available: true }, { id: "devices", label: "Devices", available: true }, { id: "vehicles", label: "Vehicles", available: true }, { id: "drones", label: "Drones", available: true }, { id: "incidents", label: "Incidents", available: true }, { id: "geofences", label: "Geofences", available: false }] },
  { heading: "CONTEXT", items: [{ id: "weather", label: "Weather", available: false }, { id: "history", label: "Historical observations", available: false }] },
];

const categoryIcon: Record<DemoLocation["category"], string> = { camera: "CAM", device: "DEV", vehicle: "VEH", drone: "UAV", incident: "INC" };

const EMPTY_LOCATIONS: DemoLocation[] = [];

function formatCoordinate(value: number, positive: string, negative: string) {
  return `${Math.abs(value).toFixed(4)}° ${value >= 0 ? positive : negative}`;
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

export function GlobalPage() {
  const { overview, imagery, isOverviewLoading, isOverviewError, searchRequest } = useOutletContext<ShellContext>();
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const cursorCoordinateRef = useRef<Coordinate | undefined>(undefined);
  const [layers, setLayers] = useState<LayerVisibility>(initialLayers);
  const [selectedId, setSelectedId] = useState<string>();
  const [cursorCoordinate, setCursorCoordinate] = useState<Coordinate | undefined>(undefined);
  const [layerPanelOpen, setLayerPanelOpen] = useState(true);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurementPoints, setMeasurementPoints] = useState<Coordinate[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("gods-eye-demo-saved") ?? "[]") as string[]; }
    catch { return []; }
  });
  const locations = overview?.locations ?? EMPTY_LOCATIONS;
  const selected = locations.find((item) => item.id === selectedId);
  const sceneDate = imagery?.sampleDate ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const visibleLayerCount = Object.values(layers).filter(Boolean).length;
  const saved = selected ? savedIds.includes(selected.id) : false;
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

  useEffect(() => {
    if (!searchRequest) return;
    const query = searchRequest.query.trim();
    const coordinate = query.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (coordinate) {
      const latitude = Number(coordinate[1]);
      const longitude = Number(coordinate[2]);
      if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
        viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, 1_200_000), duration: 1.4 });
        setSelectedId(undefined);
        handleCoordinateHover([longitude, latitude]);
        setSearchMessage(`Coordinates centered · ${formatCoordinate(latitude, "N", "S")} · ${formatCoordinate(longitude, "E", "W")}`);
        return;
      }
    }
    const match = locations.find((location) => location.label.toLowerCase().includes(query.toLowerCase()));
    if (match) {
      viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(match.longitude, match.latitude, 750_000), duration: 1.4 });
      setSelectedId(match.id);
      setSearchMessage(`${match.label} · fictional demonstration location`);
    } else {
      setSearchMessage("No match in the demo index. Real address/place search requires a configured geocoding provider.");
    }
  }, [searchRequest, locations]);

  function handleCoordinateHover(coordinate?: Coordinate) {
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
  }

  function handleGlobeClick(coordinate: Coordinate) {
    handleCoordinateHover(coordinate);
    if (!measureMode) {
      setSelectedId(undefined);
      return;
    }
    setMeasurementPoints((current) => [...current, coordinate]);
    setSearchMessage("");
  }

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

  function toggleLayer(id: LayerId, available: boolean) {
    if (!available) {
      setSearchMessage(`${layerGroups.flatMap((group) => group.items).find((item) => item.id === id)?.label ?? "Layer"} is awaiting a licensed provider integration.`);
      return;
    }
    setLayers((current) => ({ ...current, [id]: !current[id] }));
    setSearchMessage("");
  }

  function toggleSaved() {
    if (!selected) return;
    const next = saved ? savedIds.filter((id) => id !== selected.id) : [...savedIds, selected.id];
    setSavedIds(next);
    localStorage.setItem("gods-eye-demo-saved", JSON.stringify(next));
  }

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

  return (
    <section className="global-layout" aria-label="Global intelligence">
      <div className="map-column">
        <div className="map-stage">
          <GlobeView
            locations={locations}
            layers={layers}
            selectedId={selectedId}
            sceneDate={sceneDate}
            measurementPoints={measurementPoints}
            viewerRef={viewerRef}
            onSelect={setSelectedId}
            onGlobeClick={handleGlobeClick}
            onCoordinateHover={handleCoordinateHover}
            onImageryError={() => setSearchMessage("NASA GIBS imagery request failed. The globe remains available; source status is shown at right.")}
          />

          <div className="map-heading">
            <div className="eyebrow"><span className="eyebrow-line" /> GLOBAL INTELLIGENCE <span className="heading-divider">/</span> WORLD VIEW</div>
            <h1>Earth operations</h1>
            <p>Geographic context for authorized assets and events</p>
          </div>

          <div className="map-source-chip">
            <span className={`health-dot ${imagery?.status === "connected" ? "is-ok" : imagery?.status === "disconnected" || imagery?.status === "error" ? "is-error" : "is-unknown"}`} />
            <div><strong>NASA EARTHDATA GIBS</strong><small>MODIS TERRA · HISTORICAL · {sceneDate}</small></div>
            <span className="source-tag">{imagery?.status === "connected" ? "SAMPLE OK" : imagery?.status === "disconnected" ? "NO SAMPLE" : imagery?.status === "error" ? "ERROR" : "CHECKING"}</span>
          </div>

          <div className="map-actions">
            <button className={`map-action${measureMode ? " active" : ""}`} type="button" onClick={toggleMeasurement} title="Toggle distance or area measurement"><Ruler size={15} /><span>{measureMode ? "FINISH MEASURE" : "MEASURE"}</span></button>
            <button className={`map-action${layerPanelOpen ? " active" : ""}`} type="button" onClick={() => setLayerPanelOpen((value) => !value)} title="Toggle map layer panel"><Layers3 size={15} /><span>LAYERS <b>{visibleLayerCount.toString().padStart(2, "0")}</b></span></button>
          </div>
          {measurementResult && <div className="measurement-result"><Crosshair size={13} />{measurementResult}<button className="bare-icon" type="button" onClick={() => { setMeasurementPoints([]); setMeasureMode(false); }} aria-label="Clear measurement"><X size={13} /></button></div>}

          {layerPanelOpen && <div className="layer-panel glass-panel">
            <div className="panel-heading"><div><span className="eyebrow">MAP CONFIGURATION</span><strong>Visible layers</strong></div><button className="bare-icon" type="button" onClick={() => setLayerPanelOpen(false)} aria-label="Close map layers"><X size={15} /></button></div>
            {layerGroups.map((group) => <div className="layer-group" key={group.heading}>
              <span className="layer-group-heading">{group.heading}</span>
              {group.items.map((layer) => <button className={`layer-row${layers[layer.id] ? " selected" : ""}`} type="button" key={layer.id} onClick={() => toggleLayer(layer.id, layer.available)}>
                <span className={`layer-check${layers[layer.id] ? " checked" : ""}`}>{layers[layer.id] && <Check size={11} />}</span>
                <span className="layer-label">{layer.label}</span>
                {!layer.available && <span className="layer-lock">SETUP</span>}
              </button>)}
            </div>)}
            <div className="layer-panel-foot"><span className="source-mode-dot" /> FICTITIOUS RECORD LAYERS · DEMO</div>
          </div>}

          <div className="globe-controls">
            <button type="button" onClick={zoomIn} aria-label="Zoom in"><Plus size={17} /></button>
            <button type="button" onClick={zoomOut} aria-label="Zoom out"><Minus size={17} /></button>
            <span className="control-rule" />
            <button type="button" onClick={flyHome} aria-label="Return to globe view"><LocateFixed size={16} /></button>
            <button type="button" onClick={() => { if (viewerRef.current) viewerRef.current.scene.camera.setView({ orientation: { heading: 0, pitch: -Cesium.Math.PI_OVER_TWO, roll: 0 } }); }} aria-label="Reset map orientation"><RotateCcw size={15} /></button>
          </div>

          <div className="coordinate-chip"><Crosshair size={12} /><span>WGS 84</span><b>{selected ? `${formatCoordinate(selected.latitude, "N", "S")} · ${formatCoordinate(selected.longitude, "E", "W")}` : cursorCoordinate ? `${formatCoordinate(cursorCoordinate[1], "N", "S")} · ${formatCoordinate(cursorCoordinate[0], "E", "W")}` : "HOVER FOR COORDINATES"}</b></div>
          <div className="map-legend"><span><i className="legend-camera" /> CAMERA</span><span><i className="legend-device" /> DEVICE</span><span><i className="legend-incident" /> INCIDENT</span></div>
          {searchMessage && <div className="map-feedback" role="status">{searchMessage}<button type="button" className="bare-icon" onClick={() => setSearchMessage("")} aria-label="Dismiss message"><X size={13} /></button></div>}
          {isOverviewLoading && <div className="map-loading">INITIALIZING DEMONSTRATION SOURCES…</div>}
          {isOverviewError && <div className="map-loading error">DEMO API UNAVAILABLE · RELOAD TO RETRY</div>}
        </div>

        <div className="map-timebar">
          <div className="timebar-title"><span className="timebar-icon"><Satellite size={14} /></span><div><strong>IMAGERY FRAME</strong><small>MODIS TERRA · NASA GIBS · NOT LIVE</small></div></div>
          <div className="timebar-track"><span className="timebar-date">{sceneDate}</span><div className="timebar-line"><i /></div><span className="timebar-date">Archive view</span></div>
          <button className="timebar-action" type="button" onClick={() => setSearchMessage("Historical date selection is being added with the satellite catalogue integration.")}><ChevronDown size={14} /> DATE RANGE</button>
        </div>
      </div>

      <aside className="intel-panel" aria-label="Contextual intelligence">
        <div className="intel-head"><div><span className="eyebrow">SITUATIONAL CONTEXT</span><h2>Field picture</h2></div><span className="demo-pill">DEMO</span></div>
        <div className="intel-subhead"><span>SIMULATED ASSET FEED</span><span><span className="tiny-amber-dot" /> ISOLATED</span></div>
        <div className="metric-strip">
          <div><strong>{locations.length.toString().padStart(2, "0")}</strong><span>ASSET RECORDS</span></div>
          <div><strong>{overview?.events.length.toString().padStart(2, "0") ?? "–"}</strong><span>DEMO EVENTS</span></div>
          <div><strong>00</strong><span>LIVE SOURCES</span></div>
        </div>

        <div className="intel-section-head"><span>RECENT EVENTS</span><Link to="/events">VIEW ALL <ChevronDown size={12} /></Link></div>
        <div className="event-list">
          {(overview?.events ?? []).slice(0, 4).map((event) => <button key={event.id} className="event-row" type="button" onClick={() => { const match = locations.find((item) => item.label === event.location); setSelectedId(match?.id); if (match) viewerRef.current?.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(match.longitude, match.latitude, 900_000), duration: 1.2 }); }}>
            <span className={`event-severity ${event.severity}`}><ShieldAlert size={14} /></span>
            <span className="event-copy"><strong>{event.title}</strong><small>{event.location} · SIMULATED</small></span>
            <time>{new Date(event.occurredAt).toLocaleTimeString([], { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false })}Z</time>
          </button>)}
          {overview && overview.events.length === 0 && <div className="empty-events">No demo events returned.</div>}
        </div>

        <div className="intel-section-head source-heading"><span>PROVIDER STATUS</span><span className="source-count">01</span></div>
        <div className="provider-card">
          <div className="provider-icon"><Satellite size={17} /></div>
          <div className="provider-copy"><strong>NASA Earthdata GIBS</strong><small>Server-checked sample tile</small></div>
          <span className={`status-text ${imagery?.status === "connected" ? "good" : "pending"}`}>{imagery?.status === "connected" ? "SAMPLE OK" : imagery?.status === "disconnected" ? "OFFLINE" : imagery?.status === "error" ? "ERROR" : "CHECKING"}</span>
          <div className="provider-meta"><span>Scene date</span><b>{sceneDate}</b><span>Checked</span><b>{imagery?.checkedAt ? new Date(imagery.checkedAt).toLocaleTimeString([], { timeZone: "UTC", hour: "2-digit", minute: "2-digit" }) + " UTC" : "—"}</b></div>
          <div className="provider-attribution">NASA Global Imagery Browse Services (GIBS) · MODIS Terra corrected reflectance. Historical, not live. Status checks one server-side sample; browser tile rendering can still vary.</div>
        </div>
        <div className="provider-card quiet-provider">
          <div className="provider-icon subdued"><Signal size={16} /></div>
          <div className="provider-copy"><strong>PostGIS / authorized feeds</strong><small>External service configuration</small></div>
          <span className="status-text pending">NOT SET</span>
          <div className="provider-meta full"><span>Database</span><b>Awaiting configuration</b><span>Devices & cameras</span><b>None enrolled</b></div>
        </div>

        <div className="selected-record">
          <div className="intel-section-head"><span>SELECTED RECORD</span>{selected && <button type="button" onClick={toggleSaved} aria-label={saved ? "Unsave location" : "Save location"}><Bookmark size={14} fill={saved ? "currentColor" : "none"} /></button>}</div>
          {selected ? <>
            <div className="record-title-row"><span className={`record-code ${selected.category}`}>{categoryIcon[selected.category]}</span><div><strong>{selected.label}</strong><small>FICTIONAL DEMONSTRATION RECORD</small></div></div>
            <p className="record-summary">{selected.summary}</p>
            <div className="record-meta"><span>STATUS</span><b>{selected.status}</b><span>OBSERVED</span><b>{new Date(selected.observedAt).toLocaleTimeString([], { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: false })} UTC</b></div>
            <button className={`save-location-button${saved ? " saved" : ""}`} type="button" onClick={toggleSaved}>{saved ? <Check size={14} /> : <Bookmark size={14} />}{saved ? "SAVED IN THIS DEMO" : "SAVE DEMO LOCATION"}</button>
          </> : <div className="selection-empty"><div className="selection-crosshair"><Crosshair size={20} /></div><strong>Select a map marker</strong><span>Asset detail and source history appear here. Demo records are fictional.</span></div>}
        </div>

        <div className="intel-panel-foot"><Activity size={13} /><span>RULES ENGINE</span><b>LOCAL DEMO ONLY</b></div>
      </aside>
    </section>
  );
}

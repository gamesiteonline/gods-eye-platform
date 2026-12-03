import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CircleDashed, LockKeyhole, Settings2 } from "lucide-react";

const moduleInfo: Record<string, { title: string; eyebrow: string; description: string; integration: string; step: number; bullets: string[] }> = {
  locations: { title: "Location intelligence", eyebrow: "GEOGRAPHIC RECORDS", description: "Save authorized places, inspect nearby records and review spatial history.", integration: "PostgreSQL + PostGIS", step: 3, bullets: ["Saved locations and notes", "PostGIS spatial search", "Authorized nearby cameras and assets"] },
  cameras: { title: "Camera network", eyebrow: "AUTHORIZED VIDEO", description: "Register permitted cameras and verify stream health through a protected gateway.", integration: "MediaMTX · RTSP · ONVIF", step: 4, bullets: ["Authorized camera inventory", "Short-lived WebRTC/HLS sessions", "Health, event history and retention"] },
  assets: { title: "Devices & vehicles", eyebrow: "CONSENT-BASED TELEMETRY", description: "Enroll owned assets and inspect only location data they explicitly share.", integration: "Browser geolocation · GPS · IoT", step: 5, bullets: ["Enrollment and revocation", "Timestamped location history", "Foreground-only browser sharing with pause/revoke"] },
  drones: { title: "Drone intelligence", eyebrow: "AUTHORIZED TELEMETRY", description: "Observe registered aircraft telemetry without unsupported remote flight control.", integration: "MAVLink / manufacturer adapter", step: 6, bullets: ["Registered aircraft and operators", "Position, altitude and battery where supplied", "Geofence alerts and flight records"] },
  satellites: { title: "Satellite intelligence", eyebrow: "EARTH OBSERVATION", description: "Explore dated, attributed imagery and provider archives.", integration: "NASA GIBS · CDSE · USGS", step: 7, bullets: ["Area and time-window catalogue search", "Acquisition metadata and attribution", "Historical image comparison"] },
  analysis: { title: "Intelligence analysis", eyebrow: "EVIDENCE & CORRELATION", description: "Connect authorized records while separating verified sources from analytical suggestions.", integration: "Internal events and evidence", step: 8, bullets: ["Time and geographic event review", "Source-linked relationships", "Duplicate and pattern suggestions"] },
  assistant: { title: "AI intelligence assistant", eyebrow: "PERMISSION-AWARE QUERY", description: "Ask about accessible records; answers must cite records and distinguish inference from fact.", integration: "Optional AI · rules-first fallback", step: 9, bullets: ["Authenticated, scoped internal queries", "Record and timestamp citations", "Operator approval for consequential actions"] },
  incidents: { title: "Incident management", eyebrow: "OPERATIONAL RESPONSE", description: "Track incident ownership, status changes and evidence in an auditable timeline.", integration: "Incident API + private storage", step: 10, bullets: ["New → Investigating → Escalated", "Resolved and archived states", "Restricted evidence and action history"] },
  events: { title: "Live events", eyebrow: "EVENTS & NOTIFICATIONS", description: "Receive authorized source events with timestamps, severity and acknowledgment state.", integration: "WebSocket event engine", step: 11, bullets: ["Camera and telemetry alerts", "Severity filter and notification history", "User-specific delivery and acknowledgment"] },
  reports: { title: "Reports & exports", eyebrow: "AUDITABLE OUTPUT", description: "Generate traceable reports from records the operator is permitted to view.", integration: "PDF / CSV export workers", step: 12, bullets: ["Incident, asset and camera reports", "Source and evidence references", "Permission checks and export audit"] },
  admin: { title: "Administration", eyebrow: "TENANT & SYSTEM CONTROL", description: "Manage organizations, users, roles, integrations and operational controls.", integration: "Identity provider + PostGIS", step: 13, bullets: ["Six organization-scoped roles", "Provider status without secret disclosure", "Audit, backup and retention controls"] },
};
const ROADMAP = ["Earth and browser interaction", "Authentication and organization security", "Location intelligence", "Camera network", "Device and vehicle tracking", "Drone intelligence", "Satellite intelligence", "Intelligence analysis", "AI assistant", "Incident management", "Live events and notifications", "Reporting", "Administration", "Security and recovery", "Responsive browser release"];

export function ModulePage({ moduleId }: { moduleId: string }) {
  const module = moduleInfo[moduleId];
  if (!module) return <section className="module-page"><p>Unknown module.</p><Link to="/">Return to global view</Link></section>;
  return (
    <section className="module-page">
      <div className="module-breadcrumb"><Link to="/" className="back-link"><ArrowLeft size={14} /> GLOBAL INTELLIGENCE</Link><span>/</span><span>{module.eyebrow}</span></div>
      <div className="module-hero">
        <div>
          <span className="eyebrow"><span className="eyebrow-line" /> {module.eyebrow}</span>
          <h1>{module.title}</h1>
          <p>{module.description}</p>
        </div>
        <span className="module-roadmap-chip"><CircleDashed size={14} /> ROADMAP · STEP {module.step} OF 15</span>
      </div>
      <div className="module-content-grid">
        <div className="module-primary-panel">
          <div className="panel-heading"><div><span className="eyebrow">PLANNED CAPABILITY</span><strong>Implementation status</strong></div><Settings2 size={16} /></div>
          <div className="integration-status-row"><div className="integration-icon"><CircleDashed size={17} /></div><div><strong>{module.integration}</strong><small>Planned dependency only; no connection check has been performed here.</small></div><span className="status-text pending">NOT IMPLEMENTED</span></div>
          <div className="module-note"><LockKeyhole size={15} /><span>This capability is a roadmap placeholder, not an implemented workflow. Existing foundations do not imply that this module or its integrations are complete.</span></div>
          <h2>Planned capabilities</h2>
          <div className="planned-capabilities">
            {module.bullets.map((item) => <div className="planned-row" key={item}><CircleDashed size={15} /><span>{item}</span><span className="planned-tag">STEP {module.step}</span></div>)}
          </div>
          <div className="module-actions"><Link className="primary-link-button" to="/">Return to the interactive globe <ArrowUpRight size={15} /></Link><span>Simulated activity is marked throughout the demo.</span></div>
        </div>
        <aside className="module-side-panel">
          <span className="eyebrow">DELIVERY TRACK</span>
          <h2>Step {module.step} of 15</h2>
          <p><strong>{ROADMAP[module.step - 1]}</strong><br />Current step: <strong>not implemented</strong>. Earlier security and Earth acceptance remains open until verified.</p>
          <div className="phase-indicator">{ROADMAP.map((_, index) => <span className={`phase-dot${index + 1 === module.step ? " active" : ""}`} key={index} title={`Step ${index + 1}: ${ROADMAP[index]}`} />)}</div>
          <small>THIS MODULE IS NOT PRESENTED AS A CONNECTED LIVE SERVICE</small>
        </aside>
      </div>
    </section>
  );
}

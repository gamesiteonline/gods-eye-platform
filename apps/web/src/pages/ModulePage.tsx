import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CheckCircle2, CircleDashed, LockKeyhole, Radio, Settings2 } from "lucide-react";

const moduleInfo: Record<string, { title: string; eyebrow: string; description: string; integration: string; phase: string; bullets: string[] }> = {
  locations: { title: "Location intelligence", eyebrow: "GEOGRAPHIC RECORDS", description: "Save authorized places, inspect nearby records and review spatial history.", integration: "PostgreSQL + PostGIS", phase: "Phase 2", bullets: ["Saved locations and notes", "PostGIS spatial search", "Authorized nearby cameras and assets"] },
  satellites: { title: "Satellite intelligence", eyebrow: "EARTH OBSERVATION", description: "Explore dated, attributed public imagery and provider archives.", integration: "NASA GIBS · CDSE · USGS", phase: "Phase 7", bullets: ["Area and time-window catalogue search", "Acquisition metadata and attribution", "Historical image comparison"] },
  cameras: { title: "Camera network", eyebrow: "AUTHORIZED VIDEO", description: "Register permitted cameras and verify stream health through a protected gateway.", integration: "MediaMTX · RTSP · ONVIF", phase: "Phase 6", bullets: ["Authorized camera inventory", "Short-lived WebRTC/HLS sessions", "Health, event history and retention"] },
  assets: { title: "Devices & assets", eyebrow: "CONSENT-BASED TELEMETRY", description: "Enroll owned assets and inspect only the location data they explicitly share.", integration: "Enrolled Android · GPS · IoT", phase: "Phase 4 / 8", bullets: ["Enrollment and revocation", "Timestamped location history", "Visible sharing controls and consent"] },
  drones: { title: "Drone intelligence", eyebrow: "AUTHORIZED TELEMETRY", description: "Observe registered aircraft telemetry without unsupported remote flight control.", integration: "MAVLink / manufacturer adapter", phase: "Phase 8", bullets: ["Registered aircraft and operators", "Position, altitude and battery where supplied", "Geofence alerts and flight records"] },
  analysis: { title: "Intelligence analysis", eyebrow: "EVIDENCE & CORRELATION", description: "Connect authorized records while keeping verified sources separate from analytical suggestions.", integration: "Internal events and evidence", phase: "Phase 5 / 9", bullets: ["Time and geographic event review", "Source-linked relationships", "Duplicate and pattern suggestions"] },
  assistant: { title: "AI intelligence assistant", eyebrow: "PERMISSION-AWARE QUERY", description: "Ask about records you can access. Answers must cite records and distinguish inference from fact.", integration: "Optional AI · rules-first fallback", phase: "Phase 9", bullets: ["Authenticated, scoped internal queries", "Record and timestamp citations", "Operator approval for consequential actions"] },
  incidents: { title: "Incident management", eyebrow: "OPERATIONAL RESPONSE", description: "Track incident ownership, status changes and evidence in an auditable timeline.", integration: "Incident API + private storage", phase: "Phase 5", bullets: ["New → Investigating → Escalated", "Resolved and archived states", "Restricted evidence and action history"] },
  events: { title: "Live events", eyebrow: "EVENTS & NOTIFICATIONS", description: "Receive authorized source events with real timestamps, severity and acknowledgement state.", integration: "WebSocket event engine", phase: "Phase 4 / 9", bullets: ["Camera and telemetry alerts", "Severity filter and notification history", "User-specific delivery and acknowledgement"] },
  reports: { title: "Reports & exports", eyebrow: "AUDITABLE OUTPUT", description: "Generate traceable reports from records the operator is permitted to view.", integration: "PDF / CSV export workers", phase: "Phase 5", bullets: ["Incident, asset and camera reports", "Source and evidence references", "Permission checks and export audit"] },
  admin: { title: "Administration", eyebrow: "TENANT & SYSTEM CONTROL", description: "Manage organizations, users, roles, integrations and operational security controls.", integration: "Identity provider + PostGIS", phase: "Phase 3 / 9", bullets: ["Organization-scoped roles", "Provider status without secret disclosure", "Audit, backup and retention controls"] },
};

export function ModulePage({ moduleId }: { moduleId: string }) {
  const module = moduleInfo[moduleId];
  if (!module) return <section className="module-page"><p>Unknown module.</p><Link to="/">Return to the globe</Link></section>;
  return (
    <section className="module-page">
      <div className="module-breadcrumb"><Link to="/" className="back-link"><ArrowLeft size={14} /> GLOBAL INTELLIGENCE</Link><span>/</span><span>{module.eyebrow}</span></div>
      <div className="module-hero">
        <div>
          <span className="eyebrow"><span className="eyebrow-line" /> {module.eyebrow}</span>
          <h1>{module.title}</h1>
          <p>{module.description}</p>
        </div>
        <span className="module-roadmap-chip"><CircleDashed size={14} /> FOUNDATION IN PROGRESS</span>
      </div>
      <div className="module-content-grid">
        <div className="module-primary-panel">
          <div className="panel-heading"><div><span className="eyebrow">CAPABILITY STATUS</span><strong>Integration readiness</strong></div><Settings2 size={16} /></div>
          <div className="integration-status-row"><div className="integration-icon"><Radio size={17} /></div><div><strong>{module.integration}</strong><small>No live integration is claimed for this workspace.</small></div><span className="status-text pending">AWAITING SETUP</span></div>
          <div className="module-note"><LockKeyhole size={15} /><span>This screen is an honest module entry point. Production records remain unavailable until authentication, organization permissions, PostgreSQL/PostGIS and the relevant authorized provider are configured and tested.</span></div>
          <h2>Planned capabilities</h2>
          <div className="planned-capabilities">
            {module.bullets.map((item) => <div className="planned-row" key={item}><CheckCircle2 size={15} /><span>{item}</span><span className="planned-tag">{module.phase}</span></div>)}
          </div>
          <div className="module-actions"><Link className="primary-link-button" to="/">Return to the interactive globe <ArrowUpRight size={15} /></Link><span>Simulated activity is marked throughout the demo.</span></div>
        </div>
        <aside className="module-side-panel">
          <span className="eyebrow">DELIVERY TRACK</span>
          <h2>{module.phase}</h2>
          <p>Independent test criteria, dependencies and known limitations are tracked in the approved project roadmap.</p>
          <div className="phase-indicator"><span className="phase-dot active" /><span className="phase-dot" /><span className="phase-dot" /><span className="phase-dot" /><span className="phase-dot" /></div>
          <small>THIS MODULE IS NOT PRESENTED AS A CONNECTED LIVE SERVICE</small>
        </aside>
      </div>
    </section>
  );
}

import { NavLink } from "react-router-dom";
import {
  Bot, Camera, ChartNoAxesCombined, FileText, Globe2,
  MapPinned, Plane, Radio, Satellite, ShieldAlert, ShieldCheck, Truck,
} from "lucide-react";

const navigation = [
  { to: "/", label: "Global intelligence", short: "GLOBAL", icon: Globe2, end: true },
  { to: "/admin", label: "Auth & organization security", short: "AUTH / SECURITY", icon: ShieldCheck },
  { to: "/locations", label: "Location intelligence", short: "LOCATIONS", icon: MapPinned },
  { to: "/cameras", label: "Camera network", short: "CAMERAS", icon: Camera },
  { to: "/assets", label: "Devices & vehicles", short: "ASSETS", icon: Truck },
  { to: "/drones", label: "Drone intelligence", short: "DRONES", icon: Plane },
  { to: "/satellites", label: "Satellite intelligence", short: "SATELLITES", icon: Satellite },
  { to: "/analysis", label: "Intelligence analysis", short: "ANALYSIS", icon: ChartNoAxesCombined },
  { to: "/assistant", label: "AI assistant", short: "AI ASSISTANT", icon: Bot },
  { to: "/incidents", label: "Incident management", short: "INCIDENTS", icon: ShieldAlert },
  { to: "/events", label: "Live events", short: "LIVE EVENTS", icon: Radio },
  { to: "/reports", label: "Reports & exports", short: "REPORTS", icon: FileText },
];

export function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Primary navigation">
      <NavLink to="/" className="brand-lockup" aria-label="GOD'S EYE global intelligence home">
        <span className="brand-mark-wrap">
          <img className="brand-mark-image" src="/manus-storage/async-images/PCUvGRpcWe5DX6rqpzh73U/image-1.webp" alt="" onError={(event) => { event.currentTarget.style.display = "none"; const fallback = event.currentTarget.nextElementSibling; if (fallback instanceof SVGElement) fallback.style.display = "block"; }} />
          <svg className="brand-mark-fallback" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M4 20C8 12.8 13.3 9 20 9s12 3.8 16 11c-4 7.2-9.3 11-16 11S8 27.2 4 20Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="20" cy="20" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="20" cy="20" r="2.3" fill="currentColor" />
            <path d="M20 3v5M20 32v5M3 20h5M32 20h5" stroke="currentColor" strokeWidth="1.25" />
          </svg>
        </span>
        <span className="brand-type"><strong>GOD'S EYE</strong><small>GLOBAL INTELLIGENCE PLATFORM</small><small className="brand-tagline">SEE THE WORLD. UNDERSTAND EVERYTHING.</small></span>
      </NavLink>

      <div className="nav-section-label">OPERATIONS</div>
      <nav className="primary-nav">
        {navigation.map(({ to, label, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} title={label} className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}>
            <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
            <span>{label}</span>
            <span className="nav-short">{short}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="system-health-card">
          <span className="health-ring"><i /></span>
          <div><strong>NETWORK STATUS</strong><small>Demo network isolated</small></div>
          <span className="status-dot amber" />
        </div>
        <div className="sidebar-credit">DESIGNED FOR ACCOUNTABLE OPERATIONS<br /><b>FAHAD MOHAMED</b></div>
      </div>
    </aside>
  );
}

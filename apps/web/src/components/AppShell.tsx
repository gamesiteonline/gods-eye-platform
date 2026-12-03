import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Activity, Bell, ChevronDown, Search } from "lucide-react";
import { Sidebar } from "./Sidebar";
import type { ApiReadiness, AuthSession, DemoOverview, ImageryProviderStatus } from "../types";

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "include", headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}

export interface ShellContext {
  overview?: DemoOverview;
  imagery?: ImageryProviderStatus;
  api?: ApiReadiness;
  session?: AuthSession;
  isSessionLoading: boolean;
  isOverviewLoading: boolean;
  isOverviewError: boolean;
  isImageryLoading: boolean;
  isImageryError: boolean;
  refreshAuth: () => Promise<void>;
  refreshOrganizations: () => Promise<void>;
  onSearch: (query: string) => void;
  searchRequest?: { query: string; nonce: number };
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [searchRequest, setSearchRequest] = useState<ShellContext["searchRequest"]>();
  const overviewQuery = useQuery({
    queryKey: ["demo-overview"],
    queryFn: () => readJson<DemoOverview>("/api/v1/demo/overview"),
  });
  const healthQuery = useQuery({
    queryKey: ["api-readiness"],
    queryFn: () => readJson<ApiReadiness>("/api/v1/health/ready"),
    refetchInterval: 60_000,
  });
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: () => readJson<AuthSession>("/api/v1/auth/session"),
    retry: false,
    refetchInterval: 5 * 60_000,
  });
  const imageryQuery = useQuery({
    queryKey: ["nasa-gibs-status"],
    queryFn: () => readJson<ImageryProviderStatus>("/api/v1/integrations/nasa-gibs/check"),
    refetchInterval: 5 * 60_000,
  });

  async function refreshAuth() {
    await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
  }

  async function refreshOrganizations() {
    await queryClient.invalidateQueries({ queryKey: ["organizations"] });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanQuery = query.trim();
    if (!cleanQuery) return;
    if (location.pathname !== "/") navigate("/");
    setSearchRequest({ query: cleanQuery, nonce: Date.now() });
  }

  const shellContext: ShellContext = {
    overview: overviewQuery.data,
    imagery: imageryQuery.data,
    api: healthQuery.data,
    session: sessionQuery.data,
    isSessionLoading: sessionQuery.isLoading,
    isOverviewLoading: overviewQuery.isLoading,
    isOverviewError: overviewQuery.isError,
    isImageryLoading: imageryQuery.isLoading,
    isImageryError: imageryQuery.isError,
    refreshAuth,
    refreshOrganizations,
    onSearch: (search) => setSearchRequest({ query: search, nonce: Date.now() }),
    searchRequest,
  };
  const user = sessionQuery.data?.user;
  const identityLabel = user ? (user.displayName || user.email) : "DEMO OPERATOR";
  const initials = user
    ? identityLabel.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join("")
    : "DO";
  const databaseStatus = healthQuery.data?.requiredServices.database ?? "awaiting configuration";

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="shell-main">
        <header className="topbar">
          <form className="command-search" onSubmit={submitSearch} role="search">
            <Search size={16} aria-hidden="true" />
            <span className="command-search-copy">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search demo, place/address or coordinates"
                aria-label="Search fictional demo locations or submit a non-confidential place query to Photon and OpenStreetMap; coordinate parsing is local"
                aria-describedby="command-search-disclosure"
              />
              <small className="command-search-disclosure" id="command-search-disclosure">PLACE TEXT → PHOTON / OPENSTREETMAP · COORDINATES STAY LOCAL</small>
            </span>
            <kbd>ENTER</kbd>
          </form>
          <div className="topbar-right">
            <div className="top-health" title="Application API and persistence status">
              <span className={`health-dot ${healthQuery.data?.status === "ready" ? "is-ok" : healthQuery.data ? "is-error" : "is-unknown"}`} />
              <span>{healthQuery.isLoading ? "CONNECTING" : healthQuery.data?.status === "ready" ? "API READY" : healthQuery.data ? "API LIMITED" : "API UNKNOWN"}</span>
            </div>
            <button className="icon-button notification-button" type="button" aria-label="Open notifications" onClick={() => navigate("/events")}>
              <Bell size={17} />
              <span className="notification-count">{overviewQuery.data?.events.length ?? "–"}</span>
            </button>
            <button className="profile-chip" type="button" onClick={() => navigate(user ? "/admin" : "/login")} aria-label={user ? `Signed in as ${user.email}; open organization administration` : "Sign in to GOD'S EYE"}>
              <span className="profile-avatar">{initials || "GE"}</span>
              <span className="profile-label"><strong>{identityLabel}</strong><small>{user ? "SECURE AUTH SESSION" : "DEMO · SIGN IN OPTIONAL"}</small></span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <main className="content-area">
          <Outlet context={shellContext} />
        </main>
        <footer className="system-footer">
          <div className="footer-left"><span className="live-indicator"><Activity size={12} /> SIMULATION ACTIVE</span><span>{user ? `${user.email} · AUTHENTICATED` : "DEMO ORGANIZATION · FICTIONAL RECORDS"}</span></div>
          <div className="footer-right"><span>POSTGIS <b className={databaseStatus === "connected" ? "status-connected" : ""}>{databaseStatus.toUpperCase()}</b></span><span>UTC {new Date().toISOString().slice(11, 19)}</span></div>
        </footer>
      </div>
    </div>
  );
}

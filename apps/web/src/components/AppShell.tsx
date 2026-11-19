import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Activity, Bell, ChevronDown, Search } from "lucide-react";
import { Sidebar } from "./Sidebar";
import type { DemoOverview, ImageryProviderStatus } from "../types";

interface ApiHealth {
  status: "ok";
  mode: "demo";
  persistence: "awaiting configuration" | "connected";
  timestamp: string;
}

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}

export interface ShellContext {
  overview?: DemoOverview;
  imagery?: ImageryProviderStatus;
  api?: ApiHealth;
  isOverviewLoading: boolean;
  isOverviewError: boolean;
  onSearch: (query: string) => void;
  searchRequest?: { query: string; nonce: number };
}

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [searchRequest, setSearchRequest] = useState<ShellContext["searchRequest"]>();
  const overviewQuery = useQuery({
    queryKey: ["demo-overview"],
    queryFn: () => readJson<DemoOverview>("/api/v1/demo/overview"),
  });
  const healthQuery = useQuery({
    queryKey: ["api-health"],
    queryFn: () => readJson<ApiHealth>("/api/v1/health/live"),
    refetchInterval: 30_000,
  });
  const imageryQuery = useQuery({
    queryKey: ["nasa-gibs-status"],
    queryFn: () => readJson<ImageryProviderStatus>("/api/v1/integrations/nasa-gibs/check"),
    refetchInterval: 5 * 60_000,
  });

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
    isOverviewLoading: overviewQuery.isLoading,
    isOverviewError: overviewQuery.isError,
    onSearch: (search) => setSearchRequest({ query: search, nonce: Date.now() }),
    searchRequest,
  };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="shell-main">
        <header className="topbar">
          <form className="command-search" onSubmit={submitSearch} role="search">
            <Search size={16} aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search demo locations or enter lat, lon"
              aria-label="Search fictional demo locations or center map coordinates"
            />
            <kbd>ENTER</kbd>
          </form>
          <div className="topbar-right">
            <div className="top-health" title="Application API status">
              <span className={`health-dot ${healthQuery.data?.status === "ok" ? "is-ok" : "is-unknown"}`} />
              <span>{healthQuery.isLoading ? "CONNECTING" : healthQuery.data?.status === "ok" ? "API ONLINE" : "API UNKNOWN"}</span>
            </div>
            <button className="icon-button notification-button" type="button" aria-label="Open notifications" onClick={() => navigate("/events")}>
              <Bell size={17} />
              <span className="notification-count">{overviewQuery.data?.events.length ?? "–"}</span>
            </button>
            <button className="profile-chip" type="button" onClick={() => navigate("/admin")}>
              <span className="profile-avatar">DO</span>
              <span className="profile-label"><strong>DEMO OPERATOR</strong><small>NO AUTH SESSION</small></span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <main className="content-area">
          <Outlet context={shellContext} />
        </main>
        <footer className="system-footer">
          <div className="footer-left"><span className="live-indicator"><Activity size={12} /> SIMULATION ACTIVE</span><span>DEMO ORGANIZATION · FICTIONAL RECORDS</span></div>
          <div className="footer-right"><span>POSTGIS <b>AWAITING CONFIGURATION</b></span><span>UTC {new Date().toISOString().slice(11, 19)}</span></div>
        </footer>
      </div>
    </div>
  );
}

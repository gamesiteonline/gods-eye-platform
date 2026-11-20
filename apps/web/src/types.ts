export type SourceMode = "simulated" | "historical" | "live" | "unknown";

export type DemoAssetType = "camera" | "device" | "vehicle" | "drone" | "incident";

export interface DemoLocation {
  id: string;
  label: string;
  category: DemoAssetType;
  longitude: number;
  latitude: number;
  summary: string;
  observedAt: string;
  status: string;
  sourceMode: "simulated";
}

export interface DemoEvent {
  id: string;
  title: string;
  severity: "critical" | "high" | "medium" | "low";
  occurredAt: string;
  location: string;
  sourceMode: "simulated";
}

export interface DemoOverview {
  mode: "demo";
  locations: DemoLocation[];
  events: DemoEvent[];
  generatedAt: string;
  simulated: true;
}

export interface ImageryProviderStatus {
  provider: "NASA GIBS";
  status: "connected" | "disconnected" | "error";
  mode: "historical";
  sampleDate: string;
  checkedAt: string;
  httpStatus?: number;
  message: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface AuthSession {
  configured: boolean;
  user: AuthUser | null;
}

export interface ApiReadiness {
  status: "ready" | "degraded";
  mode: "demo" | "live";
  requiredServices: {
    api: "available";
    database: "connected" | "unavailable" | "awaiting configuration";
    objectStorage: "awaiting configuration";
  };
  timestamp: string;
}

export interface OrganizationAccess {
  id: string;
  organization_id: string;
  role: "admin" | "operator";
  status: "active" | "suspended";
  organization: { id: string; name: string };
}

export interface OrganizationsResponse {
  organizations: OrganizationAccess[];
}

export interface GeocoderResult {
  id: string;
  label: string;
  longitude: number;
  latitude: number;
  precision: string;
}

export interface GeocoderSearchResponse {
  provider: "Photon / OpenStreetMap";
  attribution: "© OpenStreetMap contributors";
  results: GeocoderResult[];
}

export interface SavedLocation {
  id: string;
  organization_id: string;
  name: string;
  description: string;
  longitude: number;
  latitude: number;
  source_provider: string | null;
  source_mode: "user-created" | "geocoder" | "historical" | "demo" | "unknown";
  attribution: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavedLocationsResponse {
  locations: SavedLocation[];
}

export interface RoadLayerConfiguration {
  provider: "OpenStreetMap";
  status: "available" | "awaiting configuration" | "error";
  tileBaseUrl?: string;
  attribution: "© OpenStreetMap contributors";
  termsUrl: string;
  reason?: string;
}

export interface GlobeLayerConfiguration {
  roads: RoadLayerConfiguration;
}

export interface ImageryComparison {
  beforeDate: string;
  afterDate: string;
  split: number;
}

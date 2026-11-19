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

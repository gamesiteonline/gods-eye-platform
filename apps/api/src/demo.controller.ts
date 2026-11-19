import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

const locations = [
  { id: "demo-cam-01", label: "Northstar Perimeter Cam", category: "camera", longitude: 12.5683, latitude: 55.6761, summary: "Fictional camera record · no camera hardware is connected.", status: "SIMULATED · OFFLINE", sourceMode: "simulated" },
  { id: "demo-device-02", label: "Orion Survey Unit", category: "device", longitude: -3.7038, latitude: 40.4168, summary: "Fictional enrolled-device record · telemetry is simulated.", status: "SIMULATED · DEMO FEED", sourceMode: "simulated" },
  { id: "demo-vehicle-03", label: "Waypoint Fleet 03", category: "vehicle", longitude: 2.1734, latitude: 41.3851, summary: "Fictional fleet asset · no real vehicle is tracked.", status: "SIMULATED · DEMO FEED", sourceMode: "simulated" },
  { id: "demo-drone-04", label: "Aster Training UAV", category: "drone", longitude: 29.9187, latitude: 31.2001, summary: "Fictional aircraft record · no flight telemetry is connected.", status: "SIMULATED · STANDBY", sourceMode: "simulated" },
  { id: "demo-incident-05", label: "Harbor Sector Review", category: "incident", longitude: 18.0649, latitude: 59.3293, summary: "Fictional analyst-created demonstration incident.", status: "SIMULATED · INVESTIGATING", sourceMode: "simulated" },
  { id: "demo-device-06", label: "Meridian Field Sensor", category: "device", longitude: 103.8198, latitude: 1.3521, summary: "Fictional IoT asset · position is a demonstration coordinate.", status: "SIMULATED · DEMO FEED", sourceMode: "simulated" },
] as const;

const eventTemplates = [
  { id: "demo-event-01", title: "Camera heartbeat missed", severity: "medium", location: "Northstar Perimeter Cam" },
  { id: "demo-event-02", title: "Asset entered sample zone", severity: "low", location: "Waypoint Fleet 03" },
  { id: "demo-event-03", title: "Analyst review opened", severity: "high", location: "Harbor Sector Review" },
  { id: "demo-event-04", title: "Telemetry source paused", severity: "low", location: "Meridian Field Sensor" },
] as const;

@ApiTags("demo")
@Controller("demo")
export class DemoController {
  @Get("overview")
  @ApiOperation({ summary: "Return clearly simulated records for the isolated demonstration mode" })
  overview() {
    const generatedAt = new Date().toISOString();
    const demoLocations = locations.map((location, index) => ({
      ...location,
      observedAt: new Date(Date.now() - (index + 1) * 7 * 60_000).toISOString(),
    }));
    const events = eventTemplates.map((event, index) => ({
      ...event,
      occurredAt: new Date(Date.now() - (index + 1) * 19 * 60_000).toISOString(),
      sourceMode: "simulated" as const,
    }));
    return { mode: "demo" as const, locations: demoLocations, events, generatedAt, simulated: true as const };
  }
}

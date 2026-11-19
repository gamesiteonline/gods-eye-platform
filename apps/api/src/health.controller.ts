import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

@ApiTags("health")
@Controller()
export class HealthController {
  @Get("health/live")
  @ApiOperation({ summary: "Check whether the API process is responding" })
  live() {
    return {
      status: "ok" as const,
      mode: "demo" as const,
      persistence: "awaiting configuration" as const,
      timestamp: new Date().toISOString(),
    };
  }

  @Get("health/ready")
  @ApiOperation({ summary: "Check API readiness for the current demo-mode deployment" })
  ready() {
    return {
      status: "ready" as const,
      mode: "demo" as const,
      requiredServices: { api: "available", database: "awaiting configuration", objectStorage: "awaiting configuration" },
      timestamp: new Date().toISOString(),
    };
  }
}

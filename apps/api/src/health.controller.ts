import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SupabaseService } from "./supabase/supabase.service";

@ApiTags("health")
@Controller()
export class HealthController {
  constructor(@Inject(SupabaseService) private readonly supabase: SupabaseService) {}

  private mode(): "demo" | "live" {
    return process.env.APP_MODE === "live" ? "live" : "demo";
  }

  @Get("health/live")
  @ApiOperation({ summary: "Check whether the API process is responding" })
  live() {
    return {
      status: "ok" as const,
      mode: this.mode(),
      persistence: this.supabase.isConfigured ? "configured" as const : "awaiting configuration" as const,
      timestamp: new Date().toISOString(),
    };
  }

  @Get("health/ready")
  @ApiOperation({ summary: "Check API and connected persistence readiness" })
  async ready() {
    const database = await this.supabase.persistenceStatus();
    return {
      status: this.mode() === "demo" || database === "connected" ? "ready" as const : "degraded" as const,
      mode: this.mode(),
      requiredServices: {
        api: "available" as const,
        database,
        objectStorage: "awaiting configuration" as const,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

import { Module } from "@nestjs/common";
import { AuthController } from "./auth/auth.controller";
import { AuthService } from "./auth/auth.service";
import { DemoController } from "./demo.controller";
import { HealthController } from "./health.controller";
import { ImageryController } from "./imagery.controller";
import { OrganizationsController } from "./organizations/organizations.controller";
import { OrganizationsService } from "./organizations/organizations.service";
import { SupabaseService } from "./supabase/supabase.service";
import { NasaGibsService } from "./nasa-gibs.service";
import { GlobeSearchController } from "./globe-search.controller";
import { GeocoderService } from "./geocoder.service";

@Module({
  controllers: [HealthController, DemoController, ImageryController, AuthController, OrganizationsController, GlobeSearchController],
  providers: [NasaGibsService, SupabaseService, AuthService, OrganizationsService, GeocoderService],
})
export class AppModule {}

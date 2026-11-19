import { Module } from "@nestjs/common";
import { DemoController } from "./demo.controller";
import { HealthController } from "./health.controller";
import { ImageryController } from "./imagery.controller";
import { NasaGibsService } from "./nasa-gibs.service";

@Module({
  controllers: [HealthController, DemoController, ImageryController],
  providers: [NasaGibsService],
})
export class AppModule {}

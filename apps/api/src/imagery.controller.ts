import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { NasaGibsService } from "./nasa-gibs.service";

@ApiTags("integrations")
@Controller("integrations/nasa-gibs")
export class ImageryController {
  constructor(@Inject(NasaGibsService) private readonly nasaGibs: NasaGibsService) {}

  @Get("check")
  @ApiOperation({ summary: "Verify a real dated sample tile from the public NASA GIBS service" })
  check() {
    return this.nasaGibs.check();
  }
}

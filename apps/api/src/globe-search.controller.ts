import { Controller, Get, Inject, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { GeocoderService } from "./geocoder.service";

function roadLayerConfiguration() {
  const attribution = "© OpenStreetMap contributors" as const;
  const termsUrl = "https://operations.osmfoundation.org/policies/tiles/";
  const raw = process.env.OSM_TILE_BASE_URL ?? "https://tile.openstreetmap.org";
  try {
    const url = new URL(raw);
    const localHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash || !(url.protocol === "https:" || (url.protocol === "http:" && localHost))) {
      throw new Error("Invalid tile URL");
    }
    return {
      provider: "OpenStreetMap" as const,
      status: "available" as const,
      tileBaseUrl: url.toString().replace(/\/+$/, ""),
      attribution,
      termsUrl,
    };
  } catch {
    return {
      provider: "OpenStreetMap" as const,
      status: "error" as const,
      attribution,
      termsUrl,
      reason: "The road-tile URL must use HTTPS (HTTP is allowed only on loopback) and contain no credentials, query or fragment.",
    };
  }
}

@ApiTags("globe")
@Controller("globe")
export class GlobeSearchController {
  constructor(@Inject(GeocoderService) private readonly geocoder: GeocoderService) {}

  @Get("search")
  @ApiOperation({ summary: "Search submitted place or address text using Photon" })
  search(@Query("q") query: unknown) {
    return this.geocoder.search(query);
  }

  @Get("layers")
  @ApiOperation({ summary: "Return browser-safe map layer configuration and attribution" })
  layers() {
    return { roads: roadLayerConfiguration() };
  }
}

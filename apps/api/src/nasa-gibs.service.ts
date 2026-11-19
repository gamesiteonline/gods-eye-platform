import { Injectable } from "@nestjs/common";

export type ImageryStatus = "connected" | "disconnected" | "error";

export function getRecentGibsSceneDate(now = new Date()): string {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function buildGibsSampleUrl(baseUrl: string, sceneDate: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  return `${base}/MODIS_Terra_CorrectedReflectance_TrueColor/default/${sceneDate}/GoogleMapsCompatible_Level9/0/0/0.jpg`;
}

@Injectable()
export class NasaGibsService {
  async check() {
    const checkedAt = new Date().toISOString();
    const sampleDate = getRecentGibsSceneDate();
    const baseUrl = process.env.NASA_GIBS_BASE_URL ?? "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";
    const sampleUrl = buildGibsSampleUrl(baseUrl, sampleDate);
    try {
      const response = await fetch(sampleUrl, { method: "HEAD", signal: AbortSignal.timeout(8_000) });
      const status: ImageryStatus = response.ok ? "connected" : "disconnected";
      return {
        provider: "NASA GIBS" as const,
        status,
        mode: "historical" as const,
        sampleDate,
        checkedAt,
        httpStatus: response.status,
        message: response.ok
          ? "A real dated NASA GIBS sample tile responded. Imagery is historical, not live."
          : "NASA GIBS sample tile request did not succeed; imagery availability is not verified.",
      };
    } catch {
      return {
        provider: "NASA GIBS" as const,
        status: "error" as const,
        mode: "historical" as const,
        sampleDate,
        checkedAt,
        message: "NASA GIBS could not be verified from the API runtime. No provider connection is claimed.",
      };
    }
  }
}

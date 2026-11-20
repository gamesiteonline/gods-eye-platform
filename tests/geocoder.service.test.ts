import { afterEach, describe, expect, it, vi } from "vitest";
import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";
import { GeocoderService } from "../apps/api/src/geocoder.service";

const feature = (id: number) => ({
  type: "Feature",
  geometry: { type: "Point", coordinates: [-73.98 - id / 100, 40.75] },
  properties: { osm_type: "R", osm_id: id, name: `Place ${id}`, city: "New York", type: "city" },
});

describe("GeocoderService", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("normalizes submitted text, caps results, and caches equivalent queries", async () => {
    vi.stubEnv("GEOCODER_PROVIDER", "photon");
    vi.stubEnv("GEOCODER_BASE_URL", "https://photon.test/api/");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ features: Array.from({ length: 7 }, (_, index) => feature(index + 1)) }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const service = new GeocoderService();
    const first = await service.search("  New   York  ");
    const cached = await service.search("new york");
    expect(first.provider).toBe("Photon / OpenStreetMap");
    expect(first.attribution).toBe("© OpenStreetMap contributors");
    expect(first.results).toHaveLength(5);
    expect(first.results[0]).toMatchObject({ label: "Place 1, New York", latitude: 40.75, precision: "city" });
    expect(first.results[0].longitude).toBeCloseTo(-73.99);
    expect(cached).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requested = new URL(fetchMock.mock.calls[0][0] as URL);
    expect(requested.searchParams.get("q")).toBe("New York");
  });

  it("rejects malformed, too short, too long, and punctuation-only queries before fetching", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const service = new GeocoderService();
    for (const query of [undefined, 123, " ", "a", "!!!", `a${"x".repeat(120)}`]) {
      await expect(service.search(query)).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns a generic service-unavailable error when the provider fails", async () => {
    vi.stubEnv("GEOCODER_PROVIDER", "photon");
    vi.stubEnv("GEOCODER_BASE_URL", "https://photon.test/api/");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("private provider detail")));
    const service = new GeocoderService();
    await expect(service.search("San Francisco")).rejects.toMatchObject({
      constructor: ServiceUnavailableException,
      response: { message: "Place search is temporarily unavailable. You can search by coordinates instead." },
    });
  });
});

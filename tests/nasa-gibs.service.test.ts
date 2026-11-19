import { describe, expect, it } from "vitest";
import { buildGibsSampleUrl, getRecentGibsSceneDate } from "../apps/api/src/nasa-gibs.service";

describe("NASA GIBS adapter helpers", () => {
  it("selects a dated archive image from the previous UTC day", () => {
    expect(getRecentGibsSceneDate(new Date("2026-11-19T12:00:00.000Z"))).toBe("2026-11-18");
  });

  it("builds a bounded sample tile URL without duplicating slashes", () => {
    expect(buildGibsSampleUrl("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/", "2026-11-18"))
      .toBe("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/2026-11-18/GoogleMapsCompatible_Level9/0/0/0.jpg");
  });
});

import { describe, expect, it } from "vitest";
import { getMarkerClusterStyle } from "../apps/web/src/lib/marker-clustering";

describe("getMarkerClusterStyle", () => {
  it("uses a readable small cluster style and normalizes invalid counts", () => {
    expect(getMarkerClusterStyle(3)).toEqual({ pixelSize: 30, color: "#52e7f5", label: "3" });
    expect(getMarkerClusterStyle(Number.NaN)).toEqual({ pixelSize: 22, color: "#52e7f5", label: "0" });
  });
  it("increases prominence for medium and critical clusters with a size cap", () => {
    expect(getMarkerClusterStyle(8).color).toBe("#f2b64f");
    expect(getMarkerClusterStyle(25).color).toBe("#ff625f");
    expect(getMarkerClusterStyle(1_000).pixelSize).toBe(44);
  });
});

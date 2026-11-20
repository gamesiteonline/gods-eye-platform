import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface RouteManifest { routes: Array<{ path: string; title: string }> }

const manifest = JSON.parse(readFileSync(new URL("../public/manus-routes.json", import.meta.url), "utf8")) as RouteManifest;

const actualRoutes = ["/", "/login", "/invite/:token", "/locations", "/satellites", "/cameras", "/assets", "/drones", "/analysis", "/assistant", "/incidents", "/events", "/reports", "/admin"];

describe("public route manifest", () => {
  it("lists every page route exactly once", () => {
    const declared = manifest.routes.map((route) => route.path);
    expect(new Set(declared).size).toBe(declared.length);
    expect([...declared].sort()).toEqual([...actualRoutes].sort());
  });

  it("uses non-empty human-readable titles", () => {
    expect(manifest.routes.every((route) => route.title.trim().length > 0)).toBe(true);
  });
});

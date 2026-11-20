import { BadRequestException, Injectable, ServiceUnavailableException } from "@nestjs/common";

export interface GeocodeResult {
  id: string;
  label: string;
  longitude: number;
  latitude: number;
  precision: string;
}

const MAX_RESULTS = 5;
const CACHE_LIMIT = 200;
const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_INTERVAL_MS = 1_000;
const cache = new Map<string, { expiresAt: number; results: GeocodeResult[] }>();
let nextRequestAt = 0;
let requestQueue: Promise<void> = Promise.resolve();

export function normalizeGeocoderQuery(query: unknown): { submitted: string; cacheKey: string } {
  if (typeof query !== "string") throw new BadRequestException("Invalid search query.");
  const submitted = query.trim().replace(/\s+/g, " ");
  if (submitted.length < 2 || submitted.length > 120 || !/[\p{L}\p{N}]/u.test(submitted)) {
    throw new BadRequestException("Invalid search query.");
  }
  return { submitted, cacheKey: submitted.toLocaleLowerCase() };
}

function configuredUrl(): URL {
  if ((process.env.GEOCODER_PROVIDER ?? "photon").toLowerCase() !== "photon") {
    throw new Error("Unsupported geocoder provider");
  }
  const raw = process.env.GEOCODER_BASE_URL ?? "https://photon.komoot.io/api/";
  const url = new URL(raw);
  const localHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash || !(url.protocol === "https:" || (url.protocol === "http:" && localHost))) {
    throw new Error("Invalid geocoder base URL");
  }
  return url;
}

function normalizeFeature(feature: unknown): GeocodeResult | null {
  if (!feature || typeof feature !== "object") return null;
  const item = feature as { geometry?: { coordinates?: unknown }; properties?: Record<string, unknown> };
  const coords = item.geometry?.coordinates;
  const props = item.properties;
  if (!Array.isArray(coords) || coords.length < 2 || typeof coords[0] !== "number" || typeof coords[1] !== "number") return null;
  const [longitude, latitude] = coords;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90 || !props) return null;
  const parts = [props.name, props.street, props.housenumber, props.postcode, props.city, props.state, props.country]
    .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
    .map((part) => part.trim().slice(0, 100));
  const label = [...new Set(parts)].join(", ").slice(0, 300);
  if (!label) return null;
  const rawId = props.osm_type && props.osm_id ? `${String(props.osm_type)}:${String(props.osm_id)}` : props.extent ? `place:${longitude}:${latitude}` : `place:${longitude}:${latitude}:${label}`;
  const precisionValue = props.type ?? props.osm_value ?? props.osm_type;
  const precision = typeof precisionValue === "string" && /^[\w-]{1,40}$/.test(precisionValue) ? precisionValue : "unknown";
  return { id: rawId.slice(0, 100), label, longitude, latitude, precision };
}

async function waitForPublicRequestSlot(): Promise<void> {
  let release!: () => void;
  const previous = requestQueue;
  requestQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    const delay = Math.max(0, nextRequestAt - Date.now());
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    nextRequestAt = Date.now() + REQUEST_INTERVAL_MS;
  } finally {
    release();
  }
}

@Injectable()
export class GeocoderService {
  async search(query: unknown) {
    const { submitted, cacheKey } = normalizeGeocoderQuery(query);
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      cache.delete(cacheKey);
      cache.set(cacheKey, cached);
      return this.response(cached.results);
    }
    if (cached) cache.delete(cacheKey);

    try {
      const url = configuredUrl();
      url.searchParams.set("q", submitted);
      await waitForPublicRequestSlot();
      const response = await fetch(url, { signal: AbortSignal.timeout(5_000), headers: { Accept: "application/geo+json, application/json" } });
      if (!response.ok) throw new Error("Provider response failed");
      const body: unknown = await response.json();
      if (!body || typeof body !== "object" || !Array.isArray((body as { features?: unknown }).features)) throw new Error("Invalid provider response");
      const results = (body as { features: unknown[] }).features.map(normalizeFeature).filter((item): item is GeocodeResult => item !== null).slice(0, MAX_RESULTS);
      cache.set(cacheKey, { results, expiresAt: Date.now() + CACHE_TTL_MS });
      while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
      return this.response(results);
    } catch {
      throw new ServiceUnavailableException({ message: "Place search is temporarily unavailable. You can search by coordinates instead." });
    }
  }

  private response(results: GeocodeResult[]) {
    return { provider: "Photon / OpenStreetMap" as const, attribution: "© OpenStreetMap contributors" as const, results };
  }
}

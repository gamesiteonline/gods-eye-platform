import { describe, expect, it } from "vitest";
import { validate } from "class-validator";
import { CreateSavedLocationDto } from "../apps/api/src/organizations/location.dto";

function makeLocation(overrides: Partial<CreateSavedLocationDto> = {}) {
  return Object.assign(new CreateSavedLocationDto(), {
    name: "Paris, France",
    description: "",
    longitude: 2.3522,
    latitude: 48.8566,
    sourceProvider: "Photon / OpenStreetMap",
    sourceMode: "geocoder",
    attribution: "© OpenStreetMap contributors",
    ...overrides,
  });
}

describe("CreateSavedLocationDto", () => {
  it("accepts a bounded, attributed WGS-84 geocoder point", async () => {
    await expect(validate(makeLocation())).resolves.toHaveLength(0);
  });

  it("rejects out-of-range coordinates and unapproved provider values", async () => {
    const errors = await validate(makeLocation({ longitude: 181, sourceProvider: "untrusted-provider" as never }));
    const invalidProperties = errors.map((error) => error.property);
    expect(invalidProperties).toContain("longitude");
    expect(invalidProperties).toContain("sourceProvider");
  });
});

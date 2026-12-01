import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { forecastPath } from "../src/lib/weather/forecast-path.ts";

describe("forecastPath", () => {
  it("sends the default location (Rīga) to the home page", () => {
    assert.equal(forecastPath("P269", "Rīga"), "/");
  });

  it("uses the readable slug when the name is known", () => {
    assert.equal(forecastPath("P364", "Liepāja"), "/punkts/liepaja");
  });

  it("falls back to the ID when the name is unknown", () => {
    assert.equal(forecastPath("P364"), "/punkts/P364");
  });
});

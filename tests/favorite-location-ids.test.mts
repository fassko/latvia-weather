import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  MAX_FAVORITE_LOCATIONS,
  getEmptyFavoriteLocationIds,
  getFavoriteNeighbors,
  toggleFavoriteId,
  readFavoriteLocationIds,
  resetFavoriteLocationIdsCacheForTests,
} from "../src/lib/weather/favorite-location-ids.ts";

describe("favorite location ids snapshot", () => {
  beforeEach(() => {
    resetFavoriteLocationIdsCacheForTests();
  });

  it("returns a stable empty reference across reads (React #185)", () => {
    const a = readFavoriteLocationIds(() => "[]");
    const b = readFavoriteLocationIds(() => "[]");
    assert.equal(a, b);
    assert.equal(a, getEmptyFavoriteLocationIds());
  });

  it("returns a stable reference for the same non-empty storage string", () => {
    const raw = JSON.stringify(["P269", "P364"]);
    const a = readFavoriteLocationIds(() => raw);
    const b = readFavoriteLocationIds(() => raw);
    assert.equal(a, b);
    assert.deepEqual(a, ["P269", "P364"]);
  });

  it("updates the snapshot when storage content changes", () => {
    const first = readFavoriteLocationIds(() => JSON.stringify(["P269"]));
    const second = readFavoriteLocationIds(() =>
      JSON.stringify(["P269", "P364"]),
    );
    assert.notEqual(first, second);
    assert.deepEqual(second, ["P269", "P364"]);
  });
});

describe("toggleFavoriteId", () => {
  it("appends a new favorite at the end, like the mobile apps", () => {
    assert.deepEqual(toggleFavoriteId(["P269"], "P364"), ["P269", "P364"]);
  });

  it("removes an existing favorite and keeps the rest in order", () => {
    assert.deepEqual(toggleFavoriteId(["P269", "P364", "P75"], "P364"), ["P269", "P75"]);
  });

  it("drops the oldest favorite past the cap", () => {
    assert.deepEqual(toggleFavoriteId(["a", "b"], "c", 2), ["b", "c"]);
    assert.equal(MAX_FAVORITE_LOCATIONS, 10);
  });
});

describe("getFavoriteNeighbors", () => {
  const ids = ["P269", "P364", "P75"];

  it("returns both neighbors in the middle of the list", () => {
    assert.deepEqual(getFavoriteNeighbors(ids, "P364"), {
      index: 1,
      previousId: "P269",
      nextId: "P75",
    });
  });

  it("does not wrap around at the ends", () => {
    assert.equal(getFavoriteNeighbors(ids, "P269").previousId, null);
    assert.equal(getFavoriteNeighbors(ids, "P75").nextId, null);
  });

  it("has no neighbors for a place that is not saved", () => {
    assert.deepEqual(getFavoriteNeighbors(ids, "P1"), {
      index: -1,
      previousId: null,
      nextId: null,
    });
  });
});

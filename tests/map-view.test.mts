import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LATVIA_FIT_MAX_ZOOM,
  LATVIA_FIT_PADDING,
  MOBILE_MAP_MAX_WIDTH,
  isMobileMapWidth,
  pickVisiblePlaceLabels,
  clusterPlaceLabels,
  latviaOverviewForWidth,
} from "../src/lib/weather/map-view.ts";

describe("map overview helpers", () => {
  it("treats widths below the breakpoint as mobile", () => {
    assert.equal(isMobileMapWidth(390), true);
    assert.equal(isMobileMapWidth(MOBILE_MAP_MAX_WIDTH - 1), true);
    assert.equal(isMobileMapWidth(MOBILE_MAP_MAX_WIDTH), false);
    assert.equal(isMobileMapWidth(1024), false);
    assert.equal(isMobileMapWidth(0), false);
  });

  it("fits the full Latvia bounds on mobile widths", () => {
    assert.deepEqual(latviaOverviewForWidth(390), {
      mode: "fitBounds",
      padding: LATVIA_FIT_PADDING,
      maxZoom: LATVIA_FIT_MAX_ZOOM,
    });
  });

  it("fits the full Latvia bounds on wider map panes", () => {
    assert.deepEqual(latviaOverviewForWidth(960), {
      mode: "fitBounds",
      padding: LATVIA_FIT_PADDING,
      maxZoom: LATVIA_FIT_MAX_ZOOM,
    });
  });
});

describe("map place labels", () => {
  const box = (id: string, x: number, y: number, rank?: number | null, pinned = false) => ({
    id,
    x,
    y,
    width: 40,
    height: 20,
    rank,
    pinned,
  });

  it("shows every label that doesn't overlap another", () => {
    const visible = pickVisiblePlaceLabels([box("a", 0, 0, 5), box("b", 100, 0, 5), box("c", 0, 100, 5)]);
    assert.deepEqual([...visible].toSorted(), ["a", "b", "c"]);
  });

  it("keeps the bigger place where labels overlap", () => {
    const visible = pickVisiblePlaceLabels([box("village", 0, 0, 5), box("city", 10, 5, 1)]);
    assert.deepEqual([...visible], ["city"]);
  });

  it("treats an unknown rank as 4", () => {
    assert.deepEqual([...pickVisiblePlaceLabels([box("unknown", 0, 0, null), box("town", 5, 0, 3)])], ["town"]);
    assert.deepEqual([...pickVisiblePlaceLabels([box("unknown", 0, 0, null), box("village", 5, 0, 5)])], ["unknown"]);
  });

  it("always shows pinned labels first", () => {
    const visible = pickVisiblePlaceLabels([box("riga", 0, 0, 0), box("selected", 5, 0, 5, true)]);
    assert.deepEqual([...visible], ["selected"]);
  });

  it("keeps a gap between neighbours", () => {
    assert.equal(pickVisiblePlaceLabels([box("a", 0, 0, 1), box("b", 41, 0, 2)]).size, 1);
    assert.equal(pickVisiblePlaceLabels([box("a", 0, 0, 1), box("b", 43, 0, 2)]).size, 2);
  });

  it("adds hidden places to the nearest shown label's cluster", () => {
    const clusters = clusterPlaceLabels(
      [box("riga", 0, 0, 0), box("jurmala", 30, 0, 2), box("cesis", 300, 0, 2), box("valmiera", 320, 10, 3)],
      28,
    );
    assert.deepEqual(Object.fromEntries(clusters), { riga: ["jurmala"], cesis: ["valmiera"] });
  });

  it("clusters with a wider gap than plain label collision", () => {
    const boxes = [box("a", 0, 0, 1), box("b", 60, 0, 2)];
    assert.equal(pickVisiblePlaceLabels(boxes).size, 2);
    assert.deepEqual(Object.fromEntries(clusterPlaceLabels(boxes, 28)), { a: ["b"] });
  });
});

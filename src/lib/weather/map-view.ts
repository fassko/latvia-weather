/** Geographic center used for the default Latvia overview. */
export const LATVIA_CENTER: [number, number] = [56.88, 24.6];

/** Bounding box that covers Latvia with a small margin. */
export const LATVIA_BOUNDS: [[number, number], [number, number]] = [
  [55.6, 20.7],
  [58.15, 28.4],
];

/** Match Tailwind `sm`; used for map chrome layout breakpoints. */
export const MOBILE_MAP_MAX_WIDTH = 640;

/**
 * Initial MapContainer zoom before FitLatvia runs. Kept low enough that the
 * first paint does not crop Latvia on typical phone widths.
 */
export const MOBILE_DEFAULT_ZOOM = 6;

export const LATVIA_FIT_PADDING: [number, number] = [28, 28];
export const LATVIA_FIT_MAX_ZOOM = 8;

export type LatviaOverview = {
  mode: "fitBounds";
  padding: [number, number];
  maxZoom: number;
};

export function isMobileMapWidth(width: number): boolean {
  return width > 0 && width < MOBILE_MAP_MAX_WIDTH;
}

/** Default Latvia camera: fit the full country into the current map pane. */
export function latviaOverviewForWidth(_mapWidth: number): LatviaOverview {
  return {
    mode: "fitBounds",
    padding: LATVIA_FIT_PADDING,
    maxZoom: LATVIA_FIT_MAX_ZOOM,
  };
}

/** LVĢMC's rank for places it doesn't rank, such as the data.gov.lv fallback. */
export const DEFAULT_PLACE_RANK = 4;

/** A place label's box in map pixels at the current zoom, centred on the place. */
export interface PlaceLabelBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** LVĢMC place rank: 0 is Rīga, 5 a village. Lower ranks win where labels overlap. */
  rank: number | null | undefined;
  /** Always shown, and placed first (the selected place, an open pop-up). */
  pinned?: boolean;
}

/** Space kept between neighbouring labels, in pixels. */
export const PLACE_LABEL_GAP_PX = 2;

/** Space kept between clustered labels, in pixels: wide enough that the overview map doesn't fill with chips. */
export const PLACE_CLUSTER_GAP_PX = 28;

const GRID_CELL_PX = 64;

/**
 * Which labels to show: as many as fit without overlapping, the way MapKit hides colliding annotations. Pinned
 * labels go first, then bigger places (lower rank), then list order; a label that would overlap one already
 * placed is hidden until the map zooms in far enough to give it room.
 */
export function pickVisiblePlaceLabels(
  boxes: readonly PlaceLabelBox[],
  gap = PLACE_LABEL_GAP_PX,
): Set<string> {
  const order = boxes
    .map((box, index) => ({ box, index }))
    .toSorted(
      (a, b) =>
        Number(Boolean(b.box.pinned)) - Number(Boolean(a.box.pinned)) ||
        (a.box.rank ?? DEFAULT_PLACE_RANK) - (b.box.rank ?? DEFAULT_PLACE_RANK) ||
        a.index - b.index,
    );
  const visible = new Set<string>();
  // Placed boxes bucketed by grid cell, so each check looks only at nearby labels.
  const grid = new Map<string, Array<{ left: number; top: number; right: number; bottom: number }>>();

  for (const { box } of order) {
    const rect = {
      left: box.x - box.width / 2 - gap / 2,
      top: box.y - box.height / 2 - gap / 2,
      right: box.x + box.width / 2 + gap / 2,
      bottom: box.y + box.height / 2 + gap / 2,
    };
    const minCol = Math.floor(rect.left / GRID_CELL_PX);
    const maxCol = Math.floor(rect.right / GRID_CELL_PX);
    const minRow = Math.floor(rect.top / GRID_CELL_PX);
    const maxRow = Math.floor(rect.bottom / GRID_CELL_PX);

    let overlaps = false;
    if (!box.pinned) {
      search: for (let col = minCol; col <= maxCol; col += 1) {
        for (let row = minRow; row <= maxRow; row += 1) {
          for (const other of grid.get(`${col}:${row}`) ?? []) {
            if (
              rect.left < other.right &&
              rect.right > other.left &&
              rect.top < other.bottom &&
              rect.bottom > other.top
            ) {
              overlaps = true;
              break search;
            }
          }
        }
      }
    }
    if (overlaps) continue;

    visible.add(box.id);
    for (let col = minCol; col <= maxCol; col += 1) {
      for (let row = minRow; row <= maxRow; row += 1) {
        const key = `${col}:${row}`;
        const cell = grid.get(key);
        if (cell) cell.push(rect);
        else grid.set(key, [rect]);
      }
    }
  }

  return visible;
}

/**
 * Group places into clusters: the labels {@link pickVisiblePlaceLabels} shows with `gap` stand for their
 * clusters, and every hidden place joins the cluster of the nearest shown label. Returns the hidden places'
 * ids for each shown label (empty when it stands alone).
 */
export function clusterPlaceLabels(
  boxes: readonly PlaceLabelBox[],
  gap = PLACE_CLUSTER_GAP_PX,
): Map<string, string[]> {
  const visible = pickVisiblePlaceLabels(boxes, gap);
  const leaders = boxes.filter((box) => visible.has(box.id));
  const clusters = new Map<string, string[]>(leaders.map((box) => [box.id, []]));

  for (const box of boxes) {
    if (visible.has(box.id)) continue;

    let nearest: PlaceLabelBox | null = null;
    let nearestDistance = Infinity;
    for (const leader of leaders) {
      const distance = (leader.x - box.x) ** 2 + (leader.y - box.y) ** 2;
      if (distance < nearestDistance) {
        nearest = leader;
        nearestDistance = distance;
      }
    }
    if (nearest) clusters.get(nearest.id)?.push(box.id);
  }

  return clusters;
}

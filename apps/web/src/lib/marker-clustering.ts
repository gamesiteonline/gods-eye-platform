export interface MarkerClusterStyle {
  pixelSize: number;
  color: string;
  label: string;
}

/** Returns a deterministic, accessible visual treatment for a Cesium marker cluster. */
export function getMarkerClusterStyle(count: number): MarkerClusterStyle {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return {
    pixelSize: Math.min(44, 22 + Math.ceil(Math.log2(Math.max(1, safeCount))) * 4),
    color: safeCount >= 25 ? "#ff625f" : safeCount >= 8 ? "#f2b64f" : "#52e7f5",
    label: String(safeCount),
  };
}

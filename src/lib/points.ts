export type PointSettings = {
  enabled: boolean;
  /** Taka value of one point, chosen by the admin. 0.75 means 1 point = ৳0.75. */
  pointValueTk: number;
  /** When a product has no explicit points, derive them from price using this many Taka per point. */
  takaPerPoint: number;
  /** Minimum points a customer must hold before redeeming. */
  minRedeem: number;
};

export const DEFAULT_POINT_SETTINGS: PointSettings = {
  enabled: true,
  pointValueTk: 0.75,
  takaPerPoint: 1000,
  minRedeem: 100,
};

const clampNumber = (value: unknown, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
};

export function mergePointSettings(input: unknown): PointSettings {
  const raw = (input ?? {}) as Partial<PointSettings>;
  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : DEFAULT_POINT_SETTINGS.enabled,
    pointValueTk: clampNumber(raw.pointValueTk, DEFAULT_POINT_SETTINGS.pointValueTk, 0.01, 100),
    takaPerPoint: clampNumber(raw.takaPerPoint, DEFAULT_POINT_SETTINGS.takaPerPoint, 1, 100000),
    minRedeem: Math.round(clampNumber(raw.minRedeem, DEFAULT_POINT_SETTINGS.minRedeem, 0, 1_000_000)),
  };
}

/** Points a customer earns on one unit of a product. */
export function pointsForUnit(explicitPoints: number | undefined, price: number, settings: PointSettings) {
  if (!settings.enabled) return 0;
  if (typeof explicitPoints === "number" && explicitPoints >= 0) return Math.round(explicitPoints);
  return Math.max(0, Math.round(price / Math.max(settings.takaPerPoint, 1)));
}

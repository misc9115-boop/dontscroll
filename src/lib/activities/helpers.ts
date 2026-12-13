import type { Activity, CostLevel, EnergyLevel, InterestId } from "../types";

export type Extras = Pick<Activity, "gear" | "outdoor" | "light" | "avoidLateNight" | "winter"> & {
  /** Other interests this activity also counts toward. */
  also?: InterestId[];
};

/**
 * [id, name, minMinutes, maxMinutes, cost, energy, places, howTo, extras?]
 * places: any of h (home), o (out), w (work), e.g. "ho".
 * cost: 0 free, 1 up to $10, 2 up to $20, 3 up to $50.
 * energy: 1 low, 2 medium, 3 high.
 */
export type Row = [string, string, number, number, CostLevel, EnergyLevel, string, string, Extras?];

/** Rows keyed by their main interest. */
export type Rows = Record<InterestId, Row[]>;

export const OUT: Extras = { outdoor: true };
export const OUT_DAY: Extras = { outdoor: true, light: "day" };
export const DAY: Extras = { light: "day" };
export const NOT_LATE: Extras = { avoidLateNight: true };
/** Outdoors in snow season: needs cold weather, and snowfall is fine. */
export const WINTER: Extras = { outdoor: true, winter: true };
export const with_ = (...parts: Extras[]): Extras => Object.assign({}, ...parts);

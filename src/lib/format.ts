import type { Activity } from "./types";

/** "5 min", "20–30 min", "30 min–1 hr", "1–3 hr" */
export function timeRange(a: Pick<Activity, "minMinutes" | "maxMinutes">) {
  const { minMinutes: lo, maxMinutes: hi } = a;
  const hrs = (m: number) => `${+(m / 60).toFixed(1)}`;
  if (lo === hi) return lo >= 60 ? `${hrs(lo)} hr` : `${lo} min`;
  if (hi < 60) return `${lo}–${hi} min`;
  if (lo >= 60) return `${hrs(lo)}–${hrs(hi)} hr`;
  return `${lo} min–${hrs(hi)} hr`;
}

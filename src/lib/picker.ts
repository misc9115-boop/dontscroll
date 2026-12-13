import { CATEGORY_BY_ID } from "./catalog";
import type {
  Activity,
  CategoryId,
  CheckIn,
  Completion,
  Conditions,
  EnergyLevel,
  Profile,
  SkipReason,
  SuggestionEvent,
  TimeOfDay,
  TimeOption,
  Weather,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Activities skipped this session plus per-category nudges from "not feeling it". */
export interface SessionState {
  excluded: string[];
  categoryPenalty: Partial<Record<CategoryId, number>>;
}

export const emptySession = (): SessionState => ({ excluded: [], categoryPenalty: {} });

export interface PickInput {
  activities: Activity[];
  profile: Profile;
  checkIn: CheckIn;
  conditions: Conditions;
  completions: Completion[];
  events: SuggestionEvent[];
  session: SessionState;
  random?: () => number;
}

export interface Pick {
  activity: Activity;
  score: number;
  reason: string;
}

// ---------- time & weather helpers ----------

export function timeOfDay(now: Date): TimeOfDay {
  const h = now.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export function isLateNight(now: Date): boolean {
  const h = now.getHours();
  return h >= 22 || h < 7;
}

export function isDark(conditions: Conditions): boolean {
  if (conditions.weather) return !conditions.weather.isDay;
  const h = conditions.now.getHours();
  return h < 7 || h >= 19;
}

/** WMO weather codes: 51+ is drizzle, rain, snow, or storms. */
export function isBadWeather(w: Weather): boolean {
  return w.code >= 51 || w.temperatureC < -5 || w.temperatureC > 35;
}

export function availableMinutes(minutes: TimeOption): number {
  return minutes === 60 ? 180 : minutes;
}

// ---------- filtering ----------

export function fits(activity: Activity, input: Omit<PickInput, "activities">): boolean {
  const { profile, checkIn, conditions, session } = input;

  if (!profile.categories.some((c) => c.id === activity.category)) return false;
  if (profile.blocked.includes(activity.id)) return false;
  if (session.excluded.includes(activity.id)) return false;

  if (activity.minMinutes > availableMinutes(checkIn.minutes)) return false;
  if (activity.cost > checkIn.budget) return false;
  if (activity.energy > checkIn.energy) return false;
  if (!activity.places.includes(checkIn.place)) return false;
  if (activity.gear && !activity.gear.every((g) => profile.gear.includes(g))) return false;

  if (activity.outdoor && conditions.weather && isBadWeather(conditions.weather)) return false;
  const dark = isDark(conditions);
  if (activity.light === "day" && dark) return false;
  if (activity.light === "dark" && !dark) return false;
  if (activity.avoidLateNight && isLateNight(conditions.now)) return false;

  return true;
}

// ---------- scoring ----------

interface Stats {
  daysSinceCategory: Partial<Record<CategoryId, number>>;
  weekCount: Partial<Record<CategoryId, number>>;
  weekAverage: number;
  lastDoneActivity: Record<string, number>;
  recentSkips: Record<string, number>;
}

function buildStats(input: PickInput): Stats {
  const now = input.conditions.now.getTime();
  const daysSinceCategory: Stats["daysSinceCategory"] = {};
  const weekCount: Stats["weekCount"] = {};
  const lastDoneActivity: Record<string, number> = {};

  for (const c of input.completions) {
    const t = new Date(c.completedAt).getTime();
    const days = (now - t) / DAY_MS;
    const prev = daysSinceCategory[c.category];
    if (prev === undefined || days < prev) daysSinceCategory[c.category] = days;
    if (days <= 7) weekCount[c.category] = (weekCount[c.category] ?? 0) + 1;
    if (!(c.activityId in lastDoneActivity) || t > lastDoneActivity[c.activityId]) {
      lastDoneActivity[c.activityId] = t;
    }
  }

  const selected = input.profile.categories.map((c) => c.id);
  const weekAverage =
    selected.reduce((sum, id) => sum + (weekCount[id] ?? 0), 0) / Math.max(selected.length, 1);

  const recentSkips: Record<string, number> = {};
  for (const e of input.events) {
    if (e.outcome !== "skipped" || e.skipReason === "never") continue;
    if (now - new Date(e.createdAt).getTime() > 7 * DAY_MS) continue;
    recentSkips[e.activityId] = (recentSkips[e.activityId] ?? 0) + 1;
  }

  return { daysSinceCategory, weekCount, weekAverage, lastDoneActivity, recentSkips };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function score(activity: Activity, input: PickInput, stats: Stats, rand: () => number): Pick {
  const now = input.conditions.now.getTime();
  const cat = activity.category;
  const catName = CATEGORY_BY_ID[cat].name;
  const kind = input.profile.categories.find((c) => c.id === cat)?.kind;
  const days = stats.daysSinceCategory[cat];
  const available = availableMinutes(input.checkIn.minutes);

  let s = 0;
  // Neglect: the longer since this category, the stronger the pull (caps at 2 weeks).
  s += (Math.min(days ?? 14, 14) / 14) * 3;
  // Goals outrank hobbies.
  if (kind === "goal") s += 2;
  // Balance across the week.
  s += clamp((stats.weekAverage - (stats.weekCount[cat] ?? 0)) * 0.5, -1.5, 1.5);
  // Use the time you have well.
  s += 0.75 * Math.min(1, activity.maxMinutes / available);
  // Match your energy.
  if (activity.energy === input.checkIn.energy) s += 0.3;
  // Novelty vs. repetition.
  const last = stats.lastDoneActivity[activity.id];
  if (last === undefined) s += 0.5;
  else if (now - last < 2 * DAY_MS) s -= 2;
  // Recently skipped.
  s -= Math.min((stats.recentSkips[activity.id] ?? 0) * 1.5, 4);
  // "Not feeling it" this session.
  s -= input.session.categoryPenalty[cat] ?? 0;
  // A little randomness so it doesn't feel robotic.
  s += rand() * 1.5;

  let reason: string;
  if (days === undefined) reason = `Your first ${catName} session`;
  else if (days >= 3) reason = `${Math.floor(days)} days since your last ${catName} session`;
  else if (kind === "goal") reason = `Keeps your ${catName} goal moving`;
  else if (last === undefined) reason = "Something you haven't tried yet";
  else reason = `Fits your ${input.checkIn.minutes === 60 ? "hour" : `${input.checkIn.minutes} minutes`}`;

  return { activity, score: s, reason };
}

export function rankActivities(input: PickInput): Pick[] {
  const rand = input.random ?? Math.random;
  const stats = buildStats(input);
  return input.activities
    .filter((a) => fits(a, input))
    .map((a) => score(a, input, stats, rand))
    .sort((a, b) => b.score - a.score);
}

export function pickActivity(input: PickInput): Pick | null {
  return rankActivities(input)[0] ?? null;
}

// ---------- reacting to skips ----------

const TIME_STEPS: TimeOption[] = [5, 15, 30, 60];

export interface SkipResult {
  checkIn: CheckIn;
  session: SessionState;
  block: boolean;
  /** Short note shown to the user about what changed. */
  note: string | null;
}

export function applySkip(
  checkIn: CheckIn,
  session: SessionState,
  activity: Activity,
  reason: SkipReason,
): SkipResult {
  const next: CheckIn = { ...checkIn };
  const nextSession: SessionState = {
    excluded: [...session.excluded, activity.id],
    categoryPenalty: { ...session.categoryPenalty },
  };
  let note: string | null = null;

  switch (reason) {
    case "too-tired": {
      const lowered = Math.max(1, Math.min(checkIn.energy, activity.energy) - 1) as EnergyLevel;
      if (lowered < checkIn.energy) {
        next.energy = lowered;
        note = "Energy lowered";
      }
      break;
    }
    case "no-time": {
      const idx = TIME_STEPS.indexOf(checkIn.minutes);
      // Drop below the skipped activity's minimum.
      let i = idx;
      while (i > 0 && availableMinutes(TIME_STEPS[i]) >= activity.minMinutes) i--;
      if (i < idx) {
        next.minutes = TIME_STEPS[i];
        note = "Time shortened";
      }
      break;
    }
    case "too-expensive": {
      if (activity.cost > 0) {
        next.budget = (activity.cost - 1) as CheckIn["budget"];
        note = "Budget lowered";
      }
      break;
    }
    case "not-feeling-it": {
      const cat = activity.category;
      nextSession.categoryPenalty[cat] = (nextSession.categoryPenalty[cat] ?? 0) + 3;
      break;
    }
    case "cant-here":
    case "never":
      break;
  }

  return { checkIn: next, session: nextSession, block: reason === "never", note };
}

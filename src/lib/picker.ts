import { INTEREST_BY_ID } from "./catalog";
import type {
  Activity,
  CategoryId,
  CheckIn,
  Completion,
  Conditions,
  EnergyLevel,
  GearId,
  InterestChoice,
  InterestId,
  Profile,
  SkipReason,
  SuggestionEvent,
  TimeOfDay,
  TimeOption,
  Weather,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Activities skipped this session plus per-interest nudges from "not feeling it". */
export interface SessionState {
  excluded: string[];
  interestPenalty: Record<InterestId, number>;
  /** Suggestions already shown (not skipped), so re-picking moves on. */
  shown?: string[];
}

export const emptySession = (): SessionState => ({ excluded: [], interestPenalty: {}, shown: [] });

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

/** Snowfall without rain or storms (WMO 71–77 snow, 85–86 snow showers). */
const isSnowing = (w: Weather) => (w.code >= 71 && w.code <= 77) || w.code === 85 || w.code === 86;

/**
 * Cold enough for snow activities. With weather: near or below freezing.
 * Without it, fall back to northern-hemisphere winter months.
 */
export function isWinter(conditions: Conditions): boolean {
  if (conditions.weather) return conditions.weather.temperatureC <= 3;
  const m = conditions.now.getMonth();
  return m >= 10 || m <= 2;
}

export function availableMinutes(minutes: TimeOption): number {
  return minutes === 60 ? 180 : minutes;
}

// ---------- filtering ----------

/** Gear the user owns and has with them right now. */
export function gearAtHand(profile: Profile, checkIn: CheckIn): GearId[] {
  const away = checkIn.away ?? [];
  return profile.gear.filter((g) => !away.includes(g));
}

export function fits(activity: Activity, input: Omit<PickInput, "activities">): boolean {
  const { profile, checkIn, conditions, session } = input;

  if (!activity.interests.some((i) => profile.interests.some((p) => p.id === i))) return false;
  if (profile.blocked.includes(activity.id)) return false;
  if (session.excluded.includes(activity.id)) return false;

  if (activity.minMinutes > availableMinutes(checkIn.minutes)) return false;
  if (activity.cost > checkIn.budget) return false;
  if (activity.energy > checkIn.energy) return false;
  if (!activity.places.includes(checkIn.place)) return false;
  if (activity.gear) {
    const have = gearAtHand(profile, checkIn);
    if (!activity.gear.every((g) => have.includes(g))) return false;
  }

  if (activity.winter && !isWinter(conditions)) return false;
  if (activity.outdoor && conditions.weather && isBadWeather(conditions.weather)) {
    const snowDay = activity.winter && isSnowing(conditions.weather) && conditions.weather.temperatureC >= -15;
    if (!snowDay) return false;
  }
  const dark = isDark(conditions);
  if (activity.light === "day" && dark) return false;
  if (activity.light === "dark" && !dark) return false;
  if (activity.avoidLateNight && isLateNight(conditions.now)) return false;

  return true;
}

// ---------- scoring ----------
//
// Picking happens in three steps so that no single area takes over just
// because it has more activities:
//   1. choose a category (Fitness, Reading, Games…),
//   2. choose one of your interests inside it,
//   3. choose the best activity for that interest right now.
// Steps 1 and 2 are weighted random draws: neglected areas and goals are more
// likely, and anything shown recently is less likely.

interface Stats {
  /** Days since the last completion that counted toward each interest. */
  daysSince: Record<InterestId, number>;
  weekCount: Record<InterestId, number>;
  weekAverage: number;
  lastDoneActivity: Record<string, number>;
  recentSkips: Record<string, number>;
  /** Activities shown, skipped or started in the last day. */
  recentlyShown: Set<string>;
}

function buildStats(input: PickInput): Stats {
  const now = input.conditions.now.getTime();
  const byId = new Map(input.activities.map((a) => [a.id, a]));
  const daysSince: Stats["daysSince"] = {};
  const weekCount: Stats["weekCount"] = {};
  const lastDoneActivity: Record<string, number> = {};

  for (const c of input.completions) {
    const t = new Date(c.completedAt).getTime();
    const days = (now - t) / DAY_MS;
    for (const i of byId.get(c.activityId)?.interests ?? []) {
      if (daysSince[i] === undefined || days < daysSince[i]) daysSince[i] = days;
      if (days <= 7) weekCount[i] = (weekCount[i] ?? 0) + 1;
    }
    if (!(c.activityId in lastDoneActivity) || t > lastDoneActivity[c.activityId]) {
      lastDoneActivity[c.activityId] = t;
    }
  }

  const selected = input.profile.interests.map((i) => i.id);
  const weekAverage =
    selected.reduce((sum, id) => sum + (weekCount[id] ?? 0), 0) / Math.max(selected.length, 1);

  const recentSkips: Record<string, number> = {};
  const recentlyShown = new Set<string>([...input.session.excluded, ...(input.session.shown ?? [])]);
  for (const e of input.events) {
    const age = now - new Date(e.createdAt).getTime();
    if (age <= DAY_MS) recentlyShown.add(e.activityId);
    if (e.outcome !== "skipped" || e.skipReason === "never") continue;
    if (age > 7 * DAY_MS) continue;
    recentSkips[e.activityId] = (recentSkips[e.activityId] ?? 0) + 1;
  }

  return { daysSince, weekCount, weekAverage, lastDoneActivity, recentSkips, recentlyShown };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Draw one item with probability proportional to its weight. */
function weightedPick<T>(items: { item: T; weight: number }[], r: number): T {
  const sorted = [...items].sort((a, b) => b.weight - a.weight);
  const total = sorted.reduce((sum, x) => sum + x.weight, 0);
  let acc = 0;
  for (const x of sorted) {
    acc += x.weight / total;
    if (r < acc) return x.item;
  }
  return sorted[sorted.length - 1].item;
}

interface Ctx {
  input: PickInput;
  stats: Stats;
  chosen: Map<InterestId, InterestChoice["kind"]>;
  byInterest: Map<InterestId, Activity[]>;
}

/** Each fitting activity is listed under every chosen interest it counts toward. */
function groupByInterest(candidates: Activity[], chosen: Ctx["chosen"]) {
  const byInterest = new Map<InterestId, Activity[]>();
  for (const a of candidates) {
    for (const i of a.interests) {
      if (!chosen.has(i)) continue;
      byInterest.set(i, [...(byInterest.get(i) ?? []), a]);
    }
  }
  return byInterest;
}

const neglect = (days: number | undefined, max: number) => (Math.min(days ?? 14, 14) / 14) * max;

/** How many of these activities were shown recently, as a penalty. */
function shownPenalty(activities: Activity[], stats: Stats, each: number, cap: number) {
  const n = activities.filter((a) => stats.recentlyShown.has(a.id)).length;
  // If everything here was just shown, it would only repeat: push it well down.
  const exhausted = n > 0 && n === activities.length ? 3 : 0;
  return Math.min(n * each, cap) + exhausted;
}

/** How far below your energy an activity sits, as a penalty (0 when it matches). */
const energyGap = (activity: Activity, input: PickInput) =>
  0.8 * Math.max(0, input.checkIn.energy - activity.energy);

/** The best energy match among these activities. */
const bestEnergyGap = (activities: Activity[], input: PickInput) =>
  Math.min(...activities.map((a) => energyGap(a, input)));

function categoryWeight(category: CategoryId, ctx: Ctx): number {
  const { stats, chosen, byInterest, input } = ctx;
  const interests = [...byInterest.keys()].filter((i) => INTEREST_BY_ID[i].category === category);
  const acts = [...new Set(interests.flatMap((i) => byInterest.get(i)!))];
  const days = Math.min(...interests.map((i) => stats.daysSince[i] ?? Infinity));

  let s = neglect(Number.isFinite(days) ? days : undefined, 2);
  if (interests.some((i) => chosen.get(i) === "goal")) s += 1.5;
  s -= shownPenalty(acts, stats, 0.8, 3);
  s -= 0.75 * bestEnergyGap(acts, input);
  s -= 0.5 * Math.max(0, ...interests.map((i) => input.session.interestPenalty[i] ?? 0));
  // More chosen interests here = a bit more likely, but not proportionally.
  return Math.exp(0.8 * s) * (1 + 0.25 * (interests.length - 1));
}

function interestWeight(interest: InterestId, ctx: Ctx): number {
  const { stats, chosen, byInterest, input } = ctx;
  let s = neglect(stats.daysSince[interest], 3);
  if (chosen.get(interest) === "goal") s += 2;
  s += clamp((stats.weekAverage - (stats.weekCount[interest] ?? 0)) * 0.5, -1.5, 1.5);
  s -= shownPenalty(byInterest.get(interest)!, stats, 0.8, 3);
  s -= bestEnergyGap(byInterest.get(interest)!, input);
  s -= input.session.interestPenalty[interest] ?? 0;
  return Math.exp(0.8 * s);
}

function activityScore(activity: Activity, ctx: Ctx): number {
  const { input, stats } = ctx;
  const now = input.conditions.now.getTime();
  // An hour+ counts as an hour here: anything that can fill 60 minutes is a full fit.
  const target = input.checkIn.minutes;
  let s = 0;
  // Use the time you have well.
  s += 2 * Math.min(1, activity.maxMinutes / target);
  // Match your energy: the closer to how you feel, the better.
  s -= energyGap(activity, input);
  // Novelty vs. repetition.
  const last = stats.lastDoneActivity[activity.id];
  if (last === undefined) s += 0.5;
  else if (now - last < 2 * DAY_MS) s -= 2;
  // With a budget, lean toward using it.
  if (input.checkIn.budget > 0) s += 0.75 * (activity.cost / input.checkIn.budget);
  // Recently skipped or shown.
  s -= Math.min((stats.recentSkips[activity.id] ?? 0) * 1.5, 4);
  if (stats.recentlyShown.has(activity.id)) s -= 1.5;
  return s;
}

function reasonFor(activity: Activity, interest: InterestId, ctx: Ctx): string {
  const { input, stats, chosen } = ctx;
  const days = stats.daysSince[interest];
  const name = INTEREST_BY_ID[interest].name;
  if (days === undefined) return `Nothing logged for ${name} yet.`;
  if (days >= 3) return `Last ${name} activity: ${Math.floor(days)} days ago.`;
  if (chosen.get(interest) === "goal") return `${name} is one of your goals.`;
  if (stats.lastDoneActivity[activity.id] === undefined) return "Something you haven't tried yet.";
  return `Fits your ${input.checkIn.minutes === 60 ? "hour" : `${input.checkIn.minutes} minutes`}.`;
}

/**
 * The shortest an activity should be able to run for each time choice. With
 * an hour free, a 10-minute activity is a waste of it. Tried from strictest to
 * loosest so we only fall back to shorter things when nothing longer fits.
 */
const LENGTH_TIERS: Record<TimeOption, number[]> = {
  5: [0],
  15: [10, 0],
  30: [20, 0],
  60: [45, 30, 0],
};

/**
 * Narrow candidates by the first rule in `tiers` that still leaves some
 * variety: activities from at least 3 of your interests (or all of them if
 * fewer fit) that you haven't just been shown. The last tier should accept
 * everything.
 */
type Tier = { keep: (a: Activity) => boolean; variety: number };

function narrow(
  candidates: Activity[],
  chosen: Set<InterestId>,
  tiers: Tier[],
  fresh: (a: Activity) => boolean = () => true,
): Activity[] {
  const interestsOf = (acts: Activity[]) => new Set(acts.flatMap((a) => a.interests.filter((i) => chosen.has(i))));
  const pool = candidates.some(fresh) ? candidates.filter(fresh) : candidates;
  const available = interestsOf(pool).size;
  for (const { keep, variety } of tiers) {
    const kept = candidates.filter(keep);
    const keptFresh = kept.filter(fresh);
    if (keptFresh.length > 0 && interestsOf(keptFresh).size >= Math.min(variety, available)) return kept;
  }
  return candidates;
}

const lengthTiers = (minutes: TimeOption) =>
  LENGTH_TIERS[minutes].map((min) => (a: Activity) => a.maxMinutes >= min);

/** Every rule but the loosest one, so a stricter extra rule doesn't win with the shortest things. */
const butLoosest = <T>(rules: T[]) => (rules.length > 1 ? rules.slice(0, -1) : rules);

/**
 * Time, budget and energy together.
 *
 * Time and budget: long enough for the time you have, as long as that leaves
 * some variety. Setting a budget means you want to spend it, so paid things
 * that fit your time come first, then shorter paid things (but not the very
 * shortest when you have a while), and free things only when nothing paid fits.
 *
 * Energy: with high energy, active things come first (as long as at least two
 * of your interests have some), then moderate ones, and calm ones only when
 * nothing livelier fits, even ahead of the budget. Medium energy prefers
 * moderate things within each time/budget step. Low energy is already handled
 * by `fits`.
 */
export function preferFit(
  candidates: Activity[],
  minutes: TimeOption,
  budget: CheckIn["budget"],
  chosen: Set<InterestId>,
  fresh?: (a: Activity) => boolean,
  energy: EnergyLevel = 1,
): Activity[] {
  const lengths = lengthTiers(minutes);
  const paid: ((a: Activity) => boolean)[] = [];
  // $50+: things in the $10–50 range first.
  if (budget === 3) paid.push((a) => a.cost >= 2);
  if (budget > 0) paid.push((a) => a.cost >= 1);
  const paidTiers = paid.flatMap((p) => butLoosest(lengths).map((l) => (a: Activity) => p(a) && l(a)));
  const base = [...paidTiers, ...lengths];

  const plain = (keep: (a: Activity) => boolean): Tier => ({ keep, variety: 3 });
  const both = (e: (a: Activity) => boolean, t: (a: Activity) => boolean, variety: number): Tier => ({
    keep: (a) => e(a) && t(a),
    variety,
  });
  let tiers: Tier[];
  if (energy === 3) {
    // High energy outranks the budget: anything active before anything calm.
    tiers = butLoosest(base).flatMap((t) => [both((a) => a.energy >= 3, t, 2), both((a) => a.energy >= 2, t, 3)]);
    tiers.push(...base.map(plain));
  } else if (energy === 2) {
    // Medium is the everyday setting, so the budget comes first and energy picks within it.
    tiers = butLoosest(base).flatMap((t) => [both((a) => a.energy >= 2, t, 3), plain(t)]);
    tiers.push(plain(base[base.length - 1]));
  } else {
    tiers = base.map(plain);
  }
  return narrow(candidates, chosen, tiers, fresh);
}

function context(input: PickInput): Ctx {
  const chosen = new Map(input.profile.interests.map((i) => [i.id, i.kind]));
  const stats = buildStats(input);
  const fitting = input.activities.filter((a) => fits(a, input));
  const fresh = (a: Activity) => !stats.recentlyShown.has(a.id);
  const ids = new Set(chosen.keys());
  const candidates = preferFit(fitting, input.checkIn.minutes, input.checkIn.budget, ids, fresh, input.checkIn.energy);
  return { input, stats, chosen, byInterest: groupByInterest(candidates, chosen) };
}

/** Every activity that fits right now, best first. Mostly useful for checks and tests. */
export function rankActivities(input: PickInput): Pick[] {
  const ctx = context(input);
  const seen = new Map<string, Pick>();
  for (const [interest, acts] of ctx.byInterest) {
    const w = Math.log(interestWeight(interest, ctx) * categoryWeight(INTEREST_BY_ID[interest].category, ctx));
    for (const a of acts) {
      const score = w + activityScore(a, ctx);
      const prev = seen.get(a.id);
      if (!prev || score > prev.score) seen.set(a.id, { activity: a, score, reason: reasonFor(a, interest, ctx) });
    }
  }
  return [...seen.values()].sort((a, b) => b.score - a.score);
}

export function pickActivity(input: PickInput): Pick | null {
  const rand = input.random ?? Math.random;
  const ctx = context(input);
  if (ctx.byInterest.size === 0) return null;

  const categories = [...new Set([...ctx.byInterest.keys()].map((i) => INTEREST_BY_ID[i].category))];
  const category = weightedPick(
    categories.map((c) => ({ item: c, weight: categoryWeight(c, ctx) })),
    rand(),
  );
  const interests = [...ctx.byInterest.keys()].filter((i) => INTEREST_BY_ID[i].category === category);
  const interest = weightedPick(
    interests.map((i) => ({ item: i, weight: interestWeight(i, ctx) })),
    rand(),
  );
  // Better fits are more likely, but anything that fits can come up.
  const scored = ctx.byInterest.get(interest)!.map((a) => ({ a, s: activityScore(a, ctx) }));
  const best = weightedPick(
    scored.map((x) => ({ item: x, weight: Math.exp(1.2 * x.s) })),
    rand(),
  );
  return { activity: best.a, score: best.s, reason: reasonFor(best.a, interest, ctx) };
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
    interestPenalty: { ...session.interestPenalty },
    shown: session.shown ?? [],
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
      for (const i of activity.interests) {
        nextSession.interestPenalty[i] = (nextSession.interestPenalty[i] ?? 0) + 3;
      }
      break;
    }
    case "cant-here":
    case "never":
      break;
  }

  return { checkIn: next, session: nextSession, block: reason === "never", note };
}

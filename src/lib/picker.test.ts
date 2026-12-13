import { describe, expect, it } from "vitest";
import { ACTIVITIES, ACTIVITY_BY_ID } from "./activities";
import { CATEGORIES } from "./catalog";
import { applySkip, emptySession, fits, pickActivity, rankActivities, type PickInput } from "./picker";
import type { Completion, Profile } from "./types";

const ALL_CATS: Profile = {
  categories: CATEGORIES.map((c) => ({ id: c.id, kind: "hobby" })),
  gear: [],
  blocked: [],
};

// A weekday afternoon, clear weather.
const NOON = new Date("2026-06-10T14:00:00");
const clear = { temperatureC: 20, code: 0, isDay: true, fetchedAt: 0 };

function input(overrides: Partial<PickInput> = {}): PickInput {
  return {
    activities: ACTIVITIES,
    profile: ALL_CATS,
    checkIn: { minutes: 30, budget: 0, energy: 2, place: "home" },
    conditions: { now: NOON, weather: clear },
    completions: [],
    events: [],
    session: emptySession(),
    random: () => 0.5,
    ...overrides,
  };
}

describe("activity library", () => {
  it("has 150+ activities with unique ids", () => {
    expect(ACTIVITIES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
  });

  it("has sane data", () => {
    for (const a of ACTIVITIES) {
      expect(a.minMinutes, a.id).toBeLessThanOrEqual(a.maxMinutes);
      expect(a.places.length, a.id).toBeGreaterThan(0);
      expect(a.places.every(Boolean), a.id).toBe(true);
    }
  });

  it("covers every category", () => {
    for (const c of CATEGORIES) {
      expect(ACTIVITIES.filter((a) => a.category === c.id).length, c.id).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("filtering", () => {
  it("only suggests things that fit time, budget, energy and place", () => {
    const i = input({ checkIn: { minutes: 15, budget: 0, energy: 1, place: "work" } });
    const ranked = rankActivities(i);
    expect(ranked.length).toBeGreaterThan(0);
    for (const { activity: a } of ranked) {
      expect(a.minMinutes).toBeLessThanOrEqual(15);
      expect(a.cost).toBe(0);
      expect(a.energy).toBe(1);
      expect(a.places).toContain("work");
    }
  });

  it("requires owned gear", () => {
    const guitar = ACTIVITY_BY_ID["guitar-chords"];
    expect(fits(guitar, input())).toBe(false);
    expect(fits(guitar, input({ profile: { ...ALL_CATS, gear: ["guitar"] } }))).toBe(true);
  });

  it("skips outdoor activities in the rain", () => {
    const walk = ACTIVITY_BY_ID["brisk-walk"];
    expect(fits(walk, input())).toBe(true);
    const rain = { ...clear, code: 63 };
    expect(fits(walk, input({ conditions: { now: NOON, weather: rain } }))).toBe(false);
  });

  it("respects daylight and darkness", () => {
    const night = new Date("2026-06-10T23:00:00");
    const dark = { now: night, weather: { ...clear, isDay: false } };
    const o = { checkIn: { minutes: 60, budget: 0, energy: 3, place: "out" } } as const;
    expect(fits(ACTIVITY_BY_ID["stargazing"], input({ ...o, conditions: dark }))).toBe(true);
    expect(fits(ACTIVITY_BY_ID["stargazing"], input(o))).toBe(false);
    expect(fits(ACTIVITY_BY_ID["new-park"], input({ ...o, conditions: dark }))).toBe(false);
  });

  it("doesn't suggest calls late at night", () => {
    const late = { now: new Date("2026-06-10T23:30:00"), weather: null };
    expect(fits(ACTIVITY_BY_ID["call-friend"], input())).toBe(true);
    expect(fits(ACTIVITY_BY_ID["call-friend"], input({ conditions: late }))).toBe(false);
  });

  it("excludes blocked activities and unselected categories", () => {
    const p: Profile = { categories: [{ id: "reading", kind: "goal" }], gear: [], blocked: ["read-20-pages"] };
    const ranked = rankActivities(input({ profile: p }));
    expect(ranked.every((r) => r.activity.category === "reading")).toBe(true);
    expect(ranked.some((r) => r.activity.id === "read-20-pages")).toBe(false);
  });

  it("returns null when nothing fits", () => {
    const p: Profile = { categories: [{ id: "cooking", kind: "goal" }], gear: [], blocked: [] };
    const i = input({ profile: p, checkIn: { minutes: 5, budget: 0, energy: 1, place: "work" } });
    expect(pickActivity(i)).toBeNull();
  });
});

describe("smart rotation", () => {
  const two: Profile = {
    categories: [
      { id: "reading", kind: "hobby" },
      { id: "writing", kind: "hobby" },
    ],
    gear: [],
    blocked: [],
  };
  const done = (category: Completion["category"], daysAgo: number, activityId = "x"): Completion => ({
    id: `${category}-${daysAgo}`,
    activityId,
    category,
    minutes: 20,
    note: null,
    completedAt: new Date(NOON.getTime() - daysAgo * 86_400_000).toISOString(),
  });

  it("favors the category you've neglected", () => {
    const completions = [done("reading", 0.2), done("reading", 1), done("writing", 10)];
    const pick = pickActivity(input({ profile: two, completions }));
    expect(pick?.activity.category).toBe("writing");
    expect(pick?.reason).toMatch(/10 days since your last Writing/);
  });

  it("favors goals over hobbies when otherwise equal", () => {
    const p: Profile = { ...two, categories: [{ id: "reading", kind: "hobby" }, { id: "writing", kind: "goal" }] };
    const pick = pickActivity(input({ profile: p }));
    expect(pick?.activity.category).toBe("writing");
  });

  it("pushes down recently skipped activities", () => {
    const first = pickActivity(input({ profile: two }))!;
    const events = [1, 2].map((n) => ({
      id: `e${n}`,
      activityId: first.activity.id,
      category: first.activity.category,
      outcome: "skipped" as const,
      skipReason: "not-feeling-it" as const,
      context: { minutes: 30 as const, budget: 0 as const, energy: 2 as const, place: "home" as const, timeOfDay: "afternoon" as const, weatherCode: 0 },
      createdAt: NOON.toISOString(),
    }));
    const second = pickActivity(input({ profile: two, events }))!;
    expect(second.activity.id).not.toBe(first.activity.id);
  });
});

describe("applySkip", () => {
  const base = { minutes: 60, budget: 3, energy: 3, place: "home" } as const;

  it("always excludes the skipped activity for the session", () => {
    const r = applySkip(base, emptySession(), ACTIVITY_BY_ID["easy-run"], "cant-here");
    expect(r.session.excluded).toContain("easy-run");
    expect(r.checkIn).toEqual(base);
  });

  it("lowers energy when too tired", () => {
    const r = applySkip(base, emptySession(), ACTIVITY_BY_ID["easy-run"], "too-tired");
    expect(r.checkIn.energy).toBe(2);
  });

  it("shortens time below the skipped activity's minimum", () => {
    const r = applySkip(base, emptySession(), ACTIVITY_BY_ID["easy-run"], "no-time"); // min 20
    expect(r.checkIn.minutes).toBe(15);
  });

  it("lowers budget below the skipped activity's cost", () => {
    const r = applySkip(base, emptySession(), ACTIVITY_BY_ID["bouldering"], "too-expensive"); // cost 3
    expect(r.checkIn.budget).toBe(2);
  });

  it("penalizes the category when not feeling it", () => {
    const r = applySkip(base, emptySession(), ACTIVITY_BY_ID["easy-run"], "not-feeling-it");
    expect(r.session.categoryPenalty.fitness).toBe(3);
  });

  it("flags permanent blocks", () => {
    expect(applySkip(base, emptySession(), ACTIVITY_BY_ID["easy-run"], "never").block).toBe(true);
  });
});

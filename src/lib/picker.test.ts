import { describe, expect, it } from "vitest";
import { ACTIVITIES, ACTIVITY_BY_ID } from "./activities";
import { CATEGORIES, INTERESTS, INTEREST_BY_ID } from "./catalog";
import { applySkip, emptySession, fits, pickActivity, rankActivities, type PickInput } from "./picker";
import type { Completion, Profile } from "./types";

const ALL_CATS: Profile = {
  interests: INTERESTS.map((i) => ({ id: i.id, kind: "hobby" })),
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
  it("has 1000+ activities with unique ids", () => {
    expect(ACTIVITIES.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(ACTIVITIES.map((a) => a.id)).size).toBe(ACTIVITIES.length);
  });

  it("has sane data", () => {
    for (const a of ACTIVITIES) {
      expect(a.minMinutes, a.id).toBeLessThanOrEqual(a.maxMinutes);
      expect(a.places.length, a.id).toBeGreaterThan(0);
      expect(a.places.every(Boolean), a.id).toBe(true);
      for (const i of a.interests) expect(INTEREST_BY_ID[i], `${a.id} → ${i}`).toBeDefined();
      expect(a.category).toBe(INTEREST_BY_ID[a.interests[0]].category);
    }
  });

  it("gives every interest at least 7 activities, some paid and some long", () => {
    for (const i of INTERESTS) {
      const acts = ACTIVITIES.filter((a) => a.interests[0] === i.id);
      expect(acts.length, i.id).toBeGreaterThanOrEqual(7);
      expect(acts.filter((a) => a.cost >= 1).length, `${i.id} paid`).toBeGreaterThanOrEqual(2);
      expect(acts.filter((a) => a.maxMinutes >= 45).length, `${i.id} long`).toBeGreaterThanOrEqual(2);
    }
  });

  it("gives every interest active options for high-energy days", () => {
    for (const i of INTERESTS) {
      const acts = ACTIVITIES.filter((a) => a.interests[0] === i.id);
      expect(acts.filter((a) => a.energy === 3).length, `${i.id} high`).toBeGreaterThanOrEqual(2);
      expect(acts.filter((a) => a.energy >= 2).length, `${i.id} medium or high`).toBeGreaterThanOrEqual(4);
    }
  });

  it("gives every interest something free, at home, in 30 minutes or less (unless it's inherently out)", () => {
    const outOnly = new Set([
      "swimming",
      "climbing",
      "hiking",
      "exploring",
      "nature",
      "water",
      "new-people",
      "community",
      "snow",
      "day-trips",
    ]);
    for (const i of INTERESTS) {
      if (outOnly.has(i.id)) continue;
      const ok = ACTIVITIES.some(
        (a) => a.interests.includes(i.id) && a.cost === 0 && a.minMinutes <= 30 && a.places.includes("home"),
      );
      expect(ok, i.id).toBe(true);
    }
  });

  it("covers every category", () => {
    for (const c of CATEGORIES) {
      expect(ACTIVITIES.filter((a) => a.category === c.id).length, c.id).toBeGreaterThanOrEqual(15);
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

  it("only suggests snow activities in winter, and lets it snow", () => {
    const sled = ACTIVITY_BY_ID["sledding"];
    const o = { checkIn: { minutes: 60, budget: 0, energy: 3, place: "out" } } as const;
    expect(fits(sled, input(o))).toBe(false); // June, 20°C
    const snowing = { now: NOON, weather: { ...clear, temperatureC: -2, code: 73 } };
    expect(fits(sled, input({ ...o, conditions: snowing }))).toBe(true);
    expect(fits(ACTIVITY_BY_ID["brisk-walk"], input({ ...o, conditions: snowing }))).toBe(false);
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

  it("only suggests dance to people who picked Dance", () => {
    const hiit: Profile = { interests: [{ id: "hiit", kind: "goal" }], gear: [], blocked: [] };
    const ranked = rankActivities(input({ profile: hiit, checkIn: { minutes: 60, budget: 3, energy: 3, place: "home" } }));
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked.some((r) => r.activity.interests.includes("dance"))).toBe(false);
    const dance: Profile = { interests: [{ id: "dance", kind: "goal" }], gear: [], blocked: [] };
    expect(pickActivity(input({ profile: dance }))?.activity.interests).toContain("dance");
  });

  it("never suggests anything outside the chosen interests", () => {
    for (const only of INTERESTS) {
      const p: Profile = { interests: [{ id: only.id, kind: "hobby" }], gear: [], blocked: [] };
      for (const r of rankActivities(input({ profile: p, checkIn: { minutes: 60, budget: 3, energy: 3, place: "out" } }))) {
        expect(r.activity.interests, `${only.id} → ${r.activity.id}`).toContain(only.id);
      }
    }
  });

  it("excludes blocked activities and unselected categories", () => {
    const p: Profile = { interests: [{ id: "fiction", kind: "goal" }], gear: [], blocked: ["read-20-pages"] };
    const ranked = rankActivities(input({ profile: p }));
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked.every((r) => r.activity.interests.includes("fiction"))).toBe(true);
    expect(ranked.some((r) => r.activity.id === "read-20-pages")).toBe(false);
  });

  it("returns null when nothing fits", () => {
    const p: Profile = { interests: [{ id: "camping", kind: "goal" }], gear: [], blocked: [] };
    const i = input({ profile: p, checkIn: { minutes: 5, budget: 0, energy: 1, place: "work" } });
    expect(pickActivity(i)).toBeNull();
  });
});

describe("smart rotation", () => {
  const two: Profile = {
    interests: [
      { id: "poetry", kind: "hobby" },
      { id: "poems", kind: "hobby" },
    ],
    gear: [],
    blocked: [],
  };
  const done = (activityId: string, daysAgo: number): Completion => ({
    id: `${activityId}-${daysAgo}`,
    activityId,
    category: ACTIVITY_BY_ID[activityId].category,
    minutes: 20,
    note: null,
    completedAt: new Date(NOON.getTime() - daysAgo * 86_400_000).toISOString(),
  });

  it("favors the interest you've neglected", () => {
    const completions = [done("poems-aloud", 0.2), done("poem-a-day", 1), done("haiku", 10)];
    const pick = pickActivity(input({ profile: two, completions }));
    expect(pick?.activity.interests).toContain("poems");
    expect(pick?.reason).toBe("Last Writing poems activity: 10 days ago.");
  });

  it("says when an interest has never been logged", () => {
    const pick = pickActivity(input({ profile: two, completions: [done("haiku", 0.5)] }));
    expect(pick?.activity.interests).toContain("poetry");
    expect(pick?.reason).toBe("Nothing logged for Poetry yet.");
  });

  it("favors goals over hobbies when otherwise equal", () => {
    const p: Profile = { ...two, interests: [{ id: "poetry", kind: "hobby" }, { id: "poems", kind: "goal" }] };
    const pick = pickActivity(input({ profile: p }));
    expect(pick?.activity.interests).toContain("poems");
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

describe("balance", () => {
  // Small seeded random so the test is repeatable.
  const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  it("doesn't let an area with many interests crowd out the rest", () => {
    const p: Profile = {
      interests: ["running", "walking", "strength", "yoga", "hiit", "calisthenics", "fiction", "puzzles"].map((id) => ({
        id,
        kind: "hobby" as const,
      })),
      gear: [],
      blocked: [],
    };
    const counts: Record<string, number> = {};
    const random = seeded(42);
    // Low energy, so every interest has plenty that fits and only balance is tested.
    const checkIn = { minutes: 30, budget: 0, energy: 1, place: "home" } as const;
    for (let n = 0; n < 600; n++) {
      const a = pickActivity(input({ profile: p, random, checkIn }))!.activity;
      counts[a.category] = (counts[a.category] ?? 0) + 1;
    }
    expect(counts.reading / 600).toBeGreaterThan(0.2);
    expect(counts.games / 600).toBeGreaterThan(0.2);
    expect(counts.fitness / 600).toBeLessThan(0.6);
  });

  it("matches the energy you pick, not just stays under it", () => {
    const p: Profile = {
      interests: ["running", "strength", "yoga", "fiction", "chess", "card-games", "guitar", "baking", "meditation", "coding"].map(
        (id) => ({ id, kind: "hobby" as const }),
      ),
      gear: ["guitar", "oven", "computer", "cards"],
      blocked: [],
    };
    const tally = (energy: 1 | 2 | 3) => {
      const random = seeded(7);
      const c = [0, 0, 0, 0];
      for (let n = 0; n < 300; n++) {
        const checkIn = { minutes: 30, budget: 0, energy, place: "home" } as const;
        c[pickActivity(input({ profile: p, random, checkIn }))!.activity.energy]++;
      }
      return c.map((x) => x / 300);
    };
    const high = tally(3);
    expect(high[2] + high[3]).toBeGreaterThan(0.8);
    expect(high[3]).toBeGreaterThan(0.15);
    const medium = tally(2);
    expect(medium[2]).toBeGreaterThan(0.8);
    expect(medium[3]).toBe(0);
  });

  it("still picks something on high energy when your interests are all calm", () => {
    const p: Profile = {
      interests: ["fiction", "meditation", "journaling"].map((id) => ({ id, kind: "hobby" as const })),
      gear: [],
      blocked: [],
    };
    const pick = pickActivity(input({ profile: p, checkIn: { minutes: 30, budget: 0, energy: 3, place: "home" } }));
    expect(pick).not.toBeNull();
  });

  it("moves on to something else when you pick again", () => {
    let session = emptySession();
    const seen = new Set<string>();
    for (let n = 0; n < 6; n++) {
      const a = pickActivity(input({ session, random: seeded(n + 1) }))!.activity;
      expect(seen.has(a.id), a.id).toBe(false);
      seen.add(a.id);
      session = { ...session, shown: [...(session.shown ?? []), a.id] };
    }
  });

  it("picks something that can fill the time when you have an hour or more", () => {
    const random = seeded(7);
    for (const place of ["home", "out"] as const) {
      for (let n = 0; n < 200; n++) {
        const a = pickActivity(input({ random, checkIn: { minutes: 60, budget: 0, energy: 2, place } }))!.activity;
        expect(a.maxMinutes, a.id).toBeGreaterThanOrEqual(45);
      }
    }
  });

  it("spends the budget you set", () => {
    const random = seeded(11);
    for (const budget of [1, 2, 3] as const) {
      let paid = 0;
      for (let n = 0; n < 200; n++) {
        const a = pickActivity(input({ random, checkIn: { minutes: 60, budget, energy: 3, place: "out" } }))!.activity;
        expect(a.cost, a.id).toBeLessThanOrEqual(budget);
        if (a.cost >= 1) paid++;
      }
      expect(paid, `budget ${budget}`).toBe(200);
    }
  });

  it("still finds free things on a budget when nothing paid fits", () => {
    const p: Profile = { interests: [{ id: "breathwork", kind: "goal" }], gear: [], blocked: [] };
    expect(pickActivity(input({ profile: p, checkIn: { minutes: 5, budget: 3, energy: 1, place: "work" } }))).not.toBeNull();
  });

  it("falls back to shorter things when nothing long fits", () => {
    const p: Profile = { interests: [{ id: "gratitude", kind: "goal" }], gear: [], blocked: [] };
    expect(pickActivity(input({ profile: p, checkIn: { minutes: 60, budget: 0, energy: 1, place: "home" } }))).not.toBeNull();
  });

  it("only uses gear you have with you", () => {
    const p: Profile = { interests: [{ id: "guitar", kind: "goal" }], gear: ["guitar"], blocked: [] };
    const home = { minutes: 30, budget: 0, energy: 2, place: "home" } as const;
    const withIt = rankActivities(input({ profile: p, checkIn: home }));
    const without = rankActivities(input({ profile: p, checkIn: { ...home, away: ["guitar"] } }));
    expect(withIt.some((r) => r.activity.gear?.includes("guitar"))).toBe(true);
    expect(without.length).toBeGreaterThan(0);
    expect(without.some((r) => r.activity.gear?.includes("guitar"))).toBe(false);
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

  it("penalizes the activity's interests when not feeling it", () => {
    const r = applySkip(base, emptySession(), ACTIVITY_BY_ID["walk-and-talk"], "not-feeling-it");
    expect(r.session.interestPenalty).toEqual({ walking: 3, friends: 3, family: 3 });
  });

  it("flags permanent blocks", () => {
    expect(applySkip(base, emptySession(), ACTIVITY_BY_ID["easy-run"], "never").block).toBe(true);
  });
});

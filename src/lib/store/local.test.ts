import { beforeEach, describe, expect, it } from "vitest";
import { eraseAll, exportBackup, importBackup, localStore, migrateProfile } from "./local";

// Minimal in-memory localStorage for the node test environment.
const mem = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
} as Storage;

beforeEach(() => mem.clear());

async function seed() {
  await localStore.saveProfile({ interests: [{ id: "guitar", kind: "goal" }], gear: ["guitar"], blocked: [], gearVersion: 2 });
  await localStore.addCompletion({ activityId: "guitar-chords", category: "music", minutes: 15, note: "G to C" });
  await localStore.addEvent({
    activityId: "guitar-chords",
    category: "music",
    outcome: "accepted",
    skipReason: null,
    context: { minutes: 15, budget: 0, energy: 2, place: "home", timeOfDay: "evening", weatherCode: null },
  });
}

describe("backup", () => {
  it("round-trips through export and import", async () => {
    await seed();
    const json = JSON.stringify(exportBackup());
    eraseAll();
    expect(await localStore.getProfile()).toBeNull();
    importBackup(json);
    expect((await localStore.getProfile())?.gear).toEqual(["guitar"]);
    expect((await localStore.getCompletions())[0].note).toBe("G to C");
    expect(await localStore.getEvents(30)).toHaveLength(1);
  });

  it("clears the activity in progress on import", async () => {
    await seed();
    const json = JSON.stringify(exportBackup());
    localStorage.setItem("ds.active", '{"activityId":"x"}');
    importBackup(json);
    expect(localStorage.getItem("ds.active")).toBeNull();
  });

  it("rejects files that aren't backups, without touching data", async () => {
    await seed();
    expect(() => importBackup("not json")).toThrow(/isn't a Don't Scroll backup/);
    expect(() => importBackup('{"hello":1}')).toThrow(/isn't a Don't Scroll backup/);
    expect(await localStore.getCompletions()).toHaveLength(1);
  });

  it("rejects damaged backups", async () => {
    await seed();
    const b = exportBackup();
    const bad = { ...b, completions: [{ ...b.completions[0], category: "nope" }] };
    expect(() => importBackup(JSON.stringify(bad))).toThrow(/history looks damaged/);
    const badProfile = { ...b, profile: { interests: [{ id: "not-real", kind: "goal" }], gear: [], blocked: [] } };
    expect(() => importBackup(JSON.stringify(badProfile))).toThrow(/settings look damaged/);
  });
});

describe("migration from category profiles", () => {
  const old = { categories: [{ id: "music", kind: "goal" }, { id: "reading", kind: "hobby" }], gear: ["guitar"], blocked: ["haiku"] };

  it("expands categories into their interests", () => {
    const p = migrateProfile(old)!;
    expect(p.interests).toContainEqual({ id: "guitar", kind: "goal" });
    expect(p.interests).toContainEqual({ id: "piano", kind: "goal" });
    expect(p.interests).toContainEqual({ id: "fiction", kind: "hobby" });
    expect(p.interests.some((i) => i.id === "running")).toBe(false);
    expect(p.gear).toEqual(["guitar", "computer", "oven"]);
    expect(p.blocked).toEqual(["haiku"]);
  });

  it("migrates a stored profile on read", async () => {
    localStorage.setItem("ds.profile", JSON.stringify(old));
    expect((await localStore.getProfile())?.interests.length).toBeGreaterThan(5);
  });

  it("imports a version 1 backup", async () => {
    importBackup(JSON.stringify({ app: "dontscroll", version: 1, exportedAt: "2026-12-01T00:00:00Z", profile: old, completions: [], events: [] }));
    expect((await localStore.getProfile())?.interests).toContainEqual({ id: "guitar", kind: "goal" });
    expect(exportBackup().version).toBe(2);
  });

  it("returns null for junk", () => {
    expect(migrateProfile(null)).toBeNull();
    expect(migrateProfile({ foo: 1 })).toBeNull();
  });
});

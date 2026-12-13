import { beforeEach, describe, expect, it } from "vitest";
import { eraseAll, exportBackup, importBackup, localStore } from "./local";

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
  await localStore.saveProfile({ categories: [{ id: "music", kind: "goal" }], gear: ["guitar"], blocked: [] });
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
    const badProfile = { ...b, profile: { categories: "x" } };
    expect(() => importBackup(JSON.stringify(badProfile))).toThrow(/settings look damaged/);
  });
});

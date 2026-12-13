import { CATEGORY_BY_ID } from "../catalog";
import type { Completion, Profile, SuggestionEvent } from "../types";
import type { DataStore } from "./types";

const KEYS = {
  profile: "ds.profile",
  events: "ds.events",
  completions: "ds.completions",
};

/** Keys that hold UI state (last check-in, activity in progress, cached weather). */
const UI_KEYS = ["ds.checkin", "ds.active", "ds.weather"];

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Everything is stored on this device, in the browser's localStorage. */
export const localStore: DataStore = {
  async getProfile() {
    return read<Profile | null>(KEYS.profile, null);
  },
  async saveProfile(profile) {
    write(KEYS.profile, profile);
  },
  async getEvents(days) {
    const cutoff = Date.now() - days * DAY_MS;
    return read<SuggestionEvent[]>(KEYS.events, []).filter(
      (e) => new Date(e.createdAt).getTime() >= cutoff,
    );
  },
  async addEvent(event) {
    const full: SuggestionEvent = {
      ...event,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    // Keep only the last 30 days so storage doesn't grow forever.
    const cutoff = Date.now() - 30 * DAY_MS;
    const events = read<SuggestionEvent[]>(KEYS.events, []).filter(
      (e) => new Date(e.createdAt).getTime() >= cutoff,
    );
    write(KEYS.events, [...events, full]);
    return full;
  },
  async getCompletions() {
    return read<Completion[]>(KEYS.completions, []);
  },
  async addCompletion(completion) {
    const full: Completion = {
      ...completion,
      id: crypto.randomUUID(),
      completedAt: new Date().toISOString(),
    };
    write(KEYS.completions, [...read<Completion[]>(KEYS.completions, []), full]);
    return full;
  },
  async deleteCompletion(id) {
    write(
      KEYS.completions,
      read<Completion[]>(KEYS.completions, []).filter((c) => c.id !== id),
    );
  },
};

/** Ask the browser not to clear our data when space runs low. Best effort. */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persisted && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    // not supported; nothing to do
  }
}

// ---------- backup ----------

export interface Backup {
  app: "dontscroll";
  version: 1;
  exportedAt: string;
  profile: Profile | null;
  completions: Completion[];
  events: SuggestionEvent[];
}

export function exportBackup(): Backup {
  return {
    app: "dontscroll",
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: read<Profile | null>(KEYS.profile, null),
    completions: read<Completion[]>(KEYS.completions, []),
    events: read<SuggestionEvent[]>(KEYS.events, []),
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isStr = (v: unknown): v is string => typeof v === "string";
const isDate = (v: unknown) => isStr(v) && !Number.isNaN(Date.parse(v));
const isStrArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);

function validProfile(p: unknown): p is Profile {
  return (
    isObj(p) &&
    Array.isArray(p.categories) &&
    p.categories.every(
      (c) => isObj(c) && isStr(c.id) && c.id in CATEGORY_BY_ID && (c.kind === "goal" || c.kind === "hobby"),
    ) &&
    isStrArray(p.gear) &&
    isStrArray(p.blocked)
  );
}

function validCompletion(c: unknown): c is Completion {
  return (
    isObj(c) &&
    isStr(c.id) &&
    isStr(c.activityId) &&
    isStr(c.category) &&
    c.category in CATEGORY_BY_ID &&
    (c.minutes === null || (typeof c.minutes === "number" && c.minutes > 0)) &&
    (c.note === null || isStr(c.note)) &&
    isDate(c.completedAt)
  );
}

function validEvent(e: unknown): e is SuggestionEvent {
  return (
    isObj(e) &&
    isStr(e.id) &&
    isStr(e.activityId) &&
    isStr(e.category) &&
    (e.outcome === "accepted" || e.outcome === "skipped") &&
    isObj(e.context) &&
    isDate(e.createdAt)
  );
}

/**
 * Replaces all data on this device with a backup. Throws with a readable
 * message if the file isn't a valid backup.
 */
export function importBackup(json: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("That file isn't a Don't Scroll backup.");
  }
  if (!isObj(data) || data.app !== "dontscroll" || data.version !== 1) {
    throw new Error("That file isn't a Don't Scroll backup.");
  }
  if (data.profile !== null && !validProfile(data.profile)) {
    throw new Error("The backup's settings look damaged.");
  }
  if (!Array.isArray(data.completions) || !data.completions.every(validCompletion)) {
    throw new Error("The backup's history looks damaged.");
  }
  if (!Array.isArray(data.events) || !data.events.every(validEvent)) {
    throw new Error("The backup's suggestion log looks damaged.");
  }
  const backup = data as unknown as Backup;
  write(KEYS.profile, backup.profile);
  write(KEYS.completions, backup.completions);
  write(KEYS.events, backup.events);
  UI_KEYS.forEach((k) => localStorage.removeItem(k));
  return backup;
}

export function eraseAll() {
  [...Object.values(KEYS), ...UI_KEYS].forEach((k) => localStorage.removeItem(k));
}

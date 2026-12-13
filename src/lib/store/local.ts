import type { Completion, Profile, SuggestionEvent } from "../types";
import type { DataStore } from "./types";

const KEYS = {
  profile: "ds.profile",
  events: "ds.events",
  completions: "ds.completions",
};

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

/** Stores everything in this browser. Used when Supabase isn't configured. */
export const localStore: DataStore = {
  mode: "local",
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

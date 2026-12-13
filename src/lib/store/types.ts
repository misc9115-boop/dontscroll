import type { Completion, Profile, SuggestionEvent } from "../types";

export interface DataStore {
  mode: "local" | "cloud";
  getProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;
  /** Suggestion outcomes from the last `days` days. */
  getEvents(days: number): Promise<SuggestionEvent[]>;
  addEvent(event: Omit<SuggestionEvent, "id" | "createdAt">): Promise<SuggestionEvent>;
  getCompletions(): Promise<Completion[]>;
  addCompletion(completion: Omit<Completion, "id" | "completedAt">): Promise<Completion>;
  deleteCompletion(id: string): Promise<void>;
}

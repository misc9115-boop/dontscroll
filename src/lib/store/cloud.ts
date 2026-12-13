import type { SupabaseClient } from "@supabase/supabase-js";
import type { CategoryId, Completion, Profile, SuggestionEvent } from "../types";
import type { DataStore } from "./types";

interface EventRow {
  id: string;
  activity_id: string;
  category: string;
  outcome: SuggestionEvent["outcome"];
  skip_reason: SuggestionEvent["skipReason"];
  context: SuggestionEvent["context"];
  created_at: string;
}

interface CompletionRow {
  id: string;
  activity_id: string;
  category: string;
  minutes: number | null;
  note: string | null;
  completed_at: string;
}

const toEvent = (r: EventRow): SuggestionEvent => ({
  id: r.id,
  activityId: r.activity_id,
  category: r.category as CategoryId,
  outcome: r.outcome,
  skipReason: r.skip_reason,
  context: r.context,
  createdAt: r.created_at,
});

const toCompletion = (r: CompletionRow): Completion => ({
  id: r.id,
  activityId: r.activity_id,
  category: r.category as CategoryId,
  minutes: r.minutes,
  note: r.note,
  completedAt: r.completed_at,
});

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/** Stores data in Supabase. Row-level security limits every query to the signed-in user. */
export function cloudStore(sb: SupabaseClient, userId: string): DataStore {
  return {
    mode: "cloud",
    async getProfile() {
      const data = check(
        await sb
          .from("profiles")
          .select("categories, gear, blocked")
          .eq("user_id", userId)
          .maybeSingle(),
      );
      return data as Profile | null;
    },
    async saveProfile(profile) {
      check(
        await sb.from("profiles").upsert({
          user_id: userId,
          categories: profile.categories,
          gear: profile.gear,
          blocked: profile.blocked,
          updated_at: new Date().toISOString(),
        }),
      );
    },
    async getEvents(days) {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const data = check(
        await sb
          .from("suggestion_events")
          .select("*")
          .gte("created_at", since)
          .order("created_at"),
      );
      return (data as EventRow[]).map(toEvent);
    },
    async addEvent(event) {
      const data = check(
        await sb
          .from("suggestion_events")
          .insert({
            user_id: userId,
            activity_id: event.activityId,
            category: event.category,
            outcome: event.outcome,
            skip_reason: event.skipReason,
            context: event.context,
          })
          .select()
          .single(),
      );
      return toEvent(data as EventRow);
    },
    async getCompletions() {
      const data = check(
        await sb.from("completions").select("*").order("completed_at"),
      );
      return (data as CompletionRow[]).map(toCompletion);
    },
    async addCompletion(c) {
      const data = check(
        await sb
          .from("completions")
          .insert({
            user_id: userId,
            activity_id: c.activityId,
            category: c.category,
            minutes: c.minutes,
            note: c.note,
          })
          .select()
          .single(),
      );
      return toCompletion(data as CompletionRow);
    },
    async deleteCompletion(id) {
      check(await sb.from("completions").delete().eq("id", id));
    },
  };
}

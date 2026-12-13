"use client";

import { useState } from "react";
import { ACTIVITY_BY_ID } from "@/lib/activities";
import type { Profile } from "@/lib/types";
import { CategoryPicker, GearPicker, KindPicker } from "./ProfileFields";
import { Button } from "./ui";

export default function SettingsScreen({
  profile,
  mode,
  email,
  onSave,
  onSignOut,
}: {
  profile: Profile;
  mode: "local" | "cloud";
  email: string | null;
  onSave: (p: Profile) => Promise<void>;
  onSignOut: (() => Promise<void>) | null;
}) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);

  const save = async (p: Profile = draft) => {
    setStatus("saving");
    try {
      await onSave(p);
      setDraft(p);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };

  const section = "mb-3 text-xs font-medium uppercase tracking-wider text-muted";

  return (
    <div className="animate-rise space-y-9 pb-24">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>

      <section>
        <h2 className={section}>Categories</h2>
        <CategoryPicker value={draft.categories} onChange={(categories) => setDraft({ ...draft, categories })} />
      </section>

      {draft.categories.length > 0 && (
        <section>
          <h2 className={section}>Goals vs. hobbies</h2>
          <KindPicker value={draft.categories} onChange={(categories) => setDraft({ ...draft, categories })} />
        </section>
      )}

      <section>
        <h2 className={section}>Gear you own</h2>
        <GearPicker value={draft.gear} onChange={(gear) => setDraft({ ...draft, gear })} />
      </section>

      <section>
        <h2 className={section}>Hidden activities</h2>
        {draft.blocked.length === 0 ? (
          <p className="text-sm text-faint">None. Choose &quot;Never suggest this&quot; when skipping to hide one.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
            {draft.blocked.map((id) => (
              <li key={id} className="flex items-center justify-between px-4 py-3 text-sm">
                {ACTIVITY_BY_ID[id]?.name ?? id}
                <button
                  className="text-accent hover:underline"
                  onClick={() => save({ ...draft, blocked: draft.blocked.filter((b) => b !== id) })}
                >
                  Unhide
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className={section}>Account</h2>
        <div className="rounded-2xl bg-surface px-4 py-3 text-sm">
          {mode === "cloud" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-muted">Signed in as <span className="text-ink">{email}</span></span>
              {onSignOut && (
                <button className="shrink-0 text-accent hover:underline" onClick={onSignOut}>
                  Sign out
                </button>
              )}
            </div>
          ) : (
            <p className="text-muted">
              Local mode. Your data is saved in this browser only. Add Supabase keys to enable accounts and sync.
            </p>
          )}
        </div>
      </section>

      {(dirty || status !== "idle") && (
        <div className="above-nav fixed inset-x-0 z-30 pb-2 mx-auto w-full max-w-md px-5">
          <Button
            className="w-full shadow-lg shadow-black/40"
            disabled={!dirty || draft.categories.length === 0 || status === "saving"}
            onClick={() => save()}
          >
            {status === "saving"
              ? "Saving…"
              : status === "error"
                ? "Couldn't save, try again"
                : dirty
                  ? draft.categories.length === 0
                    ? "Pick at least one category"
                    : "Save changes"
                  : "Saved ✓"}
          </Button>
        </div>
      )}
    </div>
  );
}

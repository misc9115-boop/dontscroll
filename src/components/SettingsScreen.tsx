"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { ACTIVITY_BY_ID } from "@/lib/activities";
import { eraseAll, exportBackup, importBackup } from "@/lib/store/local";
import type { Profile } from "@/lib/types";
import { CategoryPicker, GearPicker, KindPicker } from "./ProfileFields";
import { Button } from "./ui";

export default function SettingsScreen({
  profile,
  completionCount,
  onSave,
}: {
  profile: Profile;
  completionCount: number;
  onSave: (p: Profile) => Promise<void>;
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

  const fileInput = useRef<HTMLInputElement>(null);
  const [dataMessage, setDataMessage] = useState<string | null>(null);

  const downloadBackup = () => {
    const blob = new Blob([JSON.stringify(exportBackup(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dontscroll-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setDataMessage(null);
    if (!window.confirm("Replace everything on this device with this backup?")) return;
    try {
      importBackup(await file.text());
      window.location.reload();
    } catch (err) {
      setDataMessage(err instanceof Error ? err.message : "Couldn't import that file.");
    }
  };

  const erase = () => {
    const what = completionCount === 1 ? "1 logged activity" : `${completionCount} logged activities`;
    if (!window.confirm(`Erase your settings and ${what} from this device? This can't be undone. Export a backup first if you might want it.`)) return;
    eraseAll();
    window.location.reload();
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
        <h2 className={section}>Your data</h2>
        <p className="mb-3 text-sm text-muted">
          Everything is saved on this device only, with no account. Export a backup now and then, and import it to move to a new phone.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" onClick={downloadBackup}>
            <Download size={16} /> Export
          </Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            <Upload size={16} /> Import
          </Button>
        </div>
        <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
        {dataMessage && <p className="mt-3 text-sm text-warn">{dataMessage}</p>}
        <button className="mt-5 text-sm text-faint hover:text-warn" onClick={erase}>
          Erase all data on this device
        </button>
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

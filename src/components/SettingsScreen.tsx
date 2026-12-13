"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { ACTIVITY_BY_ID } from "@/lib/activities";
import { eraseAll, exportBackup, importBackup } from "@/lib/store/local";
import type { Profile } from "@/lib/types";
import { GearPicker, InterestPicker, KindPicker } from "./ProfileFields";
import { Button } from "./ui";

function Section({ id, title, sub, children }: { id?: string; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 grid gap-5 border-t-2 border-dashed border-line-strong pt-6 lg:grid-cols-[240px_1fr] lg:gap-14">
      <div>
        <h2 className="font-serif text-[28px] leading-tight">{title}</h2>
        {sub && <p className="mt-1.5 text-sm text-muted">{sub}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function SettingsScreen({
  profile,
  completionCount,
  onSave,
  focusGear = false,
}: {
  profile: Profile;
  completionCount: number;
  onSave: (p: Profile) => Promise<void>;
  focusGear?: boolean;
}) {
  useEffect(() => {
    if (!focusGear) return;
    const el = document.getElementById("gear");
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 24 });
  }, [focusGear]);
  const [draft, setDraft] = useState<Profile>(profile);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  // Every change saves right away. The one exception: with no interests at all
  // there's nothing to suggest, so that state is held back until one is picked.
  const update = async (p: Profile) => {
    setDraft(p);
    if (p.interests.length === 0) return;
    try {
      await onSave(p);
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

  return (
    <div className="animate-enter space-y-12 lg:pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div>
          <p className="label mb-2">Member card</p>
          <h1 className="font-serif text-[40px] leading-none lg:text-[52px]">Settings</h1>
        </div>
        <p role="status" className={draft.interests.length === 0 || status === "error" ? "text-sm text-warn" : "label"}>
          {draft.interests.length === 0
            ? "Pick at least one interest. Not saved until you do."
            : status === "error"
              ? "Couldn't save that change. Try again."
              : status === "saved"
                ? "✓ Saved"
                : "Changes save automatically"}
        </p>
      </div>

      <Section title="Interests" sub={`${draft.interests.length} selected. Suggestions only come from these. Tap a category to open it.`}>
        <InterestPicker value={draft.interests} onChange={(interests) => update({ ...draft, interests })} />
      </Section>

      {draft.interests.length > 0 && (
        <Section title="Goals" sub="Highlighted ones are goals and come up more often. Tap to switch.">
          <KindPicker value={draft.interests} onChange={(interests) => update({ ...draft, interests })} />
        </Section>
      )}

      <Section id="gear" title="Gear" sub="What you own. Activities that need gear you don't have are skipped.">
        <GearPicker value={draft.gear} onChange={(gear) => update({ ...draft, gear })} />
      </Section>

      <Section title="Hidden" sub={'Activities you said "never suggest" to.'}>
        {draft.blocked.length === 0 ? (
          <p className="text-muted">Nothing hidden.</p>
        ) : (
          <ul className="border-t border-line">
            {draft.blocked.map((id) => (
              <li key={id} className="flex items-center justify-between border-b border-line py-3 text-[15px]">
                {ACTIVITY_BY_ID[id]?.name ?? id}
                <button
                  className="label hover:text-ink"
                  onClick={() => update({ ...draft, blocked: draft.blocked.filter((b) => b !== id) })}
                >
                  Unhide
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Your data" sub="Saved on this device only. No account.">
        <p className="mb-4 max-w-lg text-[15px] text-muted">
          Export a backup now and then. Import it to restore, or to move to a new phone.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={downloadBackup}>
            Export backup
          </Button>
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            Import backup
          </Button>
        </div>
        <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
        {dataMessage && <p className="mt-3 text-sm text-warn">{dataMessage}</p>}
        <button className="mt-6 block text-sm text-faint underline decoration-line underline-offset-4 hover:text-warn" onClick={erase}>
          Erase all data on this device
        </button>
      </Section>

    </div>
  );
}

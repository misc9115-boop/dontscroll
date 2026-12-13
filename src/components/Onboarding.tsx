"use client";

import { ArrowLeft } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { importBackup } from "@/lib/store/local";
import type { Profile } from "@/lib/types";
import { CategoryPicker, GearPicker, KindPicker } from "./ProfileFields";
import { Button } from "./ui";

const STEPS = [
  { title: "What are you into?", sub: "Pick the areas you'd like suggestions from. Choose as many as you like." },
  { title: "Goals or hobbies?", sub: "Goals are skills you're building and get suggested more often. Hobbies are just for fun." },
  { title: "What do you have?", sub: "Some activities need gear. Skip anything you don't own." },
];

export default function Onboarding({ onDone }: { onDone: (p: Profile) => Promise<void> }) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>({ categories: [], gear: [], blocked: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      importBackup(await file.text());
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't import that file.");
    }
  };

  const next = async () => {
    if (step < STEPS.length - 1) return setStep(step + 1);
    setSaving(true);
    setError(null);
    try {
      await onDone(profile);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  return (
    <main className="pt-safe mx-auto flex w-full max-w-md flex-1 flex-col px-5">
      <div className="flex items-center gap-3 pb-6">
        {step > 0 ? (
          <button onClick={() => setStep(step - 1)} aria-label="Back" className="-ml-1.5 rounded-full p-1.5 text-muted hover:text-ink">
            <ArrowLeft size={20} />
          </button>
        ) : (
          <span className="h-8" />
        )}
        <div className="flex flex-1 gap-1.5">
          {STEPS.map((_, i) => (
            <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <div key={step} className="animate-rise flex-1">
        <h1 className="text-2xl font-semibold tracking-tight">{STEPS[step].title}</h1>
        <p className="mt-1.5 mb-6 text-sm text-muted">{STEPS[step].sub}</p>
        {step === 0 && (
          <>
            <button className="-mt-3 mb-5 text-sm text-muted hover:text-ink" onClick={() => fileInput.current?.click()}>
              Have a backup? <span className="text-accent">Restore it</span>
            </button>
            <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
          </>
        )}

        {step === 0 && (
          <CategoryPicker value={profile.categories} onChange={(categories) => setProfile({ ...profile, categories })} />
        )}
        {step === 1 && (
          <KindPicker value={profile.categories} onChange={(categories) => setProfile({ ...profile, categories })} />
        )}
        {step === 2 && <GearPicker value={profile.gear} onChange={(gear) => setProfile({ ...profile, gear })} />}
      </div>

      <div className="pb-safe sticky bottom-0 bg-gradient-to-t from-bg via-bg to-transparent pt-6">
        {error && <p className="mb-3 text-sm text-warn">{error}</p>}

        <Button className="w-full" disabled={profile.categories.length === 0 || saving} onClick={next}>
          {step < STEPS.length - 1 ? "Continue" : saving ? "Saving…" : "Start"}
        </Button>
      </div>
    </main>
  );
}

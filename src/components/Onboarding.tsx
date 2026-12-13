"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { importBackup } from "@/lib/store/local";
import type { Profile } from "@/lib/types";
import { GearPicker, InterestPicker, KindPicker } from "./ProfileFields";
import { Button } from "./ui";

const STEPS = [
  {
    title: "What are you into?",
    sub: "Open a category and pick the specific things you'd like suggestions for. You can change these any time.",
  },
  {
    title: "Which are goals?",
    sub: "Tap the ones you're trying to get better at. Goals come up more often. Everything else is a hobby, just for fun.",
  },
  {
    title: "What do you have?",
    sub: "Some activities need gear. Pick what you own. On the home screen you can turn off anything you don't have with you.",
  },
];

export default function Onboarding({ onDone }: { onDone: (p: Profile) => Promise<void> }) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>({
    interests: [],
    // Most people have these; easy to untick.
    gear: ["computer", "oven"],
    blocked: [],
    gearVersion: 2,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const next = async () => {
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onDone(profile);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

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

  const count = profile.interests.length;

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe">
        <div className="mx-auto flex max-w-5xl items-baseline justify-between px-5 pb-3 lg:px-10">
          <span className="stamp -rotate-2 text-[20px]">Don&apos;t Scroll</span>
        </div>
      </header>

      <main className="paper mx-auto w-full max-w-5xl flex-1 px-5 pt-8 pb-10 lg:px-12 lg:pt-12">
        <div key={step} className="animate-enter">
          <p className="label mb-3">Application · part {step + 1} of {STEPS.length}</p>
          <h1 className="font-serif text-[38px] leading-[1.05] lg:text-[52px]">{STEPS[step].title}</h1>
          <p className="mt-3 mb-8 max-w-xl text-[17px] text-muted lg:mb-12">{STEPS[step].sub}</p>

          {step === 0 && (
            <>
              <p className="-mt-4 mb-8 text-[15px] text-muted lg:-mt-8 lg:mb-12">
                Coming from another device?{" "}
                <button className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink" onClick={() => fileInput.current?.click()}>
                  Restore a backup
                </button>
              </p>
              <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={restore} />
              <InterestPicker value={profile.interests} onChange={(interests) => setProfile({ ...profile, interests })} />
            </>
          )}
          {step === 1 && (
            <KindPicker value={profile.interests} onChange={(interests) => setProfile({ ...profile, interests })} />
          )}
          {step === 2 && <GearPicker value={profile.gear} onChange={(gear) => setProfile({ ...profile, gear })} />}
        </div>
      </main>

      <footer className="pb-safe sticky bottom-0 border-t-2 border-dashed border-line-strong bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 pt-3 lg:px-10">
          <div className="text-sm text-muted">
            {error ? (
              <span className="text-warn">{error}</span>
            ) : step > 0 ? (
              <button className="underline decoration-line-strong underline-offset-4 hover:text-ink" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : (
              <span>{count === 0 ? "Nothing selected yet" : `${count} selected`}</span>
            )}
          </div>
          <Button disabled={count === 0 || saving} onClick={next} className="min-w-36">
            {step < STEPS.length - 1 ? "Continue" : saving ? "Saving…" : "Finish"}
          </Button>
        </div>
      </footer>
    </div>
  );
}

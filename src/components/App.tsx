"use client";

import { useCallback, useEffect, useState } from "react";
import { localStore, requestPersistentStorage } from "@/lib/store/local";
import type { DataStore } from "@/lib/store/types";
import type { Completion, Profile, SuggestionEvent } from "@/lib/types";
import NowScreen from "./NowScreen";
import Onboarding from "./Onboarding";
import SettingsScreen from "./SettingsScreen";
import StatsScreen from "./StatsScreen";
import { Button, Loading, cx } from "./ui";

type Tab = "now" | "log" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "now", label: "Now" },
  { id: "log", label: "Log" },
  { id: "settings", label: "Settings" },
];

interface Data {
  profile: Profile | null;
  completions: Completion[];
  events: SuggestionEvent[];
}

export default function App() {
  useEffect(() => {
    requestPersistentStorage();
  }, []);
  return <Main store={localStore} />;
}

function Main({ store }: { store: DataStore }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("now");
  /** Open Settings scrolled to Gear (from the home screen's gear list). */
  const [focusGear, setFocusGear] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [profile, completions, events] = await Promise.all([
        store.getProfile(),
        store.getCompletions(),
        store.getEvents(14),
      ]);
      setData({ profile, completions, events });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your data.");
    }
  }, [store]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
    load();
  }, [load]);

  const saveProfile = async (profile: Profile) => {
    await store.saveProfile(profile);
    setData((d) => (d ? { ...d, profile } : d));
  };

  const go = (t: Tab) => {
    setFocusGear(false);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  if (error)
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-muted">{error}</p>
        <Button variant="secondary" onClick={load}>
          Try again
        </Button>
      </div>
    );
  if (!data) return <Loading />;
  if (!data.profile) return <Onboarding onDone={saveProfile} />;

  const profile = data.profile;

  return (
    <div className="flex flex-1 flex-col">
      <header className="pt-safe">
        <div className="mx-auto flex max-w-6xl items-end justify-between px-4 pt-1 pb-2.5 lg:px-8 lg:pt-5 lg:pb-0">
          <button onClick={() => go("now")} className="mb-0 lg:mb-4" aria-label="Don't Scroll, home">
            <span className="stamp -rotate-2 text-[19px] lg:text-[28px]">Don&apos;t Scroll</span>
          </button>
          {/* Folder tabs on desktop. */}
          <nav className="hidden items-end gap-1.5 lg:flex" aria-label="Main">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cx(
                  "rounded-t-[6px] px-6 text-[15px] font-bold tracking-[0.08em] uppercase transition-[padding,background-color]",
                  tab === t.id
                    ? "bg-bg pt-3 pb-3 text-ink"
                    : "bg-surface-2/70 pt-2 pb-2 text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="paper mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-6 pb-28 sm:px-8 lg:mb-10 lg:rounded-b-[4px] lg:rounded-tl-[4px] lg:px-14 lg:pt-12 lg:pb-16">
        {tab === "now" && (
          <NowScreen
            store={store}
            profile={profile}
            completions={data.completions}
            events={data.events}
            onProfileChange={saveProfile}
            onEvent={(e) => setData((d) => d && { ...d, events: [...d.events, e] })}
            onCompletion={(c) => setData((d) => d && { ...d, completions: [...d.completions, c] })}
            onEditGear={() => {
              setFocusGear(true);
              setTab("settings");
            }}
          />
        )}
        {tab === "log" && (
          <StatsScreen
            profile={profile}
            completions={data.completions}
            onDelete={async (id) => {
              await store.deleteCompletion(id);
              setData((d) => d && { ...d, completions: d.completions.filter((c) => c.id !== id) });
            }}
          />
        )}
        {tab === "settings" && (
          <SettingsScreen
            profile={profile}
            completionCount={data.completions.length}
            onSave={saveProfile}
            focusGear={focusGear}
          />
        )}
      </main>

      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t-2 border-dashed border-line-strong bg-surface lg:hidden"
        aria-label="Main"
      >
        <div className="mx-auto grid max-w-2xl grid-cols-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cx(
                "py-3 text-[15px] font-bold tracking-[0.08em] uppercase transition-colors",
                tab === t.id ? "text-accent" : "text-muted",
              )}
            >
              {tab === t.id ? `[ ${t.label} ]` : t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

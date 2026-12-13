"use client";

import { BarChart3, Settings, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { localStore, requestPersistentStorage } from "@/lib/store/local";
import type { DataStore } from "@/lib/store/types";
import type { Completion, Profile, SuggestionEvent } from "@/lib/types";
import NowScreen from "./NowScreen";
import Onboarding from "./Onboarding";
import SettingsScreen from "./SettingsScreen";
import StatsScreen from "./StatsScreen";
import { Button, Spinner, cx } from "./ui";

type Tab = "now" | "stats" | "settings";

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

  if (error)
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-muted">{error}</p>
        <Button variant="secondary" onClick={load}>
          Try again
        </Button>
      </div>
    );
  if (!data) return <Spinner />;
  if (!data.profile) return <Onboarding onDone={saveProfile} />;

  const profile = data.profile;

  return (
    <div className="flex flex-1 flex-col">
      <main className="pt-safe mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-28">
        {tab === "now" && (
          <NowScreen
            store={store}
            profile={profile}
            completions={data.completions}
            events={data.events}
            onProfileChange={saveProfile}
            onEvent={(e) => setData((d) => d && { ...d, events: [...d.events, e] })}
            onCompletion={(c) => setData((d) => d && { ...d, completions: [...d.completions, c] })}
          />
        )}
        {tab === "stats" && (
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
          <SettingsScreen profile={profile} completionCount={data.completions.length} onSave={saveProfile} />
        )}
      </main>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/85 backdrop-blur-lg">
        <div className="mx-auto grid max-w-md grid-cols-3 pt-2">
          {(
            [
              { id: "now", label: "Now", Icon: Sparkles },
              { id: "stats", label: "Stats", Icon: BarChart3 },
              { id: "settings", label: "Settings", Icon: Settings },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={cx(
                "flex flex-col items-center gap-1 py-1.5 text-[11px] font-medium transition",
                tab === id ? "text-ink" : "text-faint hover:text-muted",
              )}
            >
              <Icon size={22} strokeWidth={tab === id ? 2.2 : 1.8} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

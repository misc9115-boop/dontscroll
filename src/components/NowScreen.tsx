"use client";

import { Check, Clock, MapPin, RefreshCw, Sparkles, Wallet, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ACTIVITIES, ACTIVITY_BY_ID } from "@/lib/activities";
import {
  BUDGET_OPTIONS,
  CATEGORY_BY_ID,
  COST_LABEL,
  ENERGY_LABEL,
  ENERGY_OPTIONS,
  PLACE_OPTIONS,
  SKIP_REASONS,
  TIME_OPTIONS,
} from "@/lib/catalog";
import { applySkip, emptySession, pickActivity, timeOfDay, type Pick, type SessionState } from "@/lib/picker";
import type { DataStore } from "@/lib/store/types";
import type {
  Activity,
  CheckIn,
  Completion,
  Conditions,
  Profile,
  SkipReason,
  SuggestionEvent,
  Weather,
} from "@/lib/types";
import { describeWeather, formatTemp, getWeather } from "@/lib/weather";
import { Button, Segmented, Sheet, Tag, cx } from "./ui";

const CHECKIN_KEY = "ds.checkin";
const ACTIVE_KEY = "ds.active";
const DEFAULT_CHECKIN: CheckIn = { minutes: 15, budget: 0, energy: 2, place: "home" };

interface ActiveState {
  activityId: string;
  acceptedAt: string;
}

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function timeRange(a: Activity) {
  const fmt = (m: number) => (m >= 60 ? `${+(m / 60).toFixed(1)} hr` : `${m} min`);
  return a.minMinutes === a.maxMinutes ? fmt(a.minMinutes) : `${fmt(a.minMinutes)}–${fmt(a.maxMinutes)}`;
}

export default function NowScreen({
  store,
  profile,
  completions,
  events,
  onProfileChange,
  onEvent,
  onCompletion,
}: {
  store: DataStore;
  profile: Profile;
  completions: Completion[];
  events: SuggestionEvent[];
  onProfileChange: (p: Profile) => Promise<void>;
  onEvent: (e: SuggestionEvent) => void;
  onCompletion: (c: Completion) => void;
}) {
  const [checkIn, setCheckIn] = useState<CheckIn>(DEFAULT_CHECKIN);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherState, setWeatherState] = useState<"idle" | "loading" | "off">("idle");
  const [phase, setPhase] = useState<"checkin" | "suggest" | "active">("checkin");
  const [pick, setPick] = useState<Pick | null>(null);
  const [session, setSession] = useState<SessionState>(emptySession);
  const [note, setNote] = useState<string | null>(null);
  const [active, setActive] = useState<ActiveState | null>(null);
  const [skipOpen, setSkipOpen] = useState(false);
  const [didItOpen, setDidItOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Restore last check-in and any activity in progress.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading localStorage after mount
    setCheckIn({ ...DEFAULT_CHECKIN, ...loadJSON<Partial<CheckIn>>(CHECKIN_KEY, {}) });
    const saved = loadJSON<ActiveState | null>(ACTIVE_KEY, null);
    if (saved && ACTIVITY_BY_ID[saved.activityId]) {
      setActive(saved);
      setPhase("active");
    }
  }, []);

  const loadWeather = useCallback(async () => {
    setWeatherState("loading");
    const w = await getWeather();
    setWeather(w);
    setWeatherState(w ? "idle" : "off");
  }, []);

  // Fetch weather automatically only if location was already allowed.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted") loadWeather();
        else setWeatherState("off");
      })
      .catch(() => setWeatherState("off"));
  }, [loadWeather]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const updateCheckIn = (patch: Partial<CheckIn>) => {
    const next = { ...checkIn, ...patch };
    setCheckIn(next);
    localStorage.setItem(CHECKIN_KEY, JSON.stringify(next));
  };

  const conditions = (): Conditions => ({ now: new Date(), weather });

  const decide = (ci: CheckIn, s: SessionState, p: Profile = profile) => {
    const result = pickActivity({
      activities: ACTIVITIES,
      profile: p,
      checkIn: ci,
      conditions: conditions(),
      completions,
      events,
      session: s,
    });
    setPick(result);
    setPhase("suggest");
  };

  const start = () => {
    const s = emptySession();
    setSession(s);
    setNote(null);
    decide(checkIn, s);
  };

  const logEvent = async (activity: Activity, outcome: SuggestionEvent["outcome"], skipReason: SkipReason | null) => {
    try {
      const ev = await store.addEvent({
        activityId: activity.id,
        category: activity.category,
        outcome,
        skipReason,
        context: { ...checkIn, timeOfDay: timeOfDay(new Date()), weatherCode: weather?.code ?? null },
      });
      onEvent(ev);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    }
  };

  const skip = async (reason: SkipReason) => {
    if (!pick) return;
    setSkipOpen(false);
    const r = applySkip(checkIn, session, pick.activity, reason);
    let nextProfile = profile;
    if (r.block) {
      nextProfile = { ...profile, blocked: [...profile.blocked, pick.activity.id] };
      await onProfileChange(nextProfile).catch(() => undefined);
    }
    void logEvent(pick.activity, "skipped", reason);
    updateCheckIn(r.checkIn);
    setSession(r.session);
    setNote(r.note);
    decide(r.checkIn, r.session, nextProfile);
  };

  const accept = () => {
    if (!pick) return;
    void logEvent(pick.activity, "accepted", null);
    const a = { activityId: pick.activity.id, acceptedAt: new Date().toISOString() };
    setActive(a);
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(a));
    setPhase("active");
  };

  const clearActive = () => {
    setActive(null);
    localStorage.removeItem(ACTIVE_KEY);
    setPhase("checkin");
  };

  const saveDidIt = async (minutes: number | null, text: string | null) => {
    const activity = active && ACTIVITY_BY_ID[active.activityId];
    if (!activity) return;
    const c = await store.addCompletion({ activityId: activity.id, category: activity.category, minutes, note: text });
    onCompletion(c);
    setDidItOpen(false);
    clearActive();
    setToast("Nice. Logged it.");
  };

  const tod = timeOfDay(new Date());
  const wx = weather && describeWeather(weather.code);

  return (
    <div className="flex flex-1 flex-col">
      {/* Conditions bar */}
      <div className="mb-5 flex items-center justify-between text-sm text-muted">
        <span className="capitalize">{tod}</span>
        {weather && wx ? (
          <span>
            {wx.icon} {formatTemp(weather.temperatureC)} · {wx.label}
          </span>
        ) : weatherState === "loading" ? (
          <span>Getting weather…</span>
        ) : weatherState === "off" ? (
          <button onClick={loadWeather} className="flex items-center gap-1 text-accent hover:underline">
            <MapPin size={14} /> Add weather
          </button>
        ) : null}
      </div>

      {error && (
        <p className="mb-4 rounded-xl bg-warn/10 px-3 py-2 text-sm text-warn" onClick={() => setError(null)}>
          {error}
        </p>
      )}

      {phase === "checkin" && (
        <div className="animate-rise flex flex-1 flex-col">
          <h1 className="text-3xl font-semibold tracking-tight">Put the phone down.</h1>
          <p className="mt-1.5 mb-6 text-muted">Tell me where you&apos;re at and I&apos;ll pick something.</p>
          <div className="space-y-5">
            <Segmented label="Time" options={TIME_OPTIONS} value={checkIn.minutes} onChange={(minutes) => updateCheckIn({ minutes })} />
            <Segmented label="Budget" options={BUDGET_OPTIONS} value={checkIn.budget} onChange={(budget) => updateCheckIn({ budget })} />
            <Segmented label="Energy" options={ENERGY_OPTIONS} value={checkIn.energy} onChange={(energy) => updateCheckIn({ energy })} />
            <Segmented label="Where" options={PLACE_OPTIONS} value={checkIn.place} onChange={(place) => updateCheckIn({ place })} />
          </div>
          <div className="flex-1" />
          <div className="above-nav sticky z-10 -mx-5 mt-6 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-4 pb-1">
            <Button className="w-full py-4 text-base" onClick={start}>
              <Sparkles size={18} /> Decide for me
            </Button>
          </div>
        </div>
      )}

      {phase === "suggest" && (
        <div className="flex flex-1 flex-col">
          {pick ? (
            <SuggestionCard key={pick.activity.id} pick={pick} note={note} />
          ) : (
            <div className="animate-rise flex flex-1 flex-col items-center justify-center text-center">
              <div className="text-4xl">🤷</div>
              <h2 className="mt-4 text-xl font-semibold">Nothing fits right now</h2>
              <p className="mt-2 max-w-xs text-sm text-muted">
                Try more time, a bigger budget, more energy, or a different place. You can also add categories or gear in Settings.
              </p>
            </div>
          )}
          <div className="flex-1" />
          <div className="above-nav sticky z-10 -mx-5 mt-6 space-y-2.5 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-4 pb-1">
            {pick && (
              <Button className="w-full py-4 text-base" onClick={accept}>
                Let&apos;s go
              </Button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => setPhase("checkin")}>
                Change
              </Button>
              <Button variant="secondary" disabled={!pick} onClick={() => setSkipOpen(true)}>
                <RefreshCw size={16} /> Skip
              </Button>
            </div>
          </div>
        </div>
      )}

      {phase === "active" && active && ACTIVITY_BY_ID[active.activityId] && (
        <ActiveCard
          activity={ACTIVITY_BY_ID[active.activityId]}
          onDidIt={() => setDidItOpen(true)}
          onAbandon={clearActive}
        />
      )}

      <Sheet open={skipOpen} onClose={() => setSkipOpen(false)} title="Why skip?">
        <div className="grid grid-cols-2 gap-2.5 pb-2">
          {SKIP_REASONS.map((r) => (
            <button
              key={r.value}
              onClick={() => skip(r.value)}
              className="rounded-2xl border border-line bg-surface-2 p-3.5 text-left transition hover:border-accent active:scale-[0.98]"
            >
              <div className="text-sm font-semibold">{r.label}</div>
              <div className="mt-0.5 text-xs text-muted">{r.hint}</div>
            </button>
          ))}
        </div>
      </Sheet>

      <DidItSheet
        open={didItOpen}
        activity={active ? ACTIVITY_BY_ID[active.activityId] : null}
        onClose={() => setDidItOpen(false)}
        onSave={saveDidIt}
      />

      {toast && (
        <div className="animate-rise fixed inset-x-0 top-[calc(env(safe-area-inset-top)+1rem)] z-40 mx-auto w-fit rounded-full bg-good px-4 py-2 text-sm font-semibold text-bg">
          <Check size={14} className="-mt-0.5 mr-1 inline" />
          {toast}
        </div>
      )}
    </div>
  );
}

function ActivityMeta({ activity }: { activity: Activity }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Tag>
        <Clock size={12} className="mr-1" />
        {timeRange(activity)}
      </Tag>
      <Tag>
        <Wallet size={12} className="mr-1" />
        {COST_LABEL[activity.cost]}
      </Tag>
      <Tag>
        <Zap size={12} className="mr-1" />
        {ENERGY_LABEL[activity.energy]}
      </Tag>
    </div>
  );
}

function SuggestionCard({ pick, note }: { pick: Pick; note: string | null }) {
  const { activity } = pick;
  const cat = CATEGORY_BY_ID[activity.category];
  return (
    <div className="animate-rise">
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Your next move</p>
      <div className="rounded-3xl border border-line bg-gradient-to-b from-surface-2 to-surface p-6">
        <div className="mb-5 flex items-center justify-between">
          <span className="text-sm text-muted">
            {cat.emoji} {cat.name}
          </span>
          {note && <Tag tone="accent">{note}</Tag>}
        </div>
        <h2 className="text-[28px] leading-tight font-semibold tracking-tight">{activity.name}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{activity.howTo}</p>
        <div className="mt-6">
          <ActivityMeta activity={activity} />
        </div>
        <p className="mt-5 flex items-center gap-1.5 border-t border-line pt-4 text-sm text-accent">
          <Sparkles size={14} /> {pick.reason}
        </p>
      </div>
    </div>
  );
}

function ActiveCard({
  activity,
  onDidIt,
  onAbandon,
}: {
  activity: Activity;
  onDidIt: () => void;
  onAbandon: () => void;
}) {
  const cat = CATEGORY_BY_ID[activity.category];
  return (
    <div className="animate-rise flex flex-1 flex-col">
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-good">In progress</p>
      <div className="rounded-3xl border border-good/30 bg-surface p-6">
        <span className="text-sm text-muted">
          {cat.emoji} {cat.name}
        </span>
        <h2 className="mt-4 text-[28px] leading-tight font-semibold tracking-tight">{activity.name}</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{activity.howTo}</p>
        <div className="mt-6">
          <ActivityMeta activity={activity} />
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-faint">Close the app and go do it. Come back when you&apos;re done.</p>
      <div className="flex-1" />
      <div className="above-nav sticky z-10 -mx-5 mt-6 space-y-2.5 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-4 pb-1">
        <Button className="w-full bg-good py-4 text-base" onClick={onDidIt}>
          <Check size={18} /> Did it
        </Button>
        <Button variant="ghost" className="w-full" onClick={onAbandon}>
          Pick something else
        </Button>
      </div>
    </div>
  );
}

const MINUTE_CHIPS = [5, 10, 15, 20, 30, 45, 60, 90];

function DidItSheet({
  open,
  activity,
  onClose,
  onSave,
}: {
  open: boolean;
  activity: Activity | null;
  onClose: () => void;
  onSave: (minutes: number | null, note: string | null) => Promise<void>;
}) {
  const [minutes, setMinutes] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset form each time the sheet opens
    setMinutes(null);
    setText("");
    setError(null);
    setSaving(false);
  }, [open]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(minutes, text.trim() || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={activity ? `Done: ${activity.name}` : "Done"}>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">How long? (optional)</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {MINUTE_CHIPS.map((m) => (
          <button
            key={m}
            onClick={() => setMinutes(minutes === m ? null : m)}
            aria-pressed={minutes === m}
            className={cx(
              "rounded-full border px-3.5 py-1.5 text-sm transition",
              minutes === m ? "border-accent bg-accent/15 text-ink" : "border-line text-muted hover:text-ink",
            )}
          >
            {m} min
          </button>
        ))}
      </div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">What did you do? (optional)</p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="e.g. Nailed the G to C change"
        className="mb-5 w-full resize-none rounded-2xl border border-line bg-bg px-4 py-3 text-[15px] outline-none placeholder:text-faint focus:border-accent"
      />
      {error && <p className="mb-3 text-sm text-warn">{error}</p>}
      <Button className="mb-2 w-full" disabled={saving} onClick={save}>
        {saving ? "Saving…" : "Log it"}
      </Button>
    </Sheet>
  );
}

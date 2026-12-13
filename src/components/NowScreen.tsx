"use client";

import { useCallback, useEffect, useState } from "react";
import { ACTIVITIES, ACTIVITY_BY_ID } from "@/lib/activities";
import {
  BUDGET_OPTIONS,
  CATEGORY_BY_ID,
  COST_LABEL,
  ENERGY_LABEL,
  ENERGY_OPTIONS,
  INTEREST_BY_ID,
  PLACE_OPTIONS,
  SKIP_REASONS,
  TIME_OPTIONS,
} from "@/lib/catalog";
import { applySkip, emptySession, fits, pickActivity, timeOfDay, type Pick as Suggestion, type SessionState } from "@/lib/picker";
import type { DataStore } from "@/lib/store/types";
import type { Activity, CheckIn, Completion, Profile, SkipReason, SuggestionEvent, Weather } from "@/lib/types";
import { timeRange } from "@/lib/format";
import { describeWeather, formatTemp, getWeather } from "@/lib/weather";
import { Button, Segmented, Sheet, cx } from "./ui";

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

/** "Music / Guitar", using the first of the activity's interests the user picked. */
function kicker(activity: Activity, profile: Profile) {
  const id = activity.interests.find((i) => profile.interests.some((p) => p.id === i)) ?? activity.interests[0];
  return `${CATEGORY_BY_ID[activity.category].name} / ${INTEREST_BY_ID[id].name}`;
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
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherState, setWeatherState] = useState<"idle" | "loading" | "off">("idle");
  const [phase, setPhase] = useState<"checkin" | "suggest" | "active">("checkin");
  const [pick, setPick] = useState<Suggestion | null>(null);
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
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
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
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const updateCheckIn = (patch: Partial<CheckIn>) => {
    const next = { ...checkIn, ...patch };
    setCheckIn(next);
    localStorage.setItem(CHECKIN_KEY, JSON.stringify(next));
  };

  const decide = (ci: CheckIn, s: SessionState, p: Profile = profile) => {
    const current = new Date();
    setNow(current);
    setPick(
      pickActivity({
        activities: ACTIVITIES,
        profile: p,
        checkIn: ci,
        conditions: { now: current, weather },
        completions,
        events,
        session: s,
      }),
    );
    setPhase("suggest");
  };

  const start = () => {
    if (active) {
      setActive(null);
      localStorage.removeItem(ACTIVE_KEY);
    }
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
    setToast("Saved to your log.");
  };

  const tod = timeOfDay(now);
  const wx = weather && describeWeather(weather.code);
  const activeActivity = active ? ACTIVITY_BY_ID[active.activityId] : null;
  const fitCount = ACTIVITIES.filter((a) =>
    fits(a, { profile, checkIn, conditions: { now, weather }, completions, events, session: emptySession() }),
  ).length;

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(320px,380px)_1fr] lg:gap-16 lg:pt-4">
      {/* ── Check-in ── */}
      <section className={cx("flex flex-1 flex-col", phase !== "checkin" && "hidden lg:flex")}>
        <div className="label mb-5 flex items-center gap-2">
          <span>{tod}</span>
          <span className="text-faint">·</span>
          {weather && wx ? (
            <span>
              {formatTemp(weather.temperatureC)} {wx.label}
            </span>
          ) : weatherState === "loading" ? (
            <span>Checking weather</span>
          ) : weatherState === "off" ? (
            <button onClick={loadWeather} className="underline decoration-line-strong underline-offset-4 hover:text-ink">
              Add weather
            </button>
          ) : null}
        </div>

        <h1 className="font-serif text-[40px] leading-[1.02] lg:text-[56px]">Before you scroll.</h1>
        <p className="mt-2 mb-6 text-[17px] text-muted lg:mt-3 lg:mb-8">Four quick answers, then one thing to do.</p>

        <div className="space-y-4 lg:space-y-5">
          <Segmented label="Time" options={TIME_OPTIONS} value={checkIn.minutes} onChange={(minutes) => updateCheckIn({ minutes })} />
          <Segmented label="Budget" options={BUDGET_OPTIONS} value={checkIn.budget} onChange={(budget) => updateCheckIn({ budget })} />
          <Segmented label="Energy" options={ENERGY_OPTIONS} value={checkIn.energy} onChange={(energy) => updateCheckIn({ energy })} />
          <Segmented label="Where" options={PLACE_OPTIONS} value={checkIn.place} onChange={(place) => updateCheckIn({ place })} />
        </div>

        <div className="flex-1 lg:hidden" />
        <div className="above-nav sticky z-10 -mx-5 mt-8 border-t border-line bg-bg px-5 pt-3 pb-2 lg:static lg:mx-0 lg:border-0 lg:p-0">
          <Button className="w-full py-3.5 text-base" onClick={start}>
            {phase === "checkin" ? "Pick something" : "Pick again"}
          </Button>
        </div>
      </section>

      {/* ── Result ── */}
      <section
        className={cx(
          "flex flex-1 flex-col lg:min-h-[520px] lg:border-l lg:border-line lg:pl-16",
          phase === "checkin" && "hidden lg:flex",
        )}
      >
        {error && (
          <p className="mb-4 border-l-2 border-warn pl-3 text-sm text-warn" onClick={() => setError(null)}>
            {error}
          </p>
        )}

        {phase === "checkin" && (
          <div className="animate-enter max-w-xl">
            <p className="label mb-6">Your pick</p>
            <p className="font-serif text-4xl leading-tight text-faint">
              Answer the four questions and you&apos;ll get one thing to do. No list to scroll through.
            </p>
            <p className="mt-8 font-mono text-sm text-muted">
              {fitCount} {fitCount === 1 ? "activity fits" : "activities fit"} right now.
            </p>
          </div>
        )}

        {phase === "suggest" &&
          (pick ? (
            <article key={pick.activity.id} className="animate-enter flex flex-1 flex-col">
              <div className="label mb-5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-accent">Do this</span>
                <span className="text-faint">·</span>
                <span>{kicker(pick.activity, profile)}</span>
                {note && (
                  <>
                    <span className="text-faint">·</span>
                    <span className="text-ink">{note}</span>
                  </>
                )}
              </div>
              <ActivityBody activity={pick.activity} />
              <p className="mt-6 border-l-2 border-accent pl-3 font-serif text-xl italic text-muted">{pick.reason}</p>
              <div className="flex-1 lg:hidden" />
              <div className="above-nav sticky z-10 -mx-5 mt-8 border-t border-line bg-bg px-5 pt-3 pb-2 lg:static lg:mx-0 lg:mt-12 lg:border-0 lg:p-0">
                <div className="grid grid-cols-2 gap-2.5 lg:flex lg:gap-3">
                  <Button className="col-span-2 py-3.5 text-base lg:min-w-40" onClick={accept}>
                    Start
                  </Button>
                  <Button variant="secondary" className="lg:min-w-32" onClick={() => setSkipOpen(true)}>
                    Skip
                  </Button>
                  <Button variant="secondary" className="lg:hidden" onClick={() => setPhase("checkin")}>
                    Change answers
                  </Button>
                </div>
              </div>
            </article>
          ) : (
            <div className="animate-enter flex flex-1 flex-col">
              <p className="label mb-5">Your pick</p>
              <h2 className="font-serif text-[40px] leading-tight lg:text-5xl">Nothing fits right now.</h2>
              <p className="mt-4 max-w-md text-[17px] text-muted">
                Try more time, a bigger budget, more energy, or a different place. You can also add interests or gear in
                Settings.
              </p>
              <div className="flex-1 lg:hidden" />
              <div className="above-nav sticky -mx-5 mt-8 border-t border-line bg-bg px-5 pt-3 pb-2 lg:hidden">
                <Button variant="secondary" className="w-full" onClick={() => setPhase("checkin")}>
                  Change answers
                </Button>
              </div>
            </div>
          ))}

        {phase === "active" && activeActivity && active && (
          <article className="animate-enter flex flex-1 flex-col">
            <div className="label mb-5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-accent">In progress</span>
              <span className="text-faint">·</span>
              <span>
                Started {new Date(active.acceptedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </span>
            </div>
            <ActivityBody activity={activeActivity} />
            <p className="mt-8 text-[15px] text-muted">Put the phone down and go do it. Come back when you&apos;re done.</p>
            <div className="flex-1 lg:hidden" />
            <div className="above-nav sticky z-10 -mx-5 mt-8 border-t border-line bg-bg px-5 pt-3 pb-2 lg:static lg:mx-0 lg:mt-12 lg:border-0 lg:p-0">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-6">
                <Button className="py-3.5 text-base lg:min-w-40" onClick={() => setDidItOpen(true)}>
                  I did it
                </Button>
                <Button variant="ghost" onClick={clearActive}>
                  Drop it
                </Button>
              </div>
            </div>
          </article>
        )}
      </section>

      <Sheet open={skipOpen} onClose={() => setSkipOpen(false)} title="Why not this one?">
        <ul className="mb-2 border-t border-line">
          {SKIP_REASONS.map((r) => (
            <li key={r.value} className="border-b border-line">
              <button
                onClick={() => skip(r.value)}
                className="flex w-full items-baseline justify-between gap-4 py-3.5 text-left transition-colors hover:text-accent"
              >
                <span className="text-[17px]">{r.label}</span>
                <span className="text-right text-sm text-muted">{r.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>

      <DidItSheet open={didItOpen} activity={activeActivity} onClose={() => setDidItOpen(false)} onSave={saveDidIt} />

      {toast && (
        <div
          role="status"
          className="animate-enter fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-40 mx-auto w-fit rounded-[3px] bg-ink px-4 py-2 text-sm text-bg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function ActivityBody({ activity }: { activity: Activity }) {
  return (
    <>
      <h2 className="font-serif text-[44px] leading-[1.02] lg:text-[72px] lg:leading-[0.98]">{activity.name}</h2>
      <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted lg:text-lg">{activity.howTo}</p>
      <p className="mt-6 flex flex-wrap gap-x-2 font-mono text-[13px] text-ink">
        <span>{timeRange(activity)}</span>
        <span className="text-faint">/</span>
        <span>{COST_LABEL[activity.cost]}</span>
        <span className="text-faint">/</span>
        <span>{ENERGY_LABEL[activity.energy]}</span>
      </p>
    </>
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
    <Sheet open={open} onClose={onClose} title="Nice. Log it?">
      {activity && <p className="-mt-3 mb-5 text-muted">{activity.name}</p>}
      <p className="label mb-2">How long (optional)</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {MINUTE_CHIPS.map((m) => (
          <button
            key={m}
            onClick={() => setMinutes(minutes === m ? null : m)}
            aria-pressed={minutes === m}
            className={cx(
              "rounded-[3px] border px-3 py-1.5 font-mono text-sm transition-colors",
              minutes === m ? "border-ink bg-ink text-bg" : "border-line-strong text-muted hover:border-ink hover:text-ink",
            )}
          >
            {m}m
          </button>
        ))}
      </div>
      <label className="label mb-2 block" htmlFor="did-it-note">
        Notes (optional)
      </label>
      <textarea
        id="did-it-note"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder="What did you do? How did it go?"
        className="mb-5 w-full resize-none rounded-[3px] border border-line-strong bg-bg px-3 py-2.5 text-[15px] outline-none placeholder:text-faint focus:border-ink focus-visible:outline-none"
      />
      {error && <p className="mb-3 text-sm text-warn">{error}</p>}
      <Button className="mb-2 w-full" disabled={saving} onClick={save}>
        {saving ? "Saving…" : "Save to log"}
      </Button>
    </Sheet>
  );
}

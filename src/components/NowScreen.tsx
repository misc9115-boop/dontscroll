"use client";

import { useCallback, useEffect, useState } from "react";
import { ACTIVITIES, ACTIVITY_BY_ID } from "@/lib/activities";
import {
  BUDGET_OPTIONS,
  CATEGORY_BY_ID,
  GEAR,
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
import type { Activity, CheckIn, Completion, GearId, Profile, SkipReason, SuggestionEvent, Weather } from "@/lib/types";
import { timeRange } from "@/lib/format";
import { describeWeather, formatTemp, getWeather } from "@/lib/weather";
import { Chip } from "./ProfileFields";
import { Barcode, Button, CheckMark, Segmented, Sheet, cx } from "./ui";

const CHECKIN_KEY = "ds.checkin";
/** Running ticket number, printed on each pick. */
const SERIAL_KEY = "ds.serial";
const ACTIVE_KEY = "ds.active";
/** Suggestions shown in the last day, so reopening the app doesn't repeat them. */
const SHOWN_KEY = "ds.shown";
const SHOWN_TTL = 24 * 60 * 60 * 1000;

interface ShownEntry {
  id: string;
  at: number;
}

function recentShown(): ShownEntry[] {
  const cutoff = Date.now() - SHOWN_TTL;
  return loadJSON<ShownEntry[]>(SHOWN_KEY, []).filter((e) => e && typeof e.id === "string" && e.at > cutoff);
}

function rememberShown(id: string) {
  const list = [...recentShown().filter((e) => e.id !== id), { id, at: Date.now() }].slice(-40);
  localStorage.setItem(SHOWN_KEY, JSON.stringify(list));
}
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

/** Collapsible "what do you have with you" list on the check-in. */
function GearWithYou({
  owned,
  away,
  onChange,
  onEdit,
}: {
  owned: GearId[];
  away: GearId[];
  onChange: (away: GearId[]) => void;
  onEdit: () => void;
}) {
  const [open, setOpen] = useState(false);
  const items = GEAR.filter((g) => owned.includes(g.id));
  const withMe = items.filter((g) => !away.includes(g.id));
  const summary =
    items.length === 0
      ? "None added"
      : withMe.length === items.length
        ? `All ${items.length}`
        : withMe.length === 0
          ? "None right now"
          : `${withMe.length} of ${items.length}`;
  const toggle = (id: GearId) => onChange(away.includes(id) ? away.filter((g) => g !== id) : [...away, id]);

  return (
    <div className="border-2 border-ink bg-ticket">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-2 lg:py-2.5"
      >
        <span className="label">Gear with you</span>
        <span className="ml-auto truncate text-[15px] text-muted">{summary}</span>
        <span aria-hidden className="font-mono text-muted">
          {open ? "−" : "+"}
        </span>
      </button>
      {open && (
        <div className="animate-enter border-t-2 border-dashed border-line-strong px-3 pt-3 pb-3">
          {items.length > 0 ? (
            <>
              <p className="mb-2.5 text-sm text-muted">Turn off anything you don&apos;t have right now.</p>
              <div className="flex flex-wrap gap-1.5">
                {items.map((g) => (
                  <Chip key={g.id} small on={!away.includes(g.id)} onClick={() => toggle(g.id)}>
                    {g.name}
                  </Chip>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">You haven&apos;t added any gear yet.</p>
          )}
          <button type="button" onClick={onEdit} className="label mt-3 underline decoration-line-strong underline-offset-4 hover:text-ink">
            {items.length > 0 ? "Edit what you own" : "Add gear"}
          </button>
        </div>
      )}
    </div>
  );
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
  onEditGear,
}: {
  store: DataStore;
  profile: Profile;
  completions: Completion[];
  events: SuggestionEvent[];
  onProfileChange: (p: Profile) => Promise<void>;
  onEvent: (e: SuggestionEvent) => void;
  onCompletion: (c: Completion) => void;
  onEditGear: () => void;
}) {
  const [checkIn, setCheckIn] = useState<CheckIn>(DEFAULT_CHECKIN);
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherState, setWeatherState] = useState<"idle" | "loading" | "off">("idle");
  const [phase, setPhase] = useState<"checkin" | "suggest" | "active">("checkin");
  const [pick, setPick] = useState<Suggestion | null>(null);
  const [session, setSession] = useState<SessionState>(emptySession);
  const [serial, setSerial] = useState(0);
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
    setSerial(loadJSON<number>(SERIAL_KEY, 0));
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
    const shown = [...new Set([...(s.shown ?? []), ...recentShown().map((e) => e.id)])];
    const next = pickActivity({
      activities: ACTIVITIES,
      profile: p,
      checkIn: ci,
      conditions: { now: current, weather },
      completions,
      events,
      session: { ...s, shown },
    });
    if (next) {
      rememberShown(next.activity.id);
      const n = loadJSON<number>(SERIAL_KEY, 0) + 1;
      localStorage.setItem(SERIAL_KEY, JSON.stringify(n));
      setSerial(n);
    }
    setSession({ ...s, shown: next ? [...shown, next.activity.id] : shown });
    setPick(next);
    setPhase("suggest");
  };

  const start = () => {
    if (active) {
      setActive(null);
      localStorage.removeItem(ACTIVE_KEY);
    }
    setNote(null);
    decide(checkIn, emptySession());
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

        <h1 className="font-serif text-[32px] leading-[1.05] sm:text-[38px] lg:text-[50px]">Before you scroll.</h1>
        <p className="mt-2 mb-5 text-[15px] text-muted sm:text-[16px] lg:mt-3 lg:mb-8">Fill in the form. Get one ticket. Go do it.</p>

        <div className="space-y-3.5 sm:space-y-4 lg:space-y-5">
          <Segmented label="Time" options={TIME_OPTIONS} value={checkIn.minutes} onChange={(minutes) => updateCheckIn({ minutes })} />
          <Segmented label="Budget" options={BUDGET_OPTIONS} value={checkIn.budget} onChange={(budget) => updateCheckIn({ budget })} />
          <Segmented label="Energy" options={ENERGY_OPTIONS} value={checkIn.energy} onChange={(energy) => updateCheckIn({ energy })} />
          <Segmented label="Where" options={PLACE_OPTIONS} value={checkIn.place} onChange={(place) => updateCheckIn({ place })} />
          <GearWithYou
            owned={profile.gear}
            away={checkIn.away ?? []}
            onChange={(away) => updateCheckIn({ away })}
            onEdit={onEditGear}
          />
        </div>

        <div className="flex-1 lg:hidden" />
        <div className="above-nav sticky z-10 -mx-5 mt-8 border-t-2 border-dashed border-line-strong bg-bg px-5 pt-3 pb-2 sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:border-0 lg:p-0">
          <Button className="w-full py-3.5 text-base" onClick={start}>
            {phase === "checkin" ? "Print my ticket" : "Print another"}
          </Button>
        </div>
      </section>

      {/* ── Result: a ticket printed out of a slot ── */}
      <section
        className={cx("flex flex-1 flex-col lg:min-h-[560px]", phase === "checkin" && "hidden lg:flex")}
      >
        {error && (
          <p className="mb-4 border-2 border-warn px-3 py-2 text-sm text-warn" onClick={() => setError(null)}>
            {error}
          </p>
        )}

        <div className="mx-auto w-full max-w-xl">
          <div className="printer-slot relative z-10" />
          <div className="px-3 sm:px-5">
            {phase === "checkin" && (
              <div className="animate-enter pt-10 text-center">
                <p className="font-serif text-[28px] leading-tight text-muted">Ready to print.</p>
                <p className="mx-auto mt-3 max-w-sm text-[15px] text-muted">
                  Fill in the form and you get one ticket with one thing on it. No list to scroll through.
                </p>
                <p className="label mt-8">
                  {fitCount} {fitCount === 1 ? "activity fits" : "activities fit"} right now
                </p>
              </div>
            )}

            {phase === "suggest" &&
              (pick ? (
                <div key={`${pick.activity.id}-${serial}`} className="-mt-[7px]">
                  <Ticket
                    activity={pick.activity}
                    kicker={kicker(pick.activity, profile)}
                    serial={serial}
                    when={now}
                    stamp="Your one thing"
                    note={note}
                    reason={pick.reason}
                  />
                </div>
              ) : (
                <div key={`none-${serial}`} className="-mt-[7px]">
                  <div className="ticket-shadow animate-print">
                    <div className="ticket-stub relative px-5 pt-8 pb-6 sm:px-7">
                      <h2 className="font-serif text-[30px] leading-tight">Nothing fits right now.</h2>
                      <p className="mt-3 text-[16px] text-muted">
                        Try more time, a bigger budget, more energy, or a different place. You can also add interests or
                        gear in Settings.
                      </p>
                      <span className="absolute top-3 right-4 rotate-[9deg]">
                        <span className="stamp animate-stamp text-lg">No match</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}

            {phase === "active" && activeActivity && active && (
              <div className="-mt-[7px]">
                <Ticket
                  activity={activeActivity}
                  kicker={kicker(activeActivity, profile)}
                  serial={serial}
                  when={new Date(active.acceptedAt)}
                  stamp="In progress"
                  reason="Put the phone down and go do it. Come back when you're done."
                  printed={false}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 lg:hidden" />
        {phase === "suggest" && (
          <div className="above-nav sticky z-10 -mx-5 mt-8 border-t-2 border-dashed border-line-strong bg-bg px-5 pt-3 pb-2 sm:-mx-8 sm:px-8 lg:static lg:mx-auto lg:mt-10 lg:w-full lg:max-w-xl lg:border-0 lg:p-0">
            {pick ? (
              <div className="grid grid-cols-2 gap-2.5 lg:flex lg:gap-3">
                <Button className="col-span-2 py-3.5 text-base lg:flex-1" onClick={accept}>
                  Start
                </Button>
                <Button variant="secondary" className="lg:min-w-32" onClick={() => setSkipOpen(true)}>
                  Skip
                </Button>
                <Button variant="secondary" className="lg:hidden" onClick={() => setPhase("checkin")}>
                  Change answers
                </Button>
              </div>
            ) : (
              <Button variant="secondary" className="w-full lg:hidden" onClick={() => setPhase("checkin")}>
                Change answers
              </Button>
            )}
          </div>
        )}
        {phase === "active" && (
          <div className="above-nav sticky z-10 -mx-5 mt-8 border-t-2 border-dashed border-line-strong bg-bg px-5 pt-3 pb-2 sm:-mx-8 sm:px-8 lg:static lg:mx-auto lg:mt-10 lg:w-full lg:max-w-xl lg:border-0 lg:p-0">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-6">
              <Button className="py-3.5 text-base lg:flex-1" onClick={() => setDidItOpen(true)}>
                I did it
              </Button>
              <Button variant="ghost" onClick={clearActive}>
                Drop it
              </Button>
            </div>
          </div>
        )}
      </section>

      <Sheet open={skipOpen} onClose={() => setSkipOpen(false)} title="Why not this one?">
        <p className="label mb-1">Reason for return</p>
        <ul className="mb-2">
          {SKIP_REASONS.map((r) => (
            <li key={r.value} className="border-b-2 border-dotted border-line-strong">
              <button
                onClick={() => skip(r.value)}
                className="flex w-full items-baseline gap-3 py-3 text-left transition-colors hover:text-accent"
              >
                <CheckMark on={false} className="size-[14px] translate-y-[2px] border-[1.5px]" />
                <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <span className="text-[16px] font-bold">{r.label}</span>
                  <span className="text-sm text-muted sm:text-right">{r.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>

      <DidItSheet open={didItOpen} activity={activeActivity} onClose={() => setDidItOpen(false)} onSave={saveDidIt} />

      {toast && (
        <div
          role="status"
          className="animate-enter fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-40 mx-auto w-fit border-2 border-ink bg-ticket px-4 py-2 text-sm font-bold shadow-[0_6px_14px_-6px_rgb(40_30_10/0.4)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

const PLACE_LABEL = { home: "Home", out: "Out", work: "Work" } as const;

/** The pick, printed as a ticket stub. */
function Ticket({
  activity,
  kicker,
  serial,
  when,
  stamp,
  note,
  reason,
  printed = true,
}: {
  activity: Activity;
  kicker: string;
  serial: number;
  when: Date;
  stamp: string;
  note?: string | null;
  reason: string;
  /** Run the printing animation (not when reopening an activity in progress). */
  printed?: boolean;
}) {
  const date = when.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  const time = when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <article className={cx("ticket-shadow", printed && "animate-print")}>
      <div className="ticket-stub relative px-5 pt-6 sm:px-8 sm:pt-7">
        <div className="label flex items-baseline justify-between gap-3">
          <span>Admit one</span>
          <span className="tabular-nums">No. {String(serial).padStart(5, "0")}</span>
        </div>
        <div className="label mt-0.5 text-faint">
          {date} · {time}
        </div>

        <div className="perf my-5 [--perf-bg:var(--color-bg)] sm:[--perf-x:42px]" />

        <p className="label text-accent">{kicker}</p>
        <h2 className="mt-2 pr-2 text-[30px] leading-[1.08] font-bold sm:text-[36px] lg:text-[40px]">{activity.name}</h2>
        {note && <p className="mt-2 text-sm font-bold text-accent">* {note}</p>}
        <p className="mt-3 text-[16px] leading-relaxed">{activity.howTo}</p>

        <dl className="mt-5 space-y-1 text-[15px]">
          {(
            [
              ["Time", timeRange(activity)],
              ["Cost", COST_LABEL[activity.cost]],
              ["Energy", ENERGY_LABEL[activity.energy].replace(" energy", "")],
              ["Where", activity.places.map((p) => PLACE_LABEL[p]).join(" / ")],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="leader">
              <dt className="label">{k}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-5 text-[15px] text-muted">
          <span className="label mr-2 text-ink">Note:</span>
          {reason}
        </p>

        <div className="perf mt-6 mb-4 [--perf-bg:var(--color-bg)] sm:[--perf-x:42px]" />
        <Barcode value={`${activity.id}-${serial}`} className="h-9" />
        <p className="label mt-1 text-center text-[10px] tracking-[0.3em] text-faint">{activity.id}</p>

        <span className="pointer-events-none absolute top-[74px] right-3 rotate-[-9deg] sm:right-6">
          <span className={cx("stamp text-[17px] sm:text-[20px]", printed && "animate-stamp")}>{stamp}</span>
        </span>
      </div>
    </article>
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
    <Sheet open={open} onClose={onClose} title="Nice. Log it.">
      {activity && <p className="-mt-1 mb-5 font-bold">{activity.name}</p>}
      <p className="label mb-2">How long (optional)</p>
      <div className="mb-5 flex flex-wrap gap-2">
        {MINUTE_CHIPS.map((m) => (
          <button
            key={m}
            onClick={() => setMinutes(minutes === m ? null : m)}
            aria-pressed={minutes === m}
            className={cx(
              "border-2 px-3 py-1.5 text-sm font-bold transition-colors",
              minutes === m ? "border-ink bg-ink text-ticket" : "border-dashed border-line-strong text-muted hover:border-ink hover:text-ink",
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
        className="mb-5 w-full resize-none border-2 border-ink bg-[repeating-linear-gradient(transparent_0_27px,var(--color-line)_27px_28px)] bg-ticket px-3 py-1 text-[15px] leading-[28px] outline-none placeholder:text-faint focus-visible:outline-none"
      />
      {error && <p className="mb-3 text-sm text-warn">{error}</p>}
      <Button className="mb-2 w-full" disabled={saving} onClick={save}>
        {saving ? "Saving…" : "Save to log"}
      </Button>
    </Sheet>
  );
}

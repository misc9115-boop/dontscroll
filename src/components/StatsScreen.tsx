"use client";

import { useState } from "react";
import { ACTIVITY_BY_ID } from "@/lib/activities";
import { CATEGORY_BY_ID, INTEREST_BY_ID } from "@/lib/catalog";
import type { Completion, InterestId, Profile } from "@/lib/types";
import { Barcode, cx } from "./ui";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Lists show this many rows until you tap "Show all". */
const SHORT_LIST = 6;

function formatMinutes(m: number) {
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

function formatDate(iso: string, now: number) {
  const d = new Date(iso);
  const today = new Date(now);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === new Date(now - DAY_MS).toDateString()) return `Yesterday, ${time}`;
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

/** A receipt line: "LABEL ........ value". */
function Line({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className={cx("leader", big ? "py-1 text-[22px]" : "text-[15px]")}>
      <span className={big ? "font-bold tracking-[0.06em] uppercase" : "label"}>{label}</span>
      <span className="font-bold tabular-nums">{value}</span>
    </div>
  );
}

function ShowAll({ open, onClick, total }: { open: boolean; onClick: () => void; total: number }) {
  return (
    <button type="button" onClick={onClick} className="label mt-4 hover:text-ink">
      {open ? "[ Show less ]" : `[ Show all ${total} ]`}
    </button>
  );
}

export default function StatsScreen({
  profile,
  completions,
  onDelete,
}: {
  profile: Profile;
  completions: Completion[];
  onDelete: (id: string) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [allInterests, setAllInterests] = useState(false);
  const [allRecent, setAllRecent] = useState(false);
  // Captured once when the tab opens so numbers don't shift between re-renders.
  const [now] = useState(() => Date.now());

  const totalMinutes = completions.reduce((s, c) => s + (c.minutes ?? 0), 0);
  const thisWeek = completions.filter((c) => now - new Date(c.completedAt).getTime() <= 7 * DAY_MS).length;

  // Per-interest totals: every chosen interest, plus any with history.
  const rows = new Map<InterestId, { count: number; minutes: number; last: number | null }>();
  for (const i of profile.interests) rows.set(i.id, { count: 0, minutes: 0, last: null });
  for (const c of completions) {
    const interests = ACTIVITY_BY_ID[c.activityId]?.interests ?? [];
    for (const id of interests) {
      if (!INTEREST_BY_ID[id]) continue;
      // Only count secondary interests the user actually follows.
      if (id !== interests[0] && !rows.has(id)) continue;
      const row = rows.get(id) ?? { count: 0, minutes: 0, last: null };
      row.count += 1;
      row.minutes += c.minutes ?? 0;
      row.last = Math.max(row.last ?? 0, new Date(c.completedAt).getTime());
      rows.set(id, row);
    }
  }
  const sorted = [...rows.entries()].sort((a, b) => b[1].count - a[1].count || b[1].minutes - a[1].minutes);
  const maxCount = Math.max(1, ...sorted.map(([, r]) => r.count));
  const done = sorted.filter(([, r]) => r.count > 0);
  const notYet = sorted.filter(([, r]) => r.count === 0).map(([id]) => INTEREST_BY_ID[id].name);
  const shownInterests = allInterests ? done : done.slice(0, SHORT_LIST);

  const neglectedGoal = profile.interests
    .filter((i) => i.kind === "goal")
    .map((i) => ({ id: i.id, last: rows.get(i.id)?.last ?? null }))
    .sort((a, b) => (a.last ?? 0) - (b.last ?? 0))[0];

  const history = [...completions].reverse();
  const recent = allRecent ? history.slice(0, 100) : history.slice(0, SHORT_LIST);

  const printedAt = new Date(now);

  return (
    <div className="animate-enter lg:pt-2">
      <div className="mb-8">
        <p className="label mb-2">Receipts</p>
        <h1 className="font-serif text-[40px] leading-none lg:text-[52px]">Your log</h1>
      </div>

      <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
        {/* ── Totals ── */}
        <div className="ticket-shadow">
          <section className="ticket px-5 sm:px-8">
            <div className="pt-3 text-center">
              <p className="font-serif text-[26px] leading-none">Don&apos;t Scroll</p>
              <p className="label mt-2">Totals to date</p>
              <p className="label text-faint">
                {printedAt.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                {printedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </p>
            </div>
            <div className="my-5 border-t-2 border-dashed border-line-strong" />

            <div className="space-y-1">
              <Line label="Things done" value={completions.length.toLocaleString()} />
              <Line label="Last 7 days" value={thisWeek.toLocaleString()} />
              <div className="my-3 border-t-2 border-dashed border-line-strong" />
              <Line big label="Time logged" value={formatMinutes(totalMinutes)} />
            </div>

            {neglectedGoal && completions.length > 0 && (
              <p className="mt-5 border-2 border-accent px-3 py-2 text-[15px] text-accent">
                <span className="font-bold">Reminder:</span> {INTEREST_BY_ID[neglectedGoal.id].name} is a goal you
                haven&apos;t touched{" "}
                {neglectedGoal.last ? `in ${Math.floor((now - neglectedGoal.last) / DAY_MS)} days` : "yet"}.
              </p>
            )}

            <div className="my-5 border-t-2 border-dashed border-line-strong" />
            <h2 className="label mb-3 text-ink">By interest</h2>
            {done.length === 0 && <p className="text-[15px] text-muted">Bars print here once you log something.</p>}
            <ul className="space-y-3" aria-label="Activities completed per interest">
              {shownInterests.map(([id, r]) => {
                const info = INTEREST_BY_ID[id];
                const kind = profile.interests.find((i) => i.id === id)?.kind;
                return (
                  <li key={id} title={`${info.name}: ${r.count} done, ${formatMinutes(r.minutes)} logged`}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-[15px]">
                      <span>
                        {info.name}
                        {kind === "goal" && <span className="ml-2 text-xs font-bold text-accent">GOAL</span>}
                      </span>
                      <span className="font-bold tabular-nums">
                        {r.count}
                        <span className="font-normal text-muted"> · {formatMinutes(r.minutes)}</span>
                      </span>
                    </div>
                    <div className="h-2 bg-surface-2">
                      <div
                        className="h-full rounded-r-[4px] bg-accent"
                        style={{ width: `${(r.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            {done.length > SHORT_LIST && (
              <ShowAll open={allInterests} onClick={() => setAllInterests(!allInterests)} total={done.length} />
            )}
            {notYet.length > 0 && done.length > 0 && (
              <p className="mt-5 text-sm text-muted">
                <span className="label mr-2">Not yet:</span>
                {notYet.length <= 6 ? notYet.join(", ") : `${notYet.slice(0, 5).join(", ")} and ${notYet.length - 5} more`}
              </p>
            )}

            <div className="mt-6 mb-3 border-t-2 border-dashed border-line-strong" />
            <p className="label text-center">Thank you for not scrolling</p>
            <Barcode value={`log-${completions.length}-${totalMinutes}`} className="mt-3 mb-1 h-8" />
          </section>
        </div>

        {/* ── Itemized ── */}
        <div className="ticket-shadow">
          <section className="ticket px-5 sm:px-8">
            <h2 className="label pt-3 text-center text-ink">Itemized</h2>
            <div className="my-4 border-t-2 border-dashed border-line-strong" />
            {recent.length === 0 ? (
              <p className="pb-4 text-[15px] text-muted">
                Nothing logged yet. Tap <span className="font-bold text-ink">I did it</span> after an activity and it
                prints here.
              </p>
            ) : (
              <ul>
                {recent.map((c) => {
                  const a = ACTIVITY_BY_ID[c.activityId];
                  const name = a?.name ?? c.activityId;
                  return (
                    <li key={c.id} className="border-b-2 border-dotted border-line py-3 last:border-b-0">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="min-w-0 font-bold">{name}</span>
                        <span className="shrink-0 tabular-nums">{c.minutes ? formatMinutes(c.minutes) : "—"}</span>
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-4 text-sm text-muted">
                        <span>
                          {formatDate(c.completedAt, now)}
                          {a && ` · ${INTEREST_BY_ID[a.interests[0]].name}`}
                        </span>
                        {confirming === c.id ? (
                          <span className="flex shrink-0 gap-3">
                            <button
                              className="font-bold text-accent hover:underline"
                              onClick={async () => {
                                await onDelete(c.id);
                                setConfirming(null);
                              }}
                            >
                              Void it
                            </button>
                            <button className="hover:text-ink" onClick={() => setConfirming(null)}>
                              Keep
                            </button>
                          </span>
                        ) : (
                          <button
                            aria-label={`Remove ${name}`}
                            className="label shrink-0 text-faint hover:text-ink"
                            onClick={() => setConfirming(c.id)}
                          >
                            Void
                          </button>
                        )}
                      </div>
                      {c.note && <p className="mt-1.5 text-[15px] text-muted">“{c.note}”</p>}
                    </li>
                  );
                })}
              </ul>
            )}
            {history.length > SHORT_LIST && (
              <div className="pb-2">
                <ShowAll open={allRecent} onClick={() => setAllRecent(!allRecent)} total={history.length} />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

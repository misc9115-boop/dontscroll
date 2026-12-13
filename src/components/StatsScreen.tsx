"use client";

import { useState } from "react";
import { ACTIVITY_BY_ID } from "@/lib/activities";
import { CATEGORY_BY_ID, INTEREST_BY_ID } from "@/lib/catalog";
import type { Completion, InterestId, Profile } from "@/lib/types";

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

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-line pt-3">
      <div className="label">{label}</div>
      <div className="mt-1 font-serif text-5xl tabular-nums lg:text-6xl">{value}</div>
    </div>
  );
}

function ShowAll({ open, onClick, total }: { open: boolean; onClick: () => void; total: number }) {
  return (
    <button type="button" onClick={onClick} className="label mt-4 underline decoration-line-strong underline-offset-4 hover:text-ink">
      {open ? "Show less" : `Show all ${total}`}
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

  return (
    <div className="animate-enter lg:pt-4">
      <h1 className="font-serif text-[44px] leading-none lg:text-[56px]">Your log</h1>

      <div className="mt-8 grid grid-cols-3 gap-4 lg:gap-10">
        <Figure label="Done" value={completions.length.toLocaleString()} />
        <Figure label="Time logged" value={formatMinutes(totalMinutes)} />
        <Figure label="Last 7 days" value={thisWeek.toLocaleString()} />
      </div>

      {neglectedGoal && completions.length > 0 && (
        <p className="mt-8 border-l-2 border-accent pl-3 font-serif text-xl italic text-muted">
          {INTEREST_BY_ID[neglectedGoal.id].name} is a goal you haven&apos;t touched{" "}
          {neglectedGoal.last ? `in ${Math.floor((now - neglectedGoal.last) / DAY_MS)} days` : "yet"}.
        </p>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <section>
          <h2 className="label mb-4">By interest</h2>
          {done.length === 0 && (
            <p className="border-t border-line pt-4 text-muted">Bars show up here once you log something.</p>
          )}
          <ul className="space-y-4" aria-label="Activities completed per interest">
            {shownInterests.map(([id, r]) => {
              const info = INTEREST_BY_ID[id];
              const kind = profile.interests.find((i) => i.id === id)?.kind;
              return (
                <li key={id} title={`${info.name}: ${r.count} done, ${formatMinutes(r.minutes)} logged`}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3">
                    <span className="flex items-baseline gap-2">
                      <span className="text-[15px]">{info.name}</span>
                      <span className="label text-faint">
                        {CATEGORY_BY_ID[info.category].name}
                        {kind === "goal" && " · goal"}
                      </span>
                    </span>
                    <span className="font-mono text-[13px] tabular-nums text-ink">
                      {r.count}
                      <span className="text-muted"> · {formatMinutes(r.minutes)}</span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-surface-2">
                    {r.count > 0 && (
                      <div className="h-full rounded-r-[4px] bg-accent" style={{ width: `${(r.count / maxCount) * 100}%` }} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {done.length > SHORT_LIST && (
            <ShowAll open={allInterests} onClick={() => setAllInterests(!allInterests)} total={done.length} />
          )}
          {notYet.length > 0 && done.length > 0 && (
            <p className="mt-6 text-sm text-muted">
              <span className="label mr-2">Not yet</span>
              {notYet.length <= 6 ? notYet.join(", ") : `${notYet.slice(0, 5).join(", ")} and ${notYet.length - 5} more`}
            </p>
          )}
        </section>

        <section>
          <h2 className="label mb-4">Recent</h2>
          {recent.length === 0 ? (
            <p className="border-t border-line pt-4 text-muted">
              Nothing logged yet. Tap <span className="text-ink">I did it</span> after an activity and it shows up here.
            </p>
          ) : (
            <ul className="border-t border-line">
              {recent.map((c) => {
                const a = ACTIVITY_BY_ID[c.activityId];
                const name = a?.name ?? c.activityId;
                return (
                  <li key={c.id} className="flex items-start gap-4 border-b border-line py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px]">{name}</div>
                      <div className="mt-0.5 font-mono text-xs text-muted">
                        {formatDate(c.completedAt, now)}
                        {c.minutes ? ` · ${formatMinutes(c.minutes)}` : ""}
                        {a && ` · ${INTEREST_BY_ID[a.interests[0]].name}`}
                      </div>
                      {c.note && <p className="mt-1.5 font-serif text-lg italic text-muted">{c.note}</p>}
                    </div>
                    {confirming === c.id ? (
                      <span className="flex gap-3 text-sm">
                        <button className="text-warn hover:underline" onClick={async () => { await onDelete(c.id); setConfirming(null); }}>
                          Delete
                        </button>
                        <button className="text-muted hover:text-ink" onClick={() => setConfirming(null)}>
                          Keep
                        </button>
                      </span>
                    ) : (
                      <button aria-label={`Delete ${name}`} className="label text-faint hover:text-ink" onClick={() => setConfirming(c.id)}>
                        Remove
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {history.length > SHORT_LIST && (
            <ShowAll open={allRecent} onClick={() => setAllRecent(!allRecent)} total={history.length} />
          )}
        </section>
      </div>
    </div>
  );
}

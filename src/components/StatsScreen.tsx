"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ACTIVITY_BY_ID } from "@/lib/activities";
import { CATEGORY_BY_ID } from "@/lib/catalog";
import type { CategoryId, Completion, Profile } from "@/lib/types";
import { cx } from "./ui";

const DAY_MS = 24 * 60 * 60 * 1000;

function formatMinutes(m: number) {
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((Date.now() - d.getTime()) / DAY_MS);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (days === 0 && new Date().getDate() === d.getDate()) return `Today, ${time}`;
  if (days <= 1) return `Yesterday, ${time}`;
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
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
  // Captured once when the tab opens so numbers don't shift between re-renders.
  const [now] = useState(() => Date.now());

  const totalMinutes = completions.reduce((s, c) => s + (c.minutes ?? 0), 0);
  const thisWeek = completions.filter((c) => now - new Date(c.completedAt).getTime() <= 7 * DAY_MS).length;

  // Per-category totals: every selected category, plus any with history.
  const byCat = new Map<CategoryId, { count: number; minutes: number; last: number | null }>();
  for (const c of profile.categories) byCat.set(c.id, { count: 0, minutes: 0, last: null });
  for (const c of completions) {
    const row = byCat.get(c.category) ?? { count: 0, minutes: 0, last: null };
    row.count += 1;
    row.minutes += c.minutes ?? 0;
    const t = new Date(c.completedAt).getTime();
    row.last = Math.max(row.last ?? 0, t);
    byCat.set(c.category, row);
  }
  const rows = [...byCat.entries()].sort((a, b) => b[1].count - a[1].count || b[1].minutes - a[1].minutes);
  const maxCount = Math.max(1, ...rows.map(([, r]) => r.count));

  const goals = profile.categories.filter((c) => c.kind === "goal").map((c) => c.id);
  const neglectedGoal = goals
    .map((id) => ({ id, last: byCat.get(id)?.last ?? null }))
    .sort((a, b) => (a.last ?? 0) - (b.last ?? 0))[0];

  const recent = [...completions].reverse().slice(0, 25);

  return (
    <div className="animate-rise space-y-8">
      <h1 className="text-3xl font-semibold tracking-tight">Stats</h1>

      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Done" value={completions.length.toLocaleString()} />
        <StatTile label="Time logged" value={formatMinutes(totalMinutes)} />
        <StatTile label="Last 7 days" value={thisWeek.toLocaleString()} />
      </div>

      {neglectedGoal && completions.length > 0 && (
        <p className="rounded-2xl border border-line px-4 py-3 text-sm text-muted">
          <span className="text-ink">Needs attention:</span> {CATEGORY_BY_ID[neglectedGoal.id].emoji}{" "}
          {CATEGORY_BY_ID[neglectedGoal.id].name}{" "}
          {neglectedGoal.last
            ? `— last done ${Math.floor((now - neglectedGoal.last) / DAY_MS)} days ago`
            : "— not started yet"}
        </p>
      )}

      <section>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">By category</h2>
        <ul className="space-y-3.5" aria-label="Activities completed per category">
          {rows.map(([id, r]) => {
            const info = CATEGORY_BY_ID[id];
            const kind = profile.categories.find((c) => c.id === id)?.kind;
            return (
              <li key={id} title={`${info.name}: ${r.count} done, ${formatMinutes(r.minutes)} logged`}>
                <div className="mb-1.5 flex items-baseline justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span>{info.emoji}</span>
                    <span className="font-medium">{info.name}</span>
                    {kind === "goal" && <span className="text-[10px] font-semibold uppercase tracking-wider text-faint">Goal</span>}
                  </span>
                  <span className="tabular-nums text-muted">
                    {r.count} <span className="text-faint">· {formatMinutes(r.minutes)}</span>
                  </span>
                </div>
                <div className="h-2 rounded-[4px] bg-surface-2">
                  <div
                    className={cx("h-full rounded-[4px] bg-accent transition-[width]", r.count === 0 && "hidden")}
                    style={{ width: `${(r.count / maxCount) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">Recent</h2>
        {recent.length === 0 ? (
          <p className="rounded-2xl bg-surface px-4 py-6 text-center text-sm text-muted">
            Nothing logged yet. Tap <span className="text-ink">Did it</span> after an activity to see it here.
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface">
            {recent.map((c) => {
              const name = ACTIVITY_BY_ID[c.activityId]?.name ?? c.activityId;
              return (
                <li key={c.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="pt-0.5 text-lg">{CATEGORY_BY_ID[c.category]?.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{name}</div>
                    <div className="text-xs text-muted">
                      {formatDate(c.completedAt)}
                      {c.minutes ? ` · ${formatMinutes(c.minutes)}` : ""}
                    </div>
                    {c.note && <p className="mt-1 text-sm text-muted">{c.note}</p>}
                  </div>
                  {confirming === c.id ? (
                    <button
                      className="text-xs font-semibold text-warn"
                      onClick={async () => {
                        await onDelete(c.id);
                        setConfirming(null);
                      }}
                    >
                      Delete?
                    </button>
                  ) : (
                    <button aria-label={`Delete ${name}`} className="p-1 text-faint hover:text-ink" onClick={() => setConfirming(c.id)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

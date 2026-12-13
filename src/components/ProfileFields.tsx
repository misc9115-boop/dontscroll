"use client";

import { Check } from "lucide-react";
import { CATEGORIES, CATEGORY_BY_ID, GEAR } from "@/lib/catalog";
import type { CategoryChoice, CategoryId, CategoryKind, GearId } from "@/lib/types";
import { cx } from "./ui";

export function CategoryPicker({
  value,
  onChange,
}: {
  value: CategoryChoice[];
  onChange: (v: CategoryChoice[]) => void;
}) {
  const selected = new Set(value.map((c) => c.id));
  const toggle = (id: CategoryId) =>
    onChange(
      selected.has(id) ? value.filter((c) => c.id !== id) : [...value, { id, kind: "hobby" }],
    );

  return (
    <div className="grid grid-cols-2 gap-2.5">
      {CATEGORIES.map((c) => {
        const on = selected.has(c.id);
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(c.id)}
            className={cx(
              "relative rounded-2xl border p-3.5 text-left transition active:scale-[0.98]",
              on ? "border-accent bg-accent/10" : "border-line bg-surface hover:bg-surface-2",
            )}
          >
            <div className="text-2xl">{c.emoji}</div>
            <div className="mt-2 text-sm font-semibold">{c.name}</div>
            <div className="text-xs text-muted">{c.blurb}</div>
            {on && (
              <span className="absolute right-3 top-3 rounded-full bg-accent p-0.5 text-accent-ink">
                <Check size={12} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function KindPicker({
  value,
  onChange,
}: {
  value: CategoryChoice[];
  onChange: (v: CategoryChoice[]) => void;
}) {
  const setKind = (id: CategoryId, kind: CategoryKind) =>
    onChange(value.map((c) => (c.id === id ? { ...c, kind } : c)));

  return (
    <ul className="space-y-2">
      {value.map((c) => {
        const info = CATEGORY_BY_ID[c.id];
        return (
          <li key={c.id} className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
            <span className="flex items-center gap-2.5 text-sm font-medium">
              <span className="text-xl">{info.emoji}</span>
              {info.name}
            </span>
            <div className="flex rounded-xl bg-bg p-1 text-xs font-semibold">
              {(["goal", "hobby"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={c.kind === k}
                  onClick={() => setKind(c.id, k)}
                  className={cx(
                    "rounded-lg px-3 py-1.5 capitalize transition",
                    c.kind === k
                      ? k === "goal"
                        ? "bg-accent text-accent-ink"
                        : "bg-surface-2 text-ink"
                      : "text-muted",
                  )}
                >
                  {k}
                </button>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function GearPicker({ value, onChange }: { value: GearId[]; onChange: (v: GearId[]) => void }) {
  const toggle = (id: GearId) =>
    onChange(value.includes(id) ? value.filter((g) => g !== id) : [...value, id]);

  return (
    <div className="flex flex-wrap gap-2">
      {GEAR.map((g) => {
        const on = value.includes(g.id);
        return (
          <button
            key={g.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(g.id)}
            className={cx(
              "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition",
              on ? "border-accent bg-accent/10 text-ink" : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            {on && <Check size={14} />}
            {g.name}
          </button>
        );
      })}
    </div>
  );
}

"use client";

import { CATEGORIES, GEAR, INTEREST_BY_ID, interestsIn } from "@/lib/catalog";
import type { GearId, InterestChoice, InterestId, InterestKind } from "@/lib/types";
import { cx } from "./ui";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "rounded-[3px] border px-3 py-1.5 text-[15px] transition-colors",
        on ? "border-ink bg-ink text-bg" : "border-line-strong text-muted hover:border-ink hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function InterestPicker({
  value,
  onChange,
}: {
  value: InterestChoice[];
  onChange: (v: InterestChoice[]) => void;
}) {
  const selected = new Set(value.map((i) => i.id));
  const toggle = (id: InterestId) =>
    onChange(selected.has(id) ? value.filter((i) => i.id !== id) : [...value, { id, kind: "hobby" }]);

  return (
    <div className="grid gap-x-14 gap-y-9 lg:grid-cols-2">
      {CATEGORIES.map((c, n) => {
        const items = interestsIn(c.id);
        const allOn = items.every((i) => selected.has(i.id));
        const setAll = () =>
          onChange(
            allOn
              ? value.filter((v) => INTEREST_BY_ID[v.id]?.category !== c.id)
              : [...value, ...items.filter((i) => !selected.has(i.id)).map((i) => ({ id: i.id, kind: "hobby" as const }))],
          );
        return (
          <section key={c.id} className="border-t border-line pt-3">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-faint">{String(n + 1).padStart(2, "0")}</span>
                <span className="font-serif text-2xl">{c.name}</span>
              </h3>
              <button type="button" onClick={setAll} className="label hover:text-ink">
                {allOn ? "Clear" : "All"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {items.map((i) => (
                <Chip key={i.id} on={selected.has(i.id)} onClick={() => toggle(i.id)}>
                  {i.name}
                </Chip>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function KindPicker({
  value,
  onChange,
}: {
  value: InterestChoice[];
  onChange: (v: InterestChoice[]) => void;
}) {
  const setKind = (id: InterestId, kind: InterestKind) =>
    onChange(value.map((i) => (i.id === id ? { ...i, kind } : i)));

  // Keep the list in catalog order, grouped by category.
  const order = CATEGORIES.flatMap((c) => interestsIn(c.id).map((i) => i.id));
  const sorted = [...value].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));

  return (
    <ul className="grid border-t border-line lg:grid-cols-2 lg:gap-x-14">
      {sorted.map((i) => {
        const info = INTEREST_BY_ID[i.id];
        if (!info) return null;
        return (
          <li key={i.id} className="flex items-center justify-between gap-4 border-b border-line py-3">
            <div>
              <div className="text-[15px]">{info.name}</div>
              <div className="label mt-0.5 text-faint">{CATEGORIES.find((c) => c.id === info.category)?.name}</div>
            </div>
            <div className="flex divide-x divide-line-strong rounded-[3px] border border-line-strong text-sm">
              {(["goal", "hobby"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={i.kind === k}
                  onClick={() => setKind(i.id, k)}
                  className={cx(
                    "px-3 py-1.5 capitalize transition-colors",
                    i.kind === k ? (k === "goal" ? "bg-accent text-accent-ink" : "bg-ink text-bg") : "text-muted hover:text-ink",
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
      {GEAR.map((g) => (
        <Chip key={g.id} on={value.includes(g.id)} onClick={() => toggle(g.id)}>
          {g.name}
        </Chip>
      ))}
    </div>
  );
}

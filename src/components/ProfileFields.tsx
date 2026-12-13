"use client";

import { useState } from "react";
import { CATEGORIES, GEAR, GEAR_GROUP_NAMES, INTEREST_BY_ID, interestsIn } from "@/lib/catalog";
import type { GearId, InterestChoice, InterestId } from "@/lib/types";
import { CheckMark, cx } from "./ui";

/** A checkbox line item on a form: a box, marked with a red X when on. */
export function Chip({
  on,
  onClick,
  children,
  tone = "ink",
  small,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  tone?: "ink" | "accent";
  small?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "inline-flex items-center gap-2 rounded-[2px] text-left transition-colors hover:bg-surface-2",
        small ? "py-1 pr-2 pl-1 text-[14px]" : "py-1.5 pr-2.5 pl-1 text-[15px]",
        on ? cx("font-bold", tone === "accent" ? "text-accent" : "text-ink") : "text-muted hover:text-ink",
      )}
    >
      <CheckMark on={on} className={small ? "size-[15px] border-[1.5px]" : "size-[17px]"} />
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

  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 border-t-2 border-ink lg:grid-cols-2 lg:gap-x-14">
      {CATEGORIES.map((c) => {
        const items = interestsIn(c.id);
        const picked = items.filter((i) => selected.has(i.id));
        const allOn = picked.length === items.length;
        const isOpen = open === c.id;
        const setAll = () =>
          onChange(
            allOn
              ? value.filter((v) => INTEREST_BY_ID[v.id]?.category !== c.id)
              : [...value, ...items.filter((i) => !selected.has(i.id)).map((i) => ({ id: i.id, kind: "hobby" as const }))],
          );
        return (
          <section key={c.id} className="border-b-2 border-dotted border-line-strong">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : c.id)}
              className="flex w-full items-baseline gap-3 py-3 text-left"
            >
              <span className="shrink-0 text-[17px] leading-tight font-bold tracking-[0.04em] uppercase">{c.name}</span>
              <span className={cx("min-w-0 flex-1 truncate text-sm", picked.length ? "text-accent" : "text-faint")}>
                {picked.length ? picked.map((i) => i.name).join(", ") : `${items.length} options`}
              </span>
              <span aria-hidden className="shrink-0 font-bold text-muted">
                {isOpen ? "[–]" : "[+]"}
              </span>
            </button>
            {isOpen && (
              <div className="animate-enter pb-4">
                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                  {items.map((i) => (
                    <Chip key={i.id} on={selected.has(i.id)} onClick={() => toggle(i.id)}>
                      {i.name}
                    </Chip>
                  ))}
                </div>
                <button type="button" onClick={setAll} className="label mt-3 hover:text-ink">
                  {allOn ? "Clear all" : "Pick all"}
                </button>
              </div>
            )}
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
  const kinds = new Map(value.map((i) => [i.id, i.kind]));
  const toggle = (id: InterestId) =>
    onChange(value.map((i) => (i.id === id ? { ...i, kind: i.kind === "goal" ? "hobby" : "goal" } : i)));

  return (
    <div className="space-y-4 lg:columns-2 lg:gap-14">
      {CATEGORIES.map((c) => {
        const items = interestsIn(c.id).filter((i) => kinds.has(i.id));
        if (!items.length) return null;
        return (
          <div key={c.id} className="break-inside-avoid pb-0.5">
            <div className="label mb-2">{c.name}</div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
              {items.map((i) => (
                <Chip key={i.id} small tone="accent" on={kinds.get(i.id) === "goal"} onClick={() => toggle(i.id)}>
                  {i.name}
                </Chip>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function GearPicker({ value, onChange }: { value: GearId[]; onChange: (v: GearId[]) => void }) {
  const toggle = (id: GearId) =>
    onChange(value.includes(id) ? value.filter((g) => g !== id) : [...value, id]);

  return (
    <div className="space-y-4 lg:columns-2 lg:gap-14">
      {GEAR_GROUP_NAMES.map((group) => (
        <div key={group} className="break-inside-avoid pb-0.5">
          <div className="label mb-2">{group}</div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5">
            {GEAR.filter((g) => g.group === group).map((g) => (
              <Chip key={g.id} small on={value.includes(g.id)} onClick={() => toggle(g.id)}>
                {g.name}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

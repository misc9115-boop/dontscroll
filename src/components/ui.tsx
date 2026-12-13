"use client";

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost";

/**
 * primary: a red machine key. secondary: a dashed cut-out coupon.
 * ghost: typewritten link.
 */
export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 px-5 py-3 text-[15px] font-bold tracking-[0.08em] uppercase transition-[transform,background-color,border-color] disabled:opacity-40",
        variant === "primary" &&
          "rounded-[3px] border-b-4 border-[#8a2414] bg-accent text-accent-ink hover:bg-[#ad2f1a] active:translate-y-[2px] active:border-b-2",
        variant === "secondary" &&
          "rounded-[2px] border-2 border-dashed border-ink/70 text-ink hover:border-ink hover:bg-surface-2",
        variant === "ghost" &&
          "normal-case tracking-normal text-muted underline decoration-line-strong decoration-2 underline-offset-4 hover:text-ink hover:decoration-ink",
        className,
      )}
    />
  );
}

/** A form box, marked with a red hand-drawn X when checked. */
export function CheckMark({ on, className }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("relative inline-block size-[18px] shrink-0 border-2 border-ink bg-ticket", className)}
    >
      {on && (
        <svg viewBox="0 0 20 20" className="absolute -inset-[5px] overflow-visible">
          <path
            d="M3 4 C 8 9, 12 12, 17.5 17 M16.5 3 C 12 8, 8 12, 3.5 17.5"
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );
}

/** A row of mutually exclusive options, printed like boxes on a form. */
export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="label mb-1.5">{label}</legend>
      <div
        className="grid border-2 border-ink bg-ticket"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((o, i) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={cx(
                "flex items-center justify-center gap-1.5 px-1 py-2.5 text-[14px] whitespace-nowrap transition-colors sm:gap-2 sm:text-[15px] lg:py-3",
                i > 0 && "border-l-2 border-ink",
                active ? "font-bold text-ink" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              <CheckMark on={active} className="size-[12px] border-[1.5px] sm:size-[15px]" />
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** A paper slip: slides up on phones, centered on larger screens. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button aria-label="Close" className="absolute inset-0 bg-[#2a241a]/55" onClick={onClose} />
      <div className="animate-enter relative w-full sm:max-w-lg">
        <div className="ticket-shadow">
          <div className="ticket px-5 sm:px-8">
            <div className="mb-4 flex items-baseline justify-between gap-4 border-b-2 border-dashed border-line-strong pt-2 pb-3">
              <h2 className="font-serif text-[26px] leading-tight">{title}</h2>
              <button onClick={onClose} className="label shrink-0 hover:text-ink">
                [ Close ]
              </button>
            </div>
            <div className="pb-safe">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A fake barcode drawn from a string, so each ticket gets its own. */
export function Barcode({ value, className }: { value: string; className?: string }) {
  let h = 2166136261;
  const bars: number[] = [];
  for (let i = 0; i < 42; i++) {
    h ^= value.charCodeAt(i % Math.max(value.length, 1)) + i;
    h = Math.imul(h, 16777619) >>> 0;
    bars.push(1 + (h % 3));
  }
  let x = 0;
  const rects = bars.map((w, i) => {
    const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w} height={40} /> : null;
    x += w;
    return r;
  });
  return (
    <svg viewBox={`0 0 ${x} 40`} preserveAspectRatio="none" className={cx("h-10 w-full fill-ink", className)} aria-hidden>
      {rects}
    </svg>
  );
}

export function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <span className="label animate-pulse">Warming up the printer…</span>
    </div>
  );
}

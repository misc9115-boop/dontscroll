"use client";

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost";

export function Button({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[3px] px-5 py-3 text-[15px] font-medium transition-colors disabled:opacity-40",
        variant === "primary" && "bg-accent text-accent-ink hover:bg-[#ff7a4d]",
        variant === "secondary" && "border border-line-strong text-ink hover:border-ink",
        variant === "ghost" && "text-muted underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink",
        className,
      )}
    />
  );
}

/** A row of mutually exclusive options. The chosen one is filled in. */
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
      <legend className="label mb-2">{label}</legend>
      <div
        className="grid divide-x divide-line-strong rounded-[3px] border border-line-strong"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={cx(
                "py-2 text-[15px] transition-colors lg:py-2.5",
                active ? "bg-ink text-bg" : "text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Bottom sheet on phones, centered dialog on larger screens. */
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
      <button aria-label="Close" className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="animate-enter pb-safe relative w-full border-t border-line-strong bg-surface px-5 pt-5 sm:max-w-lg sm:rounded-[4px] sm:border sm:p-7">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-[28px] leading-tight">{title}</h2>
          <button onClick={onClose} className="label shrink-0 hover:text-ink">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <span className="label animate-pulse">Loading</span>
    </div>
  );
}

/** Shared building blocks for the Remitpulse interface. */
import React, { useEffect, useId, useRef } from "react";
import { sealColor, sealPath } from "../lib/seal.js";

/* ── Icons ─────────────────────────────────────────────────────────────── */
const ICONS = {
  catalog: "M4 5.5A1.5 1.5 0 0 1 5.5 4h3A1.5 1.5 0 0 1 10 5.5v3A1.5 1.5 0 0 1 8.5 10h-3A1.5 1.5 0 0 1 4 8.5zM14 5.5A1.5 1.5 0 0 1 15.5 4h3A1.5 1.5 0 0 1 20 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 14 8.5zM4 15.5A1.5 1.5 0 0 1 5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 8.5 20h-3A1.5 1.5 0 0 1 4 18.5zM14 15.5a1.5 1.5 0 0 1 1.5-1.5h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5z",
  leaderboard: "M5 20v-7M12 20V4M19 20v-11",
  purchases: "M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM4 10.5h16M7.5 15.5h3",
  agent: "M12 3.5 19 6v5.5c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6zM8.8 12l2.3 2.3 4.2-4.6",
  dashboard: "M4 9.5 12 4l8 5.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9.5 20v-6h5v6",
  search: "M10.8 17.1a6.3 6.3 0 1 0 0-12.6 6.3 6.3 0 0 0 0 12.6zM15.5 15.5 20 20",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  plus: "M12 5v14M5 12h14",
  close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  check: "M5.5 12.5l4.3 4.3 8.7-9.3",
  external: "M9 7h8v8M17 7 7 17",
  chevron: "M8 10l4 4 4-4",
  warning: "M12 8.5v4.5M12 16.3h.01M10.6 4.7 3.3 17.4A1.6 1.6 0 0 0 4.7 20h14.6a1.6 1.6 0 0 0 1.4-2.6L13.4 4.7a1.6 1.6 0 0 0-2.8 0z",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="rp-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 2.8 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Colours a pass; the stylesheet reuses the colour to clear space for text. */
export function passStyle(color: string): React.CSSProperties {
  return { background: color, "--pass": color } as React.CSSProperties;
}

/* ── Seal ──────────────────────────────────────────────────────────────── */
export function Seal({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg className={`rp-seal ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <path d={sealPath(id)} />
    </svg>
  );
}

/** Small square version of a resource's pass, for lists. */
export function SealThumb({ id }: { id: string }) {
  return (
    <span className="rp-thumb" style={{ background: sealColor(id) }}>
      <Seal id={id} />
    </span>
  );
}

/* ── Status pill ───────────────────────────────────────────────────────── */
export type Tone = "green" | "red" | "orange" | "blue" | "gray";

export function Pill({ tone = "gray", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`rp-pill rp-pill--${tone}`}>{children}</span>;
}

export function verificationTone(status: string): Tone {
  return status === "verified" ? "green" : status === "rejected" ? "red" : "orange";
}

export function onchainTone(status: string): Tone {
  return status === "registered"
    ? "blue"
    : status === "failed"
      ? "red"
      : status === "pending"
        ? "orange"
        : "gray";
}

/* ── Segmented control ─────────────────────────────────────────────────── */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const index = options.findIndex((o) => o.value === value);
  return (
    <div
      className="rp-segmented"
      role="group"
      aria-label={label}
      style={{ "--count": options.length, "--index": index } as React.CSSProperties}
    >
      <span className="rp-segmented__thumb" aria-hidden="true" />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ── Feedback ──────────────────────────────────────────────────────────── */
export function Spinner() {
  return <span className="rp-spinner" aria-hidden="true" />;
}

export function Notice({
  tone,
  role,
  children,
}: {
  tone: "red" | "orange" | "green" | "blue";
  role?: "alert" | "status";
  children: React.ReactNode;
}) {
  return (
    <div className={`rp-notice rp-notice--${tone}`} role={role}>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rp-empty">
      <Seal id={title} />
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rp-stat">
      <span className="rp-stat__value">{value}</span>
      <span className="rp-stat__label">{label}</span>
      {note && <span className="rp-stat__note">{note}</span>}
    </div>
  );
}

/* ── Sheet ─────────────────────────────────────────────────────────────── */
const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Modal sheet: slides up from the bottom on phones and is centred on larger
 * screens. Traps focus, closes on Escape or a backdrop press, and gives focus
 * back to whatever opened it. `locked` blocks closing while work is in flight.
 */
export function Sheet({
  title,
  onClose,
  locked = false,
  describedBy,
  children,
}: {
  title: string;
  onClose: () => void;
  locked?: boolean;
  describedBy?: string;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ onClose, locked });
  latest.current = { onClose, locked };

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !latest.current.locked) latest.current.onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, []);

  function trapFocus(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      last?.focus();
      e.preventDefault();
    } else if (!e.shiftKey && active === last) {
      first?.focus();
      e.preventDefault();
    }
  }

  return (
    <div
      className="rp-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="rp-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        onKeyDown={trapFocus}
      >
        <div className="rp-sheet__bar">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="rp-round-btn"
            aria-label="Close"
            onClick={onClose}
            disabled={locked}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

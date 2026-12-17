"use client";

import { buttonClass, type Variant } from "./styles";
export { buttonClass };

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

export function Button({ variant = "primary", loading, className = "", children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, className)}>
      {loading ? "Please wait…" : children}
    </button>
  );
}

const inputCls =
  "block w-full rounded-xl border border-line-strong bg-surface-2 px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:border-accent-bright aria-[invalid=true]:border-danger";

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </svg>
  );
}

/** The expanded explanation: a quiet gold-edged note that sits in the page flow instead of floating over it. */
function InfoPanel({ id, title, children }: { id: string; title?: string; children: ReactNode }) {
  return (
    <div id={id} className="rounded-xl border border-accent/30 border-l-4 border-l-accent-bright bg-accent-soft px-4 py-3 text-sm font-normal leading-relaxed text-ink">
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className="space-y-1.5 text-muted [&_strong]:text-ink">{children}</div>
    </div>
  );
}

/** A small "What's this?" toggle that reveals a plain-language explanation underneath. Closed by default. */
export function Explain({ label = "What’s this?", title, children }: { label?: string; title?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-full text-sm font-semibold text-accent-ink hover:underline"
      >
        <InfoIcon /> {open ? "Hide" : label}
      </button>
      {open && (
        <InfoPanel id={id} title={title}>
          {children}
        </InfoPanel>
      )}
    </div>
  );
}

export function Field({
  label,
  error,
  hint,
  info,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  /** Plain-language explanation of the field, opened from a small (i) beside the label. */
  info?: ReactNode;
  children: (p: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  const id = useId();
  const [tip, setTip] = useState(false);
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label htmlFor={id} className="block text-sm font-semibold">
          {label}
        </label>
        {info && (
          <button
            type="button"
            onClick={() => setTip((v) => !v)}
            aria-expanded={tip}
            aria-controls={`${id}-info`}
            aria-label="What does this mean?"
            title="What does this mean?"
            className={`flex size-7 items-center justify-center rounded-full ${tip ? "text-accent-ink" : "text-muted"} hover:text-accent-ink`}
          >
            <InfoIcon />
          </button>
        )}
      </div>
      {info && tip && <InfoPanel id={`${id}-info`}>{info}</InfoPanel>}
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, error, hint, info, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string; info?: ReactNode }) {
  return <Field label={label} error={error} hint={hint} info={info}>{(p) => <input {...rest} {...p} className={`${inputCls} ${rest.className ?? ""}`} />}</Field>;
}

/** A password input with an eye button that shows or hides what was typed. */
export function PasswordField({ label, error, hint, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; error?: string; hint?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      {(p) => (
        <div className="relative">
          <input {...rest} {...p} type={shown ? "text" : "password"} className={`${inputCls} pr-12 ${rest.className ?? ""}`} />
          {/* The label stays "Show characters" and aria-pressed carries the state; the title is the hover hint. */}
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-label="Show characters"
            aria-pressed={shown}
            aria-controls={p.id}
            title={shown ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted hover:text-ink"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {shown ? (
                <>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4.2 9.7 6.2a1.6 1.6 0 0 1 0 1.6 15.5 15.5 0 0 1-3 3.6M6.5 6.6A15.4 15.4 0 0 0 2.3 11.8a1.6 1.6 0 0 0 0 1.4C3.5 15.2 7 19 12 19c1.6 0 3-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                </>
              ) : (
                <>
                  <path d="M2.3 11.8a1.6 1.6 0 0 0 0 1.4C3.5 15.2 7 19 12 19s8.5-3.8 9.7-5.8a1.6 1.6 0 0 0 0-1.4C20.5 9.8 17 6 12 6S3.5 9.8 2.3 11.8Z" />
                  <circle cx="12" cy="12.5" r="3" />
                </>
              )}
            </svg>
          </button>
        </div>
      )}
    </Field>
  );
}

/** A search box for the top of a list: magnifier, clear button, and an optional "N results" line for screen readers. */
export function SearchBox({ label, value, onChange, placeholder, count }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; count?: number }) {
  return (
    <div className="relative">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? label}
        autoComplete="off"
        className="block w-full rounded-full border border-line-strong bg-surface-2 py-3 pl-12 pr-12 text-base text-ink placeholder:text-muted/70 focus:border-accent-bright [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:text-ink">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      )}
      {count !== undefined && value && <p role="status" className="sr-only">{count} result{count === 1 ? "" : "s"}</p>}
    </div>
  );
}

export function TextArea({ label, error, hint, info, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: string; info?: ReactNode }) {
  return <Field label={label} error={error} hint={hint} info={info}>{(p) => <textarea rows={4} {...rest} {...p} className={`${inputCls} ${rest.className ?? ""}`} />}</Field>;
}

export function SelectField({ label, error, hint, info, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: string; info?: ReactNode }) {
  return <Field label={label} error={error} hint={hint} info={info}>{(p) => <select {...rest} {...p} className={`${inputCls} ${rest.className ?? ""}`}>{children}</select>}</Field>;
}

export function Alert({ tone = "error", children, title }: { tone?: "error" | "success" | "info" | "warn"; children: ReactNode; title?: string }) {
  const tones = {
    error: "border-danger bg-danger-soft text-danger",
    success: "border-ok bg-ok-soft text-ok",
    info: "border-accent bg-accent-soft text-ink",
    warn: "border-accent bg-warn-soft text-ink",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border border-l-4 px-4 py-3 text-[0.95rem] ${tones[tone]}`}>
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p role="status" className="py-10 text-muted">
      {label}
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[1.25rem] border border-line bg-surface p-5 shadow-card sm:p-7 ${className}`}>{children}</section>;
}

/** Small gold label that sits above a heading. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-ink">{children}</p>;
}

export function PageHeader({ title, children, lead, eyebrow }: { title: string; lead?: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className="mt-1 text-3xl sm:text-4xl">{title}</h1>
        {lead && <p className="mt-2 max-w-2xl text-muted">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** A single headline figure with its label, used for summaries. */
export function Stat({ label, value, hint, testId }: { label: string; value: ReactNode; hint?: string; testId?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <dt className="text-sm font-semibold text-muted">{label}</dt>
      <dd className="mt-1 text-4xl font-extrabold tracking-tight" data-testid={testId}>{value}</dd>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

const badgeTones = {
  neutral: "border border-line bg-surface-2 text-muted",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-accent-ink",
  bad: "bg-danger-soft text-danger",
  info: "bg-accent-bright text-on-accent",
};
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${badgeTones[tone]}`}>{children}</span>;
}

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full bg-accent-bright" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Native <dialog>: focus is trapped and Escape closes it without extra code. */
export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const programmatic = useRef(false);
  // The cleanup also runs when Next hides a cached route, which would otherwise leave a hidden modal
  // blocking the whole document.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    return () => {
      if (d.open) {
        programmatic.current = true;
        d.close();
      }
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => {
        if (programmatic.current) programmatic.current = false;
        else onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,34rem)] rounded-3xl border border-line-strong bg-surface p-0 text-ink shadow-card"
    >
      {open && (
        <div className="p-6 sm:p-8">
          <h2 id={titleId} className="mb-5 text-2xl">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  danger,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <div className="space-y-4">
        <div className="text-muted">{body}</div>
        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** Responsive table: scrolls horizontally on small screens instead of squeezing columns. */
export function Table({ head, children, caption }: { head: string[]; children: ReactNode; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface-2 text-xs uppercase tracking-wider text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className = "" }: { children?: ReactNode; className?: string }) => <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;

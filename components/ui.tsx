"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import type { AttentionTone } from "@/lib/types";

type Toast = { id: number; title: string; body?: string; tone?: "ok" | "error" };
const ToastContext = createContext<(toast: Omit<Toast, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = (toast: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { ...toast, id }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4200);
  };
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[80] flex w-[min(100%-2rem,360px)] flex-col gap-2">
        {toasts.map((toast) => (
          <div key={toast.id} role="status" className={`rounded-2xl border px-4 py-3 shadow-sm ${toast.tone === "error" ? "border-error/30 bg-error-bg text-error" : "border-border bg-white text-ink"}`}>
            <p className="text-[13px] font-medium">{toast.title}</p>
            {toast.body ? <p className="mt-1 text-[12px] leading-4 text-secondary">{toast.body}</p> : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: AttentionTone | "success" | "info" }) {
  const styles: Record<string, string> = {
    ok: "bg-success-bg text-success",
    success: "bg-success-bg text-success",
    warning: "bg-warning-bg text-warning",
    danger: "bg-error-bg text-error",
    neutral: "bg-subtle text-secondary",
    info: "bg-info-bg text-info",
  };
  return <span className={`inline-flex h-[23px] items-center rounded-xl px-2 text-[11px] font-medium whitespace-nowrap ${styles[tone] ?? styles.neutral}`}>{children}</span>;
}

export function Button({ children, kind = "secondary", type = "button", disabled, onClick, className = "" }: { children: React.ReactNode; kind?: "primary" | "secondary" | "quiet" | "danger" | "ghost"; type?: "button" | "submit"; disabled?: boolean; onClick?: () => void; className?: string }) {
  const styles = {
    primary: "bg-brand text-white border-brand hover:bg-green",
    secondary: "bg-inset text-ink border-transparent hover:bg-subtle",
    quiet: "bg-white text-ink border-border hover:bg-subtle",
    danger: "bg-error text-white border-error",
    ghost: "bg-transparent text-ink border-transparent hover:bg-subtle",
  }[kind];
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border px-4 text-[14px] font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}>
      {children}
    </button>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-ink">
      {label}
      {children}
      {error ? <span className="text-[12px] font-normal text-error">{error}</span> : null}
    </label>
  );
}

export const inputClass = "h-10 w-full rounded-lg border border-border bg-white px-3 text-[13px] font-normal text-ink outline-none placeholder:text-muted";

export function Modal({ title, description, onClose, children }: { title: string; description?: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="max-h-[90vh] w-full max-w-[480px] overflow-auto rounded-[18px] border border-border bg-white p-5 shadow-lg" onMouseDown={(event) => event.stopPropagation()}>
        <h2 id="dialog-title" className="text-[20px] font-semibold leading-7">{title}</h2>
        {description ? <p className="mt-1 text-[13px] leading-5 text-secondary">{description}</p> : null}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function Menu({ label, items, align = "right" }: { label: React.ReactNode; items: { label: string; onSelect: () => void; danger?: boolean }[]; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-[14px] font-medium">
        {label}
      </button>
      {open ? (
        <div id={id} role="menu" className={`absolute z-30 mt-2 min-w-[200px] rounded-xl border border-border bg-white p-1 shadow-md ${align === "right" ? "right-0" : "left-0"}`}>
          {items.map((item) => (
            <button key={item.label} type="button" role="menuitem" className={`block w-full rounded-lg px-3 py-2 text-left text-[13px] hover:bg-subtle ${item.danger ? "text-error" : "text-ink"}`} onClick={() => { setOpen(false); item.onSelect(); }}>
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SelectFilter({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3 text-[13px] font-medium text-ink">
      <span className="sr-only">{label}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="bg-transparent outline-none">
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-white px-3 sm:max-w-[320px]">
      <Image src="/icons/imgInternalIconSearch.svg" alt="" width={18} height={18} unoptimized />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted" />
    </label>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 px-4 py-10">
      <p className="text-[16px] font-semibold">{title}</p>
      <p className="max-w-md text-[13px] leading-5 text-secondary">{body}</p>
      {action}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="px-4 py-10">
      <p className="text-[16px] font-semibold">We couldn’t load this page</p>
      <p className="mt-1 max-w-md text-[13px] text-secondary">The preview data didn’t load. Retry to fetch it again. Nothing was requested from Wageet.</p>
      <div className="mt-3"><Button onClick={onRetry}>Retry</Button></div>
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (page: number) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider px-3 py-3 text-[12px] text-secondary">
      <span>Showing {total} result{total === 1 ? "" : "s"}</span>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="h-8 rounded-full border border-border bg-white px-3 disabled:opacity-40">Previous</button>
        <span>Page {page} of {pages}</span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="h-8 rounded-full bg-brand px-3 text-white disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button key={tab.id} type="button" onClick={() => onChange(tab.id)} className={`inline-flex h-9 items-center gap-2 rounded-full px-3 text-[13px] font-medium ${active ? "bg-brand text-white" : "bg-subtle text-ink"}`}>
            {tab.label}
            {typeof tab.count === "number" ? <span className={active ? "text-white/80" : "text-secondary"}>{tab.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[18px] border border-border bg-white p-4 ${className}`}>{children}</section>;
}

export function PageIntro({ title, intro, actions }: { title: string; intro: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h1 className="text-[32px] font-semibold leading-9 tracking-normal">{title}</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-5 text-secondary">{intro}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function DataTable({ columns, children }: { columns: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="bg-subtle text-[12px] font-medium text-secondary">
            {columns.map((column) => <th key={column} className="px-3 py-2 font-medium">{column}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function PreviewNote() {
  return <p className="text-[12px] text-muted">Saved in this browser preview. Wageet was not contacted.</p>;
}

export function useLoadState() {
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    const timer = window.setTimeout(() => setPhase("ready"), 280);
    return () => window.clearTimeout(timer);
  }, []);
  return { phase, retry: () => { setPhase("loading"); window.setTimeout(() => setPhase("ready"), 280); }, fail: () => setPhase("error") };
}

export function SkeletonRows() {
  return (
    <div className="space-y-2 p-3" aria-busy="true" aria-live="polite">
      {Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-10 animate-pulse rounded-lg bg-subtle" />)}
    </div>
  );
}

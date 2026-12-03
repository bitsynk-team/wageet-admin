"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { downloadCsv, naira, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { AttentionTone, EarningsBatch, EarningsSourceRecord, Organisation, PayrollCycle } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
}

const CORRECTION: EarningsBatch = { id: "CR-0012", orgId: "WG-ORG-006", source: "Manual upload", period: "1–31 Oct", amount: 38000, status: "Confirmed", submitted: "27 Nov, 16:20" };
const BRIGHTPATH_SOURCE: EarningsSourceRecord = { id: "SRC-006", orgId: "WG-ORG-006", method: "Salary accrual", expected: "Daily · 23:00 WAT", lastSuccess: "27 Nov, 23:00", health: "Healthy", records: 186 };
const BATCH_ORDER = ["WR-0241", "WR-0240", "WR-0239", "WR-0238", "WR-0237", "CR-0012"];
const SOURCE_ORDER = ["SRC-002", "SRC-005", "SRC-001", "SRC-003", "SRC-004", "SRC-006"];

function listedBatches(batches: EarningsBatch[]) {
  const rows = batches.some((batch) => batch.id === "CR-0012") ? batches.filter((batch) => batch.id !== "WR-0236") : [...batches.filter((batch) => batch.id !== "WR-0236"), CORRECTION];
  return [...rows].sort((a, b) => (BATCH_ORDER.indexOf(a.id) + 1 || 99) - (BATCH_ORDER.indexOf(b.id) + 1 || 99));
}

function listedSources(sources: EarningsSourceRecord[]) {
  const rows = sources.some((source) => source.id === "SRC-006") ? sources : [...sources, BRIGHTPATH_SOURCE];
  return [...rows].sort((a, b) => (SOURCE_ORDER.indexOf(a.id) + 1 || 99) - (SOURCE_ORDER.indexOf(b.id) + 1 || 99));
}

function shownAmount(batch: EarningsBatch) {
  return batch.id === "WR-0237" ? 71200000 : batch.amount;
}

function shownRecords(source: EarningsSourceRecord) {
  if (source.id === "SRC-005") return 0;
  if (source.id === "SRC-004") return 312;
  return source.records;
}

function shownCycle(cycle: PayrollCycle): PayrollCycle {
  const designed: Record<string, Partial<PayrollCycle>> = {
    "CY-003": { period: "1–30 Nov", payday: "30 Nov", cutoff: "27 Nov, 23:59", pendingExcluded: 0, variance: 0 },
    "CY-004": { period: "1–30 Nov", payday: "30 Nov", cutoff: "27 Nov, 23:59", pendingExcluded: 0, variance: 0 },
    "CY-005": { period: "1–30 Nov", payday: "30 Nov", cutoff: "27 Nov, 23:59", pendingExcluded: 0, variance: 0 },
    "CY-006": { period: "1–30 Nov", payday: "27 Nov", cutoff: "27 Nov, 23:59", pendingExcluded: 24000, variance: 0 },
  };
  return { ...cycle, ...designed[cycle.id] };
}

function batchView(batch: EarningsBatch): { label: string; tone: AttentionTone | "info" } {
  if (batch.id === "CR-0012") return { label: "Correction", tone: "info" };
  if (batch.status === "Needs attention" && batch.amount === 0) return { label: "Validation failed", tone: "danger" };
  if (batch.status === "Needs attention") return { label: "Needs review", tone: "warning" };
  if (batch.status === "Awaiting confirmation") return { label: "Awaiting confirmation", tone: "warning" };
  return { label: "Confirmed", tone: "ok" };
}

function submittedLabel(batch: EarningsBatch) {
  if (batch.id === "WR-0238") return "28 Nov, 09:12";
  if (batch.id === "WR-0237") return "28 Nov, 08:03";
  return batch.submitted;
}

function longPeriod(period: string) {
  return period.replace("Nov", "November 2026").replace("Oct", "October 2026").replace("Dec", "December 2026");
}

function sourceView(source: EarningsSourceRecord): { label: string; tone: AttentionTone } {
  if (source.health === "Overdue") return { label: "Authentication failed", tone: "danger" };
  if (source.health === "Needs attention") return { label: "Overdue", tone: "warning" };
  if (source.health === "Paused") return { label: "Paused", tone: "neutral" };
  return { label: "Up to date", tone: "ok" };
}

function cycleView(cycle: PayrollCycle): { label: string; tone: AttentionTone } {
  const designed: Record<string, { label: string; tone: AttentionTone }> = {
    "CY-001": { label: "Cutoff today", tone: "warning" },
    "CY-002": { label: "Cutoff today", tone: "warning" },
    "CY-003": { label: "Awaiting freeze", tone: "warning" },
    "CY-004": { label: "Delivery failed", tone: "danger" },
    "CY-005": { label: "Delivered", tone: "ok" },
    "CY-006": { label: "Frozen", tone: "neutral" },
  };
  if (designed[cycle.id]) return designed[cycle.id];
  if (cycle.status === "Needs attention") return { label: "Delivery failed", tone: "danger" };
  if (cycle.status === "Closing") return { label: "Awaiting freeze", tone: "warning" };
  if (cycle.status === "Closed") return { label: "Frozen", tone: "neutral" };
  return { label: "Cutoff today", tone: "warning" };
}

function moneyOrZero(value: number) {
  return value === 0 ? "₦0" : naira(value);
}

function AdminActions({ items }: { items: { title: string; body: string; action: string; onClick: () => void }[] }) {
  return (
    <section className="min-w-0 rounded-[18px] border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-semibold">Super admin actions</h2>
        <Badge tone="neutral">Super admin</Badge>
      </div>
      <p className="mt-2 text-[13px] leading-5 text-secondary">Only super admins see this card. These actions stay in the preview and do not change Wageet.</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <div key={item.title} className="flex flex-col gap-3 rounded-xl border border-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="min-w-0">
              <span className="block text-[13px] font-medium">{item.title}</span>
              <span className="block text-[12px] leading-4 text-secondary">{item.body}</span>
            </span>
            <button type="button" onClick={item.onClick} className="inline-flex h-10 shrink-0 items-center rounded-full border border-border px-4 text-[13px] font-medium">{item.action}</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function EmptyWell({ icon, title, body, action }: { icon: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-subtle"><Mark src={icon} /></span>
      <p className="mt-3 text-[16px] font-semibold">{title}</p>
      <p className="mt-1 max-w-[360px] text-[13px] leading-5 text-secondary">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

function ExportMenu({ title, hint, open, onToggle, onPdf, onCsv }: { title: string; hint: string; open: boolean; onToggle: () => void; onPdf: () => void; onCsv: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onToggle();
    }
    if (!open) return undefined;
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, onToggle]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={onToggle} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Export <Mark src="/icons/imgIconsPackDown.svg" /></button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-[280px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-white p-2 shadow-lg">
          <p className="px-2 pt-1 text-[13px] font-semibold">{title}</p>
          <p className="px-2 pb-2 text-[12px] text-secondary">{hint}</p>
          <button type="button" onClick={onPdf} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-error-bg text-[10px] font-semibold text-error">PDF</span><span><span className="block text-[13px] font-medium">PDF document</span><span className="block text-[12px] text-secondary">Share or print this list</span></span></button>
          <button type="button" onClick={onCsv} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-success-bg text-[10px] font-semibold text-success">CSV</span><span><span className="block text-[13px] font-medium">Spreadsheet CSV</span><span className="block text-[12px] text-secondary">Open the data in a spreadsheet</span></span></button>
        </div>
      ) : null}
    </div>
  );
}

function FilterMenu({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);
  return (
    <div ref={ref} className="relative w-full lg:w-[190px]">
      <button type="button" onClick={() => setOpen((current) => !current)} className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
        <span className="truncate">{value}</span>
        <Mark src="/icons/imgIconsPackDown.svg" />
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-full min-w-[190px] rounded-xl border border-border bg-white p-1 shadow-lg">
          {options.map((option) => (
            <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button key={tab.id} type="button" onClick={() => onChange(tab.id)} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[13px] ${value === tab.id ? "bg-selected font-medium" : "text-secondary"}`}>
          {tab.label}<span className="text-[12px] text-secondary">{tab.count}</span>
        </button>
      ))}
    </div>
  );
}

function Pager({ page, pages, from, to, total, noun, onPage }: { page: number; pages: number; from: number; to: number; total: number; noun: string; onPage: (page: number) => void }) {
  return (
    <div className="flex flex-col gap-3 border-t border-divider px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[12px] text-secondary">Showing {from}–{to} of {total} {noun}</p>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Previous</button>
        <span className="text-[13px] text-secondary">Page {page}</span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${title}-title`} className="max-h-[90vh] w-full max-w-[480px] overflow-auto rounded-[18px] bg-white p-5 shadow-lg" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${title}-title`} className="text-[20px] font-semibold leading-7">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] font-medium">Close</button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

function Metric({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <div className="rounded-[18px] border border-border bg-[#f7f8f6] p-4">
      <p className="text-[12px] text-secondary">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-8 tracking-tight">{value}</p>
      <p className="mt-1 text-[12px] text-secondary">{caption}</p>
    </div>
  );
}

function Card({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-[18px] border border-border p-4">
      <h2 className="text-[16px] font-semibold">{title}</h2>
      {body ? <p className="mt-1 text-[13px] text-secondary">{body}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function UpdatedRow({ onRefresh }: { onRefresh: () => void }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[12px] text-secondary">Updated 28 Nov 2026, 10:42 WAT</p>
      <button type="button" onClick={onRefresh} className="inline-flex h-10 items-center self-start rounded-full border border-border px-4 text-[13px] font-medium">Refresh</button>
    </div>
  );
}

export function EarningsRecordsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [status, setStatus] = useState("All statuses");
  const [source, setSource] = useState("All sources");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const orgById = useMemo(() => new Map(store.organisations.map((org) => [org.id, org])), [store.organisations]);
  const decorated = listedBatches(store.batches).map((batch) => ({ batch, org: orgById.get(batch.orgId), view: batchView(batch) }));
  const counts = {
    all: decorated.length,
    attention: decorated.filter((row) => row.view.label === "Validation failed" || row.view.label === "Needs review").length,
    awaiting: decorated.filter((row) => row.view.label === "Awaiting confirmation").length,
  };
  const rows = decorated.filter((row) => {
    const name = row.org?.name ?? row.batch.orgId;
    const haystack = `${row.batch.id} ${name} ${row.batch.orgId}`.toLowerCase();
    const tabOk = tab === "all" || (tab === "attention" && (row.view.label === "Validation failed" || row.view.label === "Needs review")) || (tab === "awaiting" && row.view.label === "Awaiting confirmation");
    return tabOk && (status === "All statuses" || row.view.label === status) && (source === "All sources" || row.batch.source === source) && haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(rows, page, 6);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 6 + 1;
  const to = Math.min(paged.page * 6, rows.length);
  const csv = () => {
    downloadCsv("earnings-records.csv", [["Batch", "Organisation", "Organisation ID", "Source", "Earning period", "Confirmed amount", "Status", "Submitted"], ...rows.map((row) => [row.batch.id, row.org?.name ?? row.batch.orgId, row.batch.orgId, row.batch.source, row.batch.period, shownAmount(row.batch), row.view.label, submittedLabel(row.batch)])]);
    toast({ title: "Export requested", body: "Your earnings export is being prepared in this preview." });
    setExportOpen(false);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Earnings records</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Employer-submitted work records and the confirmed earnings that drive employee access.</p>
        </div>
        <ExportMenu title="Export earnings records" hint="Batches matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your earnings export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={csv} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All batches", count: counts.all }, { id: "attention", label: "Needs attention", count: counts.attention }, { id: "awaiting", label: "Awaiting confirmation", count: counts.awaiting }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search batch ID or organisation" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={status} options={["All statuses", "Confirmed", "Validation failed", "Needs review", "Awaiting confirmation", "Correction"]} onChange={(value) => { setStatus(value); setPage(1); }} />
          <FilterMenu value={source} options={["All sources", "Payroll sync", "Salary accrual", "Manual upload"]} onChange={(value) => { setSource(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? (
          <EmptyState title={tab === "attention" && !query ? "Nothing needs attention" : "No batches found"} body={tab === "attention" && !query ? "No batches need a review right now." : "Check the spelling or try another batch ID or organisation."} />
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Batch", "Organisation", "Source", "Earning period", "Confirmed amount", "Status", "Submitted", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map(({ batch, org, view }) => (
                  <tr key={batch.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3 font-medium"><Link href={`/earnings/records/${batch.id}`}>{batch.id}</Link></td>
                    <td className="px-3 py-3">
                      <Link href={`/earnings/records/${batch.id}`} className="flex items-center gap-3">
                        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle text-[11px] font-medium">{org?.initials ?? "—"}</span>
                        <span><span className="block font-medium">{org?.name ?? batch.orgId}</span><span className="text-[12px] text-muted">{batch.orgId}</span></span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">{batch.source}</td>
                    <td className="px-3 py-3">{batch.period}</td>
                    <td className="px-3 py-3">{moneyOrZero(shownAmount(batch))}</td>
                    <td className="px-3 py-3"><Badge tone={view.tone}>{view.label}</Badge></td>
                    <td className="px-3 py-3">{submittedLabel(batch)}</td>
                    <td className="px-3 py-3 text-right"><Link href={`/earnings/records/${batch.id}`} aria-label={`Open ${batch.id}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={paged.page} pages={paged.pages} from={from} to={to} total={rows.length} noun={rows.length === 1 ? "batch" : "batches"} onPage={setPage} />
      </section>
    </div>
  );
}

export function EarningsRecordDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const batch = store.batches.find((item) => item.id === id) ?? (id === "CR-0012" ? CORRECTION : undefined);
  const org = store.organisations.find((item) => item.id === batch?.orgId);
  const [mode, setMode] = useState<"notify" | "return" | "rerun" | null>(null);
  const [note, setNote] = useState("");
  if (!batch || !org) return <EmptyState title="Batch not found" body="This earnings record is not in the preview." />;
  const view = batchView(batch);
  const profile = recordProfile(batch, org);
  const role = store.session!.role;
  const clear = view.label === "Confirmed";
  const amount = shownAmount(batch);
  const admin = role === "super_admin" && !clear && view.label !== "Correction";
  const run = () => {
    if (!note.trim() || !mode) return;
    const result = mode === "notify"
      ? store.notifyEmployer(org.id, note)
      : store.updateBatch(batch.id, mode === "return" ? "Awaiting confirmation" : batch.status, note);
    toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? (mode === "notify" ? "The note was saved in this preview. No email was sent." : "The batch was updated in this preview. Wageet was not changed.") : result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) { setMode(null); setNote(""); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{batch.id}</h1>
            <Badge tone={view.tone}>{view.label}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">{org.name} · {batch.source} · {longPeriod(batch.period)} · Submitted {submittedLabel(batch)} WAT</p>
        </div>
        {can(role, "earnings.notify") ? <button type="button" onClick={() => { setNote(batch.id === "WR-0238" ? "Two rows in batch WR-0238 could not be confirmed. Please correct employee EMP-0412 and the duplicate work date, then resubmit." : ""); setMode("notify"); }} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
      </div>
      <div className={`grid gap-3 ${clear ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        {clear ? null : <Metric label="Rows needing fixes" value={profile.fixes} caption={profile.fixesCaption} />}
        <Metric label="Valid rows" value={profile.valid} caption={profile.validCaption} />
        <Metric label="Batch amount" value={moneyOrZero(amount)} caption={profile.amountCaption} />
      </div>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <div className="min-w-0 space-y-3">
          <Card title="Validation results" body={clear ? "" : "Rows that can't be matched or confirmed."}>
            {clear ? (
              <EmptyWell icon="/icons/imgIcon5.svg" title="All rows passed validation" body={profile.passed} />
            ) : profile.issues.length ? (
              <div className="min-w-0 overflow-x-auto">
                <table className="w-full min-w-[420px] text-left text-[13px]">
                  <thead><tr className="text-[11px] text-secondary"><th className="py-2 font-medium">Row</th><th className="py-2 font-medium">Employee</th><th className="py-2 font-medium">Issue</th><th className="py-2 text-right font-medium">Result</th></tr></thead>
                  <tbody>
                    {profile.issues.map((issue) => (
                      <tr key={issue.row} className="border-t border-divider">
                        <td className="py-3">{issue.row}</td>
                        <td className="py-3">{issue.employee}</td>
                        <td className="py-3">{issue.issue}</td>
                        <td className="py-3 text-right"><Badge tone="warning">Employer fix needed</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-[13px] text-secondary">{profile.passed}</p>
              </div>
            ) : <p className="text-[13px] text-secondary">{profile.passed}</p>}
          </Card>
          <Card title="Batch history" body="">
            <ul>
              {profile.history.map((item) => (
                <li key={`${item.at}-${item.text}`} className="flex flex-col gap-1 border-t border-divider py-3 first:border-t-0 sm:flex-row sm:gap-6">
                  <span className="w-36 shrink-0 text-[13px] text-secondary">{item.at}</span>
                  <span className="text-[13px]">{item.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="min-w-0 space-y-3">
          {admin ? (
            <AdminActions items={[
              { title: "Re-run validation", body: "Checks the submitted rows again", action: "Re-run", onClick: () => { setNote(""); setMode("rerun"); } },
              { title: "Return batch to employer", body: "Sends it back to fix and resubmit", action: "Return batch", onClick: () => { setNote(""); setMode("return"); } },
            ]} />
          ) : null}
          <Card title="Effect on employees">
            <dl className="space-y-3 text-[13px]">
              <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Employees affected</dt><dd className="font-medium">{profile.affected}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Available now</dt><dd className="text-right font-medium">{profile.available}</dd></div>
              <div className="flex items-start justify-between gap-3"><dt className="text-secondary">After confirmation</dt><dd className="text-right font-medium">{profile.after}</dd></div>
            </dl>
            <p className="mt-4 text-[13px] leading-5 text-secondary">Employees keep their last confirmed earnings until the employer confirms this batch.</p>
          </Card>
        </div>
      </div>
      <UpdatedRow onRefresh={() => toast({ title: "Record is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {mode ? (
        <Dialog title={mode === "notify" ? `Notify ${org.name}` : mode === "return" ? `Return batch ${batch.id}` : `Re-run validation for ${batch.id}`} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{batch.id} · {org.name} · {longPeriod(batch.period)}</p>
          {mode === "notify" ? (
            <div className="mt-3">
              <p className="text-[13px]">Send to</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">{batch.id === "WR-0238" ? "Chioma Obi" : org.owner} · Owner</span>
                <span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">Finance admin</span>
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-2 text-[13px] text-secondary">
              <li>• {mode === "return" ? "Employees keep their last confirmed earnings." : "Checks the submitted rows again."}</li>
              <li>• {mode === "return" ? "The employer can correct the rows and submit again." : "Nothing is sent to the payroll system."}</li>
              <li>• This preview records the request. Wageet is not changed.</li>
            </ul>
          )}
          <div className="mt-3"><Field label={mode === "notify" ? "Message *" : "Reason *"}><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder={mode === "notify" ? "Tell the employer what to fix" : "Why this batch needs another look"} /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">{mode === "notify" ? "Sent to the employer’s admins in this preview. No email is sent." : "Saved in this preview only."}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind="primary" disabled={!note.trim()} onClick={run}>{mode === "notify" ? "Send notification" : mode === "return" ? "Return batch" : "Re-run validation"}</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

function recordProfile(batch: EarningsBatch, org: Organisation) {
  if (batch.id === "WR-0238") {
    return {
      fixes: "2",
      fixesCaption: "Employer action needed",
      valid: "310",
      validCaption: "Of 312 submitted",
      amountCaption: "Excluded until confirmed",
      issues: [
        { row: "4", employee: "EMP-0412", issue: "Employee ID not matched" },
        { row: "118", employee: "EMP-0207", issue: "Duplicate work date" },
      ],
      passed: "310 other rows passed validation.",
      affected: "308",
      available: "Last confirmed earnings",
      after: "+₦3.1m available",
      history: [
        { at: "28 Nov · 09:40", text: "Employer notified automatically · Northstar Services" },
        { at: "28 Nov · 09:12", text: "Validation completed · 2 rows need fixes" },
        { at: "28 Nov · 09:12", text: "Batch submitted · Chioma Obi, Northstar Services" },
      ],
    };
  }
  if (batchView(batch).label === "Validation failed") {
    return {
      fixes: "All",
      fixesCaption: batch.issue ?? "Nothing in this file could be confirmed",
      valid: "0",
      validCaption: "Nothing confirmed",
      amountCaption: "Nothing to confirm",
      issues: [] as { row: string; employee: string; issue: string }[],
      passed: batch.issue ?? "No rows were accepted from this submission.",
      affected: org.employees.toLocaleString(),
      available: "Last confirmed earnings",
      after: "No change until a valid batch arrives",
      history: [
        { at: submittedLabel(batch), text: `Validation failed · ${org.name}` },
        { at: submittedLabel(batch), text: `Batch submitted · ${org.name}` },
      ],
    };
  }
  if (batch.status === "Awaiting confirmation") {
    return {
      fixes: "0",
      fixesCaption: "Waiting on the employer",
      valid: org.employees.toLocaleString(),
      validCaption: "Rows ready to confirm",
      amountCaption: "Excluded until confirmed",
      issues: [] as { row: string; employee: string; issue: string }[],
      passed: "Matched rows are waiting for the employer to confirm them.",
      affected: org.employees.toLocaleString(),
      available: "Last confirmed earnings",
      after: `${naira(batch.amount)} after confirmation`,
      history: [{ at: submittedLabel(batch), text: `Submitted and waiting for confirmation · ${org.name}` }],
    };
  }
  const submitted = submittedLabel(batch).replace(", ", " · ");
  return {
    fixes: "0",
    fixesCaption: "No rows blocked",
    valid: org.employees.toLocaleString(),
    validCaption: "All submitted rows",
    amountCaption: "Confirmed for withdrawal",
    issues: [] as { row: string; employee: string; issue: string }[],
    passed: `${org.employees.toLocaleString()} of ${org.employees.toLocaleString()} rows are counted. Employees can use this batch.`,
    affected: org.employees.toLocaleString(),
    available: "This batch",
    after: "Already confirmed",
    history: [
      { at: submitted, text: `Validation completed · ${org.name}` },
      { at: submitted, text: `Batch submitted · ${org.name}` },
    ],
  };
}

export function EarningsSourcesPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState(useSearchParams().get("tab") === "attention" ? "attention" : "all");
  const [health, setHealth] = useState("All health states");
  const [method, setMethod] = useState("All methods");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const orgById = useMemo(() => new Map(store.organisations.map((org) => [org.id, org])), [store.organisations]);
  const decorated = listedSources(store.sources).map((source) => ({ source, org: orgById.get(source.orgId), view: sourceView(source) }));
  const counts = { all: decorated.length, attention: decorated.filter((row) => row.view.label !== "Up to date").length };
  const rows = decorated.filter((row) => {
    const name = row.org?.name ?? row.source.orgId;
    const haystack = `${name} ${row.source.orgId}`.toLowerCase();
    const tabOk = tab === "all" || row.view.label !== "Up to date";
    return tabOk && (health === "All health states" || row.view.label === health) && (method === "All methods" || row.source.method === method) && haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(rows, page, 6);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 6 + 1;
  const to = Math.min(paged.page * 6, rows.length);
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Earnings sources</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">How each organisation&apos;s earnings reach Wageet, and whether they&apos;re arriving on time.</p>
        </div>
        <ExportMenu title="Export earnings sources" hint="Sources matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your earnings export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { downloadCsv("earnings-sources.csv", [["Organisation", "Organisation ID", "Method", "Expected update", "Last successful", "Health", "Records posted"], ...rows.map((row) => [row.org?.name ?? row.source.orgId, row.source.orgId, row.source.method, row.source.expected, row.source.lastSuccess, row.view.label, row.source.records])]); toast({ title: "Export requested", body: "Your earnings export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All sources", count: counts.all }, { id: "attention", label: "Needs attention", count: counts.attention }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search organisation name or ID" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={health} options={["All health states", "Up to date", "Authentication failed", "Overdue", "Paused"]} onChange={(value) => { setHealth(value); setPage(1); }} />
          <FilterMenu value={method} options={["All methods", "Payroll sync", "Salary accrual", "Manual upload"]} onChange={(value) => { setMethod(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? (
          <EmptyState title={tab === "attention" && !query ? "Nothing needs attention" : "No sources found"} body={tab === "attention" && !query ? "Every source in this preview is up to date." : "Check the spelling or try another organisation."} />
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Organisation", "Method", "Expected update", "Last successful", "Health", "Records posted", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map(({ source, org, view }) => (
                  <tr key={source.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3">
                      <Link href={`/earnings/sources/${source.id}`} className="flex items-center gap-3">
                        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle text-[11px] font-medium">{org?.initials ?? "—"}</span>
                        <span><span className="block font-medium">{org?.name ?? source.orgId}</span><span className="text-[12px] text-muted">{source.orgId}</span></span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">{source.method}</td>
                    <td className="px-3 py-3">{source.expected}</td>
                    <td className="px-3 py-3">{source.lastSuccess}</td>
                    <td className="px-3 py-3"><Badge tone={view.tone}>{view.label}</Badge></td>
                    <td className="px-3 py-3">{shownRecords(source).toLocaleString()}</td>
                    <td className="px-3 py-3 text-right"><Link href={`/earnings/sources/${source.id}`} aria-label={`Open ${org?.name ?? source.orgId}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={paged.page} pages={paged.pages} from={from} to={to} total={rows.length} noun={rows.length === 1 ? "source" : "sources"} onPage={setPage} />
      </section>
    </div>
  );
}

export function EarningsSourceDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const source = store.sources.find((item) => item.id === id) ?? (id === "SRC-006" ? BRIGHTPATH_SOURCE : undefined);
  const org = store.organisations.find((item) => item.id === source?.orgId);
  const [mode, setMode] = useState<"notify" | "resync" | "pause" | null>(null);
  const [note, setNote] = useState("");
  if (!source || !org) return <EmptyState title="Source not found" body="This connection is not in the preview." />;
  const view = sourceView(source);
  const profile = sourceProfile(source, org);
  const role = store.session!.role;
  const manual = source.method === "Manual upload";
  const admin = role === "super_admin" && !manual;
  const run = () => {
    if (!note.trim() || !mode) return;
    const result = mode === "notify"
      ? store.notifyEmployer(org.id, note)
      : store.updateSource(source.id, mode === "pause" ? { health: source.health === "Paused" ? "Healthy" : "Paused" } : { health: "Healthy", lastSuccess: "28 Nov, 10:42" }, note);
    toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The change was saved in this preview. The payroll system was not contacted." : result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) { setMode(null); setNote(""); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{org.name}</h1>
            <Badge tone={view.tone}>{view.label}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Earnings source · {source.method} · {source.expected} · {source.orgId}</p>
        </div>
        {can(role, "earnings.notify") ? <button type="button" onClick={() => { setNote(""); setMode("notify"); }} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
      </div>
      <div className={`grid gap-3 ${manual ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
        <Metric label="Last successful" value={profile.lastDay} caption={profile.lastCaption} />
        {manual ? null : <Metric label="Missed deliveries" value={profile.missed} caption={profile.missedCaption} />}
        <Metric label="Employees affected" value={org.employees.toLocaleString()} caption={profile.employeeCaption} />
      </div>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <Card title="Sync history" body={manual ? "" : profile.historyIntro}>
          {manual ? (
            <EmptyWell icon="/icons/imgInternalIconSearch.svg" title="No scheduled deliveries" body={`${org.name} uploads work records directly. There is no payroll connection to check.`} action={<Link href="/earnings/records" className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">View earnings records</Link>} />
          ) : (
            <ul>
              {profile.history.map((item) => (
                <li key={`${item.at}-${item.result}`} className="flex flex-col gap-2 border-t border-divider py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[13px]">{item.at}</span>
                  <span className="flex items-center gap-4"><Badge tone={item.tone}>{item.result}</Badge><span className="w-10 text-right text-[13px]">{item.records}</span></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="min-w-0 space-y-3">
          {admin ? (
            <AdminActions items={[
              { title: "Re-sync now", body: "Requests a fresh delivery immediately", action: "Re-sync", onClick: () => { setNote(""); setMode("resync"); } },
              { title: "Pause source", body: "Stops scheduled deliveries until you resume them", action: source.health === "Paused" ? "Resume" : "Pause", onClick: () => { setNote(""); setMode("pause"); } },
            ]} />
          ) : null}
          <Card title="What employees see">
            <dl className="space-y-3 text-[13px]">
              {profile.seen.map((row) => (
                <div key={row.label} className="flex items-start justify-between gap-3"><dt className="text-secondary">{row.label}</dt><dd className="text-right font-medium">{row.value}</dd></div>
              ))}
            </dl>
            {manual ? null : <p className="mt-4 text-[13px] leading-5 text-secondary">{profile.note}</p>}
          </Card>
        </div>
      </div>
      <UpdatedRow onRefresh={() => toast({ title: "Source is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {mode ? (
        <Dialog title={mode === "notify" ? `Notify ${org.name}` : mode === "resync" ? "Re-sync now" : source.health === "Paused" ? "Resume source" : "Pause source"} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{org.name} · {source.method}</p>
          {mode === "notify" ? (
            <div className="mt-3">
              <p className="text-[13px]">Send to</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">{org.owner} · Owner</span>
                <span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">Finance admin</span>
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-2 text-[13px] text-secondary">
              <li>• {mode === "resync" ? "Requests a fresh delivery immediately." : "Stops scheduled deliveries until you resume them."}</li>
              <li>• Employees keep their last confirmed earnings.</li>
              <li>• This preview records the request. The payroll system is not contacted.</li>
            </ul>
          )}
          <div className="mt-3"><Field label={mode === "notify" ? "Message *" : "Reason *"}><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder={mode === "notify" ? "Tell the employer what to check" : "Why this source needs a change"} /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">{mode === "notify" ? "Sent to the employer’s admins in this preview. No email is sent." : "Saved in this preview only."}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind={mode === "pause" && source.health !== "Paused" ? "danger" : "primary"} disabled={!note.trim()} onClick={run}>{mode === "notify" ? "Send notification" : mode === "resync" ? "Re-sync now" : source.health === "Paused" ? "Resume source" : "Pause source"}</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

function sourceProfile(source: EarningsSourceRecord, org: Organisation) {
  const lastDay = source.lastSuccess.split(",")[0] ?? source.lastSuccess;
  if (source.id === "SRC-002") {
    return {
      lastDay: "25 Nov",
      lastCaption: "08:00 WAT · 840 records",
      missed: "3",
      missedCaption: "26–28 Nov",
      employeeCaption: "Using last confirmed earnings",
      historyIntro: "Most recent delivery attempts from Cedar's payroll system.",
      history: [
        { at: "28 Nov, 08:00", result: "Authentication failed", tone: "danger" as AttentionTone, records: "0" },
        { at: "27 Nov, 08:00", result: "Authentication failed", tone: "danger" as AttentionTone, records: "0" },
        { at: "26 Nov, 08:00", result: "Authentication failed", tone: "danger" as AttentionTone, records: "0" },
        { at: "25 Nov, 08:00", result: "Successful", tone: "ok" as AttentionTone, records: "840" },
      ],
      seen: [
        { label: "Banner shown", value: "Employer update delayed" },
        { label: "Earnings used", value: "Confirmed on 25 Nov" },
        { label: "Withdrawals", value: "Still available" },
      ],
      note: "Employees keep their last confirmed earnings. No withdrawals are blocked.",
    };
  }
  if (source.id === "SRC-004") {
    return {
      lastDay: "28 Nov",
      lastCaption: "09:12 WAT · latest upload",
      missed: "0",
      missedCaption: "No schedule to miss",
      employeeCaption: "Using the latest confirmed earnings",
      historyIntro: "",
      history: [],
      seen: [
        { label: "Banner shown", value: "None" },
        { label: "Earnings used", value: "Confirmed on 28 Nov" },
        { label: "Withdrawals", value: "Available" },
      ],
      note: "",
    };
  }
  const healthy = source.health === "Healthy";
  return {
    lastDay,
    lastCaption: `${source.lastSuccess} · ${source.records.toLocaleString()} records`,
    missed: healthy ? "0" : "1",
    missedCaption: healthy ? "Arriving on schedule" : "Latest delivery needs a check",
    employeeCaption: healthy ? "Using the latest confirmed earnings" : "Using last confirmed earnings",
    historyIntro: `Most recent delivery attempts from ${org.name}.`,
    history: [
      { at: source.lastSuccess, result: healthy ? "Successful" : sourceView(source).label, tone: healthy ? "ok" as AttentionTone : sourceView(source).tone, records: source.records.toLocaleString() },
    ],
    seen: [
      { label: "Banner shown", value: healthy ? "None" : "Employer update delayed" },
      { label: "Earnings used", value: healthy ? `Confirmed on ${lastDay}` : `Confirmed on ${lastDay}` },
      { label: "Withdrawals", value: "Still available" },
    ],
    note: "Employees keep their last confirmed earnings. No withdrawals are blocked.",
  };
}

export function PayrollCyclesPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [status, setStatus] = useState("All cycle statuses");
  const [payday, setPayday] = useState("All paydays");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const orgById = useMemo(() => new Map(store.organisations.map((org) => [org.id, org])), [store.organisations]);
  const decorated = store.cycles.map((cycle) => {
    const shown = shownCycle(cycle);
    return { cycle: shown, org: orgById.get(cycle.orgId), view: cycleView(cycle) };
  });
  const counts = {
    all: decorated.length,
    cutoff: decorated.filter((row) => row.view.label === "Cutoff today").length,
    attention: decorated.filter((row) => row.view.label === "Delivery failed" || row.view.label === "Awaiting freeze" || row.view.label === "Frozen").length,
  };
  const rows = decorated.filter((row) => {
    const name = row.org?.name ?? row.cycle.orgId;
    const haystack = `${name} ${row.cycle.orgId}`.toLowerCase();
    const tabOk = tab === "all" || (tab === "cutoff" && row.view.label === "Cutoff today") || (tab === "attention" && (row.view.label === "Delivery failed" || row.view.label === "Awaiting freeze" || row.view.label === "Frozen"));
    return tabOk && (status === "All cycle statuses" || row.view.label === status) && (payday === "All paydays" || row.cycle.payday === payday) && haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(rows, page, 6);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 6 + 1;
  const to = Math.min(paged.page * 6, rows.length);
  const paydays = ["All paydays", ...Array.from(new Set(decorated.map((row) => row.cycle.payday)))];
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Payroll cycles</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Every organisation&apos;s cycle, withdrawal cutoff and payroll snapshot.</p>
        </div>
        <ExportMenu title="Export payroll cycles" hint="Cycles matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your payroll export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { downloadCsv("payroll-cycles.csv", [["Organisation", "Organisation ID", "Earning period", "Payday", "Withdrawal cutoff", "Cycle status", "Pending excluded", "Variance"], ...rows.map((row) => [row.org?.name ?? row.cycle.orgId, row.cycle.orgId, row.cycle.period, row.cycle.payday, row.cycle.cutoff, row.view.label, row.cycle.pendingExcluded, row.cycle.variance])]); toast({ title: "Export requested", body: "Your payroll export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All cycles", count: counts.all }, { id: "cutoff", label: "Cutoff today", count: counts.cutoff }, { id: "attention", label: "Needs attention", count: counts.attention }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search organisation name or ID" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={status} options={["All cycle statuses", "Cutoff today", "Awaiting freeze", "Delivery failed", "Delivered", "Frozen"]} onChange={(value) => { setStatus(value); setPage(1); }} />
          <FilterMenu value={payday} options={paydays} onChange={(value) => { setPayday(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? (
          <EmptyState title={query ? "No cycles found" : "Nothing in this view"} body={query ? "Check the spelling or try another organisation." : "No cycles match these filters."} />
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Organisation", "Earning period", "Payday", "Withdrawal cutoff", "Cycle status", "Pending excluded", "Variance", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map(({ cycle, org, view }) => (
                  <tr key={cycle.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3">
                      <Link href={`/earnings/cycles/${cycle.id}`} className="flex items-center gap-3">
                        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle text-[11px] font-medium">{org?.initials ?? "—"}</span>
                        <span><span className="block font-medium">{org?.name ?? cycle.orgId}</span><span className="text-[12px] text-muted">{cycle.orgId}</span></span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">{cycle.period}</td>
                    <td className="px-3 py-3">{cycle.payday}</td>
                    <td className="px-3 py-3">{cycle.cutoff}</td>
                    <td className="px-3 py-3"><Badge tone={view.tone}>{view.label}</Badge></td>
                    <td className="px-3 py-3">{moneyOrZero(cycle.pendingExcluded)}</td>
                    <td className="px-3 py-3">{moneyOrZero(cycle.variance)}</td>
                    <td className="px-3 py-3 text-right"><Link href={`/earnings/cycles/${cycle.id}`} aria-label={`Open ${org?.name ?? cycle.orgId}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={paged.page} pages={paged.pages} from={from} to={to} total={rows.length} noun={rows.length === 1 ? "cycle" : "cycles"} onPage={setPage} />
      </section>
    </div>
  );
}

export function PayrollCycleDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const found = store.cycles.find((item) => item.id === id);
  const cycle = found ? shownCycle(found) : undefined;
  const org = store.organisations.find((item) => item.id === cycle?.orgId);
  const [mode, setMode] = useState<"notify" | "resend" | "reopen" | null>(null);
  const [note, setNote] = useState("");
  if (!cycle || !org) return <EmptyState title="Cycle not found" body="This payroll cycle is not in the preview." />;
  const view = cycleView(cycle);
  const profile = cycleProfile(cycle, org);
  const role = store.session!.role;
  const open = view.label === "Cutoff today";
  const admin = role === "super_admin" && (view.label === "Delivery failed" || view.label === "Awaiting freeze" || view.label === "Frozen");
  const run = () => {
    if (!note.trim() || !mode) return;
    if (mode === "notify") {
      const result = store.notifyEmployer(org.id, note);
      toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The note was saved in this preview. No email was sent." : result.message, tone: result.ok ? "ok" : "error" });
      if (result.ok) { setMode(null); setNote(""); }
      return;
    }
    toast({ title: "Recorded in this preview", body: mode === "resend" ? "The snapshot request was saved in this preview. No file was sent to the payroll system." : "The reopen request was saved in this preview. The cycle was not changed on Wageet." });
    setMode(null);
    setNote("");
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{org.name}</h1>
            <Badge tone={view.tone}>{view.label}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Payroll cycle · {longPeriod(cycle.period)} · Payday {cycle.payday} · Cutoff {cycle.cutoff} WAT · {cycle.orgId}</p>
        </div>
        {can(role, "earnings.notify") ? <button type="button" onClick={() => { setNote(""); setMode("notify"); }} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Included in payroll" value={profile.included} caption={profile.includedCaption} />
        <Metric label="Pending excluded" value={moneyOrZero(cycle.pendingExcluded)} caption={cycle.pendingExcluded === 0 ? "No pending transfers" : "Held until settled"} />
        <Metric label="Variance" value={moneyOrZero(cycle.variance)} caption={cycle.variance === 0 ? "Matches earnings records" : "Difference against earnings records"} />
      </div>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <Card title="Snapshot delivery" body={open ? "" : profile.deliveryIntro}>
          {open ? (
            <EmptyWell icon="/icons/imgOverviewChevronRight.svg" title="No snapshot yet" body="Wageet creates the snapshot when the withdrawal cutoff passes." />
          ) : (
            <ul>
              {profile.delivery.map((item) => (
                <li key={`${item.at}-${item.event}`} className="flex flex-col gap-2 border-t border-divider py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-[13px] text-secondary sm:w-36">{item.at}</span>
                  <span className="flex-1 text-[13px]">{item.event}</span>
                  <Badge tone={item.tone}>{item.result}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="min-w-0 space-y-3">
          {admin ? (
            <AdminActions items={[
              { title: "Re-send snapshot", body: "Sends the frozen snapshot to payroll again", action: "Re-send", onClick: () => { setNote(""); setMode("resend"); } },
              { title: "Reopen cycle", body: "Unfreezes it so the employer can change the snapshot", action: "Reopen", onClick: () => { setNote(""); setMode("reopen"); } },
            ]} />
          ) : null}
          {open ? (
            <Card title="Before freezing">
              <dl className="space-y-3 text-[13px]">
                <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Held work records</dt><dd className="font-medium">None</dd></div>
                <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Unmatched transfers</dt><dd className="font-medium">None</dd></div>
                <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Variances to review</dt><dd className="font-medium">None</dd></div>
              </dl>
            </Card>
          ) : (
            <Card title="Snapshot">
              <dl className="space-y-3 text-[13px]">
                {profile.snapshot.map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-3"><dt className="text-secondary">{row.label}</dt><dd className="text-right font-medium">{row.value}</dd></div>
                ))}
              </dl>
              <p className="mt-4 text-[13px] leading-5 text-secondary">Pending transfers are excluded from the snapshot until settled.</p>
            </Card>
          )}
        </div>
      </div>
      <UpdatedRow onRefresh={() => toast({ title: "Cycle is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {mode ? (
        <Dialog title={mode === "notify" ? `Notify ${org.name}` : mode === "resend" ? "Re-send snapshot" : "Reopen cycle"} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{org.name} · {longPeriod(cycle.period)} · Cutoff {cycle.cutoff}</p>
          {mode === "notify" ? (
            <div className="mt-3">
              <p className="text-[13px]">Send to</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">{org.owner} · Owner</span>
                <span className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">Finance admin</span>
              </div>
            </div>
          ) : (
            <ul className="mt-3 space-y-2 text-[13px] text-secondary">
              <li>• {mode === "resend" ? "Sends the frozen snapshot to payroll again." : "Unfreezes the cycle so the employer can change the snapshot."}</li>
              <li>• Pending transfers stay excluded until they settle.</li>
              <li>• This preview records the request. The payroll system is not contacted.</li>
            </ul>
          )}
          <div className="mt-3"><Field label={mode === "notify" ? "Message *" : "Reason *"}><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder={mode === "notify" ? "Tell the employer what to check" : "Why this cycle needs another action"} /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">{mode === "notify" ? "Sent to the employer’s admins in this preview. No email is sent." : "Saved in this preview only."}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind="primary" disabled={!note.trim()} onClick={run}>{mode === "notify" ? "Send notification" : mode === "resend" ? "Re-send snapshot" : "Reopen cycle"}</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

function cycleProfile(cycle: PayrollCycle, org: Organisation) {
  if (cycle.id === "CY-004") {
    return {
      included: "₦6,420,000",
      includedCaption: `Frozen ${cycle.cutoff}`,
      deliveryIntro: "Attempts to send the frozen snapshot to Northstar's payroll system.",
      delivery: [
        { at: "28 Nov, 10:05", event: "Delivery attempt 2", result: "Failed", tone: "danger" as AttentionTone },
        { at: "28 Nov, 09:35", event: "Delivery attempt 1", result: "Failed", tone: "danger" as AttentionTone },
        { at: "27 Nov, 23:59", event: "Snapshot frozen", result: "Created", tone: "ok" as AttentionTone },
      ],
      snapshot: [
        { label: "Employees included", value: "310" },
        { label: "Deducted by payroll", value: "₦1,180,000" },
        { label: "Payroll API", value: "Unavailable" },
        { label: "Last reachable", value: "28 Nov, 08:00" },
      ],
    };
  }
  const view = cycleView(cycle);
  return {
    included: "—",
    includedCaption: view.label === "Cutoff today" ? "Cycle is still open" : view.label,
    deliveryIntro: `Snapshot activity for ${org.name}.`,
    delivery: [
      { at: cycle.cutoff, event: view.label === "Delivered" ? "Snapshot delivered" : "Snapshot recorded", result: view.label === "Delivery failed" ? "Failed" : "Created", tone: view.label === "Delivery failed" ? "danger" as AttentionTone : "ok" as AttentionTone },
    ],
    snapshot: [
      { label: "Employees included", value: org.employees.toLocaleString() },
      { label: "Deducted by payroll", value: "—" },
      { label: "Payroll API", value: view.label === "Delivery failed" ? "Unavailable" : "Available" },
      { label: "Last reachable", value: cycle.cutoff },
    ],
  };
}

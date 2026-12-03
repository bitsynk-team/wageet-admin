"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { downloadCsv, naira, paginate } from "@/lib/format";
import { useAdmin } from "@/lib/store";
import type { AttentionTone } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

type Status = "Active" | "Change scheduled" | "Override" | "At cap" | "Not set up";
type Tab = "all" | "overrides" | "scheduled";
type Scenario = "full" | "locked" | "pending" | "cutoff" | "hired";

const REAL_ORG = new Set(["WG-ORG-001", "WG-ORG-002", "WG-ORG-003", "WG-ORG-004", "WG-ORG-005", "WG-ORG-009"]);

type Rule = {
  id: string;
  name: string;
  initials: string;
  orgHref?: string;
  status: Status;
  access: number | null;
  perTx: number | null;
  perDay: number | null;
  perCycle: number | null;
  employerAccess?: number;
  override?: { access: number; by: string; on: string; reason: string };
  scheduled?: { from: number; to: number; label: string; by: string; on: string; note: string };
  minimumDays?: number;
  minimumWithdrawal?: number;
  requests?: string;
  cutoff?: string;
  cycle: string;
  setBy?: string;
  history?: { title: string; at: string; detail: string }[];
  impact?: {
    confirmed: string;
    allowance: string;
    personal: string;
    locked: string;
    note: string;
    scenarios: Record<Scenario, { share: string; withdrawn: string; pending: string; max: string; note: string }>;
  };
};

const RULES: Rule[] = [
  rule("WG-ORG-001", "Acme Foods Ltd", "AF", "Change scheduled", 60, 40000, 60000, 300000, { scheduled: { from: 60, to: 55, label: "60% → 55%", by: "Ngozi Eze · Employer admin", on: "25 Nov 2026, 14:05 WAT", note: "All other rules stay the same." }, setBy: "Ngozi Eze · Employer admin · 28 Oct 2026, 10:12 WAT", history: [{ title: "Change scheduled", at: "25 Nov 2026, 14:05 WAT", detail: "Ngozi Eze · Employer admin · 60% to 55% from 1 Jan 2027." }, { title: "Policy saved", at: "28 Oct 2026, 10:12 WAT", detail: "Ngozi Eze · Employer admin · Rules set for the November cycle." }], impact: acmeImpact() }),
  rule("WG-ORG-002", "Cedar Logistics", "CL", "At cap", 70, 50000, 100000, 400000),
  rule("WG-ORG-003", "Havilah Retail", "HR", "Override", 40, 20000, 40000, 150000, { employerAccess: 55, override: { access: 40, by: "Shai Hulud", on: "24 Nov 2026", reason: "Repeated payout failures." }, setBy: "Ola Adewale · Employer admin · 10 Nov 2026, 09:30 WAT", history: [{ title: "Override set to 40%", at: "24 Nov 2026, 15:02 WAT", detail: "Shai Hulud · Super admin · Repeated payout failures." }, { title: "Policy saved", at: "10 Nov 2026, 09:30 WAT", detail: "Ola Adewale · Employer admin · Employer set 55%." }], impact: { confirmed: "₦100,000", allowance: "₦40,000", personal: "22 of 64 employees", locked: "9 employees", note: "The ₦20,000 per-transaction limit is the maximum for this withdrawal.", scenarios: { full: { share: "100%", withdrawn: "₦12,000", pending: "₦0", max: "₦20,000", note: "The ₦20,000 per-transaction limit is the maximum for this withdrawal." }, locked: { share: "40%", withdrawn: "₦0", pending: "₦0", max: "₦12,000", note: "The employee’s locked ₦12,000 personal limit is the maximum for this withdrawal." }, pending: { share: "100%", withdrawn: "₦12,000", pending: "₦5,000", max: "₦15,000", note: "A pending withdrawal reduces what is left." }, cutoff: { share: "100%", withdrawn: "₦12,000", pending: "₦0", max: "—", note: "The withdrawal window has closed for this payroll cycle." }, hired: { share: "100%", withdrawn: "₦0", pending: "₦0", max: "—", note: "This employee joined 5 days ago, so the 30-day minimum employment has not been met." } } } }),
  rule("WG-ORG-004", "Northstar Services", "NS", "Active", 50, 30000, 60000, 250000, { scheduled: { from: 50, to: 55, label: "50% → 55%", by: "Chioma Obi · Employer admin", on: "1 Jan 2027", note: "All other rules stay the same." } }),
  rule("WG-ORG-005", "Atlas Manufacturing", "AM", "Active", 65, 60000, 120000, 500000, { scheduled: { from: 65, to: 60, label: "65% → 60%", by: "Kemi Salau · Employer admin", on: "1 Jan 2027", note: "All other rules stay the same." } }),
  rule("WG-ORG-009", "Evergreen Foods Ltd", "EF", "Active", 55, 25000, 50000, 200000, { scheduled: { from: 55, to: 55, label: "55% → 55% (limits)", by: "Hassan Bello · Employer admin", on: "1 Jan 2027", note: "The access percentage stays 55%. The amount limits change." } }),
  rule("WG-ORG-008", "Brightpath Education", "BE", "At cap", 70, 45000, 90000, 350000),
  rule("WG-ORG-019", "Port Harcourt Oil", "PH", "Not set up", null, null, null, null, { cycle: "Joined 22 Nov 2026" }),
  rule("WG-ORG-011", "Kano Textiles", "KT", "Active", 45, 20000, 50000, 180000, { employerAccess: 60, override: { access: 45, by: "Shai Hulud", on: "9 Nov 2026", reason: "Limit held below the employer setting." } }),
  rule("WG-ORG-012", "Lagoon Telecom", "LT", "Active", 60, 35000, 70000, 280000, { employerAccess: 70, override: { access: 60, by: "Shai Hulud", on: "2 Nov 2026", reason: "Limit held below the employer setting." } }),
  rule("WG-ORG-013", "Sunrise Pharma", "SP", "Active", 50, 30000, 60000, 240000),
  rule("WG-ORG-014", "Delta Packaging", "DP", "Active", 55, 25000, 50000, 220000, { scheduled: { from: 55, to: 50, label: "55% → 50%", by: "Amaka Eze · Employer admin", on: "1 Jan 2027", note: "All other rules stay the same." } }),
  rule("WG-ORG-015", "Zaria Grains", "ZG", "Active", 40, 15000, 30000, 120000, { scheduled: { from: 40, to: 45, label: "40% → 45%", by: "Nneka Obi · Employer admin", on: "1 Jan 2027", note: "All other rules stay the same." } }),
];

const STATUSES: Status[] = ["Active", "Change scheduled", "Override", "At cap", "Not set up"];

function acmeImpact(): NonNullable<Rule["impact"]> {
  return {
    confirmed: "₦100,000", allowance: "₦60,000", personal: "38 of 120 employees", locked: "11 employees", note: "The remaining accessible earnings set the maximum for this withdrawal.",
    scenarios: {
      full: { share: "100%", withdrawn: "₦24,400", pending: "₦0", max: "₦35,600", note: "The remaining accessible earnings set the maximum for this withdrawal." },
      locked: { share: "40%", withdrawn: "₦0", pending: "₦0", max: "₦12,000", note: "The employee’s locked ₦12,000 personal limit is the maximum for this withdrawal." },
      pending: { share: "100%", withdrawn: "₦24,400", pending: "₦5,000", max: "₦30,600", note: "A pending withdrawal of ₦5,000 reduces what is left." },
      cutoff: { share: "100%", withdrawn: "₦24,400", pending: "₦0", max: "—", note: "The withdrawal window has closed for this payroll cycle." },
      hired: { share: "100%", withdrawn: "₦24,400", pending: "₦0", max: "—", note: "This employee joined 5 days ago, so the 30-day minimum employment has not been met." },
    },
  };
}

function rule(id: string, name: string, initials: string, status: Status, access: number | null, perTx: number | null, perDay: number | null, perCycle: number | null, extra: Partial<Rule> = {}): Rule {
  return { id, name, initials, orgHref: REAL_ORG.has(id) ? `/organisations/${id}` : undefined, status, access, perTx, perDay, perCycle, cycle: extra.cycle ?? "Current payroll cycle December 2026 · Africa/Lagos", minimumDays: status === "Not set up" ? undefined : 30, minimumWithdrawal: status === "Not set up" ? undefined : 1000, requests: status === "Not set up" ? undefined : "3 requests", cutoff: status === "Not set up" ? undefined : "30 Dec 2026, 23:59 WAT", ...extra };
}

function tone(status: Status): AttentionTone | "info" {
  if (status === "Active") return "ok";
  if (status === "Change scheduled") return "info";
  if (status === "Override") return "warning";
  if (status === "Not set up") return "danger";
  return "neutral";
}

function money(value: number | null) {
  return value == null ? "—" : naira(value);
}

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
}

function CardTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-divider px-4 py-4">
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-subtle"><Mark src={icon} /></span>
      <h2 className="text-[16px] font-semibold">{children}</h2>
    </div>
  );
}

function ExportMenu({ open, onToggle, onPdf, onCsv }: { open: boolean; onToggle: () => void; onPdf: () => void; onCsv: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    function onDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onToggle();
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, onToggle]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={onToggle} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Export <Mark src="/icons/imgIconsPackDown.svg" /></button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-[280px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-white p-2 shadow-lg">
          <p className="px-2 pt-1 text-[13px] font-semibold">Export organisation rules</p>
          <p className="px-2 pb-2 text-[12px] text-secondary">Rows matching your current filters</p>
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

function Tabs({ tabs, value, onChange }: { tabs: { id: Tab; label: string; count: number }[]; value: Tab; onChange: (id: Tab) => void }) {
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

function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-[620px] overflow-y-auto rounded-[18px] bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[20px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Close</button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

function PoliciesBody() {
  const toast = useToast();
  const search = useSearchParams();
  const initialTab = search.get("tab") === "overrides" || search.get("tab") === "scheduled" ? search.get("tab") as Tab : "all";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [status, setStatus] = useState(search.get("status") && STATUSES.includes(search.get("status") as Status) ? search.get("status")! : "All statuses");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const inTab = RULES.filter((item) => tab === "all" || (tab === "overrides" && item.override) || (tab === "scheduled" && item.scheduled));
  const rows = inTab.filter((item) => (status === "All statuses" || item.status === status) && `${item.name} ${item.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  const paged = paginate(rows, page, 8);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 8 + 1;
  const to = Math.min(paged.page * 8, rows.length);
  const empty = query || status !== "All statuses" ? { title: "No results", body: "Check the spelling or try another organisation or status." } : tab === "overrides" ? { title: "No overrides", body: "Wageet has not limited any organisation below its own setting." } : { title: "No scheduled changes", body: "Changes that start next payroll cycle will appear here." };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Organisation rules</h1>
          <p className="mt-1 max-w-[760px] text-[15px] leading-[19px] text-secondary">The withdrawal rules each employer has set, where they sit against Wageet’s cap, and any rules Wageet has overridden.</p>
        </div>
        <ExportMenu open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your organisation-rules export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { downloadCsv("organisation-rules.csv", [["Organisation", "ID", "Access percentage", "Per transaction", "Per day", "Per payroll cycle", "Status"], ...rows.map((item) => [item.name, item.id, item.access == null ? "" : `${item.access}%`, item.perTx ?? "", item.perDay ?? "", item.perCycle ?? "", item.status])]); toast({ title: "Export requested", body: "Your organisation-rules export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All organisations", count: RULES.length }, { id: "overrides", label: "Overrides", count: RULES.filter((item) => item.override).length }, { id: "scheduled", label: "Scheduled changes", count: RULES.filter((item) => item.scheduled).length }]} value={tab} onChange={(id) => { setTab(id); setPage(1); setStatus("All statuses"); }} />
      <section className="min-w-0 overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-border px-3 lg:w-[300px]">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search organisation" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <div className="hidden flex-1 lg:block" />
          <FilterMenu value={status} options={["All statuses", ...STATUSES]} onChange={(value) => { setStatus(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? <EmptyState title={empty.title} body={empty.body} /> : tab === "overrides" ? (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Organisation", "Override", "Employer setting", "Set by", "Set on", ""].map((column) => <th key={column || "open"} className="px-4 py-3 font-medium">{column}</th>)}</tr></thead>
              <tbody>{paged.slice.map((item) => <OverrideRow key={item.id} item={item} />)}</tbody>
            </table>
          </div>
        ) : tab === "scheduled" ? (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Organisation", "Starts", "Access percentage", "Scheduled by", ""].map((column) => <th key={column || "open"} className="px-4 py-3 font-medium">{column}</th>)}</tr></thead>
              <tbody>{paged.slice.map((item) => <ScheduledRow key={item.id} item={item} />)}</tbody>
            </table>
          </div>
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Organisation", "Access percentage", "Per transaction", "Per day", "Per payroll cycle", "Status", ""].map((column) => <th key={column || "open"} className="px-4 py-3 font-medium">{column}</th>)}</tr></thead>
              <tbody>{paged.slice.map((item) => <RuleRow key={item.id} item={item} />)}</tbody>
            </table>
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-divider px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-secondary">Showing {from}–{to} of {rows.length} {rows.length === 1 ? "organisation" : "organisations"}</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={paged.page <= 1} onClick={() => setPage(paged.page - 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Previous</button>
            <span className="text-[13px] text-secondary">Page {paged.page}</span>
            <button type="button" disabled={paged.page >= paged.pages} onClick={() => setPage(paged.page + 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}

function OrgCell({ item }: { item: Rule }) {
  return (
    <td className="px-4 py-3">
      <span className="flex items-center gap-3">
        <span className="inline-flex size-9 items-center justify-center rounded-xl bg-subtle text-[12px] font-medium">{item.initials}</span>
        <span><Link href={`/policies/${item.id}`} className="font-medium">{item.name}</Link><span className="block text-[12px] text-muted">{item.id}</span></span>
      </span>
    </td>
  );
}

function RuleRow({ item }: { item: Rule }) {
  return (
    <tr className="border-t border-divider text-[13px]">
      <OrgCell item={item} />
      <td className={`px-4 py-3 ${item.status === "Override" ? "font-medium text-warning" : ""}`}>{item.access == null ? "—" : `${item.access}%`}</td>
      <td className="px-4 py-3">{money(item.perTx)}</td>
      <td className="px-4 py-3">{money(item.perDay)}</td>
      <td className="px-4 py-3">{money(item.perCycle)}</td>
      <td className="px-4 py-3"><Badge tone={tone(item.status)}>{item.status}</Badge></td>
      <td className="px-4 py-3 text-right"><Link href={`/policies/${item.id}`} aria-label={`Open ${item.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
    </tr>
  );
}

function OverrideRow({ item }: { item: Rule }) {
  return (
    <tr className="border-t border-divider text-[13px]">
      <OrgCell item={item} />
      <td className="px-4 py-3 font-medium text-warning">{item.override?.access}%</td>
      <td className="px-4 py-3">{item.employerAccess}%</td>
      <td className="px-4 py-3">{item.override?.by}</td>
      <td className="px-4 py-3">{item.override?.on}</td>
      <td className="px-4 py-3 text-right"><Link href={`/policies/${item.id}`} aria-label={`Open ${item.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
    </tr>
  );
}

function ScheduledRow({ item }: { item: Rule }) {
  return (
    <tr className="border-t border-divider text-[13px]">
      <OrgCell item={item} />
      <td className="px-4 py-3">1 Jan 2027</td>
      <td className="px-4 py-3">{item.scheduled?.label}</td>
      <td className="px-4 py-3">{item.scheduled?.by}</td>
      <td className="px-4 py-3 text-right"><Link href={`/policies/${item.id}`} aria-label={`Open ${item.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
    </tr>
  );
}

export function PoliciesPage() {
  return <Suspense fallback={null}><PoliciesBody /></Suspense>;
}

const BUILT_IN = [
  ["Confirmed earnings", "Only employer-confirmed earnings count."],
  ["Employee eligibility", "Active employment, verified identity, a linked workspace and the required tenure."],
  ["Receiving account", "A verified employer-provided bank account is required."],
  ["Authorisation", "The employee authorises each withdrawal with their workspace PIN."],
  ["Payroll cut-off", "Withdrawals pause at 23:59 WAT on the last withdrawal date set in the payroll cycle."],
  ["Daily limits", "Reset at midnight, Africa/Lagos."],
];

const CAN_SET = [
  ["Access percentage", "1% up to the cap"],
  ["Minimum employment", "Any number of days. 0 means none."],
  ["Per transaction", "Any amount"],
  ["Per day", "Any amount"],
  ["Per payroll cycle", "Any amount"],
  ["Minimum withdrawal", "Any amount"],
  ["Withdrawals per cycle", "Any number"],
];

export function PlatformRulesPage() {
  const store = useAdmin();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [cap, setCap] = useState("65");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState([
    { change: "60% → 70%", at: "12 Oct 2026, 11:20 WAT", detail: "Shai Hulud · Super admin · Pilot results showed low withdrawal risk." },
    { change: "50% → 60%", at: "3 Mar 2026, 09:45 WAT", detail: "Shai Hulud · Super admin · Employer demand after the first quarter." },
    { change: "Set to 50%", at: "14 Jan 2026, 10:00 WAT", detail: "Shai Hulud · Super admin · Launch setting." },
  ]);
  const current = store.settings.accessCap;
  const save = () => {
    const value = Number(cap);
    if (!Number.isInteger(value) || value < 1 || value > 100) { setError("Enter a whole number from 1 to 100."); return; }
    if (!reason.trim()) return;
    const result = store.updateCap(value);
    if (!result.ok) { toast({ title: "Not saved", body: result.message, tone: "error" }); return; }
    setHistory((items) => [{ change: `${current}% → ${value}%`, at: "28 Nov 2026, 10:42 WAT", detail: `${store.session?.name} · Super admin · ${reason.trim()}` }, ...items]);
    toast({ title: "Recorded in this preview", body: "The access cap was saved in this preview. Employers were not emailed." });
    setOpen(false);
    setReason("");
    setError("");
  };
  const above = RULES.filter((item) => item.access != null && item.access > Number(cap || 0)).length;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[32px] font-semibold leading-9">Platform rules</h1>
        <p className="mt-1 max-w-[720px] text-[15px] leading-[19px] text-secondary">Rules Wageet applies to every employer and employee. Employers set their own rules inside them.</p>
      </div>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <div className="min-w-0 space-y-3">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIconsPackPolicies.svg">Access cap</CardTitle>
            <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[13px] font-medium">Maximum employer access percentage</p>
                <p className="text-[40px] font-semibold leading-none text-active">{current}%</p>
                <p className="mt-2 max-w-[460px] text-[13px] text-secondary">The most any employer can set. Employers choose any percentage from 1% up to the cap, and Wageet applies it to confirmed earnings only.</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-divider px-4 py-3 text-[13px]"><span className="text-secondary">Applies to</span><span className="font-medium">{RULES.length} organisations</span></div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIconsPackSupport.svg">Where organisations sit</CardTitle>
            <ul>
              {[["At the cap", RULES.filter((item) => item.status === "At cap").length, "neutral", "/policies?status=At%20cap"], ["Overrides", RULES.filter((item) => item.override).length, "warning", "/policies?tab=overrides"], ["Scheduled changes", RULES.filter((item) => item.scheduled).length, "info", "/policies?tab=scheduled"], ["Not set up", RULES.filter((item) => item.status === "Not set up").length, "danger", "/policies?status=Not%20set%20up"]].map(([label, count, badge, href]) => (
                <li key={String(label)} className="flex items-center justify-between border-t border-divider px-4 py-3 first:border-t-0">
                  <span className="text-[13px]">{label}</span>
                  <Link href={String(href)} className="inline-flex items-center gap-2"><Badge tone={badge as AttentionTone | "info"}>{count}</Badge><Mark src="/icons/imgOverviewChevronRight.svg" /></Link>
                </li>
              ))}
            </ul>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Built-in withdrawal rules</CardTitle>
            <p className="px-4 pt-4 text-[13px] text-secondary">These apply to every withdrawal and can’t be changed here.</p>
            <dl className="px-4 pb-2">{BUILT_IN.map(([label, value]) => <div key={label} className="flex flex-col gap-1 border-t border-divider py-3 sm:flex-row sm:justify-between"><dt className="text-[13px]">{label}</dt><dd className="text-[13px] text-secondary sm:max-w-[360px] sm:text-right">{value}</dd></div>)}</dl>
          </section>
        </div>
        <div className="min-w-0 space-y-3">
          {store.session?.role === "super_admin" ? (
            <section className="rounded-[18px] border border-border bg-info-bg/60 p-4">
              <div className="flex items-center justify-between gap-2"><h2 className="text-[16px] font-semibold">Super admin actions</h2><span className="text-[12px] text-info">Super admin only</span></div>
              <p className="mt-2 text-[13px] text-secondary">Only super admins see this card. Every change needs a reason and is recorded in this preview.</p>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
                <span><span className="block text-[13px] font-medium">Change access cap</span><span className="block text-[12px] text-secondary">Lowers or raises the limit for every employer from their next payroll cycle.</span></span>
                <Button kind="primary" onClick={() => { setCap(String(current)); setReason(""); setError(""); setOpen(true); }}>Change cap</Button>
              </div>
            </section>
          ) : null}
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">What employers can set</CardTitle>
            <dl className="px-4">{CAN_SET.map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-t border-divider py-3 first:border-t-0"><dt className="text-[13px] text-secondary">{label}</dt><dd className="max-w-[180px] text-right text-[13px] font-medium">{value}</dd></div>)}</dl>
            <p className="border-t border-divider px-4 py-3 text-[12px] text-secondary">Employees can lower their own share, single-transfer limit and daily limit, and lock them for 7, 14 or 30 days. A lower employer limit still applies.</p>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon5.svg">Cap history</CardTitle>
            <ul className="px-4">{history.map((item) => <li key={item.at + item.change} className="border-t border-divider py-3 first:border-t-0"><span className="flex items-start justify-between gap-3"><span className="text-[13px] font-medium">{item.change}</span><span className="text-[12px] text-muted">{item.at}</span></span><span className="mt-1 block text-[12px] text-secondary">{item.detail}</span></li>)}</ul>
            <div className="px-4 pb-4"><Link href="/audit" className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">View in audit log</Link></div>
          </section>
        </div>
      </div>
      {open ? (
        <Dialog title="Change access cap" onClose={() => setOpen(false)}>
          <p className="text-[13px] text-secondary">Currently {current}%. Applies to all {RULES.length} organisations in this preview.</p>
          <div className="mt-3"><Field label="New cap (%) *" error={error || undefined}><input className={inputClass} value={cap} onChange={(event) => { setCap(event.target.value); setError(""); }} /></Field></div>
          <p className="mt-3 text-[13px] font-medium">What changes if you lower the cap</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-secondary">
            <li>{above} {above === 1 ? "organisation is" : "organisations are"} above {cap || "the new cap"}% in this preview.</li>
            <li>Scheduled changes above the new cap are lowered to it in this preview.</li>
            <li>Employees keep their personal limits.</li>
            <li>Withdrawals already in progress are not changed. No money moves.</li>
          </ul>
          <div className="mt-3"><Field label="Reason *"><textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why the cap is changing" /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">Recorded in this preview as {store.session?.name}. Employers are not emailed.</p>
          <div className="mt-4 flex justify-end gap-2"><Button kind="quiet" onClick={() => setOpen(false)}>Cancel</Button><Button kind="primary" disabled={!reason.trim()} onClick={save}>Change cap</Button></div>
        </Dialog>
      ) : null}
    </div>
  );
}

export function PolicyDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const source = RULES.find((item) => item.id === id);
  const [access, setAccess] = useState(source?.access ?? null);
  const [employerAccess, setEmployerAccess] = useState(source?.employerAccess ?? source?.access);
  const [override, setOverride] = useState(source?.override);
  const [status, setStatus] = useState<Status>(source?.status ?? "Active");
  const [scenario, setScenario] = useState<Scenario>("full");
  const [mode, setMode] = useState<"override" | "remove" | "notify" | null>(null);
  const [draft, setDraft] = useState("50");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const next = RULES.find((item) => item.id === id);
    setAccess(next?.access ?? null);
    setEmployerAccess(next?.employerAccess ?? next?.access);
    setOverride(next?.override);
    setStatus(next?.status ?? "Active");
    setScenario("full");
    setMode(null);
  }, [id]);
  if (!source) return <EmptyState title="Organisation rules not found" body="This organisation is not in the preview." />;
  const cap = store.settings.accessCap;
  const applied = override?.access ?? access;
  const superAdmin = store.session?.role === "super_admin";
  const confirm = () => {
    if (!reason.trim()) return;
    if (mode === "override") {
      const value = Number(draft);
      const ceiling = employerAccess ?? access ?? cap;
      if (!Number.isInteger(value) || value < 1 || value >= (ceiling ?? 1)) { setError(`Must be a whole number lower than the employer’s ${ceiling}% setting.`); return; }
      setOverride({ access: value, by: store.session?.name ?? "Super admin", on: "28 Nov 2026", reason: reason.trim() });
      setAccess(value);
      setStatus("Override");
      toast({ title: "Recorded in this preview", body: "The override was saved in this preview. The employer was not emailed." });
    }
    if (mode === "remove" && employerAccess != null) {
      setOverride(undefined);
      setAccess(employerAccess);
      setStatus(employerAccess >= cap ? "At cap" : "Active");
      toast({ title: "Recorded in this preview", body: "The override was removed in this preview. The employer was not emailed." });
    }
    if (mode === "notify") toast({ title: "Recorded in this preview", body: "The note was saved in this preview. The employer was not contacted." });
    setMode(null);
    setReason("");
    setError("");
  };
  const example = source.impact?.scenarios[scenario];
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-subtle text-[16px] font-medium">{source.initials}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[32px] font-semibold leading-9">{source.orgHref ? <Link href={source.orgHref}>{source.name}</Link> : source.name}</h1>
              <Badge tone={tone(status)}>{status}</Badge>
              {source.scheduled && status !== "Change scheduled" ? <Badge tone="info">Change scheduled</Badge> : null}
            </div>
            <p className="mt-1 text-[13px] text-secondary">{source.id} · {source.cycle}</p>
          </div>
        </div>
        <button type="button" onClick={() => { setReason(""); setMode("notify"); }} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-[13px] font-medium">Notify employer</button>
      </div>
      {source.status === "Not set up" && status === "Not set up" ? (
        <section className="rounded-[18px] border border-error/30 bg-error-bg p-4">
          <h2 className="text-[16px] font-semibold">Policy</h2>
          <p className="mt-2 text-[13px] text-secondary">This organisation has not set withdrawal rules. Employees at {source.name} cannot withdraw until an employer admin sets a policy.</p>
        </section>
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          <section className="rounded-[18px] bg-success-bg/70 p-4"><p className="text-[12px] text-secondary">Access percentage</p><p className="mt-2 text-[28px] font-semibold">{applied}%</p><p className="text-[12px] text-secondary">{override ? `Applied. The employer set ${employerAccess}%` : `Wageet cap is ${cap}%`}</p></section>
          <section className="rounded-[18px] bg-info-bg p-4"><p className="text-[12px] text-secondary">Next change</p><p className="mt-2 text-[28px] font-semibold">{source.scheduled ? `${source.scheduled.to}%` : "None"}</p><p className="text-[12px] text-secondary">{source.scheduled ? "Starts 1 Jan 2027" : "No change scheduled"}</p></section>
          <section className={`rounded-[18px] p-4 ${override ? "bg-warning-bg" : "bg-subtle"}`}><p className="text-[12px] text-secondary">Override</p><p className="mt-2 text-[28px] font-semibold">{override ? `${override.access}%` : "None"}</p><p className="text-[12px] text-secondary">{override ? `Set ${override.on}` : "Wageet has not limited this organisation"}</p></section>
        </div>
      )}
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.7fr)]">
        <div className="min-w-0 space-y-3">
          {status !== "Not set up" ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIconsPackPolicies.svg">Current policy</CardTitle>
              <dl className="px-4">{[["Access percentage", override ? `${applied}% applied · ${employerAccess}% set` : `${applied}%`], ["Minimum employment", `${source.minimumDays} days`], ["Per transaction", money(source.perTx)], ["Per day", money(source.perDay)], ["Per payroll cycle", money(source.perCycle)], ["Minimum withdrawal", money(source.minimumWithdrawal ?? null)], ["Withdrawals per cycle", source.requests ?? "—"], ["Payroll cut-off", source.cutoff ?? "—"]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-t border-divider py-3 first:border-t-0"><dt className="text-[13px] text-secondary">{label}</dt><dd className={`text-right text-[13px] font-medium ${label === "Access percentage" && override ? "text-warning" : ""}`}>{value}</dd></div>)}</dl>
              {source.setBy ? <p className="border-t border-divider px-4 py-3 text-[12px] text-secondary">Set by {source.setBy}</p> : null}
            </section>
          ) : null}
          {source.scheduled ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIcon2.svg">Scheduled policy</CardTitle>
              <div className="flex items-center justify-between px-4 py-4 text-[13px]"><span>Access percentage</span><span className="inline-flex items-center gap-2"><span className="rounded-full bg-subtle px-2 py-1">{source.scheduled.from}%</span><span>→</span><span className="rounded-full bg-info-bg px-2 py-1 text-info">{source.scheduled.to}%</span></span></div>
              <p className="px-4 text-[13px] text-secondary">{source.scheduled.note}</p>
              <p className="px-4 py-3 text-[12px] text-secondary">Scheduled by {source.scheduled.by} · {source.scheduled.on}</p>
            </section>
          ) : null}
          {source.history?.length ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIcon5.svg">Policy history</CardTitle>
              <ul className="px-4">{source.history.map((item) => <li key={item.at} className="border-t border-divider py-3 first:border-t-0"><span className="flex justify-between gap-3"><span className="text-[13px] font-medium">{item.title}</span><span className="text-[12px] text-muted">{item.at}</span></span><span className="mt-1 block text-[12px] text-secondary">{item.detail}</span></li>)}</ul>
            </section>
          ) : null}
        </div>
        <div className="min-w-0 space-y-3">
          {superAdmin && status !== "Not set up" ? (
            <section className="rounded-[18px] border border-border bg-info-bg/60 p-4">
              <div className="flex items-center justify-between gap-2"><h2 className="text-[16px] font-semibold">Super admin actions</h2><span className="text-[12px] text-info">Super admin only</span></div>
              <p className="mt-2 text-[13px] text-secondary">Only super admins see this card. Every change needs a reason and is recorded in this preview.</p>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
                <span><span className="block text-[13px] font-medium">{override ? "Remove override" : "Set override"}</span><span className="block text-[12px] text-secondary">{override ? "Returns this organisation to the employer’s own setting." : "Limit this organisation below the rules it set itself."}</span></span>
                <Button kind={override ? "quiet" : "primary"} onClick={() => { setReason(""); setError(""); setDraft("50"); setMode(override ? "remove" : "override"); }}>{override ? "Remove" : "Set override"}</Button>
              </div>
            </section>
          ) : null}
          {status !== "Not set up" ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIconsPackTransactions.svg">How limits stack</CardTitle>
              <dl className="px-4">{[["Wageet cap", `${cap}%`], ["Wageet override", override ? `${override.access}%` : "None"], ["Employer’s setting", `${employerAccess ?? access}%`]].map(([label, value]) => <div key={label} className="flex justify-between border-t border-divider py-3 first:border-t-0 text-[13px]"><dt className="text-secondary">{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>
              <div className="mx-4 mb-4 rounded-2xl bg-success-bg px-4 py-3"><p className="text-[12px] text-secondary">Applied to employees</p><p className="text-[28px] font-semibold">{applied}%</p><p className="text-[12px] text-secondary">The lowest limit applies. Employees can lower it further in their own settings.</p></div>
            </section>
          ) : null}
          {source.impact && example ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIcon2.svg">Employee impact</CardTitle>
              <p className="px-4 pt-3 text-[13px] text-secondary">How {source.name}’s rules apply to an example employee with {source.impact.confirmed} confirmed earnings.</p>
              <div className="flex flex-wrap gap-2 px-4 py-3">
                {([["full", "Full allowance"], ["locked", "Personal limit locked"], ["pending", "Pending withdrawal"], ["cutoff", "Payroll cut-off"], ["hired", "Recently hired"]] as [Scenario, string][]).map(([key, label]) => <button key={key} type="button" onClick={() => setScenario(key)} className={`inline-flex h-8 items-center rounded-full px-3 text-[12px] ${scenario === key ? "bg-ink text-white" : "bg-subtle text-secondary"}`}>{label}</button>)}
              </div>
              <dl className="px-4">{[["Confirmed earnings", source.impact.confirmed], ["Employer allowance", source.impact.allowance], ["Employee’s share", example.share], ["Already withdrawn", example.withdrawn], ["Pending withdrawals", example.pending], ["Maximum next withdrawal", example.max]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-t border-divider py-3 text-[13px]"><dt className="text-secondary">{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>
              <p className="mx-4 mb-4 rounded-2xl bg-success-bg px-3 py-3 text-[12px] text-secondary">{example.note}</p>
              <div className="border-t border-divider px-4 py-3 text-[13px]"><p className="font-medium">Across {source.name}</p><p className="mt-2 flex justify-between"><span className="text-secondary">Lower personal limit</span><span>{source.impact.personal}</span></p><p className="mt-2 flex justify-between"><span className="text-secondary">Locked for 7, 14 or 30 days</span><span>{source.impact.locked}</span></p></div>
            </section>
          ) : null}
        </div>
      </div>
      {mode ? (
        <Dialog title={mode === "notify" ? "Notify employer" : mode === "remove" ? "Remove override" : "Set override"} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{source.name}{mode === "override" ? ` · employer setting ${employerAccess ?? access}%` : mode === "remove" ? " · currently limited by Wageet" : ""}</p>
          {mode === "override" ? <div className="mt-3"><Field label="Maximum access percentage (%) *" error={error || undefined}><input className={inputClass} value={draft} onChange={(event) => { setDraft(event.target.value); setError(""); }} /></Field><p className="mt-1 text-[12px] text-secondary">Must be lower than the employer’s setting. Saved in this preview only.</p></div> : null}
          {mode !== "notify" ? <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-secondary">{mode === "override" ? <><li>Employees can access up to the new percentage of confirmed earnings.</li><li>The employer keeps its own setting on record.</li><li>Personal limits employees already set still apply.</li></> : <><li>{source.name} returns to the employer’s own setting in this preview.</li><li>The employer is not emailed.</li></>}</ul> : <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-secondary"><li>By email and on their Access policy, in the live product.</li><li>This preview does not send the message.</li></ul>}
          <div className="mt-3"><Field label={mode === "notify" ? "Message *" : "Reason *"}><textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={mode === "notify" ? "What the employer should review" : "Why you are changing this rule"} /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">Recorded in this preview as {store.session?.name}. Wageet systems are not changed.</p>
          <div className="mt-4 flex justify-end gap-2"><Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button><Button kind="primary" disabled={!reason.trim()} onClick={confirm}>{mode === "notify" ? "Save note" : mode === "remove" ? "Remove override" : "Set override"}</Button></div>
        </Dialog>
      ) : null}
    </div>
  );
}

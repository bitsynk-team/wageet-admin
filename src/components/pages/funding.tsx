"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { downloadCsv, naira, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { AttentionTone, FundingAccount, Organisation, ReconItem } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
}

const BALANCE_ORDER = ["WG-ORG-001", "WG-ORG-003", "WG-ORG-002", "WG-ORG-004", "WG-ORG-005", "WG-ORG-006", "WG-ORG-009", "WG-ORG-007", "WG-ORG-012", "WG-ORG-010", "WG-ORG-008", "WG-ORG-011"];

function balanceStatus(org: Organisation): { label: string; tone: AttentionTone } {
  if (org.fundingStatus === "Low") return { label: "Low balance", tone: "warning" };
  if (org.fundingStatus === "Pending" || org.status === "onboarding") return { label: "Not funded", tone: "neutral" };
  return { label: "Funded", tone: "ok" };
}

type Credit = {
  id: string;
  date: string;
  method: "Permanent" | "One-time";
  from: string;
  into: string;
  amount: number | null;
  status: "Credited" | "Expired";
};

const ACME_CREDITS: Credit[] = [
  { id: "WGT-FD-061", date: "26 Nov, 11:20", method: "Permanent", from: "GTBank ····3321", into: "Wema ····6101", amount: 5000000, status: "Credited" },
  { id: "WGT-FD-057", date: "19 Nov, 09:42", method: "Permanent", from: "Zenith ····4410", into: "Access ····6103", amount: 1800000, status: "Credited" },
  { id: "WGT-FD-052", date: "12 Nov, 09:05", method: "Permanent", from: "GTBank ····3321", into: "Wema ····6101", amount: 2000000, status: "Credited" },
  { id: "WGT-FD-050", date: "8 Nov, 14:30", method: "Permanent", from: "GTBank ····3321", into: "GTBank ····6102", amount: 1500000, status: "Credited" },
  { id: "WGT-FD-047", date: "5 Nov, 10:12", method: "Permanent", from: "Zenith ····4410", into: "Wema ····6101", amount: 2400000, status: "Credited" },
  { id: "WGT-FD-045", date: "3 Nov, 08:55", method: "One-time", from: "GTBank ····3321", into: "Titan Trust ····6090", amount: 1000000, status: "Credited" },
];

const HAVILAH_CREDITS: Credit[] = [
  { id: "WGT-FD-058", date: "21 Nov, 14:02", method: "One-time", from: "Access", into: "One-time account", amount: 100000, status: "Credited" },
  { id: "WGT-FD-049", date: "14 Nov, 10:15", method: "One-time", from: "Access", into: "One-time account", amount: 250000, status: "Credited" },
  { id: "WGT-FD-041", date: "2 Nov, 09:40", method: "One-time", from: "Access", into: "One-time account", amount: 300000, status: "Credited" },
  { id: "WGT-FD-037", date: "28 Oct, 16:05", method: "One-time", from: "Access", into: "One-time account", amount: null, status: "Expired" },
];

function creditsFor(org: Organisation): Credit[] {
  if (org.id === "WG-ORG-001") return ACME_CREDITS;
  if (org.id === "WG-ORG-003") return HAVILAH_CREDITS;
  if (org.lastDeposit === "—") return [];
  const [amountText, date] = org.lastDeposit.split(" · ");
  const amount = Number(amountText.replace(/[^\d]/g, ""));
  return [{
    id: `${org.id}-last`,
    date: date ? `${date}, 09:00` : org.lastDeposit,
    method: org.fundingMethod === "Permanent account" ? "Permanent" : "One-time",
    from: org.bank ?? "—",
    into: org.fundingMethod === "Permanent account" ? "Permanent account" : "One-time account",
    amount: Number.isFinite(amount) ? amount : null,
    status: "Credited",
  }];
}

function ExportMenu({ title, hint, open, onToggle, onPdf, onCsv }: { title: string; hint: string; open: boolean; onToggle: () => void; onPdf: () => void; onCsv: () => void }) {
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

function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button key={tab.id} type="button" onClick={() => onChange(tab.id)} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[13px] ${value === tab.id ? "bg-selected font-medium" : "text-secondary"}`}>
          {tab.label}{tab.count !== undefined ? <span className="text-[12px] text-secondary">{tab.count}</span> : null}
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

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[18px] border border-border p-4">
      <h2 className="text-[16px] font-semibold">{title}</h2>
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

function OrgCell({ org, href }: { org: Organisation; href: string }) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle text-[11px] font-medium">{org.initials}</span>
      <span><span className="block font-medium">{org.name}</span><span className="text-[12px] text-muted">{org.id}</span></span>
    </Link>
  );
}

function NotifyDialog({ org, onClose, onSend }: { org: Organisation; onClose: () => void; onSend: (message: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <Dialog title="Notify employer" onClose={onClose}>
      <p className="text-[13px] text-secondary">{org.name} keeps this note in the preview. No email is sent.</p>
      <div className="mt-3"><Field label="Message *"><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Tell the employer what to check" /></Field></div>
      <div className="mt-4 flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button kind="primary" disabled={!note.trim()} onClick={() => onSend(note.trim())}>Send notification</Button>
      </div>
    </Dialog>
  );
}

export function BalancesPage() {
  const store = useAdmin();
  const toast = useToast();
  const requested = useSearchParams().get("tab");
  const [tab, setTab] = useState(requested === "low" || requested === "unfunded" ? requested : "all");
  const [method, setMethod] = useState("All funding methods");
  const [pending, setPending] = useState("Any pending top-up");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const rows = useMemo(() => store.organisations.filter((org) => org.status !== "archived").slice().sort((a, b) => BALANCE_ORDER.indexOf(a.id) - BALANCE_ORDER.indexOf(b.id)), [store.organisations]);
  const counts = {
    all: rows.length,
    low: rows.filter((org) => balanceStatus(org).label === "Low balance").length,
    unfunded: rows.filter((org) => balanceStatus(org).label === "Not funded").length,
  };
  const visible = rows.filter((org) => {
    const status = balanceStatus(org).label;
    const tabOk = tab === "all" || (tab === "low" && status === "Low balance") || (tab === "unfunded" && status === "Not funded");
    const pendingOk = pending === "Any pending top-up" || (pending === "Has pending top-up" ? org.pendingTopUp !== "—" : org.pendingTopUp === "—");
    const haystack = `${org.name} ${org.id}`.toLowerCase();
    return tabOk && (method === "All funding methods" || org.fundingMethod === method) && pendingOk && haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(visible, page, 6);
  const from = visible.length === 0 ? 0 : (paged.page - 1) * 6 + 1;
  const to = Math.min(paged.page * 6, visible.length);
  const prepare = (kind: "pdf" | "csv") => {
    setExportOpen(false);
    if (kind === "csv") downloadCsv("organisation-balances.csv", [["Organisation", "ID", "Available balance", "Status", "Funding method", "Last deposit", "Pending top-up"], ...visible.map((org) => [org.name, org.id, org.balance, balanceStatus(org).label, org.fundingMethod, org.lastDeposit, org.pendingTopUp])]);
    toast({ title: "Export requested", body: "Your funding export is being prepared in this preview." });
    if (kind === "pdf") window.setTimeout(() => window.print(), 200);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Organisation balances</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">The wallet each employer has available for employee withdrawals.</p>
        </div>
        <ExportMenu title="Export organisation balances" hint="Balances matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => prepare("pdf")} onCsv={() => prepare("csv")} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All organisations", count: counts.all }, { id: "low", label: "Low balance", count: counts.low }, { id: "unfunded", label: "Not funded", count: counts.unfunded }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search organisation name or ID" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={method} options={["All funding methods", "Permanent account", "One-time transfer"]} onChange={(value) => { setMethod(value); setPage(1); }} />
          <FilterMenu value={pending} options={["Any pending top-up", "Has pending top-up", "No pending top-up"]} onChange={(value) => { setPending(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? (
          <EmptyState title={tab === "low" && !query ? "No low balances" : "No organisations found"} body={tab === "low" && !query ? "No employer wallet is below its funding line." : "Check the spelling or try another organisation."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Organisation", "Available balance", "Status", "Funding method", "Last deposit", "Pending top-up", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map((org) => {
                  const status = balanceStatus(org);
                  return (
                    <tr key={org.id} className="border-t border-divider text-[13px]">
                      <td className="px-3 py-3"><OrgCell org={org} href={`/funding/balances/${org.id}`} /></td>
                      <td className="px-3 py-3">{naira(org.balance)}</td>
                      <td className="px-3 py-3"><Badge tone={status.tone}>{status.label}</Badge></td>
                      <td className="px-3 py-3">{org.fundingMethod === "Permanent account" ? "Permanent account" : "One-time transfer"}</td>
                      <td className="px-3 py-3">{org.lastDeposit}</td>
                      <td className="px-3 py-3">{org.pendingTopUp}</td>
                      <td className="px-3 py-3 text-right"><Link href={`/funding/balances/${org.id}`} aria-label={`Open ${org.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={paged.page} pages={paged.pages} from={from} to={to} total={visible.length} noun={visible.length === 1 ? "organisation" : "organisations"} onPage={setPage} />
      </section>
    </div>
  );
}

export function BalanceDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const org = store.organisations.find((item) => item.id === id && item.status !== "archived");
  const [tab, setTab] = useState("overview");
  const [notify, setNotify] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [method, setMethod] = useState("All methods");
  const [range, setRange] = useState("This month 1–30 Nov");
  if (!org) return <EmptyState title="Balance not found" body="This organisation is not in the funding preview." />;
  const view = balanceStatus(org);
  const credits = creditsFor(org).filter((credit) => {
    const monthOk = range === "All dates" || (range.startsWith("This month") ? credit.date.includes("Nov") : credit.date.includes("Oct"));
    return monthOk && (status === "All statuses" || credit.status === status) && (method === "All methods" || credit.method === method) && `${credit.id} ${credit.from}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  const credited = credits.filter((credit) => credit.status === "Credited" && credit.amount);
  const total = credited.reduce((sum, credit) => sum + (credit.amount ?? 0), 0);
  const last = creditsFor(org).find((credit) => credit.status === "Credited");
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{org.name}</h1>
            <Badge tone={view.tone}>{view.label}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Organisation balance · {org.id} · {org.fundingMethod === "Permanent account" ? "Permanent account" : "One-time transfers"}</p>
        </div>
        {can(store.session!.role, "earnings.notify") ? <button type="button" onClick={() => setNotify(true)} className="inline-flex h-10 items-center self-start rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
      </div>
      <Tabs tabs={[{ id: "overview", label: "Overview" }, { id: "credits", label: "Credits" }]} value={tab} onChange={setTab} />
      {tab === "overview" ? (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <Metric label="Available balance" value={naira(org.balance)} caption={view.label === "Low balance" ? "Funding may limit employee access" : view.label === "Not funded" ? "No funds available yet" : "Available for withdrawals"} />
            <Metric label="Pending top-up" value={org.pendingTopUp === "—" ? "₦0" : org.pendingTopUp} caption={org.pendingTopUp === "—" ? "No transfer expected" : "Waiting to be credited"} />
            <Metric label="Last deposit" value={last?.amount != null ? naira(last.amount) : "—"} caption={last ? `${last.date.split(",")[0]} · ${last.method === "Permanent" ? "Permanent account" : "One-time transfer"}` : "No deposit yet"} />
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
            <Card title="Recent deposits">
              {creditsFor(org).length === 0 ? <p className="text-[13px] text-secondary">No deposits have been credited in this preview.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-[13px]">
                    <thead><tr className="text-[11px] text-secondary">{["Date", "Method", "Reference", "Amount", "Status"].map((column) => <th key={column} className="py-2 font-medium">{column}</th>)}</tr></thead>
                    <tbody>
                      {creditsFor(org).slice(0, 4).map((credit) => (
                        <tr key={credit.id} className="border-t border-divider">
                          <td className="py-3">{credit.date}</td>
                          <td className="py-3">{credit.method === "Permanent" ? "Permanent account" : "One-time transfer"}</td>
                          <td className="py-3"><Link href={`/funding/balances/${org.id}/credits/${credit.id}`} className="font-medium">{credit.id}</Link></td>
                          <td className="py-3">{credit.amount == null ? "—" : naira(credit.amount)}</td>
                          <td className="py-3"><Badge tone={credit.status === "Credited" ? "ok" : "neutral"}>{credit.status}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <button type="button" onClick={() => setTab("credits")} className="mt-3 inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">View all credits</button>
            </Card>
            <div className="space-y-3">
              <Card title="Funding accounts">
                <dl className="space-y-3 text-[13px]">
                  <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Method</dt><dd className="text-right font-medium">{org.fundingMethod === "Permanent account" ? "Permanent account" : "One-time transfers"}</dd></div>
                  <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Permanent account</dt><dd className="text-right font-medium">{org.fundingMethod === "Permanent account" ? org.bank : "Not generated"}</dd></div>
                  <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Active one-time account</dt><dd className="text-right font-medium">{org.id === "WG-ORG-003" ? "None" : org.fundingMethod === "One-time transfer" ? "In use" : "None"}</dd></div>
                </dl>
              </Card>
              <Card title="Effect on employees">
                <dl className="space-y-3 text-[13px]">
                  <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Employees at this workplace</dt><dd className="font-medium">{org.employees.toLocaleString()}</dd></div>
                  <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Withdrawals</dt><dd className="text-right font-medium">{view.label === "Low balance" ? "May be declined at zero" : view.label === "Not funded" ? "Not available yet" : "Available"}</dd></div>
                </dl>
              </Card>
            </div>
          </div>
        </>
      ) : (
        <section className="overflow-hidden rounded-[18px] border border-border">
          <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
              <Mark src="/icons/imgInternalIconSearch.svg" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference" className="w-full bg-transparent text-[13px] outline-none" />
            </label>
            <FilterMenu value={status} options={["All statuses", "Credited", "Expired"]} onChange={setStatus} />
            <FilterMenu value={method} options={["All methods", "Permanent", "One-time"]} onChange={setMethod} />
            <FilterMenu value={range} options={["This month 1–30 Nov", "Last month", "All dates"]} onChange={setRange} />
          </div>
          {credits.length === 0 ? <EmptyState title="No credits in this range" body="Try another status, method or date range." /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-[13px]">
                <thead><tr className="bg-subtle text-[11px] text-secondary">{["Date", "Reference", "Method", "From bank", "Received into", "Amount", "Status", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
                <tbody>
                  {credits.map((credit) => (
                    <tr key={credit.id} className="border-t border-divider">
                      <td className="px-3 py-3">{credit.date}</td>
                      <td className="px-3 py-3 font-medium"><Link href={`/funding/balances/${org.id}/credits/${credit.id}`}>{credit.id}</Link></td>
                      <td className="px-3 py-3">{credit.method}</td>
                      <td className="px-3 py-3">{credit.from}</td>
                      <td className="px-3 py-3">{credit.into}</td>
                      <td className="px-3 py-3">{credit.amount == null ? "—" : naira(credit.amount)}</td>
                      <td className="px-3 py-3"><Badge tone={credit.status === "Credited" ? "ok" : "neutral"}>{credit.status}</Badge></td>
                      <td className="px-3 py-3 text-right"><Link href={`/funding/balances/${org.id}/credits/${credit.id}`} aria-label={`Open ${credit.id}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-divider px-3 py-3 text-[12px] text-secondary">{credited.length} {credited.length === 1 ? "credit" : "credits"} · {naira(total)} in {range === "Last month" ? "October 2026" : "1–30 Nov 2026"}</p>
        </section>
      )}
      <UpdatedRow onRefresh={() => toast({ title: "Balance is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {notify ? <NotifyDialog org={org} onClose={() => setNotify(false)} onSend={(message) => { const result = store.notifyEmployer(org.id, message); toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The note was saved in this preview. No email was sent." : result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setNotify(false); }} /> : null}
    </div>
  );
}

export function CreditDetail() {
  const { id, creditId } = useParams<{ id: string; creditId: string }>();
  const store = useAdmin();
  const toast = useToast();
  const org = store.organisations.find((item) => item.id === id);
  const credit = org ? creditsFor(org).find((item) => item.id === creditId) : undefined;
  if (!org || !credit) return <EmptyState title="Credit not found" body="This deposit is not in the funding preview." />;
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{credit.id}</h1>
            <Badge tone={credit.status === "Credited" ? "ok" : "neutral"}>{credit.status}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">{org.name} · {credit.date} WAT · {credit.method === "Permanent" ? "Permanent account" : "One-time transfer"}</p>
        </div>
        <button type="button" onClick={() => { toast({ title: "Receipt prepared", body: "This preview can print the receipt. Wageet did not issue a file." }); window.setTimeout(() => window.print(), 200); }} className="inline-flex h-10 items-center self-start rounded-full border border-border px-4 text-[13px] font-medium">Download receipt</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Amount" value={credit.amount == null ? "—" : naira(credit.amount)} caption={credit.status === "Credited" ? "Added to the employer wallet" : "This transfer expired"} />
        <Metric label="From bank" value={credit.from} caption="Sender account" />
        <Metric label="Received into" value={credit.into} caption={org.name} />
      </div>
      <Card title="Receipt">
        <dl className="space-y-3 text-[13px]">
          <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Organisation</dt><dd className="font-medium">{org.name}</dd></div>
          <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Reference</dt><dd className="font-medium">{credit.id}</dd></div>
          <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Method</dt><dd className="font-medium">{credit.method}</dd></div>
          <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Status</dt><dd className="font-medium">{credit.status}</dd></div>
        </dl>
        <p className="mt-4 text-[13px] text-secondary">The receipt is a local preview of this deposit. It is not a bank confirmation.</p>
      </Card>
      <UpdatedRow onRefresh={() => toast({ title: "Credit is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
    </div>
  );
}

export function AccountsPage() {
  const store = useAdmin();
  const toast = useToast();
  const search = useSearchParams();
  const requested = search.get("tab");
  const [tab, setTab] = useState(requested === "unmatched" || requested === "onetime" ? requested : "permanent");
  const [status, setStatus] = useState("All statuses");
  const [bank, setBank] = useState("All banks");
  const [query, setQuery] = useState(search.get("q") ?? "");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const orgById = useMemo(() => new Map(store.organisations.map((org) => [org.id, org])), [store.organisations]);
  const permanent = store.accounts.filter((account) => {
    const org = orgById.get(account.orgId);
    const haystack = `${org?.name ?? ""} ${account.accountName} ${account.orgId}`.toLowerCase();
    const bankOk = bank === "All banks" || account.banks.includes(bank);
    return (status === "All statuses" || account.status === status) && bankOk && haystack.includes(query.trim().toLowerCase());
  });
  const oneTime = store.organisations.filter((org) => org.status !== "archived" && org.fundingMethod === "One-time transfer" && `${org.name} ${org.id}`.toLowerCase().includes(query.trim().toLowerCase()) && (status === "All statuses" || balanceStatus(org).label === status));
  const unmatched = store.recon.filter((item) => item.kind === "Unmatched" && item.status === "Open" && `${item.id} ${item.reference} ${orgById.get(item.orgId)?.name ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const counts = { permanent: store.accounts.length, oneTime: store.organisations.filter((org) => org.status !== "archived" && org.fundingMethod === "One-time transfer").length, unmatched: store.recon.filter((item) => item.kind === "Unmatched" && item.status === "Open").length };
  const permanentPage = paginate(permanent, page, 6);
  const oneTimePage = paginate(oneTime, page, 6);
  const unmatchedPage = paginate(unmatched, page, 6);
  const active = tab === "permanent" ? permanentPage : tab === "onetime" ? oneTimePage : unmatchedPage;
  const total = tab === "permanent" ? permanent.length : tab === "onetime" ? oneTime.length : unmatched.length;
  const from = total === 0 ? 0 : (active.page - 1) * 6 + 1;
  const to = Math.min(active.page * 6, total);
  const prepare = (kind: "pdf" | "csv") => {
    setExportOpen(false);
    if (kind === "csv") {
      const rows = tab === "permanent"
        ? [["Organisation", "Account", "Banks", "Status", "Last credit"], ...permanent.map((account) => [orgById.get(account.orgId)?.name ?? account.orgId, account.accountName, account.banks, account.status, account.lastCredit])]
        : tab === "onetime"
          ? [["Organisation", "Method", "Status", "Last deposit"], ...oneTime.map((org) => [org.name, org.fundingMethod, balanceStatus(org).label, org.lastDeposit])]
          : [["Reference", "Organisation", "Amount", "Opened"], ...unmatched.map((item) => [item.id, orgById.get(item.orgId)?.name ?? item.orgId, item.amount, item.opened])];
      downloadCsv("funding-accounts.csv", rows);
    }
    toast({ title: "Export requested", body: "Your funding export is being prepared in this preview." });
    if (kind === "pdf") window.setTimeout(() => window.print(), 200);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Funding accounts</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Where employers send money, and any transfer Wageet could not match.</p>
        </div>
        <ExportMenu title="Export funding accounts" hint="Accounts matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => prepare("pdf")} onCsv={() => prepare("csv")} />
      </div>
      <Tabs tabs={[{ id: "permanent", label: "Permanent accounts", count: counts.permanent }, { id: "onetime", label: "One-time accounts", count: counts.oneTime }, { id: "unmatched", label: "Unmatched transfers", count: counts.unmatched }]} value={tab} onChange={(id) => { setTab(id); setPage(1); setStatus("All statuses"); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={tab === "unmatched" ? "Search reference or organisation" : "Search organisation or account"} className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          {tab === "permanent" ? <FilterMenu value={status} options={["All statuses", "Active", "Pending", "Restricted"]} onChange={(value) => { setStatus(value); setPage(1); }} /> : null}
          {tab === "permanent" ? <FilterMenu value={bank} options={["All banks", "Wema", "GTBank", "Access", "Pending"]} onChange={(value) => { setBank(value); setPage(1); }} /> : null}
          {tab === "onetime" ? <FilterMenu value={status} options={["All statuses", "Funded", "Low balance", "Not funded"]} onChange={(value) => { setStatus(value); setPage(1); }} /> : null}
        </div>
        {active.total === 0 ? (
          <EmptyState title={tab === "unmatched" && !query ? "No unmatched transfers" : "No accounts found"} body={tab === "unmatched" && !query ? "Every incoming transfer in this preview is matched." : "Check the spelling or try another filter."} />
        ) : tab === "permanent" ? (
          <AccountTable accounts={permanentPage.slice} orgById={orgById} />
        ) : tab === "onetime" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Organisation", "Method", "Last deposit", "Status", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
              <tbody>
                {oneTimePage.slice.map((org) => (
                  <tr key={org.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3"><OrgCell org={org} href={`/funding/balances/${org.id}`} /></td>
                    <td className="px-3 py-3">One-time transfer</td>
                    <td className="px-3 py-3">{org.lastDeposit}</td>
                    <td className="px-3 py-3"><Badge tone={balanceStatus(org).tone}>{balanceStatus(org).label}</Badge></td>
                    <td className="px-3 py-3 text-right"><Link href={`/funding/balances/${org.id}`} aria-label={`Open ${org.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Amount", "Received", "Organisation", "Received into", "Reference", "Status", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
              <tbody>
                {unmatchedPage.slice.map((item) => {
                  const org = orgById.get(item.orgId);
                  return (
                    <tr key={item.id} className="border-t border-divider text-[13px]">
                      <td className="px-3 py-3 font-medium">{naira(item.amount)}</td>
                      <td className="px-3 py-3">{item.opened}</td>
                      <td className="px-3 py-3">{org ? <OrgCell org={org} href={`/funding/accounts/unmatched/${item.id}`} /> : item.orgId}</td>
                      <td className="px-3 py-3">{item.reference}</td>
                      <td className="px-3 py-3">{item.id}</td>
                      <td className="px-3 py-3"><Badge tone="danger">Needs match</Badge></td>
                      <td className="px-3 py-3 text-right"><Link href={`/funding/accounts/unmatched/${item.id}`} aria-label={`Open ${item.id}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={active.page} pages={active.pages} from={from} to={to} total={total} noun={tab === "unmatched" ? (total === 1 ? "transfer" : "transfers") : (total === 1 ? "account" : "accounts")} onPage={setPage} />
      </section>
    </div>
  );
}

function AccountTable({ accounts, orgById }: { accounts: FundingAccount[]; orgById: Map<string, Organisation> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left">
        <thead><tr className="bg-subtle text-[11px] text-secondary">{["Organisation", "Account name", "Banks", "Status", "Last credit", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
        <tbody>
          {accounts.map((account) => {
            const org = orgById.get(account.orgId);
            return (
              <tr key={account.id} className="border-t border-divider text-[13px]">
                <td className="px-3 py-3">{org ? <OrgCell org={org} href={`/funding/accounts/${account.id}`} /> : account.orgId}</td>
                <td className="px-3 py-3">{account.accountName}</td>
                <td className="px-3 py-3">{account.banks}</td>
                <td className="px-3 py-3"><Badge tone={account.status === "Active" ? "ok" : account.status === "Restricted" ? "danger" : "warning"}>{account.status}</Badge></td>
                <td className="px-3 py-3">{account.lastCredit}</td>
                <td className="px-3 py-3 text-right"><Link href={`/funding/accounts/${account.id}`} aria-label={`Open ${account.accountName}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const ACME_BANKS = [
  { bank: "Wema Bank", number: "0004206101", status: "Active", last: "₦5,000,000 · 26 Nov" },
  { bank: "Guaranty Trust Bank", number: "0004206102", status: "Active", last: "—" },
  { bank: "Access Bank", number: "0004206103", status: "Active", last: "—" },
];

export function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const account = store.accounts.find((item) => item.id === id);
  const org = store.organisations.find((item) => item.id === account?.orgId);
  const [notify, setNotify] = useState(false);
  if (!account || !org) return <EmptyState title="Account not found" body="This funding account is not in the preview." />;
  const banks = account.id === "FA-001" ? ACME_BANKS : account.banks.split(" · ").map((bank) => ({ bank: bank === "GTBank" ? "Guaranty Trust Bank" : bank === "Wema" ? "Wema Bank" : bank === "Access" ? "Access Bank" : bank, number: "—", status: account.status, last: account.lastCredit }));
  const credits = creditsFor(org).filter((credit) => credit.method === "Permanent").slice(0, 2);
  const latest = credits[0];
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{org.name}</h1>
            <Badge tone={account.status === "Active" ? "ok" : "warning"}>{account.status}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Permanent accounts · {org.id} · Account name {account.accountName}</p>
        </div>
        {can(store.session!.role, "earnings.notify") ? <button type="button" onClick={() => setNotify(true)} className="inline-flex h-10 items-center self-start rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Metric label="Credited this cycle" value={latest?.amount != null ? naira(latest.amount) : "—"} caption={latest ? `1 deposit · 1–30 Nov` : "No deposit this cycle"} />
        <Metric label="Last credit" value={latest ? latest.date.split(",")[0] : "—"} caption={latest?.amount != null ? `${naira(latest.amount)} · ${latest.into}` : "No credit yet"} />
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <div className="space-y-3">
          <Card title="Accounts">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[13px]">
                <thead><tr className="text-[11px] text-secondary">{["Bank", "Account number", "Status", "Last credit"].map((column) => <th key={column} className="py-2 font-medium">{column}</th>)}</tr></thead>
                <tbody>
                  {banks.map((bank) => (
                    <tr key={bank.bank} className="border-t border-divider">
                      <td className="py-3">{bank.bank}</td>
                      <td className="py-3">{bank.number}</td>
                      <td className="py-3"><Badge tone={bank.status === "Active" ? "ok" : "warning"}>{bank.status}</Badge></td>
                      <td className="py-3">{bank.last}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card title="Recent credits">
            {credits.length === 0 ? <p className="text-[13px] text-secondary">No permanent-account credits in this preview.</p> : (
              <table className="w-full text-left text-[13px]">
                <thead><tr className="text-[11px] text-secondary">{["Date", "Reference", "Bank", "Amount"].map((column) => <th key={column} className="py-2 font-medium">{column}</th>)}</tr></thead>
                <tbody>
                  {credits.map((credit) => (
                    <tr key={credit.id} className="border-t border-divider">
                      <td className="py-3">{credit.date}</td>
                      <td className="py-3"><Link href={`/funding/balances/${org.id}/credits/${credit.id}`} className="font-medium">{credit.id}</Link></td>
                      <td className="py-3">{credit.into}</td>
                      <td className="py-3">{credit.amount == null ? "—" : naira(credit.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>
        <Card title="About this account">
          <dl className="space-y-3 text-[13px]">
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Assigned to</dt><dd className="text-right font-medium">{org.name}</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Credits balance</dt><dd className="text-right font-medium">After bank confirmation</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Recurring transfers</dt><dd className="text-right font-medium">Supported</dd></div>
          </dl>
        </Card>
      </div>
      <UpdatedRow onRefresh={() => toast({ title: "Account is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {notify ? <NotifyDialog org={org} onClose={() => setNotify(false)} onSend={(message) => { const result = store.notifyEmployer(org.id, message); toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The note was saved in this preview. No email was sent." : result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setNotify(false); }} /> : null}
    </div>
  );
}

export function UnmatchedDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const item = store.recon.find((entry) => entry.id === id && entry.kind === "Unmatched");
  const org = store.organisations.find((entry) => entry.id === item?.orgId);
  const [mode, setMode] = useState<"notify" | "match" | "return" | null>(null);
  const [more, setMore] = useState(false);
  const [note, setNote] = useState("");
  if (!item || !org) return <EmptyState title="Transfer not found" body="This unmatched transfer is not in the preview." />;
  const open = item.status === "Open";
  const run = () => {
    if (!note.trim() || !mode) return;
    if (mode === "notify") {
      const result = store.notifyEmployer(org.id, note);
      toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The note was saved in this preview. No email was sent." : result.message, tone: result.ok ? "ok" : "error" });
      if (result.ok) setMode(null);
      return;
    }
    const result = store.resolveRecon(item.id, mode === "match" ? `Match transfer: ${note}` : `Return requested: ${note}`);
    toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The transfer was updated in this preview. No money moved." : result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) setMode(null);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{naira(item.amount)} transfer</h1>
            <Badge tone={open ? "danger" : "ok"}>{open ? "Needs match" : "Resolved"}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Received 28 Nov 2026, 09:16 WAT · From {org.name}, GTBank ····3321 · Into Titan Trust Bank ····4101</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(store.session!.role, "earnings.notify") ? <button type="button" onClick={() => { setNote(""); setMode("notify"); }} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
          {open && can(store.session!.role, "funding.match") ? (
            <div className="relative">
              <button type="button" onClick={() => setMore((value) => !value)} className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-[13px] font-medium">More actions <Mark src="/icons/imgIconsPackDown.svg" /></button>
              {more ? (
                <div className="absolute right-0 z-30 mt-1 w-[220px] rounded-xl border border-border bg-white p-1 shadow-lg">
                  <button type="button" onClick={() => { setMore(false); setNote(""); setMode("match"); }} className="flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] hover:bg-subtle">Match transfer</button>
                  <button type="button" onClick={() => { setMore(false); setNote(""); setMode("return"); }} className="flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] hover:bg-subtle">Mark for return</button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Metric label="Amount" value={naira(item.amount)} caption={open ? "Not yet credited" : "Updated in this preview"} />
        <Metric label="Likely organisation" value={org.name} caption="Sender name and amount match" />
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Why it didn't match">
          <dl className="space-y-3 text-[13px]">
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Received into</dt><dd className="text-right font-medium">One-time account 0004106101</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Account status</dt><dd className="text-right font-medium">Expired at 09:10 WAT</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Amount requested</dt><dd className="font-medium">{naira(item.amount)}</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Provider reference</dt><dd className="font-medium">{item.id}</dd></div>
          </dl>
        </Card>
        <Card title="Likely match">
          <dl className="space-y-3 text-[13px]">
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Sender name</dt><dd className="text-right font-medium">Matches {org.name}</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Amount</dt><dd className="text-right font-medium">Matches the request</dd></div>
            <div className="flex items-start justify-between gap-3"><dt className="text-secondary">Account</dt><dd className="text-right font-medium">Generated for {org.name}</dd></div>
          </dl>
        </Card>
      </div>
      <Card title="Transfer history">
        <ul>
          {[["09:16", "Transfer received by Titan Trust Bank"], ["09:16", "Could not match: account had expired"], ["09:20", "Added to Needs attention"]].map(([time, text]) => (
            <li key={text} className="flex flex-col gap-1 border-t border-divider py-3 first:border-t-0 sm:flex-row sm:gap-6">
              <span className="w-16 shrink-0 text-[13px] text-secondary">{time}</span>
              <span className="text-[13px]">{text}</span>
            </li>
          ))}
        </ul>
      </Card>
      <UpdatedRow onRefresh={() => toast({ title: "Transfer is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {mode ? (
        <Dialog title={mode === "notify" ? "Notify employer" : mode === "match" ? "Match transfer" : "Mark for return"} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{mode === "notify" ? `${org.name} keeps this note in the preview. No email is sent.` : mode === "match" ? `Credit ${naira(item.amount)} to ${org.name} in this preview. No money moves.` : `Ask for ${naira(item.amount)} to be returned. This preview records the request and does not contact the bank.`}</p>
          <div className="mt-3"><Field label={mode === "notify" ? "Message *" : "Reason *"}><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder={mode === "notify" ? "Tell the employer what to check" : "Why this transfer needs a decision"} /></Field></div>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind="primary" disabled={!note.trim()} onClick={run}>{mode === "notify" ? "Send notification" : mode === "match" ? "Match transfer" : "Mark for return"}</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

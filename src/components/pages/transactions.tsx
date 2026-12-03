"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { downloadCsv, naira, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { AttentionTone } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

type TxStatus = "Successful" | "Processing" | "Failed" | "Failed · review requested";
type Tx = { id: string; type: "Withdrawal" | "Funding"; person: string; subtitle: string; orgId: string; requested: string; amount: number; status: TxStatus; cycle: string };

const TRANSACTIONS: Tx[] = [
  { id: "WGT-009418", type: "Withdrawal", person: "Ada Okafor", subtitle: "Acme Foods Ltd", orgId: "WG-ORG-001", requested: "28 Nov, 10:42", amount: 12500, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009417", type: "Withdrawal", person: "Femi Balogun", subtitle: "Acme Foods Ltd", orgId: "WG-ORG-001", requested: "28 Nov, 10:15", amount: 5000, status: "Processing", cycle: "November 2026" },
  { id: "WGT-009409", type: "Withdrawal", person: "Mariam Bello", subtitle: "Acme Foods Ltd", orgId: "WG-ORG-001", requested: "28 Nov, 09:16", amount: 8000, status: "Failed · review requested", cycle: "November 2026" },
  { id: "WGT-009405", type: "Withdrawal", person: "Tolu Adeyemi", subtitle: "Cedar Logistics", orgId: "WG-ORG-002", requested: "28 Nov, 08:40", amount: 20000, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009399", type: "Withdrawal", person: "Chidi Nwosu", subtitle: "Acme Foods Ltd", orgId: "WG-ORG-001", requested: "27 Nov, 16:20", amount: 6500, status: "Successful", cycle: "November 2026" },
  { id: "WGT-FD-061", type: "Funding", person: "Acme Foods Ltd", subtitle: "Funding credit", orgId: "WG-ORG-001", requested: "26 Nov, 11:20", amount: 5000000, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009391", type: "Withdrawal", person: "Ngozi Eze", subtitle: "Northstar Services", orgId: "WG-ORG-004", requested: "27 Nov, 11:05", amount: 4000, status: "Failed", cycle: "November 2026" },
  { id: "WGT-009388", type: "Withdrawal", person: "Tunde Adeyemi", subtitle: "Acme Foods Ltd", orgId: "WG-ORG-001", requested: "27 Nov, 09:30", amount: 10000, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009380", type: "Withdrawal", person: "Kemi Salau", subtitle: "Atlas Manufacturing", orgId: "WG-ORG-005", requested: "26 Nov, 15:12", amount: 15000, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009377", type: "Withdrawal", person: "Hassan Bello", subtitle: "Evergreen Foods Ltd", orgId: "WG-ORG-009", requested: "26 Nov, 14:48", amount: 7500, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009366", type: "Withdrawal", person: "Ife Okoro", subtitle: "Brightpath Education", orgId: "WG-ORG-006", requested: "26 Nov, 10:01", amount: 9000, status: "Successful", cycle: "November 2026" },
  { id: "WGT-FD-057", type: "Funding", person: "Acme Foods Ltd", subtitle: "Funding credit", orgId: "WG-ORG-001", requested: "19 Nov, 09:42", amount: 1800000, status: "Successful", cycle: "November 2026" },
];

const EXTRA: Tx[] = [
  { id: "WGT-009416", type: "Withdrawal", person: "Seun Adeleke", subtitle: "Cedar Logistics", orgId: "WG-ORG-002", requested: "28 Nov, 10:11", amount: 9000, status: "Processing", cycle: "November 2026" },
  { id: "WGT-009372", type: "Withdrawal", person: "Ola Adewale", subtitle: "Havilah Retail", orgId: "WG-ORG-003", requested: "27 Nov, 13:10", amount: 3500, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009360", type: "Withdrawal", person: "Kemi Salau", subtitle: "Atlas Manufacturing", orgId: "WG-ORG-005", requested: "26 Nov, 15:40", amount: 15000, status: "Successful", cycle: "November 2026" },
  { id: "WGT-009351", type: "Withdrawal", person: "Sade Eze", subtitle: "Kano Textiles", orgId: "WG-ORG-012", requested: "26 Nov, 09:12", amount: 6000, status: "Failed", cycle: "November 2026" },
];

function findTx(id: string) {
  return TRANSACTIONS.find((item) => item.id === id) ?? EXTRA.find((item) => item.id === id);
}

function toneFor(status: TxStatus): AttentionTone | "info" {
  if (status === "Successful") return "ok";
  if (status === "Processing") return "warning";
  return "danger";
}

function whenLabel(requested: string) {
  const match = requested.match(/^(\d+ \w+), (\d+:\d+)$/);
  return match ? `${match[1]} 2026 · ${match[2]} WAT` : requested;
}

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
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

function FilterMenu({ value, options, onChange, width = "lg:w-[190px]" }: { value: string; options: string[]; onChange: (value: string) => void; width?: string }) {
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
    <div ref={ref} className={`relative w-full ${width}`}>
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

function Metric({ label, value, caption }: { label: string; value: string; caption: string }) {
  return (
    <section className="rounded-[18px] border border-border p-4">
      <p className="text-[12px] text-secondary">{label}</p>
      <p className="mt-1 text-[28px] font-semibold leading-8">{value}</p>
      <p className="mt-1 text-[12px] text-secondary">{caption}</p>
    </section>
  );
}

function Card({ title, icon, children }: { title: string; icon?: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-[18px] border border-border p-4">
      <h2 className="flex items-center gap-2 text-[16px] font-semibold">{icon ? <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle"><Mark src={icon} /></span> : null}{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function UpdatedRow({ onRefresh }: { onRefresh: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[12px] text-secondary">Updated 28 Nov 2026, 10:42 WAT</p>
      <button type="button" onClick={onRefresh} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Refresh</button>
    </div>
  );
}

function profile(tx: Tx) {
  const known: Record<string, { employeeId: string; account: string; banner: string; body: string; activity: { at: string; text: string }[] }> = {
    "WGT-009409": {
      employeeId: "ACM-0026",
      account: "Access Bank ····6791",
      banner: "Transfer failed",
      body: "The bank did not complete this withdrawal. The amount stays with the employee until the review is resolved.",
      activity: [
        { at: "09:16", text: "Withdrawal requested from the Wageet app" },
        { at: "09:16", text: "Transfer sent to Access Bank" },
        { at: "09:18", text: "Transfer failed: the bank returned the payout" },
        { at: "09:40", text: "Review requested by Acme Foods Ltd" },
      ],
    },
    "WGT-009417": {
      employeeId: "ACM-0051",
      account: "Zenith Bank ····2914",
      banner: "Awaiting bank confirmation",
      body: "The payout was sent and the bank has not confirmed it yet.",
      activity: [
        { at: "10:15", text: "Withdrawal requested from the Wageet app" },
        { at: "10:15", text: "Request authorised: limit and balance checked" },
        { at: "10:15", text: "Transfer sent to Zenith Bank" },
        { at: "10:15", text: "Waiting for the bank to confirm" },
      ],
    },
    "WGT-009418": {
      employeeId: "ACM-0018",
      account: "GTBank ····1842",
      banner: "Withdrawal paid",
      body: "The receiving bank confirmed delivery.",
      activity: [
        { at: "10:42", text: "Withdrawal requested from the Wageet app" },
        { at: "10:42", text: "Transfer sent to GTBank" },
        { at: "10:42", text: "Bank confirmed delivery" },
      ],
    },
  };
  if (known[tx.id]) return known[tx.id];
  const time = tx.requested.split(", ")[1] ?? "";
  if (tx.type === "Funding") {
    return {
      employeeId: "",
      account: tx.id === "WGT-FD-057" ? "Access ····6103" : "Wema ····6101",
      banner: "Funding received",
      body: "The transfer was credited to the organisation balance in this preview.",
      activity: [{ at: time, text: "Transfer received" }, { at: time, text: "Credited to the organisation balance" }],
    };
  }
  return {
    employeeId: `EMP-${tx.id.slice(-4)}`,
    account: "GTBank ····4410",
    banner: tx.status === "Failed" ? "Transfer failed" : tx.status === "Processing" ? "Awaiting bank confirmation" : "Withdrawal paid",
    body: tx.status === "Failed" ? "The bank did not complete this withdrawal." : tx.status === "Processing" ? "The payout was sent and the bank has not confirmed it yet." : "The receiving bank confirmed delivery.",
    activity: [{ at: time, text: "Withdrawal requested from the Wageet app" }, { at: time, text: tx.status === "Failed" ? "Transfer failed" : tx.status === "Processing" ? "Waiting for the bank to confirm" : "Bank confirmed delivery" }],
  };
}

export function TransactionsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [type, setType] = useState("All types");
  const [cycle, setCycle] = useState("All pay cycles");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const orgById = useMemo(() => new Map(store.organisations.map((org) => [org.id, org])), [store.organisations]);
  const counts = {
    all: TRANSACTIONS.length,
    processing: TRANSACTIONS.filter((item) => item.status === "Processing").length,
    failed: TRANSACTIONS.filter((item) => item.status.startsWith("Failed")).length,
  };
  const rows = TRANSACTIONS.filter((item) => {
    const org = orgById.get(item.orgId)?.name ?? item.subtitle;
    const haystack = `${item.id} ${item.person} ${org}`.toLowerCase();
    const tabOk = tab === "all" || (tab === "processing" && item.status === "Processing") || (tab === "failed" && item.status.startsWith("Failed"));
    return tabOk && (type === "All types" || item.type === type) && (cycle === "All pay cycles" || item.cycle === cycle) && haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(rows, page, 6);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 6 + 1;
  const to = Math.min(paged.page * 6, rows.length);
  const emptyTitle = tab === "processing" && !query ? "Nothing processing" : tab === "failed" && !query ? "Nothing failed" : "No transactions found";
  const emptyBody = tab === "processing" && !query ? "No payouts are waiting on a bank right now." : tab === "failed" && !query ? "No withdrawals failed in this preview." : "Check the spelling or try another reference, employee or organisation.";
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">All transactions</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Every employee withdrawal and employer deposit on Wageet.</p>
        </div>
        <ExportMenu title="Export transactions" hint="Rows matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your transactions export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { downloadCsv("transactions.csv", [["Reference", "Type", "Person", "Organisation", "Requested", "Amount", "Status"], ...rows.map((item) => [item.id, item.type, item.person, item.subtitle, item.requested, item.amount, item.status])]); toast({ title: "Export requested", body: "Your transactions export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All transactions", count: counts.all }, { id: "processing", label: "Processing", count: counts.processing }, { id: "failed", label: "Failed", count: counts.failed }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search reference, employee or organisation" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={type} options={["All types", "Withdrawal", "Funding"]} onChange={(value) => { setType(value); setPage(1); }} />
          <FilterMenu value={cycle} options={["All pay cycles", "November 2026"]} onChange={(value) => { setCycle(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? <EmptyState title={emptyTitle} body={emptyBody} /> : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Reference", "Employee / organisation", "Requested (WAT)", "Amount", "Status", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map((item) => (
                  <tr key={item.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3"><Link href={`/transactions/${item.id}`} className="font-medium">{item.id}</Link><span className="block text-[12px] text-muted">{item.type}</span></td>
                    <td className="px-3 py-3"><Link href={`/transactions/${item.id}`}><span className="block font-medium">{item.person}</span><span className="text-[12px] text-muted">{item.subtitle}</span></Link></td>
                    <td className="px-3 py-3">{item.requested}</td>
                    <td className="px-3 py-3">{naira(item.amount)}</td>
                    <td className="px-3 py-3"><Badge tone={toneFor(item.status)}>{item.status}</Badge></td>
                    <td className="px-3 py-3 text-right"><Link href={`/transactions/${item.id}`} aria-label={`Open ${item.id}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={paged.page} pages={paged.pages} from={from} to={to} total={rows.length} noun={rows.length === 1 ? "transaction" : "transactions"} onPage={setPage} />
      </section>
    </div>
  );
}

export function TransactionDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const tx = findTx(id);
  const org = store.organisations.find((item) => item.id === tx?.orgId);
  const [mode, setMode] = useState<"notify" | "confirm" | "retry" | "escalate" | "check" | null>(null);
  const [note, setNote] = useState("");
  if (!tx || !org) return <EmptyState title="Transaction not found" body="This reference is not in the preview." />;
  const detail = profile(tx);
  const role = store.session!.role;
  const review = tx.status === "Failed · review requested";
  const run = () => {
    if (mode !== "check" && !note.trim()) return;
    if (mode === "notify") {
      const result = store.notifyEmployer(org.id, note);
      toast({ title: result.ok ? "Recorded in this preview" : "Not done", body: result.ok ? "The note was saved in this preview. No email was sent." : result.message, tone: result.ok ? "ok" : "error" });
      if (result.ok) { setMode(null); setNote(""); }
      return;
    }
    const body = mode === "retry"
      ? "The retry was recorded in this preview. No payout was sent."
      : mode === "confirm"
        ? "The failure was recorded in this preview. No deduction was posted."
        : mode === "escalate"
          ? "The super admin was noted in this preview. Nobody was emailed."
          : "The bank status was checked in this preview. The bank was not contacted.";
    toast({ title: "Recorded in this preview", body });
    setMode(null);
    setNote("");
  };
  const rows = tx.type === "Funding"
    ? [
        ["Organisation", org.name],
        ["Received (WAT)", whenLabel(tx.requested)],
        ["Pay cycle", tx.cycle],
        ["Method", "Permanent account"],
        ["Into", detail.account],
        ["Transfer fee", "₦0"],
        ["Wageet reference", tx.id],
        ["Provider reference", tx.id.replace("WGT-", "TRF-")],
      ]
    : [
        ["Employee", tx.person],
        ["Employee ID", detail.employeeId],
        ["Organisation", org.name],
        ["Requested (WAT)", whenLabel(tx.requested)],
        ["Pay cycle", tx.cycle],
        ["Receiving account", detail.account],
        ["Transfer fee", "₦0"],
        ["Wageet reference", tx.id],
        ["Provider reference", tx.id.replace("WGT-", "TRF-")],
      ];
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{tx.id}</h1>
            <Badge tone={toneFor(tx.status)}>{tx.status === "Failed · review requested" ? "Failed" : tx.status}</Badge>
          </div>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">{tx.type === "Funding" ? "Funding credit" : "Employee withdrawal"} · {org.name} · {whenLabel(tx.requested)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tx.status === "Processing" ? <button type="button" onClick={() => setMode("check")} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Check bank status</button> : null}
          {can(role, "earnings.notify") ? <button type="button" onClick={() => { setNote(""); setMode("notify"); }} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Notify employer</button> : null}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Metric label="Amount" value={naira(tx.amount)} caption={tx.type === "Funding" ? "Credited to the balance" : "Requested by the employee"} />
        <Metric label="Status" value={tx.status === "Failed · review requested" ? "Failed" : tx.status} caption={tx.status === "Processing" ? "Waiting on the bank" : tx.status.startsWith("Failed") ? "Not delivered" : "Confirmed in this preview"} />
      </div>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.8fr)]">
        <div className="min-w-0 space-y-3">
          <Card title={detail.banner} icon="/icons/imgIconsPackTransactions.svg">
            <p className="text-[13px] leading-5 text-secondary">{detail.body}</p>
          </Card>
          <Card title="Transaction details" icon="/icons/imgIcon5.svg">
            <dl>
              {rows.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-1 border-t border-divider py-3 first:border-t-0 sm:flex-row sm:justify-between">
                  <dt className="text-[13px] text-secondary sm:w-44">{label}</dt>
                  <dd className="text-[13px] font-medium sm:text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
        <div className="min-w-0 space-y-3">
          {review && role === "super_admin" ? (
            <section className="min-w-0 rounded-[18px] border border-border p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[16px] font-semibold">Super admin actions</h2>
                <Badge tone="neutral">Super admin</Badge>
              </div>
              <p className="mt-2 text-[13px] leading-5 text-secondary">Only super admins see this card. These actions stay in the preview and do not move money.</p>
              <div className="mt-3 space-y-2">
                <div className="flex flex-col gap-3 rounded-xl border border-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0"><span className="block text-[13px] font-medium">Confirm failure</span><span className="block text-[12px] text-secondary">Resolves the review. No deduction is posted.</span></span>
                  <button type="button" onClick={() => { setNote(""); setMode("confirm"); }} className="inline-flex h-10 shrink-0 items-center rounded-full border border-border px-4 text-[13px] font-medium">Confirm</button>
                </div>
                <div className="flex flex-col gap-3 rounded-xl border border-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="min-w-0"><span className="block text-[13px] font-medium">Retry payout</span><span className="block text-[12px] text-secondary">Sends {naira(tx.amount)} again with a new reference, in this preview only.</span></span>
                  <button type="button" onClick={() => { setNote(""); setMode("retry"); }} className="inline-flex h-10 shrink-0 items-center rounded-full border border-border px-4 text-[13px] font-medium">Retry</button>
                </div>
              </div>
            </section>
          ) : null}
          {review ? (
            <Card title="Review requested" icon="/icons/imgIcon2.svg">
              <p className="text-[13px] leading-5 text-secondary">{org.name} asked Wageet to look at this failed withdrawal before the employee tries again.</p>
              {role === "super_admin" ? null : <button type="button" onClick={() => { setNote(""); setMode("escalate"); }} className="mt-3 inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Escalate to super admin</button>}
            </Card>
          ) : null}
          <Card title="Activity" icon="/icons/imgServiceIndicator.svg">
            <ul>
              {detail.activity.map((item) => (
                <li key={`${item.at}-${item.text}`} className="flex gap-4 border-t border-divider py-3 first:border-t-0">
                  <span className="w-12 shrink-0 text-[13px] text-secondary">{item.at}</span>
                  <span className="text-[13px]">{item.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <UpdatedRow onRefresh={() => toast({ title: "Record is up to date", body: "This preview still shows the 28 Nov 2026, 10:42 WAT snapshot." })} />
      {mode && mode !== "check" ? (
        <Dialog title={mode === "notify" ? `Notify ${org.name}` : mode === "confirm" ? `Confirm failure for ${tx.id}` : mode === "retry" ? `Retry payout ${tx.id}` : "Escalate to super admin"} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{tx.id} · {org.name} · {naira(tx.amount)}</p>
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
              <li>• {mode === "retry" ? "Records a new payout attempt in this preview." : mode === "confirm" ? "Closes the review without posting a deduction." : "Notes the super admin. Nobody is emailed."}</li>
              <li>• No money moves and the bank is not contacted.</li>
            </ul>
          )}
          <div className="mt-3"><Field label={mode === "notify" ? "Message *" : "Reason *"}><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} placeholder={mode === "notify" ? "Tell the employer what happened" : "Why you are taking this action"} /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">{mode === "notify" ? "Sent to the employer’s admins in this preview. No email is sent." : "Saved in this preview only."}</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind="primary" disabled={!note.trim()} onClick={run}>{mode === "notify" ? "Send notification" : mode === "retry" ? "Retry payout" : mode === "confirm" ? "Confirm failure" : "Escalate"}</Button>
          </div>
        </Dialog>
      ) : null}
      {mode === "check" ? (
        <Dialog title="Check bank status" onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{tx.id} is still waiting on the bank in this preview. Checking again does not contact the bank.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind="primary" onClick={run}>Check status</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

type OpenIssue = { id: string; badge: string; tone: AttentionTone; reference: string; caption: string; org: string; person: string; raised: string; raisedRole: string; amount: number; opened: string; href: string };
type ResolvedIssue = { id: string; issue: string; reference: string; caption: string; org: string; person: string; amount: number; resolved: string; by: string; outcome: string; href: string };

const OPEN_ISSUES: OpenIssue[] = [
  { id: "WG-RV-009409", badge: "Payout review requested", tone: "danger", reference: "WG-RV-009409", caption: "Review of WGT-009409", org: "Acme Foods Ltd", person: "Mariam Bello", raised: "Ngozi Eze", raisedRole: "Employer · Acme Foods Ltd", amount: 8000, opened: "28 Nov, 09:40", href: "/transactions/WGT-009409" },
  { id: "TRF-FD-3317", badge: "Unmatched deposit", tone: "warning", reference: "TRF-FD-3317", caption: "Received 28 Nov, 09:16", org: "Acme Foods Ltd", person: "Titan Trust ····4101", raised: "System", raisedRole: "Bank notification", amount: 500000, opened: "28 Nov, 09:16", href: "/funding/accounts/unmatched/TRF-FD-3317" },
  { id: "WGT-009417", badge: "Stuck payout", tone: "warning", reference: "WGT-009417", caption: "Withdrawal · 47 min", org: "Acme Foods Ltd", person: "Femi Balogun", raised: "System", raisedRole: "Provider status check", amount: 5000, opened: "28 Nov, 10:15", href: "/transactions/WGT-009417" },
  { id: "WGT-009416", badge: "Stuck payout", tone: "warning", reference: "WGT-009416", caption: "Withdrawal · 51 min", org: "Cedar Logistics", person: "Seun Adeleke", raised: "System", raisedRole: "Provider status check", amount: 9000, opened: "28 Nov, 10:11", href: "/transactions/WGT-009416" },
  { id: "WGT-009391", badge: "Failed payout", tone: "danger", reference: "WGT-009391", caption: "Withdrawal · 23 h", org: "Northstar Services", person: "Ngozi Eze", raised: "System", raisedRole: "Bank response", amount: 4000, opened: "27 Nov, 11:05", href: "/transactions/WGT-009391" },
];

const RESOLVED_ISSUES: ResolvedIssue[] = [
  { id: "WG-RV-009372", issue: "Payout review requested", reference: "WG-RV-009372", caption: "Review of WGT-009372", org: "Havilah Retail", person: "Ola Adewale", amount: 3500, resolved: "27 Nov, 14:20", by: "Shai Hulud", outcome: "Returned", href: "/transactions/WGT-009372" },
  { id: "WGT-009360", issue: "Stuck processing", reference: "WGT-009360", caption: "Withdrawal", org: "Atlas Manufacturing", person: "Kemi Salau", amount: 15000, resolved: "26 Nov, 16:05", by: "Shai Hulud", outcome: "Paid", href: "/transactions/WGT-009360" },
  { id: "WGT-009351", issue: "Failed · confirm", reference: "WGT-009351", caption: "Withdrawal", org: "Kano Textiles", person: "Sade Eze", amount: 6000, resolved: "26 Nov, 09:30", by: "Shai Hulud", outcome: "Confirmed", href: "/transactions/WGT-009351" },
];

export function ReconciliationPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("open");
  const [kind, setKind] = useState("All issue types");
  const [query, setQuery] = useState(useSearchParams().get("q") ?? "");
  const [exportOpen, setExportOpen] = useState(false);
  const resolvedIds = new Set(store.recon.filter((item) => item.status === "Resolved").map((item) => item.id));
  const open = OPEN_ISSUES.filter((item) => !resolvedIds.has(item.id));
  const moved = OPEN_ISSUES.filter((item) => resolvedIds.has(item.id)).map((item) => ({ id: item.id, issue: item.badge, reference: item.reference, caption: item.caption, org: item.org, person: item.person, amount: item.amount, resolved: "28 Nov, 10:42", by: store.session?.name ?? "Staff", outcome: "Resolved", href: item.href }));
  const resolved = [...moved, ...RESOLVED_ISSUES];
  const kinds = tab === "open" ? ["All issue types", "Payout review requested", "Unmatched deposit", "Stuck payout", "Failed payout"] : ["All issue types", "Payout review requested", "Stuck processing", "Failed · confirm"];
  const needle = query.trim().toLowerCase();
  const openRows = open.filter((item) => (kind === "All issue types" || item.badge === kind) && `${item.reference} ${item.org} ${item.person}`.toLowerCase().includes(needle));
  const resolvedRows = resolved.filter((item) => (kind === "All issue types" || item.issue === kind) && `${item.reference} ${item.org} ${item.person}`.toLowerCase().includes(needle));
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Reconciliation</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Items that need a person before money movement can continue.</p>
        </div>
        <ExportMenu title="Export reconciliation" hint="Items matching your current filters" open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your reconciliation export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { const body = tab === "open" ? openRows.map((item) => [item.badge, item.reference, item.org, item.raised, item.amount, item.opened]) : resolvedRows.map((item) => [item.issue, item.reference, item.org, item.by, item.amount, item.resolved, item.outcome]); downloadCsv("reconciliation.csv", [["Issue", "Reference", "Organisation", "Person", "Amount", "When", "Outcome"], ...body]); toast({ title: "Export requested", body: "Your reconciliation export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "open", label: "Needs action", count: open.length }, { id: "resolved", label: "Resolved", count: resolved.length }]} value={tab} onChange={(id) => { setTab(id); setKind("All issue types"); }} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference or organisation" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={kind} options={kinds} onChange={setKind} width="lg:w-[220px]" />
        </div>
        {tab === "open" && openRows.length === 0 ? <EmptyState title={query ? "No results" : "Everything reconciles"} body={query ? "Check the spelling or try another reference." : "Open items will appear here when a payout or deposit needs a person."} /> : null}
        {tab === "resolved" && resolvedRows.length === 0 ? <EmptyState title="No results" body="No resolved items match this filter." /> : null}
        {tab === "open" && openRows.length > 0 ? (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Issue", "Reference", "Organisation", "Raised by", "Amount", "Opened (WAT)", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
              <tbody>
                {openRows.map((item) => (
                  <tr key={item.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3"><Badge tone={item.tone}>{item.badge}</Badge></td>
                    <td className="px-3 py-3"><Link href={item.href} className="font-medium">{item.reference}</Link><span className="block text-[12px] text-muted">{item.caption}</span></td>
                    <td className="px-3 py-3"><span className="block font-medium">{item.org}</span><span className="text-[12px] text-muted">{item.person}</span></td>
                    <td className="px-3 py-3"><span className="block font-medium">{item.raised}</span><span className="text-[12px] text-muted">{item.raisedRole}</span></td>
                    <td className="px-3 py-3">{naira(item.amount)}</td>
                    <td className="px-3 py-3">{item.opened}</td>
                    <td className="px-3 py-3 text-right"><Link href={item.href} aria-label={`Open ${item.reference}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {tab === "resolved" && resolvedRows.length > 0 ? (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Issue", "Reference", "Organisation", "Amount", "Resolved (WAT)", "Resolved by", "Outcome", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
              <tbody>
                {resolvedRows.map((item) => (
                  <tr key={item.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3">{item.issue}</td>
                    <td className="px-3 py-3"><Link href={item.href} className="font-medium">{item.reference}</Link><span className="block text-[12px] text-muted">{item.caption}</span></td>
                    <td className="px-3 py-3"><span className="block font-medium">{item.org}</span><span className="text-[12px] text-muted">{item.person}</span></td>
                    <td className="px-3 py-3">{naira(item.amount)}</td>
                    <td className="px-3 py-3">{item.resolved}</td>
                    <td className="px-3 py-3"><span className="block font-medium">{item.by}</span><span className="text-[12px] text-muted">Super admin</span></td>
                    <td className="px-3 py-3"><Badge tone="ok">{item.outcome}</Badge></td>
                    <td className="px-3 py-3 text-right"><Link href={item.href} aria-label={`Open ${item.reference}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}

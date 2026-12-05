"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { downloadCsv } from "@/lib/format";
import { useAdmin } from "@/lib/store";
import type { OrgStatus } from "@/lib/types";

type Preset = "today" | "7" | "month" | "last" | "custom";
type Day = { year: number; month: number; day: number };
type RangeValue = { preset: Preset; from: Day; to: Day };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const CURRENT_WEEK: RangeValue = { preset: "7", from: { year: 2026, month: 10, day: 22 }, to: { year: 2026, month: 10, day: 28 } };
const RANGE_PRESETS: { id: Preset; label: string; from: Day; to: Day }[] = [
  { id: "today", label: "Today", from: { year: 2026, month: 10, day: 28 }, to: { year: 2026, month: 10, day: 28 } },
  { id: "7", label: "Last 7 days", from: CURRENT_WEEK.from, to: CURRENT_WEEK.to },
  { id: "month", label: "This month", from: { year: 2026, month: 10, day: 1 }, to: { year: 2026, month: 10, day: 30 } },
  { id: "last", label: "Last month", from: { year: 2026, month: 9, day: 1 }, to: { year: 2026, month: 9, day: 31 } },
  { id: "custom", label: "Custom range", from: CURRENT_WEEK.from, to: CURRENT_WEEK.to },
];

const WEEK = [
  { day: "22", failed: 4.8, processing: 2.4, paid: 57.6 },
  { day: "23", failed: 7.2, processing: 2.4, paid: 76.8 },
  { day: "24", failed: 4.8, processing: 2.4, paid: 67.2 },
  { day: "25", failed: 7.2, processing: 4.8, paid: 98.4 },
  { day: "26", failed: 4.8, processing: 2.4, paid: 93.6 },
  { day: "27", failed: 7.2, processing: 2.4, paid: 105.6 },
  { day: "28", failed: 4.8, processing: 4.8, paid: 96 },
];

const BREAKDOWN = [
  ["Acme Foods Ltd", "₦12,400,000"],
  ["Cedar Logistics", "₦8,250,000"],
  ["Havilah Retail", "₦85,000"],
  ["Northstar Services", "₦6,800,000"],
  ["Other organisations", "₦57,065,000"],
];

const QUEUES = [
  { icon: "/icons/imgIconsPackTransactions.svg", tone: "bg-error-bg", title: "Payouts delayed", detail: "4 withdrawals · 2 organisations", age: "24 min", href: "/transactions/reconciliation" },
  { icon: "/icons/imgIcon2.svg", tone: "bg-warning-bg", title: "Funding not matched", detail: "1 transfer · ₦500,000", age: "16 min", href: "/funding/accounts?tab=unmatched" },
  { icon: "/icons/imgIcon3.svg", tone: "bg-warning-bg", title: "Payroll connection issues", detail: "2 organisations · Earnings updates affected", age: "2 hours", href: "/earnings/sources?tab=attention" },
  { icon: "/icons/imgIcon4.svg", tone: "bg-warning-bg", title: "Bank details need attention", detail: "9 employees · Employer action needed", age: "Today", href: "/employees?attention=bank" },
  { icon: "/icons/imgIcon2.svg", tone: "bg-info-bg", title: "Low organisation balance", detail: "8 organisations · Funding may limit access", age: "Current", href: "/funding/balances?tab=low" },
];

const WATCH = [
  { id: "WG-ORG-001", name: "Acme Foods Ltd", balance: "₦12,400,000", earnings: "Up to date", attention: "2 issues", badge: "warning" as const, accent: "bg-warning" },
  { id: "WG-ORG-002", name: "Cedar Logistics", balance: "₦8,250,000", earnings: "Updates stopped", attention: "Sync issue", badge: "error" as const, accent: "bg-error" },
  { id: "WG-ORG-003", name: "Havilah Retail", balance: "₦85,000", earnings: "Up to date", attention: "Low balance", badge: "warning" as const, accent: "bg-warning" },
  { id: "WG-ORG-004", name: "Northstar Services", balance: "₦6,800,000", earnings: "Up to date", attention: "Bank checks", badge: "warning" as const, accent: "bg-warning" },
];

function Mark({ src, className = "" }: { src: string; className?: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className={`size-4 shrink-0 ${className}`} />;
}

export function DashboardPage() {
  const { organisations, settings } = useAdmin();
  const [period, setPeriod] = useState<RangeValue>(CURRENT_WEEK);
  const [exportOpen, setExportOpen] = useState(false);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<"" | "refresh" | "export">("");
  const exportRef = useRef<HTMLDivElement>(null);
  const current = sameDay(period.from, CURRENT_WEEK.from) && sameDay(period.to, CURRENT_WEEK.to);
  const periodLabel = `${rangeSpan(period.from, period.to)} 2026`;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) setExportOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const results = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return [];
    return organisations.filter((item) => `${item.name} ${item.id} ${item.email}`.toLowerCase().includes(value)).slice(0, 6);
  }, [organisations, query]);

  function exportCsv() {
    downloadCsv(`wageet-overview-${periodLabel}.csv`, [
      ["Metric", "Value"],
      ["Period", periodLabel],
      ["Employer funding balance", "₦84,600,000"],
      ["Paid to employees", current ? "₦24,800,000" : "₦0"],
      ["Withdrawal attempts", current ? "1,404" : "0"],
      ["Successful payouts", current ? "1,284" : "0"],
      ["Processing", current ? "76" : "0"],
      ["Failed", current ? "44" : "0"],
      ["Live organisations", "128"],
      ["Registered employees", "8,426"],
    ]);
    setExportOpen(false);
    setNotice("export");
  }

  function exportPdf() {
    setExportOpen(false);
    setNotice("export");
    window.setTimeout(() => window.print(), 200);
  }

  return (
    <div className="relative space-y-3">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-[640px]">
          <h1 className="text-[32px] font-semibold leading-9 tracking-[-0.02em]">Platform overview</h1>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Current platform snapshot. Filter withdrawal activity by date.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <button type="button" onClick={() => { setFindOpen(true); setQuery(""); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-[13px] font-medium text-ink/70 sm:w-[184px]">
            <Mark src="/icons/imgInternalIconSearch.svg" /> Find organisation
          </button>
          <RangePicker value={period} onApply={(value) => { setPeriod(value); setExportOpen(false); }} />
          <div ref={exportRef} className="relative">
            <button type="button" aria-expanded={exportOpen} onClick={() => setExportOpen((open) => !open)} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-border bg-inset px-4 text-[13px] font-medium sm:w-[92px]">
              Export <Mark src="/icons/imgIconsPackDown.svg" className="size-3" />
            </button>
            {exportOpen ? (
              <div className="absolute right-0 z-30 mt-1 w-[280px] rounded-2xl border border-border bg-white p-2 shadow-lg">
                <p className="px-2 pt-1 text-[13px] font-semibold">Export overview</p>
                <p className="px-2 pb-2 text-[12px] text-secondary">Current organisation and date range</p>
                <button type="button" onClick={exportPdf} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle">
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-error-bg text-[10px] font-semibold text-error">PDF</span>
                  <span><span className="block text-[13px] font-medium">PDF document</span><span className="block text-[12px] text-secondary">Share or print this overview</span></span>
                </button>
                <button type="button" onClick={exportCsv} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle">
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-success-bg text-[10px] font-semibold text-success">CSV</span>
                  <span><span className="block text-[13px] font-medium">Spreadsheet CSV</span><span className="block text-[12px] text-secondary">Open the data in a spreadsheet</span></span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <section className="grid gap-3 min-[1200px]:grid-cols-2">
        <article className="rounded-[18px] border border-border p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14px] font-medium">Employer funding balance</p>
            <button type="button" onClick={() => setBreakdownOpen(true)} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px]">Breakdown</button>
          </div>
          <p className="mt-3 text-[45px] font-semibold leading-[50px] tracking-[-0.03em]">₦84,600,000</p>
          <p className="mt-1 text-[13px] text-secondary">Available across funded organisations. Current balance.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[["Funded organisations", "112"], ["Low balance", "8"], ["Unmatched transfers", "1"]].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-subtle p-3">
                <p className="text-[11px] leading-[14px] text-secondary">{label}</p>
                <p className="mt-1 text-[20px] font-semibold leading-[26px]">{value}</p>
              </div>
            ))}
          </div>
        </article>
        <article className="rounded-[18px] border border-border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Metric featured icon="" label="Paid to employees" value={current ? "₦24.8m" : "₦0"} caption={current ? "1,284 successful payouts · This week" : `No successful payouts · ${rangeSpan(period.from, period.to)}`} />
            <Metric icon="/icons/imgIconsPackTransactions.svg" label="Withdrawal attempts" value={current ? "1,404" : "0"} caption={current ? "76 processing · 44 failed · This week" : `0 processing · 0 failed · ${rangeSpan(period.from, period.to)}`} />
            <Metric icon="/icons/imgIcon.svg" label="Live organisations" value="128" caption="12 onboarding · 4 suspended · Current" />
            <Metric icon="/icons/imgIcon1.svg" label="Registered employees" value="8,426" caption="Unique Wageet accounts · Current" />
          </div>
        </article>
      </section>

      <section className="grid gap-3 min-[1200px]:grid-cols-[minmax(0,1.97fr)_minmax(300px,1fr)]">
        <article className="rounded-[18px] border border-border p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold leading-[26px]">Needs attention</h2>
              <p className="mt-1 text-[13px] text-secondary">Current issues. Eligible withdrawals run automatically.</p>
            </div>
            <span className="inline-flex h-[23px] shrink-0 items-center rounded-xl bg-warning-bg px-2 text-[11px] font-medium text-warning">5 queues</span>
          </div>
          <ul className="mt-3">
            {QUEUES.map((item) => (
              <li key={item.title} className="flex flex-col gap-2 border-b border-divider py-3 last:border-0 sm:h-[60px] sm:flex-row sm:items-center sm:py-0">
                <span className={`inline-flex size-8 items-center justify-center rounded-lg ${item.tone}`}><Mark src={item.icon} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{item.title}</span>
                  <span className="block truncate text-[12px] text-secondary">{item.detail}</span>
                </span>
                <span className="text-[12px] text-secondary sm:w-24 sm:text-right">{item.age}</span>
                <Link href={item.href} className="inline-flex h-8 w-full items-center justify-center rounded-full border border-border text-[13px] sm:w-[100px]">Inspect</Link>
              </li>
            ))}
          </ul>
        </article>
        <div className="grid gap-3">
          <article className="rounded-[18px] bg-subtle p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-[13px] font-medium"><Mark src="/icons/imgIconsPackPolicies.svg" /> Wageet access cap</div>
              <p className="text-[20px] font-semibold leading-[26px]">{settings.accessCap}%</p>
            </div>
            <p className="mt-2 text-[13px] text-secondary">Maximum earnings allowance employers can set.</p>
            <p className="mt-3 text-[11px] leading-[14px] text-secondary">3 organisation-specific policies are active.</p>
          </article>
          <article className="rounded-[18px] border border-border p-4">
            <h2 className="text-[20px] font-semibold leading-[26px]">Operations snapshot</h2>
            <ul className="mt-2">
              {[
                ["/icons/imgIconsPackEarnings.svg", "Earnings data", "116 / 128", "Live organisations with up-to-date records"],
                ["/icons/imgIconsPackEarnings.svg", "Payroll cut-offs", "8 today", "Based on each organisation’s local time"],
                ["/icons/imgIconsPackSupport.svg", "Support requests", "6 awaiting reply", "14 open requests across the platform"],
              ].map(([icon, title, value, detail]) => (
                <li key={title} className="flex h-[54px] items-center gap-3 border-b border-divider last:border-0">
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle"><Mark src={icon} /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{title}</span><span className="block truncate text-[12px] text-secondary">{detail}</span></span>
                  <span className="text-[13px] font-medium">{value}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </section>

      <section className="rounded-[18px] border border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[20px] font-semibold leading-[26px]">Withdrawal outcomes</h2>
          <p className="text-[12px] text-secondary">{rangeSpan(period.from, period.to)}</p>
        </div>
        {current ? (
          <>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px]">
              <span className="inline-flex items-center gap-2"><Image src="/icons/imgDot.svg" alt="" width={8} height={8} unoptimized />Paid · 1,284</span>
              <span className="inline-flex items-center gap-2"><Image src="/icons/imgDot1.svg" alt="" width={8} height={8} unoptimized />Processing · 76</span>
              <span className="inline-flex items-center gap-2"><Image src="/icons/imgDot2.svg" alt="" width={8} height={8} unoptimized />Failed · 44</span>
            </div>
            <div className="mt-3 flex gap-2">
              <div className="flex h-32 w-9 flex-col justify-between text-[11px] font-medium text-secondary"><span>₦5m</span><span>₦2.5m</span><span>₦0</span></div>
              <div className="flex min-w-0 flex-1 items-end justify-between gap-2 border-b border-divider">
                {WEEK.map((bar) => (
                  <div key={bar.day} className="flex w-6 flex-col justify-end overflow-hidden rounded-[2px]">
                    <span className="bg-error" style={{ height: bar.failed }} />
                    <span className="bg-orange" style={{ height: bar.processing }} />
                    <span className="bg-brand" style={{ height: bar.paid }} />
                  </div>
                ))}
              </div>
            </div>
            <div className="ml-11 mt-2 flex justify-between text-[11px] font-medium text-secondary">
              {WEEK.map((bar) => <span key={bar.day} className="w-6 text-center">{bar.day}</span>)}
            </div>
            <p className="mt-2 text-[11px] font-medium text-secondary">Amounts shown by attempt date. Paid means the money reached employees.</p>
          </>
        ) : (
          <div className="flex h-[168px] flex-col items-center justify-center text-center">
            <p className="text-[14px] font-medium">No withdrawals in this period</p>
            <p className="mt-1 text-[13px] text-secondary">Current balances and issues remain visible above.</p>
          </div>
        )}
      </section>

      <section className="grid gap-3 min-[1200px]:grid-cols-[minmax(0,1.97fr)_minmax(300px,1fr)]">
        <article className="rounded-[18px] border border-border p-4">
          <h2 className="text-[20px] font-semibold leading-[26px]">Organisations to watch</h2>
          <div className="mt-3 overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="flex h-[29px] items-center gap-3 rounded-md bg-subtle px-2 text-[11px] leading-[14px] text-secondary">
                <span className="w-[220px]">Organisation</span>
                <span className="w-[140px]">Available balance</span>
                <span className="w-[144px]">Earnings</span>
                <span>Attention</span>
              </div>
              {WATCH.map((row) => (
                <Link key={row.id} href={`/organisations/${row.id}`} className="relative flex h-11 items-center gap-3 border-b border-border px-2 text-[12px] leading-4">
                  <span className={`absolute left-0 top-[10px] h-6 w-[3px] rounded-[1.5px] ${row.accent}`} />
                  <span className="w-[220px] text-[13px] font-medium leading-[18px] underline">{row.name}</span>
                  <span className="w-[140px] text-ink">{row.balance}</span>
                  <span className="w-[144px] text-secondary">{row.earnings}</span>
                  <span className={`inline-flex h-[23px] items-center rounded-xl px-2 text-[11px] font-medium leading-[14px] ${row.badge === "error" ? "bg-error-bg text-error" : "bg-warning-bg text-warning"}`}>{row.attention}</span>
                </Link>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-secondary">A current snapshot of organisations with outstanding issues.</p>
        </article>
        <article className="rounded-[18px] border border-border p-4">
          <h2 className="text-[20px] font-semibold leading-[26px]">Recent activity</h2>
          <ul className="mt-2">
            {[
              ["/icons/imgIconsPackFunding.svg", "bg-success-bg", "Funding received", "Acme Foods Ltd · ₦2m · 09:34"],
              ["/icons/imgIcon5.svg", "bg-info-bg", "Access policy updated", "Amina Yusuf · Acme Foods Ltd · 09:28"],
              ["/icons/imgIcon6.svg", "bg-success-bg", "Organisation activated", "Northstar Services · 09:10"],
            ].map(([icon, tone, title, detail]) => (
              <li key={title} className="flex h-[52px] items-center gap-3 border-b border-divider last:border-0">
                <span className={`inline-flex size-7 items-center justify-center rounded-lg ${tone}`}><Mark src={icon} /></span>
                <span className="min-w-0"><span className="block text-[13px] font-medium">{title}</span><span className="block truncate text-[12px] text-secondary">{detail}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-secondary">Actor, organisation and time are recorded in the audit log.</p>
        </article>
      </section>

      <footer className="flex h-8 items-center justify-between gap-3">
        <p className="text-[11px] font-medium text-secondary">Updated 28 Nov 2026, 10:42 WAT</p>
        <button type="button" onClick={() => setNotice("refresh")} className="inline-flex h-8 w-[84px] items-center justify-center rounded-full border border-border bg-white text-[13px]">Refresh</button>
      </footer>

      {notice ? (
        <div className="pointer-events-none absolute left-1/2 top-[46%] z-20 -translate-x-1/2">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-2 text-[13px] shadow-lg">
            <Mark src="/icons/imgIcon5.svg" />
            <span>
              <span className="block font-medium">{notice === "export" ? "Export requested" : "Overview is up to date."}</span>
              {notice === "export" ? <span className="block text-[12px] text-secondary">Your overview report is being prepared.</span> : null}
            </span>
          </p>
        </div>
      ) : null}

      {breakdownOpen ? (
        <Overlay title="Funding breakdown" onClose={() => setBreakdownOpen(false)}>
          <div className="rounded-2xl bg-selected p-4">
            <p className="text-[13px] text-secondary">Available employer funds</p>
            <p className="mt-1 text-[28px] font-semibold leading-8">₦84,600,000</p>
            <p className="mt-1 text-[12px] text-secondary">Current employer funds. This is not Wageet revenue.</p>
          </div>
          <div className="mt-4 overflow-hidden rounded-xl border border-border">
            <div className="grid grid-cols-2 bg-subtle px-3 py-2 text-[11px] text-secondary"><span>Organisation</span><span className="text-right">Available balance</span></div>
            {BREAKDOWN.map(([name, amount]) => (
              <div key={name} className="grid grid-cols-2 border-t border-divider px-3 py-2.5 text-[13px]"><span>{name}</span><span className="text-right">{amount}</span></div>
            ))}
          </div>
          <p className="mt-3 text-[12px] text-secondary">112 organisations have funds available. Organisation balances are managed separately.</p>
        </Overlay>
      ) : null}

      {findOpen ? (
        <Overlay title="Find organisation" onClose={() => setFindOpen(false)} wide>
          <p className="text-[13px] leading-5 text-secondary">Open an employer overview without changing platform totals.</p>
          <label className="mt-3 flex h-12 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, email or ID" className="w-full bg-transparent text-[13px] outline-none focus:outline-none focus-visible:outline-none" />
            {query ? <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-[16px] leading-none text-secondary">×</button> : null}
          </label>
          <p className="mt-4 text-[13px] font-medium text-secondary">{query.trim() ? "Search results" : "Recently viewed"}</p>
          {query.trim() && !results.length ? (
            <div className="mt-3 flex h-[124px] flex-col items-center justify-center text-center">
              <p className="text-[14px] font-medium">No organisations found</p>
              <p className="mt-1 text-[13px] text-secondary">Check the spelling or try another name.</p>
              <button type="button" onClick={() => setQuery("")} className="mt-3 inline-flex h-8 items-center rounded-full border border-border px-4 text-[13px]">Clear search</button>
            </div>
          ) : (
            <ul className="mt-2">
              {(query.trim() ? results : [{ id: "WG-ORG-001", name: "Acme Foods Ltd", employees: 312, status: "live" as OrgStatus }]).map((item) => (
                <li key={item.id}>
                  <Link href={`/organisations/${item.id}`} className="flex min-h-[72px] items-center gap-3 rounded-xl px-1 py-2 hover:bg-subtle">
                    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle"><Mark src="/icons/imgIcon.svg" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium">{item.name}</span>
                      <span className="block text-[12px] text-secondary">Nigeria · {item.employees.toLocaleString()} linked employees</span>
                    </span>
                    <span className={`inline-flex h-[23px] items-center rounded-xl px-2 text-[11px] font-medium ${item.status === "live" ? "bg-success-bg text-success" : "bg-subtle text-secondary"}`}>{STATUS_LABEL[item.status]}</span>
                    <Mark src="/icons/imgOverviewChevronRight.svg" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Overlay>
      ) : null}
    </div>
  );
}

function Metric({ featured = false, icon, label, value, caption }: { featured?: boolean; icon: string; label: string; value: string; caption: string }) {
  return (
    <div className={`relative min-h-[108px] rounded-xl p-3 ${featured ? "bg-brand text-white" : "bg-inset"}`}>
      {icon ? <span className="absolute right-3 top-3"><Mark src={icon} /></span> : null}
      <p className={`text-[13px] font-medium ${featured ? "text-white" : ""}`}>{label}</p>
      <p className="mt-2 text-[31px] font-semibold leading-[35px]">{value}</p>
      <p className={`mt-1 text-[11px] leading-[14px] ${featured ? "text-white/80" : "text-secondary"}`}>{caption}</p>
    </div>
  );
}

const STATUS_LABEL: Record<OrgStatus, string> = { live: "Live", onboarding: "Onboarding", suspended: "Suspended", archived: "Archived" };

function sameDay(left: Day, right: Day) {
  return left.year === right.year && left.month === right.month && left.day === right.day;
}

function dayKey(date: Day) {
  return date.year * 10000 + date.month * 100 + date.day;
}

function rangeSpan(from: Day, to: Day) {
  const start = dayKey(from) <= dayKey(to) ? from : to;
  const end = dayKey(from) <= dayKey(to) ? to : from;
  if (start.day === end.day && start.month === end.month) return `${start.day} ${MONTHS[start.month]}`;
  if (start.month === end.month && start.year === end.year) return `${start.day}–${end.day} ${MONTHS[start.month]}`;
  return `${start.day} ${MONTHS[start.month]} – ${end.day} ${MONTHS[end.month]}`;
}

function longDate(date: Day) {
  return `${date.day} ${MONTHS[date.month]} ${date.year}`;
}

function novemberWeeks() {
  const first = new Date(2026, 10, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(2026, 10, 1 - offset);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + week * 7 + index);
    return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate(), outside: date.getMonth() !== 10 };
  }));
}

function RangePicker({ value, onApply }: { value: RangeValue; onApply: (value: RangeValue) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [awaitingEnd, setAwaitingEnd] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 16, width: 560 });
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const weeks = novemberWeeks();
  useEffect(() => {
    const close = (input: MouseEvent) => { if (!ref.current?.contains(input.target as Node)) setOpen(false); };
    const onKey = (input: KeyboardEvent) => { if (input.key === "Escape") setOpen(false); };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function choose(presetId: Preset) {
    setAwaitingEnd(false);
    if (presetId === "custom") {
      setDraft((current) => ({ ...current, preset: "custom" }));
      return;
    }
    const preset = RANGE_PRESETS.find((item) => item.id === presetId);
    if (preset) setDraft({ preset: presetId, from: preset.from, to: preset.to });
  }

  function pick(date: Day) {
    if (!awaitingEnd) {
      setAwaitingEnd(true);
      setDraft({ preset: "custom", from: date, to: date });
      return;
    }
    setAwaitingEnd(false);
    setDraft((current) => dayKey(date) < dayKey(current.from)
      ? { preset: "custom", from: date, to: current.from }
      : { preset: "custom", from: current.from, to: date });
  }

  const start = Math.min(dayKey(draft.from), dayKey(draft.to));
  const end = Math.max(dayKey(draft.from), dayKey(draft.to));

  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => {
        const rect = ref.current?.getBoundingClientRect();
        if (rect) {
          const width = Math.min(560, window.innerWidth - 32);
          const left = Math.max(16, Math.min(rect.right - width, window.innerWidth - width - 16));
          setPlace({ top: rect.bottom + 8, left, width });
        }
        setDraft(value);
        setAwaitingEnd(false);
        setOpen((current) => !current);
      }} className="inline-flex h-10 w-full items-center gap-2 rounded-lg border border-border bg-white px-3 text-[13px] sm:w-[196px]">
        <Image src="/icons/imgInternalIconCalendar.svg" alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left">{rangeSpan(value.from, value.to)} 2026</span>
        <Mark src="/icons/imgIconsPackDown.svg" className="size-3" />
      </button>
      {open ? (
        <div id={id} role="dialog" aria-label="Date range" style={{ top: place.top, left: place.left, width: place.width, maxHeight: `calc(100vh - ${place.top + 16}px)` }} className="fixed z-30 flex flex-col overflow-auto rounded-2xl border border-border bg-white shadow-[0_12px_32px_rgba(0,0,0,0.12)] sm:flex-row sm:overflow-hidden">
          <div className="flex gap-0.5 overflow-x-auto bg-subtle p-3 sm:w-[170px] sm:flex-col sm:overflow-visible">
            {RANGE_PRESETS.map((preset) => (
              <button key={preset.id} type="button" onClick={() => choose(preset.id)} className={`flex h-[38px] shrink-0 items-center rounded-lg px-3 text-left text-[13px] leading-[18px] sm:w-full ${draft.preset === preset.id ? "bg-white font-medium text-ink" : "text-ink"}`}>
                {preset.label}
              </button>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
            <div className="flex gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg border border-border px-3 py-2">
                <span className="text-[12px] leading-4 text-secondary">From</span>
                <span className="text-[13px] font-medium leading-[18px]">{longDate(draft.from)}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg border border-border px-3 py-2">
                <span className="text-[12px] leading-4 text-secondary">To</span>
                <span className="text-[13px] font-medium leading-[18px]">{longDate(draft.to)}</span>
              </div>
            </div>
            <p className="text-center text-[13px] font-medium leading-[18px]">November 2026</p>
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between">
                {WEEKDAYS.map((label) => <span key={label} className="flex h-6 w-10 items-center justify-center text-[12px] leading-4 text-secondary">{label}</span>)}
              </div>
              {weeks.map((week) => (
                <div key={week[0].year * 1000 + week[0].month * 50 + week[0].day} className="flex justify-between">
                  {week.map((date) => {
                    const key = dayKey(date);
                    const edge = key === start || key === end;
                    const inside = key > start && key < end;
                    return (
                      <button key={key} type="button" onClick={() => pick(date)} aria-pressed={edge || inside} aria-label={longDate(date)} className={`flex h-9 w-10 items-center justify-center rounded-lg text-[13px] leading-[18px] ${edge ? "bg-ink font-medium text-white" : inside ? "bg-selected text-ink" : date.outside ? "text-muted" : "text-ink"}`}>
                        {date.day}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center rounded-full border border-border bg-inset px-4 text-[14px] font-medium">Cancel</button>
              <button type="button" onClick={() => { onApply(draft); setOpen(false); }} className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-[14px] font-medium text-white">Apply range</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Overlay({ title, onClose, wide = false, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${title}-title`} className={`max-h-[90vh] w-full overflow-auto rounded-[18px] bg-white p-5 shadow-lg ${wide ? "max-w-[640px]" : "max-w-[520px]"}`} onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${title}-title`} className="text-[20px] font-semibold leading-7">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] font-medium">Close</button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

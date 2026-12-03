"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { chart } from "@/lib/mock/seed";
import { naira, nairaCompact, downloadCsv } from "@/lib/format";
import { useAdmin } from "@/lib/store";
import { Badge, Button, Menu, Modal, PageIntro, Panel, SearchField, useToast } from "@/components/ui";
import { Icon } from "@/components/icon";

const periods = ["22–28 Nov 2026", "15–21 Nov 2026", "1–30 Nov 2026"];

export function DashboardPage() {
  const { organisations, tickets, settings } = useAdmin();
  const router = useRouter();
  const toast = useToast();
  const [period, setPeriod] = useState(periods[0]);
  const [findOpen, setFindOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [breakdown, setBreakdown] = useState(false);
  const live = organisations.filter((org) => org.status === "live");
  const balance = live.reduce((sum, org) => sum + org.balance, 0);
  const factor = period === periods[0] ? 1 : period === periods[1] ? 0.86 : 3.4;
  const paid = Math.round(24800000 * factor);
  const attempts = Math.round(1404 * (period === periods[2] ? 4 : factor));
  const watch = organisations.filter((org) => org.status === "live" && org.attentionTone !== "ok").slice(0, 4);
  const found = useMemo(() => organisations.filter((org) => `${org.name} ${org.id}`.toLowerCase().includes(query.toLowerCase().trim())).slice(0, 6), [organisations, query]);

  const queues = [
    { title: "Payouts delayed", detail: "4 withdrawals · 2 organisations", age: "24 min", href: "/transactions/reconciliation", icon: "transactionsMark" },
    { title: "Funding not matched", detail: "1 transfer · ₦500,000", age: "16 min", href: "/transactions/reconciliation", icon: "fundingMark" },
    { title: "Payroll connection issues", detail: "2 organisations · Earnings updates affected", age: "2 hours", href: "/earnings/sources", icon: "earningsMark" },
    { title: "Bank details need attention", detail: "9 employees · Employer action needed", age: "Today", href: "/employees?attention=1", icon: "employees" },
    { title: "Low organisation balance", detail: "8 organisations · Funding may limit access", age: "Current", href: "/funding/balances", icon: "funding" },
  ];

  return (
    <div className="space-y-3">
      <PageIntro
        title="Platform overview"
        intro="Current platform snapshot. Filter withdrawal activity by date."
        actions={
          <>
            <button type="button" onClick={() => setFindOpen(true)} className="inline-flex h-10 w-full items-center gap-2 rounded-lg border border-border px-3 text-[13px] font-medium text-ink/70 sm:w-[184px]">
              <Image src="/icons/imgInternalIconSearch.svg" alt="" width={18} height={18} unoptimized /> Find organisation
            </button>
            <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-[13px] font-medium">
              <span className="sr-only">Period</span>
              <select value={period} onChange={(event) => setPeriod(event.target.value)} className="bg-transparent outline-none">{periods.map((item) => <option key={item}>{item}</option>)}</select>
            </label>
            <Menu label="Export" items={[{ label: "Download CSV", onSelect: () => { downloadCsv("wageet-overview.csv", [["Metric", "Value"], ["Funding balance", balance], ["Paid to employees", paid], ["Period", period]]); toast({ title: "Export ready", body: "A CSV of this preview was downloaded. It is not a Wageet report." }); } }, { label: "Copy summary", onSelect: () => { navigator.clipboard.writeText(`Balance ${naira(balance)} · Paid ${nairaCompact(paid)}`); toast({ title: "Summary copied", body: "Copied from the local preview." }); } }]} />
          </>
        }
      />
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-medium">Employer funding balance</p>
            <Button kind="quiet" className="h-10 w-[108px]" onClick={() => setBreakdown(true)}>Breakdown</Button>
          </div>
          <p className="text-[40px] font-semibold leading-none sm:text-[45px]">{naira(balance)}</p>
          <p className="text-[13px] text-secondary">Available across funded organisations. Current balance.</p>
          <div className="grid grid-cols-3 gap-3">
            {[["Funded organisations", String(live.length)], ["Low balance", String(live.filter((org) => org.fundingStatus === "Low").length)], ["Unmatched transfers", "1"]].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-subtle p-3">
                <p className="text-[11px] font-medium text-secondary">{label}</p>
                <p className="mt-2 text-[20px] font-semibold">{value}</p>
              </div>
            ))}
          </div>
        </Panel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link href="/transactions" className="rounded-[18px] bg-brand p-4 text-white"><p className="text-[14px]">Paid to employees</p><p className="mt-3 text-[31px] font-semibold leading-none">{nairaCompact(paid)}</p><p className="mt-2 text-[12px] text-white/80">{Math.round(1284 * factor).toLocaleString()} successful payouts · This week</p></Link>
          <Link href="/transactions?status=Failed" className="rounded-[18px] border border-border bg-subtle p-4"><p className="text-[14px]">Withdrawal attempts</p><p className="mt-3 text-[31px] font-semibold leading-none">{attempts.toLocaleString()}</p><p className="mt-2 text-[12px] text-secondary">{Math.round(76 * factor)} processing · {Math.round(44 * factor)} failed · This week</p></Link>
          <Link href="/organisations" className="rounded-[18px] border border-border bg-subtle p-4"><p className="text-[14px]">Live organisations</p><p className="mt-3 text-[31px] font-semibold leading-none">{live.length}</p><p className="mt-2 text-[12px] text-secondary">{organisations.filter((org) => org.status === "onboarding").length} onboarding · {organisations.filter((org) => org.status === "suspended").length} suspended · Current</p></Link>
          <Link href="/employees" className="rounded-[18px] border border-border bg-subtle p-4"><p className="text-[14px]">Registered employees</p><p className="mt-3 text-[31px] font-semibold leading-none">{live.reduce((sum, org) => sum + org.employees, 0).toLocaleString()}</p><p className="mt-2 text-[12px] text-secondary">Unique Wageet accounts · Current</p></Link>
        </div>
      </div>
      <div className="grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel>
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="text-[20px] font-semibold">Needs attention</h2><p className="text-[13px] text-secondary">Resolve exceptions. Eligible withdrawals run automatically.</p></div>
            <Badge tone="warning">{queues.length} queues</Badge>
          </div>
          <ul className="mt-3 divide-y divide-divider">
            {queues.map((item) => (
              <li key={item.title} className="flex flex-wrap items-center gap-3 py-3">
                <span className="flex size-8 items-center justify-center rounded-lg bg-subtle"><Icon name={item.icon} tone="muted" /></span>
                <span className="min-w-[180px] flex-1"><span className="block text-[14px] font-medium">{item.title}</span><span className="text-[12px] text-secondary">{item.detail}</span></span>
                <span className="text-[13px] text-secondary">{item.age}</span>
                <Button kind="quiet" className="h-9" onClick={() => router.push(item.href)}>Inspect</Button>
              </li>
            ))}
          </ul>
        </Panel>
        <div className="space-y-3">
          <Panel className="bg-subtle">
            <div className="flex items-center justify-between"><p className="flex items-center gap-2 text-[14px] font-medium"><Icon name="policiesMark" tone="active" /> Wageet access cap</p><p className="text-[20px] font-semibold">{settings.accessCap}%</p></div>
            <p className="mt-2 text-[13px] text-secondary">Maximum earnings allowance employers can set.</p>
            <p className="mt-1 text-[12px] text-muted">3 organisation-specific policies are active.</p>
          </Panel>
          <Panel>
            <h2 className="text-[20px] font-semibold">Operations snapshot</h2>
            {[["Earnings data", `${live.filter((org) => org.attention !== "Sync issue").length} / ${live.length}`, "Live organisations with up-to-date records"], ["Payroll cut-offs", "8 today", "Based on each organisation’s local time"], ["Support requests", `${tickets.filter((ticket) => ticket.status === "Needs reply").length} awaiting reply`, `${tickets.length} open requests across the platform`]].map(([title, value, detail]) => (
              <div key={title} className="mt-3 flex gap-3 border-t border-divider pt-3 first:border-0">
                <span className="flex size-8 items-center justify-center rounded-lg bg-subtle"><Icon name="earningsMark" tone="muted" /></span>
                <span className="flex-1"><span className="flex justify-between text-[13px]"><span>{title}</span><span className="font-medium">{value}</span></span><span className="text-[12px] text-muted">{detail}</span></span>
              </div>
            ))}
          </Panel>
        </div>
      </div>
      <Panel>
        <div className="flex items-center justify-between"><h2 className="text-[20px] font-semibold">Withdrawal outcomes</h2><span className="text-[12px] text-secondary">{period.split(" ")[0].replace("–", "–")}</span></div>
        <div className="mt-2 flex flex-wrap gap-4 text-[12px] text-secondary">
          <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-brand" /> Paid · {Math.round(1284 * factor).toLocaleString()}</span>
          <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-orange" /> Processing · {Math.round(76 * factor)}</span>
          <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-error" /> Failed · {Math.round(44 * factor)}</span>
        </div>
        <div className="mt-4 flex h-[170px] items-end gap-2 overflow-x-auto">
          <div className="flex h-[128px] flex-col justify-between text-[11px] text-secondary"><span>₦5m</span><span>₦2.5m</span><span>₦0</span></div>
          <div className="flex h-[150px] flex-1 items-end justify-between gap-2">
            {chart.map((day) => (
              <div key={day.day} className="flex h-full w-10 flex-col items-center justify-end sm:w-16">
                <div className="flex w-6 flex-col justify-end" style={{ height: 128 }}>
                  <div className="rounded-sm bg-error" style={{ height: `${(day.failed / 5) * 128}px` }} />
                  <div className="rounded-sm bg-orange" style={{ height: `${(day.processing / 5) * 128}px` }} />
                  <div className="rounded-sm bg-brand" style={{ height: `${Math.min(120, (day.paid / 5) * 128 * Math.min(factor, 1))}px` }} />
                </div>
                <span className="mt-2 text-[11px] font-medium text-secondary">{day.day}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[12px] text-muted">Amounts shown by attempt date. Paid means the money reached employees.</p>
      </Panel>
      <div className="grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel>
          <h2 className="text-[20px] font-semibold">Organisations to watch</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="bg-subtle text-[12px] text-secondary"><tr><th className="px-2 py-2 font-medium">Organisation</th><th className="px-2 py-2 font-medium">Available balance</th><th className="px-2 py-2 font-medium">Earnings</th><th className="px-2 py-2 font-medium">Attention</th></tr></thead>
              <tbody>
                {watch.map((org) => (
                  <tr key={org.id} className="border-b border-divider">
                    <td className="border-l-2 border-warning px-2 py-3 font-medium"><Link href={`/organisations/${org.id}`}>{org.name}</Link></td>
                    <td className="px-2 py-3">{naira(org.balance)}</td>
                    <td className="px-2 py-3">{org.attention === "Sync issue" ? "Updates stopped" : "Up to date"}</td>
                    <td className="px-2 py-3"><Badge tone={org.attentionTone}>{org.attention}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[12px] text-muted">A current snapshot of organisations with outstanding issues.</p>
        </Panel>
        <Panel>
          <h2 className="text-[20px] font-semibold">Recent activity</h2>
          <ul className="mt-3 space-y-3 text-[13px]">
            <li><p className="font-medium">Funding received</p><p className="text-[12px] text-secondary">Acme Foods Ltd · ₦2m · 09:34</p></li>
            <li><p className="font-medium">Access policy updated</p><p className="text-[12px] text-secondary">Amina Yusuf · Acme Foods Ltd · 09:28</p></li>
            <li><p className="font-medium">Organisation activated</p><p className="text-[12px] text-secondary">Northstar Services · 09:10</p></li>
          </ul>
          <p className="mt-4 text-[12px] text-muted">Actor, organisation and time are recorded in the audit log.</p>
        </Panel>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-muted">
        <span>Updated 28 Nov 2026, 10:42 WAT</span>
        <Button kind="quiet" onClick={() => toast({ title: "Overview refreshed", body: "Figures were re-read from the local preview." })}>Refresh</Button>
      </div>
      {findOpen ? (
        <Modal title="Find organisation" description="Search the organisations in this preview." onClose={() => setFindOpen(false)}>
          <SearchField value={query} onChange={setQuery} placeholder="Organisation name or ID" />
          <ul className="mt-3 divide-y divide-divider">
            {found.map((org) => (
              <li key={org.id}><button type="button" className="flex w-full items-center justify-between py-2 text-left text-[13px]" onClick={() => router.push(`/organisations/${org.id}`)}><span className="font-medium">{org.name}</span><span className="text-muted">{org.id}</span></button></li>
            ))}
            {found.length === 0 ? <li className="py-3 text-[13px] text-secondary">No organisations match that search.</li> : null}
          </ul>
        </Modal>
      ) : null}
      {breakdown ? (
        <Modal title="Funding breakdown" description="Available balance by organisation in this preview." onClose={() => setBreakdown(false)}>
          <ul className="max-h-80 divide-y divide-divider overflow-auto">
            {live.map((org) => <li key={org.id} className="flex justify-between py-2 text-[13px]"><span>{org.name}</span><span className="font-medium">{naira(org.balance)}</span></li>)}
          </ul>
        </Modal>
      ) : null}
    </div>
  );
}

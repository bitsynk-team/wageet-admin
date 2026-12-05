"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { downloadCsv, naira } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { Employee, Organisation } from "@/lib/types";
import { Badge, Button, EmptyState, Field, Tabs, inputClass, useToast } from "@/components/ui";

function Mark({ src, size = 16 }: { src: string; size?: number }) {
  return <Image src={src} alt="" width={size} height={size} unoptimized className="shrink-0" style={{ width: size, height: size }} />;
}

type Payout = { id: string; requested: string; amount: string; outcome: "Paid" | "Failed" | "Processing"; href?: string };
type Activity = { title: string; detail: string; when: string };
type WorkplaceView = {
  name: string;
  email: string;
  started: string;
  source: string;
  schedule: string;
  cutoff: string;
  earned: string;
  earnedHint: string;
  available: string;
  availableHint: string;
  paid: string;
  paidHint: string;
  bank: string;
  accountName: string;
  accountNumber: string;
  bankStatus: string;
  bankTone: "ok" | "danger" | "warning";
  bankNote: string;
  bankAction?: string;
  eligible: string;
  rows: [string, string][];
  note: string;
  activity: Activity[];
  support: string;
  supportHref: string;
  payouts: Payout[];
};

const AMINA_ACME: WorkplaceView = {
  name: "Acme Foods Ltd",
  email: "amina@acmefoods.example",
  started: "3 March 2025",
  source: "Payroll sync · updated 09:20",
  schedule: "Monthly · payday 30 November",
  cutoff: "28 Nov · 23:59 WAT",
  earned: "₦140,000",
  earnedHint: "1–30 November 2026",
  available: "₦42,000",
  availableHint: "Acme Foods Ltd · current balance",
  paid: "₦14,000",
  paidHint: "2 successful payouts",
  bank: "GTBank",
  accountName: "Amina Yusuf",
  accountNumber: "···· 4821",
  bankStatus: "Verified",
  bankTone: "ok",
  bankNote: "Provided by the employer. Account changes are handled by Acme.",
  eligible: "Eligible to withdraw",
  rows: [
    ["Wageet platform cap", "70%"],
    ["Employer allowance", "40% of earned pay"],
    ["Employee choice", "100% of employer allowance"],
    ["Withdrawal limits", "₦25,000 / transaction · ₦50,000 / day"],
    ["Payroll cycle limit", "₦100,000"],
    ["Settings lock", "Off · limits can be edited"],
  ],
  note: "Withdrawals run automatically when all checks pass. No employer approval is required.",
  activity: [
    { title: "Earnings updated", detail: "Payroll sync · Acme Foods Ltd", when: "28 Nov 2026 · 09:20 WAT" },
    { title: "Withdrawal delivered", detail: "Amina Yusuf · Acme Foods Ltd", when: "27 Nov 2026 · 14:12 WAT" },
    { title: "Bank verified", detail: "Verification service · Acme Foods Ltd", when: "25 Nov 2026 · 10:08 WAT" },
  ],
  support: "1 open request · Acme Foods Ltd · Withdrawal not received",
  supportHref: "/support",
  payouts: [
    { id: "WD-7281", requested: "27 Nov · 14:11", amount: "₦10,000", outcome: "Paid" },
    { id: "WD-7270", requested: "26 Nov · 16:42", amount: "₦5,000", outcome: "Failed" },
    { id: "WD-7212", requested: "20 Nov · 10:02", amount: "₦4,000", outcome: "Paid" },
  ],
};

const AMINA_BLUE: WorkplaceView = {
  name: "Blue Oak Studios",
  email: "amina@blueoak.example",
  started: "2 November 2026",
  source: "Salary accrual · updated 00:00",
  schedule: "Weekly · payday Friday",
  cutoff: "Employer schedule · WAT",
  earned: "₦60,000",
  earnedHint: "23–29 November 2026",
  available: "₦0",
  availableHint: "Bank verification required",
  paid: "₦0",
  paidHint: "No payouts this cycle",
  bank: "Access Bank",
  accountName: "Amina Yusuf",
  accountNumber: "···· 3072",
  bankStatus: "Verification failed",
  bankTone: "danger",
  bankNote: "The employer needs to check the account details and retry verification.",
  bankAction: "View verification issue",
  eligible: "Bank verification failed",
  rows: [
    ["Wageet platform cap", "70%"],
    ["Employer allowance", "30% of earned pay"],
    ["Employee choice", "100% of employer allowance"],
    ["Withdrawal limits", "₦10,000 / transaction · ₦20,000 / day"],
    ["Payroll cycle limit", "₦50,000"],
    ["Settings lock", "Off · limits can be edited"],
  ],
  note: "Withdrawals run automatically when all checks pass. No employer approval is required.",
  activity: [
    { title: "Bank verification failed", detail: "Verification service · Blue Oak Studios", when: "28 Nov 2026 · 09:14 WAT" },
    { title: "Earnings accrued", detail: "Salary accrual · Blue Oak Studios", when: "28 Nov 2026 · 00:00 WAT" },
    { title: "Workplace linked", detail: "Amina Yusuf · Blue Oak Studios", when: "2 Nov 2026 · 11:25 WAT" },
  ],
  support: "1 open request · Acme Foods Ltd · Withdrawal not received",
  supportHref: "/support",
  payouts: [],
};

function workplacesFor(employee: Employee, org?: Organisation): WorkplaceView[] {
  if (employee.id === "WG-10428") return [AMINA_ACME, AMINA_BLUE];
  const paid = 0;
  const bankParts = employee.bank.split("·").map((part) => part.trim());
  const tone = employee.attentionTone === "danger" ? "danger" : employee.attentionTone === "warning" ? "warning" : "ok";
  return [{
    name: org?.name ?? "Workplace",
    email: employee.email,
    started: "On file",
    source: org?.source ?? "Not recorded",
    schedule: org?.nextPayday ?? "Not scheduled",
    cutoff: "28 Nov · 23:59 WAT",
    earned: "—",
    earnedHint: "Selected workplace",
    available: employee.attentionTone === "ok" ? "Eligible" : "—",
    availableHint: employee.eligible,
    paid: naira(paid),
    paidHint: "This preview",
    bank: bankParts[0] || "Not provided",
    accountName: employee.name,
    accountNumber: bankParts[1] || "Not provided",
    bankStatus: employee.attentionTone === "ok" ? "Verified" : employee.attention,
    bankTone: tone,
    bankNote: employee.bankOwner,
    eligible: employee.eligible,
    rows: [
      ["Wageet platform cap", "70%"],
      ["Employer allowance", org ? `${org.allowance}% of earned pay` : "—"],
      ["Account access", employee.accountAccess],
      ["Workplace access", employee.workplaceAccess],
    ],
    note: "Withdrawals run automatically when all checks pass. No employer approval is required.",
    activity: [{ title: employee.attention, detail: `${employee.name} · ${org?.name ?? "Workplace"}`, when: "28 Nov 2026 · 10:42 WAT" }],
    support: "Open requests are listed in Support.",
    supportHref: "/support",
    payouts: [],
  }];
}

export function EmployeesPage() {
  const { employees, organisations } = useAdmin();
  const toast = useToast();
  const params = useSearchParams();
  const bankFocus = params.get("attention") === "bank";
  const [tab, setTab] = useState(params.get("attention") ? "attention" : "all");
  const [query, setQuery] = useState("");
  const [org, setOrg] = useState("All organisations");
  const [access, setAccess] = useState("All account access");
  const [exportOpen, setExportOpen] = useState(false);
  const names = organisations.filter((item) => item.status !== "archived").map((item) => item.name);
  const rows = employees.filter((employee) => {
    const organisation = organisations.find((item) => item.id === employee.orgId);
    const needsAttention = employee.attentionTone !== "ok" || employee.accountAccess === "Restricted" || employee.workplaceAccess === "Restricted";
    const tabOk = tab === "all" || (bankFocus ? /bank/i.test(employee.attention) : needsAttention);
    const queryOk = `${employee.name} ${employee.email} ${employee.id}`.toLowerCase().includes(query.toLowerCase().trim());
    const orgOk = org === "All organisations" || organisation?.name === org || employee.extraWorkplaces.includes(org);
    const accessOk = access === "All account access" || employee.accountAccess === access || (access === "Restricted" && (employee.accountAccess === "Restricted" || employee.workplaceAccess === "Restricted"));
    return tabOk && queryOk && orgOk && accessOk;
  });
  const filtered = rows;

  function exportCsv() {
    downloadCsv("employees.csv", [["Name", "ID", "Organisation", "Account", "Workplace access", "Attention"], ...filtered.map((employee) => [employee.name, employee.id, employee.orgId, employee.accountAccess, employee.workplaceAccess, employee.attention])]);
    setExportOpen(false);
    toast({ title: "Export is being prepared in this preview.", body: "The spreadsheet was downloaded on this device." });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Employees</h1>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Find employees across organisations and resolve issues with their access.</p>
        </div>
        <div className="relative">
          <button type="button" onClick={() => setExportOpen((open) => !open)} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Export <Mark src="/icons/imgIconsPackDown.svg" size={12} /></button>
          {exportOpen ? (
            <div className="absolute right-0 z-30 mt-1 w-[280px] rounded-2xl border border-border bg-white p-2 shadow-lg">
              <p className="px-2 pt-1 text-[13px] font-semibold">Export employees</p>
              <p className="px-2 pb-2 text-[12px] text-secondary">Current filters and search</p>
              <button type="button" onClick={() => { setExportOpen(false); toast({ title: "Export is being prepared in this preview.", body: "Use your browser to print or share this list." }); window.setTimeout(() => window.print(), 200); }} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-error-bg text-[10px] font-semibold text-error">PDF</span><span><span className="block text-[13px] font-medium">PDF document</span><span className="block text-[12px] text-secondary">Share or print this directory</span></span></button>
              <button type="button" onClick={exportCsv} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-success-bg text-[10px] font-semibold text-success">CSV</span><span><span className="block text-[13px] font-medium">Spreadsheet CSV</span><span className="block text-[12px] text-secondary">Open the data in a spreadsheet</span></span></button>
            </div>
          ) : null}
        </div>
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "all", label: "All employees" }, { id: "attention", label: "Needs attention" }]} />
      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3 lg:max-w-[360px]">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or ID" className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted" />
          </label>
          <div className="lg:ml-auto flex flex-col gap-2 sm:flex-row">
            <FilterMenu value={org} options={["All organisations", ...names]} onChange={setOrg} />
            <FilterMenu value={access} options={["All account access", "Active", "Restricted"]} onChange={setAccess} />
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No employees found" body="Try another name or clear your filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Employee", "Workplaces", "Account access", "Workplace access", "Needs attention", ""].map((column) => <th key={column || "open"} className="px-4 py-3 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {filtered.map((employee) => {
                  const organisation = organisations.find((item) => item.id === employee.orgId);
                  const places = 1 + employee.extraWorkplaces.length;
                  return (
                    <tr key={employee.id} className="border-t border-border text-[13px]">
                      <td className="px-4 py-3">
                        <Link href={`/employees/${employee.id}`} className="flex items-center gap-3">
                          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-selected text-[13px] font-medium text-secondary">{employee.initials}</span>
                          <span><span className="block font-medium leading-[18px]">{employee.name}</span><span className="text-[11px] font-medium leading-[14px] text-secondary">{employee.id}</span></span>
                        </Link>
                      </td>
                      <td className="px-3 py-3"><span className="block font-medium">{organisation?.name}</span><span className="text-[11px] font-medium text-secondary">{places === 1 ? "1 workplace" : `+${places - 1} workplace`}</span></td>
                      <td className="px-3 py-3"><AccessPill label={employee.accountAccess} restricted={employee.accountAccess === "Restricted"} /></td>
                      <td className="px-3 py-3"><AccessPill label={employee.workplaceAccess} restricted={employee.workplaceAccess === "Restricted"} quiet /></td>
                      <td className={`px-3 py-3 ${employee.attentionTone === "danger" ? "text-error" : employee.attentionTone === "warning" ? "text-warning" : "text-secondary"}`}>{employee.attention}</td>
                      <td className="px-3 py-3 text-right"><Link href={`/employees/${employee.id}`} aria-label={`Open ${employee.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-border px-4 py-4 text-[12px] text-secondary">{filtered.length === 1 ? "Showing 1 employee" : `Showing ${filtered.length} employees`}</p>
      </section>
      <p className="text-[13px] text-secondary">Account access applies across Wageet. Workplace access applies to an individual employer.</p>
    </div>
  );
}

function AccessMenuItem({ icon, label, hint, restricted, onClick }: { icon: string; label: string; hint: string; restricted: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2 rounded-lg p-3 text-left hover:bg-subtle">
      <Mark src={icon} />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium leading-[1.4]">{label}</span>
        <span className="block text-[12px] leading-[1.4]">{hint}</span>
      </span>
      <span className={`inline-flex h-[23px] shrink-0 items-center rounded-xl px-2 text-[11px] font-medium leading-[14px] ${restricted ? "bg-error-bg text-error" : "bg-success-bg text-success"}`}>{restricted ? "Restricted" : "Active"}</span>
    </button>
  );
}

function AccessPill({ label, restricted, quiet }: { label: string; restricted?: boolean; quiet?: boolean }) {
  const tone = restricted ? "bg-error-bg text-error" : quiet ? "bg-subtle text-ink" : "bg-selected text-ink";
  return <span className={`inline-flex h-[23px] items-center rounded-xl px-2 text-[11px] font-medium ${tone}`}>{label}</span>;
}

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const employee = store.employees.find((item) => item.id === id);
  const org = store.organisations.find((item) => item.id === employee?.orgId);
  const views = useMemo(() => (employee ? workplacesFor(employee, org) : []), [employee, org]);
  const [tab, setTab] = useState("overview");
  const [place, setPlace] = useState(0);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<{ scope: "account" | "workplace"; mode: "restrict" | "restore" } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [reason, setReason] = useState("");
  const [payout, setPayout] = useState<Payout | null>(null);
  const [issue, setIssue] = useState(false);
  const role = store.session?.role ?? "support_agent";
  const view = views[Math.min(place, Math.max(views.length - 1, 0))];
  const seedPayouts = store.withdrawals.filter((item) => item.employeeId === id).map((item) => ({ id: item.id, requested: item.requested, amount: naira(item.amount), outcome: item.status === "Paid" ? "Paid" as const : item.status === "Failed" ? "Failed" as const : "Processing" as const, href: `/transactions/${item.id}` }));
  const payouts = view && view.payouts.length ? view.payouts : seedPayouts;
  useEffect(() => {
    function close(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenu(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  if (!employee || !view) return <EmptyState title="Employee not found" body="This account is not in the preview directory." />;
  const places = views.length;
  const headerEmail = employee.id === "WG-10428" ? "amina@acmefoods.example" : employee.email;
  const workplaceRestricted = employee.workplaceAccess === "Restricted";
  const accountRestricted = employee.accountAccess === "Restricted";
  const showWorkplace = workplaceRestricted ? can(role, "employee.restore") : can(role, "employee.restrict");
  const showAccount = accountRestricted ? can(role, "employee.restore") : can(role, "employee.restrict");

  function run(scope: "account" | "workplace", mode: "restrict" | "restore") {
    if (!employee || (mode === "restrict" && !reason.trim())) return;
    const result = store.setEmployeeAccess(employee.id, scope, mode, reason || "Restored by staff");
    toast({ title: result.ok ? (mode === "restrict" ? "Access updated in this preview" : "Access restored in this preview") : "Not changed", body: result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) { setDialog(null); setReason(""); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-selected text-[16px] font-medium text-secondary">{employee.initials}</span>
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-[32px] font-semibold leading-9">{employee.name} <Badge tone={employee.accountAccess === "Active" ? "ok" : "danger"}>{employee.accountAccess}</Badge></h1>
            <p className="text-[13px] text-secondary">{employee.id} · {headerEmail} · {places === 1 ? "1 workplace" : `${places} workplaces`}</p>
          </div>
        </div>
        {showWorkplace || showAccount ? (
          <div ref={menuRef} className="relative">
            <button type="button" aria-expanded={menu} onClick={() => setMenu((open) => !open)} className="inline-flex h-9 items-center rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Manage access</button>
            {menu ? (
              <div className="absolute left-0 z-30 mt-1 flex w-[min(306px,calc(100vw-2rem))] flex-col gap-0.5 rounded-xl border border-border bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)] lg:left-auto lg:right-0">
                {showWorkplace ? (
                  <AccessMenuItem
                    icon="/icons/imgIconsPackOrganisations.svg"
                    label={workplaceRestricted ? "Restore workplace" : "Restrict workplace"}
                    hint={`${view.name} only`}
                    restricted={workplaceRestricted}
                    onClick={() => { setMenu(false); setDialog({ scope: "workplace", mode: workplaceRestricted ? "restore" : "restrict" }); }}
                  />
                ) : null}
                {showAccount ? (
                  <AccessMenuItem
                    icon="/icons/imgInternalIconShield.svg"
                    label={accountRestricted ? "Restore platform account" : "Restrict platform account"}
                    hint="All linked workplaces"
                    restricted={accountRestricted}
                    onClick={() => { setMenu(false); setDialog({ scope: "account", mode: accountRestricted ? "restore" : "restrict" }); }}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        ) : <p className="text-[12px] text-muted">Only super admins can restrict access.</p>}
      </div>
      {(employee.accountAccess === "Restricted" || employee.workplaceAccess === "Restricted") ? (
        <div className="rounded-2xl border border-warning/30 bg-warning-bg px-4 py-3 text-[13px] text-warning">
          <p className="font-medium">{employee.accountAccess === "Restricted" ? "Platform account restricted" : `${view.name} access restricted`}</p>
          <p className="mt-1">{employee.eligible}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {([["overview", "Overview"], ["withdrawals", "Withdrawals"], ["activity", "Activity"]] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`inline-flex h-9 items-center rounded-full border px-4 text-[13px] font-medium ${tab === id ? "border-border bg-subtle" : "border-border bg-white"}`}>{label}</button>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[12px] text-secondary">Selected workplace · Snapshot 28 Nov 2026, 10:42 WAT</p>
          <p className="text-[13px] text-secondary">Earnings, bank details and policy below belong to this workplace.</p>
        </div>
        <WorkplaceMenu value={view.name} options={views.map((item) => item.name)} onChange={(name) => setPlace(views.findIndex((item) => item.name === name))} />
      </div>
      {tab === "overview" ? <Overview view={view} onActivity={() => setTab("activity")} onIssue={() => setIssue(true)} /> : null}
      {tab === "withdrawals" ? <Withdrawals employee={employee} view={view} payouts={payouts} onInspect={setPayout} /> : null}
      {tab === "activity" ? <ActivityHistory items={view.activity} /> : null}
      {dialog ? (
        <AccessDialog
          title={dialog.mode === "restore" ? (dialog.scope === "account" ? "Restore platform account" : "Restore workplace") : dialog.scope === "account" ? "Restrict platform account" : `Restrict ${view.name.split(" ")[0]} access`}
          who={`${employee.name} · ${dialog.scope === "account" ? "Wageet account" : view.name}`}
          points={dialog.mode === "restore" ? ["Clears the restriction recorded in this preview.", "The live Wageet account is not changed."] : dialog.scope === "account" ? ["Blocks sign-in and new withdrawals across Wageet.", "Workplace records stay on file.", "Existing payouts continue and history is kept."] : [`Blocks access and new withdrawals for ${view.name.split(" ")[0]} only.`, "Other workplaces and the Wageet account remain available.", "Existing payouts continue and history is kept."]}
          requireReason={dialog.mode !== "restore"}
          reason={reason}
          setReason={setReason}
          confirm={dialog.mode === "restore" ? (dialog.scope === "account" ? "Restore platform account" : "Restore workplace") : dialog.scope === "account" ? "Restrict account" : "Restrict workplace"}
          danger={dialog.mode !== "restore"}
          onClose={() => setDialog(null)}
          onConfirm={() => run(dialog.scope, dialog.mode)}
        />
      ) : null}
      {payout ? (
        <AccessDialog title={payout.id} who={`${payout.amount} · ${payout.outcome}`} points={[`Requested ${payout.requested}.`, payout.outcome === "Failed" ? "The funds did not reach the employee." : "Shown from this preview. No money moved."]} requireReason={false} reason="" setReason={() => undefined} confirm="Close" danger={false} onClose={() => setPayout(null)} onConfirm={() => setPayout(null)} />
      ) : null}
      {issue ? <AccessDialog title="Verification issue" who={`${view.bank} · ${view.accountNumber}`} points={[view.bankNote]} requireReason={false} reason="" setReason={() => undefined} confirm="Close" danger={false} onClose={() => setIssue(false)} onConfirm={() => setIssue(false)} /> : null}
    </div>
  );
}

function Overview({ view, onActivity, onIssue }: { view: WorkplaceView; onActivity: () => void; onIssue: () => void }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Metric label="Earned this cycle" amount={view.earned} hint={view.earnedHint} />
        <Metric label="Available to withdraw" amount={view.available} hint={view.availableHint} />
        <Metric label="Paid this cycle" amount={view.paid} hint={view.paidHint} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-border p-5">
          <h2 className="flex items-center gap-3 text-[19px] font-semibold"><Mark src="/icons/imgInternalIconRecords.svg" size={18} />Employment details</h2>
          <div className="mt-2">
            <DetailRow label="Workplace email" value={view.email} />
            <DetailRow label="Employment started" value={view.started} />
            <DetailRow label="Earnings source" value={view.source} />
            <DetailRow label="Payroll schedule" value={view.schedule} />
            <DetailRow label="Withdrawal cut-off" value={view.cutoff} />
          </div>
        </section>
        <section className="rounded-2xl border border-border p-5">
          <h2 className="flex items-center gap-3 text-[19px] font-semibold"><Mark src="/icons/imgInternalIconBank.svg" size={18} />Bank details <Badge tone={view.bankTone === "ok" ? "ok" : view.bankTone === "warning" ? "warning" : "danger"}>{view.bankStatus}</Badge></h2>
          <div className="mt-2">
            <DetailRow label="Bank" value={view.bank} />
            <DetailRow label="Account name" value={view.accountName} />
            <DetailRow label="Account number" value={view.accountNumber} />
          </div>
          <p className="mt-3 text-[12px] leading-[18px] text-secondary">{view.bankNote}</p>
          {view.bankAction ? <button type="button" onClick={onIssue} className="mt-3 inline-flex h-9 items-center rounded-full border border-border px-4 text-[14px] font-medium">{view.bankAction}</button> : null}
        </section>
        <section className="rounded-2xl border border-border p-5">
          <h2 className="flex items-center gap-3 text-[19px] font-semibold"><Mark src="/icons/imgInternalIconShield.svg" size={18} />Withdrawal access</h2>
          <p className="mt-3 text-[15px] font-medium">{view.eligible}</p>
          <div className="mt-1">{view.rows.map(([label, value]) => <DetailRow key={label} label={label} value={value} />)}</div>
          <p className="mt-3 text-[12px] leading-[18px] text-secondary">{view.note}</p>
        </section>
        <section className="rounded-2xl border border-border p-5">
          <h2 className="flex items-center gap-3 text-[19px] font-semibold"><Mark src="/icons/imgInternalIconAudit.svg" size={18} />Recent activity</h2>
          <div className="mt-2">{view.activity.map((item) => <DetailRow key={item.when + item.title} label={item.title} value={item.when} />)}</div>
          <button type="button" onClick={onActivity} className="mt-3 inline-flex h-9 items-center rounded-full border border-border px-4 text-[14px] font-medium">View activity</button>
          <div className="my-4 h-px bg-border" />
          <p className="text-[15px] font-semibold">Support</p>
          <p className="mt-2 text-[13px] text-secondary">{view.support}</p>
          <Link href={view.supportHref} className="mt-3 inline-flex h-9 items-center rounded-full border border-border px-4 text-[14px] font-medium">View request</Link>
        </section>
      </div>
    </div>
  );
}

function Withdrawals({ employee, view, payouts, onInspect }: { employee: Employee; view: WorkplaceView; payouts: Payout[]; onInspect: (payout: Payout) => void }) {
  const toast = useToast();
  return (
    <section className="rounded-2xl border border-border p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[19px] font-semibold">Withdrawal history</h2>
        <div className="flex items-center gap-3">
          <p className="text-[12px] text-secondary">{view.name} · November 2026</p>
          <button type="button" onClick={() => { downloadCsv(`${employee.id}-withdrawals.csv`, [["Reference", "Requested", "Amount", "Outcome"], ...payouts.map((item) => [item.id, item.requested, item.amount, item.outcome])]); toast({ title: "Export is being prepared in this preview.", body: "The spreadsheet was downloaded on this device." }); }} className="inline-flex h-9 items-center rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Export</button>
        </div>
      </div>
      <p className="mt-2 text-[13px] text-secondary">All attempts are shown. Paid means the funds reached the employee.</p>
      {payouts.length === 0 ? <div className="mt-4"><EmptyState title="No withdrawals" body="No payouts were recorded for this workplace in the preview." /></div> : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead><tr className="bg-subtle text-[12px] text-secondary">{["Reference", "Requested", "Amount", "Outcome", ""].map((column) => <th key={column || "open"} className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
            <tbody>
              {payouts.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-3 py-4 font-medium">{item.href ? <Link href={item.href} className="text-active">{item.id}</Link> : item.id}</td>
                  <td className="px-3 py-4">{item.requested}</td>
                  <td className="px-3 py-4 font-medium">{item.amount}</td>
                  <td className="px-3 py-4"><Badge tone={item.outcome === "Paid" ? "ok" : item.outcome === "Failed" ? "danger" : "warning"}>{item.outcome}</Badge></td>
                  <td className="px-3 py-4 text-right">{item.href ? <Link href={item.href} className="inline-flex h-8 items-center rounded-full border border-border px-3">Inspect</Link> : <button type="button" onClick={() => onInspect(item)} className="inline-flex h-8 items-center rounded-full border border-border px-3">Inspect</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Metric({ label, amount, hint }: { label: string; amount: string; hint: string }) {
  return <div className="rounded-xl bg-subtle p-4"><p className="text-[13px] text-secondary">{label}</p><p className="mt-1 text-[28px] font-semibold leading-none">{amount}</p><p className="mt-1 text-[11px] text-secondary">{hint}</p></div>;
}

function ActivityHistory({ items }: { items: Activity[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border p-5 leading-[1.4]">
      <h2 className="text-[20px] font-semibold">Activity history</h2>
      <p className="text-[13px]">Account and access changes include the actor, scope and time.</p>
      {items.map((item) => (
        <div key={item.when + item.title} className="flex flex-col gap-1 border-b border-border py-4 sm:flex-row sm:items-center sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium">{item.title}</p>
            <p className="mt-1 text-[13px]">{item.detail}</p>
          </div>
          <p className="text-[13px]">{item.when}</p>
        </div>
      ))}
      <p className="text-[13px]">Access decisions remain in this history after restrictions are lifted.</p>
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-4 border-b border-border py-3 text-[13px]"><span className="w-[174px] shrink-0 text-secondary">{label}</span><span className="text-right text-[14px] font-medium">{value}</span></div>;
}

function FilterMenu({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div ref={ref} className="relative w-full sm:w-[210px]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
        <span className="truncate">{value}</span>
        <Mark src="/icons/imgIconsPackDown.svg" size={12} />
      </button>
      {open ? <div className="absolute right-0 z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-border bg-white p-1 shadow-lg">{options.map((option) => <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>)}</div> : null}
    </div>
  );
}

function WorkplaceMenu({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="inline-flex h-11 min-w-[220px] items-center justify-between gap-3 rounded-lg border border-border px-3 text-[13px] font-medium">
        {value}
        <Mark src="/icons/imgIconsPackDown.svg" size={12} />
      </button>
      {open ? <div className="absolute right-0 z-30 mt-1 w-full rounded-xl border border-border bg-white p-1 shadow-lg">{options.map((option) => <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>)}</div> : null}
    </div>
  );
}

function AccessDialog({ title, who, points, requireReason, reason, setReason, confirm, danger, onClose, onConfirm }: { title: string; who: string; points: string[]; requireReason: boolean; reason: string; setReason: (value: string) => void; confirm: string; danger: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="employee-dialog-title" className="w-full max-w-[560px] rounded-[18px] bg-white p-5 shadow-xl" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="employee-dialog-title" className="text-[20px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px]">Close</button>
        </div>
        <p className="mt-2 text-[13px] text-secondary">{who}</p>
        <ul className={`mt-3 list-disc space-y-1 rounded-xl p-3 pl-8 text-[13px] ${danger ? "bg-warning-bg text-warning" : "bg-subtle text-secondary"}`}>{points.map((point) => <li key={point}>{point}</li>)}</ul>
        {requireReason ? (
          <div className="mt-3">
            <Field label="Reason *"><input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Investigating a reported account issue" /></Field>
            <p className="mt-1 text-[12px] text-secondary">Recorded with your name and time in this preview. The live account is not changed.</p>
          </div>
        ) : null}
        <div className="mt-4 flex justify-end gap-2">
          <Button kind="quiet" onClick={onClose}>Cancel</Button>
          <Button kind={danger ? "primary" : "secondary"} disabled={requireReason && !reason.trim()} onClick={onConfirm}>{confirm}</Button>
        </div>
      </div>
    </div>
  );
}

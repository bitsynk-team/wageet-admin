"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { downloadCsv, isEmail, naira, nairaCompact, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { Organisation, OrgStatus } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass } from "@/components/ui";

const STATUS_LABEL: Record<OrgStatus, string> = { live: "Live", onboarding: "Onboarding", suspended: "Suspended", archived: "Archived" };

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
}

function daysUntil(date?: string) {
  if (!date) return 0;
  const removal = Date.parse(date);
  const snapshot = Date.parse("28 Nov 2026");
  if (Number.isNaN(removal)) return 0;
  return Math.max(0, Math.round((removal - snapshot) / 86_400_000));
}

export function OrganisationsPage() {
  const store = useAdmin();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [source, setSource] = useState("All earnings sources");
  const [page, setPage] = useState(1);
  const [invite, setInvite] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const exportRef = useRef<HTMLDivElement>(null);
  const visible = store.organisations.filter((org) => org.status !== "archived");
  const counts = {
    all: visible.length,
    attention: visible.filter((org) => org.attentionTone !== "ok" && org.status === "live").length,
    onboarding: visible.filter((org) => org.status === "onboarding").length,
    suspended: visible.filter((org) => org.status === "suspended").length,
  };
  const filtered = visible.filter((org) => {
    const tabOk = tab === "all" || (tab === "attention" && org.attentionTone !== "ok" && org.status === "live") || (tab === "onboarding" && org.status === "onboarding") || (tab === "suspended" && org.status === "suspended");
    const statusOk = status === "All statuses" || org.status === status.toLowerCase();
    const sourceOk = source === "All earnings sources" || org.source === source;
    const queryOk = `${org.name} ${org.id}`.toLowerCase().includes(query.toLowerCase().trim());
    return tabOk && statusOk && sourceOk && queryOk;
  });
  const paged = paginate(filtered, page, 6);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2400);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function exportCsv() {
    downloadCsv("organisations.csv", [["Organisation", "ID", "Status", "Employees", "Available balance", "Earnings source", "Attention"], ...filtered.map((org) => [org.name, org.id, STATUS_LABEL[org.status], org.employees, org.balance, org.source, org.attention])]);
    setExportOpen(false);
    setNotice("Export requested");
  }

  return (
    <div className="relative space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">All organisations</h1>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Find employers, monitor setup and resolve account issues.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div ref={exportRef} className="relative">
            <button type="button" onClick={() => setExportOpen((open) => !open)} className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Export <Mark src="/icons/imgIconsPackDown.svg" /></button>
            {exportOpen ? (
              <div className="absolute right-0 z-30 mt-1 w-[280px] rounded-2xl border border-border bg-white p-2 shadow-lg">
                <p className="px-2 pt-1 text-[13px] font-semibold">Export organisations</p>
                <p className="px-2 pb-2 text-[12px] text-secondary">Current filters and search</p>
                <button type="button" onClick={() => { setExportOpen(false); setNotice("Export requested"); window.setTimeout(() => window.print(), 200); }} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-error-bg text-[10px] font-semibold text-error">PDF</span><span><span className="block text-[13px] font-medium">PDF document</span><span className="block text-[12px] text-secondary">Share or print this directory</span></span></button>
                <button type="button" onClick={exportCsv} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-success-bg text-[10px] font-semibold text-success">CSV</span><span><span className="block text-[13px] font-medium">Spreadsheet CSV</span><span className="block text-[12px] text-secondary">Open the data in a spreadsheet</span></span></button>
              </div>
            ) : null}
          </div>
          {can(store.session!.role, "org.invite") ? <button type="button" onClick={() => setInvite(true)} className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-[13px] font-medium text-white">Add organisation</button> : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {([["all", "All organisations", counts.all], ["attention", "Needs attention", counts.attention], ["onboarding", "Onboarding", counts.onboarding], ["suspended", "Suspended", counts.suspended]] as const).map(([id, label, count]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[13px] ${tab === id ? "bg-selected font-medium" : "text-secondary"}`}>{label}<span className="text-[12px] text-secondary">{count}</span></button>
        ))}
      </div>

      <section className="overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search organisation name or ID" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <FilterMenu value={status} options={["All statuses", "Live", "Onboarding", "Suspended"]} onChange={(value) => { setStatus(value); setPage(1); }} />
          <FilterMenu value={source} options={["All earnings sources", "Payroll sync", "Salary accrual", "Manual upload"]} onChange={(value) => { setSource(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? (
          <EmptyState title={visible.length === 0 ? "No organisations" : "No organisations found"} body={visible.length === 0 ? "Add an organisation to start onboarding." : "Try a different name, status or earnings source."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Organisation", "Status", "Employees", "Available balance", "Earnings source", "Attention", ""].map((column) => <th key={column || "action"} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map((org) => (
                  <tr key={org.id} className="border-t border-divider text-[13px]">
                    <td className="px-3 py-3">
                      <Link href={`/organisations/${org.id}`} className="flex items-center gap-3">
                        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle text-[11px] font-medium">{org.initials}</span>
                        <span><span className="block font-medium">{org.name}</span><span className="text-[12px] text-muted">{org.id}</span></span>
                      </Link>
                    </td>
                    <td className="px-3 py-3"><Badge tone={org.status === "live" ? "ok" : org.status === "suspended" ? "danger" : "warning"}>{STATUS_LABEL[org.status]}</Badge></td>
                    <td className="px-3 py-3">{org.status === "onboarding" ? "—" : org.employees.toLocaleString()}</td>
                    <td className="px-3 py-3">{org.status === "onboarding" ? "—" : naira(org.balance)}</td>
                    <td className="px-3 py-3">{org.status === "onboarding" ? "Not configured" : org.source}</td>
                    <td className="px-3 py-3"><Badge tone={org.status === "suspended" ? "danger" : org.attentionTone}>{org.status === "suspended" ? "Access blocked" : org.status === "onboarding" ? "Setup pending" : org.attention}</Badge></td>
                    <td className="px-3 py-3 text-right"><Link href={`/organisations/${org.id}`} aria-label={`Open ${org.name}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-divider px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-secondary">Archived organisations are excluded from this view.</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={paged.page <= 1} onClick={() => setPage(paged.page - 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Previous</button>
            <span className="text-[13px] text-secondary">Page {paged.page}</span>
            <button type="button" disabled={paged.page >= paged.pages} onClick={() => setPage(paged.page + 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
      {notice ? <p className="pointer-events-none absolute left-1/2 top-24 z-20 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-white px-3 py-2 text-[13px] shadow-lg"><Mark src="/icons/imgIcon5.svg" />Your organisation export is being prepared.</p> : null}
      {invite ? <InviteModal onClose={() => setInvite(false)} /> : null}
    </div>
  );
}

function FilterMenu({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function close(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div ref={ref} className="relative w-full sm:w-[174px]">
      <button type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border px-3 text-[13px] text-secondary">
        <span className="truncate">{value}</span>
        <Mark src="/icons/imgIconsPackDown.svg" />
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-full rounded-xl border border-border bg-white p-1 shadow-lg">
          {options.map((option) => (
            <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { inviteOrganisation } = useAdmin();
  const [form, setForm] = useState({ name: "", owner: "", ownerEmail: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState("");
  const submit = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter the organisation name.";
    if (!form.owner.trim()) next.owner = "Enter the owner’s full name.";
    if (!isEmail(form.ownerEmail)) next.ownerEmail = "Enter a valid work email.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const result = inviteOrganisation({ ...form, email: form.ownerEmail, source: "Payroll sync" });
    if (result.ok) setDone(result.message);
  };
  return (
    <Dialog title="Invite organisation" onClose={onClose}>
      <p className="text-[13px] text-secondary">Invite the owner to finish setting up their organisation.</p>
      {done ? <p className="mt-4 rounded-xl bg-success-bg px-3 py-3 text-[13px] text-success">{done}</p> : (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-[13px] font-medium">Organisation</p>
            <Field label="Organisation name *" error={errors.name}><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Lighthouse Health Ltd" /></Field>
          </div>
          <div>
            <p className="text-[13px] font-medium">Workspace owner</p>
            <div className="mt-2 space-y-3">
              <Field label="Owner’s full name *" error={errors.owner}><input className={inputClass} value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} placeholder="Adanna Okafor" /></Field>
              <Field label="Owner’s work email *" error={errors.ownerEmail}><input className={inputClass} value={form.ownerEmail} onChange={(event) => setForm({ ...form, ownerEmail: event.target.value })} placeholder="adanna@lighthousehealth.example" /></Field>
            </div>
          </div>
          <p className="rounded-xl bg-subtle px-3 py-3 text-[13px] text-secondary">The owner completes payroll, employee and funding setup.</p>
          <div className="flex justify-end gap-2">
            <Button kind="quiet" onClick={onClose}>Cancel</Button>
            <Button kind="primary" onClick={submit}>Send invitation</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function ArchivePage() {
  const { organisations, restoreOrganisation, session } = useAdmin();
  const [target, setTarget] = useState<Organisation | null>(null);
  const [notice, setNotice] = useState("");
  const archived = organisations.filter((org) => org.status === "archived");
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[32px] font-semibold leading-9">Archive</h1>
        <p className="mt-1 text-[15px] leading-[19px] text-secondary">Recently deleted organisations. Restore them before their 30-day recovery period ends.</p>
      </div>
      <div className="rounded-2xl bg-warning-bg px-4 py-3 text-[13px] text-warning">
        <p className="font-medium">30 days to restore</p>
        <p className="mt-1">Restoring cancels deletion and returns the organisation to its previous access status.</p>
        <p className="mt-1">Financial and audit history follows Wageet’s retention policy. Employees keep their Wageet accounts and other workspaces.</p>
      </div>
      <section className="overflow-hidden rounded-[18px] border border-border">
        {archived.length === 0 ? <EmptyState title="Archive is empty" body="Deleted organisations appear here until their removal date." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead>
                <tr className="bg-subtle text-[11px] text-secondary">
                  {["Organisation", "Deleted on", "Removal date", "Previous access", "Time left", "Action"].map((column) => <th key={column} className="px-3 py-2 font-medium">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {archived.map((org) => {
                  const left = daysUntil(org.removalDate);
                  return (
                    <tr key={org.id} className="border-t border-divider">
                      <td className="px-3 py-3"><span className="block font-medium">{org.name}</span><span className="text-[12px] text-muted">{org.id}</span></td>
                      <td className="px-3 py-3">{org.deletedOn}<span className="block text-[12px] text-secondary">By platform admin</span></td>
                      <td className="px-3 py-3">{org.removalDate}<span className="block text-[12px] text-secondary">11:00 WAT</span></td>
                      <td className="px-3 py-3">{org.previousAccess}</td>
                      <td className="px-3 py-3"><Badge tone={left <= 7 ? "danger" : "warning"}>{left} days left</Badge></td>
                      <td className="px-3 py-3 text-right">{can(session!.role, "org.restore") ? <button type="button" onClick={() => setTarget(org)} className="inline-flex h-8 items-center rounded-full border border-border px-4 text-[13px]">Restore</button> : null}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {notice ? <p className="rounded-xl bg-success-bg px-3 py-2 text-[13px] text-success">{notice}</p> : null}
      {target ? (
        <Dialog title={`Restore ${target.name}`} onClose={() => setTarget(null)}>
          <p className="text-[13px] text-secondary">Restoring cancels deletion and returns the organisation to its previous access status in this preview.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setTarget(null)}>Cancel</Button>
            <Button kind="primary" onClick={() => { const result = restoreOrganisation(target.id); setNotice(result.message); setTarget(null); }}>Restore</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

export function OrganisationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = useAdmin();
  const org = store.organisations.find((item) => item.id === id);
  const [period, setPeriod] = useState("22–28 Nov 2026");
  const [menuOpen, setMenuOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const [suspend, setSuspend] = useState(false);
  const [remove, setRemove] = useState(false);
  const [reset, setReset] = useState(false);
  const [notice, setNotice] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const current = period === "22–28 Nov 2026";
  useEffect(() => {
    function close(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  if (!org) return <EmptyState title="Organisation not found" body="It may have been removed from this preview." action={<Link href="/organisations" className="text-[13px] font-medium text-active">Back to organisations</Link>} />;
  const role = store.session!.role;
  const paid = current ? org.attempts - org.processing - org.failed : 0;
  const queues = attentionRows(org);
  return (
    <div className="relative space-y-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-[32px] font-semibold leading-9">{org.name} <Badge tone={org.status === "live" ? "ok" : org.status === "suspended" ? "danger" : "warning"}>{STATUS_LABEL[org.status]}</Badge></h1>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">Organisation overview. Balances and operations for {org.name}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {can(role, "org.edit") ? <button type="button" onClick={() => setEdit(true)} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Edit organisation</button> : null}
          <div ref={menuRef} className="relative">
            <button type="button" onClick={() => setMenuOpen((open) => !open)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-[13px]">More actions <Mark src="/icons/imgIconsPackDown.svg" /></button>
            {menuOpen ? (
              <div className="absolute right-0 z-30 mt-1 w-[240px] rounded-2xl border border-border bg-white p-1 shadow-lg">
                {can(role, "org.reset") ? <button type="button" onClick={() => { setMenuOpen(false); setReset(true); }} className={`flex h-10 w-full items-center px-3 text-left text-[13px] ${org.status === "suspended" ? "text-error" : ""}`}>Send password reset link</button> : null}
                {can(role, "org.suspend") && org.status !== "suspended" ? <button type="button" onClick={() => { setMenuOpen(false); setSuspend(true); }} className="flex h-10 w-full items-center px-3 text-left text-[13px]">Suspend access</button> : null}
                {can(role, "org.restore") && org.status === "suspended" ? <button type="button" onClick={() => { setMenuOpen(false); const result = store.setOrganisationStatus(org.id, "live", "Restored"); setNotice(result.message); }} className="flex h-10 w-full items-center px-3 text-left text-[13px]">Restore access</button> : null}
                {can(role, "org.delete") ? <button type="button" onClick={() => { setMenuOpen(false); setRemove(true); }} className="flex h-10 w-full items-center border-t border-divider px-3 text-left text-[13px] text-error">Delete organisation</button> : null}
              </div>
            ) : null}
          </div>
          <FilterMenu value={period} options={["22–28 Nov 2026", "15–21 Nov 2026"]} onChange={setPeriod} />
          <button type="button" onClick={() => { downloadCsv(`${org.id}-overview.csv`, [["Metric", "Value"], ["Organisation", org.name], ["Balance", naira(org.balance)], ["Paid", current ? naira(org.paidThisWeek) : "₦0"]]); setNotice("Export requested"); }} className="inline-flex h-10 items-center rounded-full border border-border bg-inset px-4 text-[13px] font-medium">Export</button>
        </div>
      </div>

      <div className="grid gap-3 rounded-[18px] border border-border p-4 sm:grid-cols-3">
        {[["Earnings source", org.source], ["Next payday", org.nextPayday], ["Time zone", org.timezone]].map(([label, value]) => <div key={label}><p className="text-[12px] text-secondary">{label}</p><p className="text-[13px] font-medium">{value}</p></div>)}
      </div>

      <section className="grid gap-3 min-[1200px]:grid-cols-2">
        <article className="rounded-[18px] border border-border p-5">
          <p className="text-[14px] font-medium">Employer funding balance</p>
          <p className="mt-2 text-[40px] font-semibold leading-none">{naira(org.balance)}</p>
          <p className="mt-2 text-[13px] text-secondary">Funds currently available for this organisation.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[["Funding status", org.fundingStatus], ["Low balance", String(org.lowBalance)], ["Unmatched transfers", String(org.unmatched)]].map(([label, value]) => <div key={label} className="rounded-xl bg-subtle p-3"><p className="text-[11px] text-secondary">{label}</p><p className="mt-1 text-[16px] font-semibold">{value}</p></div>)}
          </div>
        </article>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-brand p-3 text-white"><p className="text-[13px] font-medium">Paid to employees</p><p className="mt-2 text-[31px] font-semibold leading-[35px]">{current ? nairaCompact(org.paidThisWeek) : "₦0"}</p><p className="mt-1 text-[11px] text-white/80">{paid} successful payouts · {current ? "This week" : "Previous week"}</p></div>
          <div className="relative rounded-xl bg-inset p-3"><span className="absolute right-3 top-3"><Mark src="/icons/imgIconsPackTransactions.svg" /></span><p className="text-[13px] font-medium">Withdrawal attempts</p><p className="mt-2 text-[31px] font-semibold leading-[35px]">{current ? org.attempts.toLocaleString() : "0"}</p><p className="mt-1 text-[11px] text-secondary">{current ? `${org.processing} processing · ${org.failed} failed · This week` : "0 processing · 0 failed · Previous week"}</p></div>
          <div className="relative rounded-xl bg-inset p-3 sm:col-span-2"><span className="absolute right-3 top-3"><Mark src="/icons/imgIcon1.svg" /></span><p className="text-[13px] font-medium">Linked employees</p><p className="mt-2 text-[31px] font-semibold leading-[35px]">{org.employees.toLocaleString()}</p><p className="mt-1 text-[11px] text-secondary">Wageet accounts linked to {org.name.split(" ")[0]}</p></div>
        </div>
      </section>

      <section className="grid gap-3 min-[1200px]:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <article className="rounded-[18px] border border-border p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold leading-[26px]">Needs attention</h2>
              <p className="mt-1 text-[13px] text-secondary">Current issues. Eligible withdrawals run automatically.</p>
            </div>
            {queues.length ? <Badge tone="warning">{queues.length} queues</Badge> : null}
          </div>
          <ul className="mt-2">
            {queues.map((item) => (
              <li key={item.title} className="flex flex-col gap-2 border-b border-divider py-3 sm:flex-row sm:items-center">
                <span className={`inline-flex size-8 items-center justify-center rounded-lg ${item.tone}`}><Mark src={item.icon} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{item.title}</span><span className="block text-[12px] text-secondary">{item.detail}</span></span>
                <span className="text-[12px] text-secondary sm:w-20">{item.age}</span>
                <Link href={item.href} className="inline-flex h-8 items-center justify-center rounded-full border border-border px-4 text-[13px]">Inspect</Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-xl bg-subtle p-3 text-[13px]">
            <p className="font-medium">Other checks are clear</p>
            <p className="mt-1 text-[12px] text-secondary">{org.attention.includes("Bank") || org.attention.includes("Low") ? "Review the issue above. Other organisation checks are unchanged." : "Earnings records are up to date. There are no bank-detail or low-balance alerts for this organisation."}</p>
          </div>
        </article>
        <div className="grid content-start gap-3">
          <article className="rounded-[18px] bg-subtle p-4">
            <div className="flex items-start justify-between"><p className="inline-flex items-center gap-2 text-[13px] font-medium"><Mark src="/icons/imgIconsPackPolicies.svg" />Employer allowance</p><p className="text-[20px] font-semibold">{org.allowance}%</p></div>
            <p className="mt-2 text-[13px] text-secondary">Within Wageet’s {store.settings.accessCap}% platform cap.</p>
            <p className="mt-1 text-[12px] text-secondary">Employees may choose a lower personal limit.</p>
          </article>
          <article className="rounded-[18px] border border-border p-4">
            <h2 className="text-[16px] font-semibold">Organisation info</h2>
            <dl className="mt-2 text-[13px]">
              {[["Organisation ID", org.id], ["Business email", org.email]].map(([label, value]) => <div key={label} className="flex justify-between gap-3 border-b border-divider py-2"><dt className="text-secondary">{label}</dt><dd>{value}</dd></div>)}
              <div className="flex justify-between gap-3 py-2"><dt className="text-secondary">Owner<span className="block text-[11px]">Read only</span></dt><dd>{org.owner}</dd></div>
            </dl>
          </article>
        </div>
      </section>

      <section className="grid gap-3 min-[1200px]:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <article className="rounded-[18px] border border-border p-4">
          <div className="flex items-center justify-between"><h2 className="text-[20px] font-semibold">Withdrawal outcomes</h2><p className="text-[12px] text-secondary">{current ? "22–28 Nov" : "15–21 Nov"}</p></div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13px]">
              <thead><tr className="text-[11px] text-secondary"><th className="py-2 font-medium">Outcome</th><th className="py-2 font-medium">Attempts</th><th className="py-2 font-medium">Payout result</th></tr></thead>
              <tbody>
                <tr className="border-t border-divider"><td className="py-3"><Badge tone="ok">Paid</Badge></td><td>{paid}</td><td>{current ? `${naira(org.paidThisWeek)} delivered` : "₦0 delivered"}</td></tr>
                <tr className="border-t border-divider"><td className="py-3"><Badge tone="warning">Processing</Badge></td><td>{current ? org.processing : 0}</td><td>Awaiting confirmation</td></tr>
                <tr className="border-t border-divider"><td className="py-3"><Badge tone="danger">Failed</Badge></td><td>{current ? org.failed : 0}</td><td>Not delivered</td></tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-secondary">Paid includes only money confirmed to have reached employees.</p>
        </article>
        <article className="rounded-[18px] border border-border p-4">
          <h2 className="text-[20px] font-semibold">Operations snapshot</h2>
          <ul className="mt-2">
            {[
              ["/icons/imgIconsPackEarnings.svg", "Earnings data", org.attention.includes("Sync") ? "Updates stopped" : "Up to date", org.attention.includes("Sync") ? "Earnings updates are paused for this organisation." : "This organisation’s earnings are up to date"],
              ["/icons/imgIconsPackEarnings.svg", "Payroll cut-offs", "Today", "Withdrawals close at 23:59 WAT"],
              ["/icons/imgIconsPackSupport.svg", "Support requests", org.id === "WG-ORG-001" ? "2 awaiting reply" : "No open reply", org.id === "WG-ORG-001" ? "4 open requests for Acme Foods Ltd" : "Open requests are listed in Support"],
            ].map(([icon, title, value, detail]) => (
              <li key={title} className="flex items-center gap-3 border-b border-divider py-3 last:border-0">
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle"><Mark src={icon} /></span>
                <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{title}</span><span className="block text-[12px] text-secondary">{detail}</span></span>
                <span className="text-[13px] font-medium">{value}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      <article className="rounded-[18px] border border-border p-4">
        <h2 className="text-[20px] font-semibold">Recent activity</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(org.id === "WG-ORG-001" ? [
            ["/icons/imgIconsPackFunding.svg", "bg-success-bg", "Funding received", "Acme Foods Ltd · ₦2m · 09:34"],
            ["/icons/imgIcon5.svg", "bg-info-bg", "Access policy updated", "Amina Yusuf · Acme Foods Ltd · 09:28"],
            ["/icons/imgIcon6.svg", "bg-success-bg", "Employee invitations sent", "Amina Yusuf · 4 recipients · 09:10"],
          ] : [["/icons/imgIcon6.svg", "bg-subtle", "Record reviewed", `${org.name} · 28 Nov 2026`]]).map(([icon, tone, title, detail]) => (
            <div key={title} className="flex items-center gap-3 border-b border-divider py-3 md:border-0">
              <span className={`inline-flex size-7 items-center justify-center rounded-lg ${tone}`}><Mark src={icon} /></span>
              <span><span className="block text-[13px] font-medium">{title}</span><span className="block text-[12px] text-secondary">{detail}</span></span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-secondary">Actor, organisation and time are recorded in the audit log.</p>
      </article>

      <footer className="flex h-8 items-center justify-between">
        <p className="text-[11px] font-medium text-secondary">Updated 28 Nov 2026, 10:42 WAT</p>
        <button type="button" onClick={() => setNotice("Overview is up to date.")} className="inline-flex h-8 items-center rounded-full border border-border px-4 text-[13px]">Refresh</button>
      </footer>
      {notice ? <p className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full border border-border bg-white px-3 py-2 text-[13px] shadow-lg">{notice === "Export requested" ? "Your organisation export is being prepared." : notice}</p> : null}

      {edit ? <EditDialog org={org} onClose={() => setEdit(false)} onSaved={setNotice} /> : null}
      {suspend ? <SuspendDialog org={org} onClose={() => setSuspend(false)} onDone={setNotice} /> : null}
      {reset ? <ResetDialog org={org} onClose={() => setReset(false)} onDone={setNotice} /> : null}
      {remove ? <DeleteDialog org={org} onClose={() => setRemove(false)} onDone={(message) => { setNotice(message); router.push("/organisations/archive"); }} /> : null}
    </div>
  );
}

function attentionRows(org: Organisation) {
  if (org.id === "WG-ORG-001") {
    return [
      { icon: "/icons/imgIconsPackTransactions.svg", tone: "bg-error-bg", title: "Payouts delayed", detail: "2 withdrawals · Acme Foods Ltd", age: "24 min", href: `/transactions/reconciliation?q=${encodeURIComponent(org.name)}` },
      { icon: "/icons/imgIcon2.svg", tone: "bg-warning-bg", title: "Funding not matched", detail: "1 transfer · ₦500,000", age: "16 min", href: `/funding/accounts?tab=unmatched&q=${encodeURIComponent(org.name)}` },
    ];
  }
  if (org.attentionTone === "ok" || org.attention === "No issues") return [];
  const href = org.attention.includes("Sync") ? "/earnings/sources?tab=attention" : org.attention.includes("Low") || org.attention.includes("balance") ? "/funding/balances?tab=low" : org.attention.includes("Bank") ? "/employees?attention=bank" : `/transactions/reconciliation?q=${encodeURIComponent(org.name)}`;
  return [{ icon: "/icons/imgIcon3.svg", tone: org.attentionTone === "danger" ? "bg-error-bg" : "bg-warning-bg", title: org.attention, detail: org.name, age: "Current", href }];
}

function EditDialog({ org, onClose, onSaved }: { org: Organisation; onClose: () => void; onSaved: (message: string) => void }) {
  const { updateOrganisation } = useAdmin();
  const [form, setForm] = useState({ name: org.name, email: org.email });
  const [error, setError] = useState("");
  return (
    <Dialog title="Edit organisation" onClose={onClose}>
      <p className="text-[13px] text-secondary">Update the organisation’s name and business contact details.</p>
      <div className="mt-3 space-y-3">
        <Field label="Organisation name"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
        <Field label="Business email" error={error}><input className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
        <div className="flex justify-end gap-2"><Button kind="quiet" onClick={onClose}>Cancel</Button><Button kind="primary" onClick={() => { if (!isEmail(form.email)) { setError("Enter a valid email address."); return; } const result = updateOrganisation(org.id, form); if (result.ok) { onSaved(result.message); onClose(); } }} >Save</Button></div>
      </div>
    </Dialog>
  );
}

function SuspendDialog({ org, onClose, onDone }: { org: Organisation; onClose: () => void; onDone: (message: string) => void }) {
  const { setOrganisationStatus } = useAdmin();
  const [reason, setReason] = useState("");
  return (
    <Dialog title="Suspend organisation" onClose={onClose}>
      <p className="text-[13px] text-secondary">Suspend new withdrawals for {org.name}.</p>
      <div className="mt-3 rounded-xl bg-warning-bg p-3 text-[13px] text-warning">
        <p className="font-medium">What changes</p>
        <ul className="mt-2 list-disc space-y-1 pl-4"><li>New withdrawal requests are blocked for this organisation.</li><li>Processing payouts continue. Balances and records are retained.</li><li>Other workspaces and Wageet sign-in remain unchanged.</li></ul>
      </div>
      <div className="mt-3"><Field label="Reason *"><input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Compliance review" /></Field></div>
      <div className="mt-4 flex justify-end gap-2"><Button kind="quiet" onClick={onClose}>Cancel</Button><Button kind="danger" disabled={!reason.trim()} onClick={() => { const result = setOrganisationStatus(org.id, "suspended", reason); onDone(result.message); onClose(); }}>Suspend</Button></div>
    </Dialog>
  );
}

function ResetDialog({ org, onClose, onDone }: { org: Organisation; onClose: () => void; onDone: (message: string) => void }) {
  const { resetEmployerPassword } = useAdmin();
  const [reason, setReason] = useState("");
  return (
    <Dialog title="Send password reset link" onClose={onClose}>
      <p className="text-[13px] text-secondary">{org.name} · employer portal admin</p>
      <div className="mt-3 rounded-xl bg-subtle p-3 text-[13px]">
        <p className="text-[12px] text-secondary">Send to</p>
        <p className="font-medium">{org.owner}</p>
        <p className="text-secondary">{org.email}</p>
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-4 text-[13px] text-secondary">
        <li>A single-use link is recorded for {org.email}. No email is sent from this preview.</li>
        <li>The link expires in 60 minutes.</li>
        <li>Their current sessions stay signed in until they set a new password.</li>
      </ul>
      <div className="mt-3"><Field label="Reason *"><input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Admin locked out after a phone change" /></Field></div>
      <div className="mt-4 flex justify-end gap-2"><Button kind="quiet" onClick={onClose}>Cancel</Button><Button kind="primary" disabled={!reason.trim()} onClick={() => { const result = resetEmployerPassword(org.id); onDone(result.message); onClose(); }}>Send reset link</Button></div>
    </Dialog>
  );
}

function DeleteDialog({ org, onClose, onDone }: { org: Organisation; onClose: () => void; onDone: (message: string) => void }) {
  const { deleteOrganisation } = useAdmin();
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");
  const ready = reason.trim().length > 0 && confirm === org.name;
  return (
    <Dialog title="Delete organisation" onClose={onClose} wide>
      <p className="text-[13px] text-secondary">Move {org.name} to Archive for a 30-day recovery period.</p>
      <div className="mt-3 rounded-xl bg-warning-bg p-3 text-[13px] text-warning">
        <p className="font-medium">What changes</p>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>New withdrawals and invitations stop for this organisation.</li>
          <li>Restore it from Archive until the removal date.</li>
          <li>Employee accounts and their other workspaces stay unchanged.</li>
        </ul>
      </div>
      <div className="mt-3 rounded-xl bg-subtle p-3 text-[13px]">
        <p className="font-medium">Outstanding funds and payouts are protected</p>
        <p className="mt-1 text-secondary">{nairaCompact(org.balance)} remaining balance · {org.processing} processing payouts · {org.unmatched ? "₦500,000 unmatched transfer. " : ""}Final removal waits until these checks are clear.</p>
        <p className="mt-1 text-secondary">Financial and audit history follow Wageet’s retention policy.</p>
      </div>
      <div className="mt-3 space-y-3">
        <Field label="Reason for deletion *"><input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Organisation closure" /></Field>
        <p className="text-[12px] text-secondary">The reason and administrator are recorded in the audit log.</p>
        <Field label="Type the organisation name to confirm *"><input className={inputClass} value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder={`Enter ${org.name}`} /></Field>
        <p className="text-[12px] text-secondary">Match the organisation name exactly.</p>
      </div>
      <div className="mt-4 flex justify-end gap-2"><Button kind="quiet" onClick={onClose}>Cancel</Button><Button kind="danger" disabled={!ready} onClick={() => { const result = deleteOrganisation(org.id); if (result.ok) onDone(result.message); }}>Move to Archive</Button></div>
    </Dialog>
  );
}

function Dialog({ title, onClose, wide = false, children }: { title: string; onClose: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${title}-title`} className={`max-h-[90vh] w-full overflow-auto rounded-[18px] bg-white p-5 shadow-lg ${wide ? "max-w-[560px]" : "max-w-[480px]"}`} onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${title}-title`} className="text-[20px] font-semibold leading-7">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] font-medium">Close</button>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export function useOrgName() {
  const store = useAdmin();
  return useMemo(() => (orgId: string) => store.organisations.find((org) => org.id === orgId)?.name ?? orgId, [store.organisations]);
}

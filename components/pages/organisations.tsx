"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { downloadCsv, isEmail, naira, nairaCompact, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { EarningsMethod, Organisation } from "@/lib/types";
import { Badge, Button, DataTable, EmptyState, ErrorState, Field, inputClass, Menu, Modal, PageIntro, Pagination, Panel, PreviewNote, SearchField, SelectFilter, SkeletonRows, Tabs, useLoadState, useToast } from "@/components/ui";

export function OrganisationsPage() {
  const store = useAdmin();
  const toast = useToast();
  const load = useLoadState();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [source, setSource] = useState("All earnings sources");
  const [page, setPage] = useState(1);
  const [invite, setInvite] = useState(false);
  const visible = store.organisations.filter((org) => org.status !== "archived");
  const filtered = visible.filter((org) => {
    const tabOk = tab === "all" || (tab === "attention" && org.attentionTone !== "ok" && org.status === "live") || (tab === "onboarding" && org.status === "onboarding") || (tab === "suspended" && org.status === "suspended");
    const statusOk = status === "All statuses" || org.status === status.toLowerCase();
    const sourceOk = source === "All earnings sources" || org.source === source;
    const queryOk = `${org.name} ${org.id}`.toLowerCase().includes(query.toLowerCase().trim());
    return tabOk && statusOk && sourceOk && queryOk;
  });
  const paged = paginate(filtered, page, 6);
  const exportRows = () => {
    downloadCsv("organisations.csv", [["Organisation", "ID", "Status", "Employees", "Balance", "Source", "Attention"], ...paged.slice.map((org) => [org.name, org.id, org.status, org.employees, org.balance, org.source, org.attention])]);
    toast({ title: "Export ready", body: "Downloaded the organisations on this page from the local preview." });
  };
  return (
    <div className="space-y-4">
      <PageIntro title="All organisations" intro="Find employers, monitor setup and resolve account issues." actions={<><Button kind="secondary" onClick={exportRows}>Export</Button>{can(store.session!.role, "org.invite") ? <Button kind="primary" onClick={() => setInvite(true)}>Add organisation</Button> : null}</>} />
      <Tabs value={tab} onChange={(id) => { setTab(id); setPage(1); }} tabs={[{ id: "all", label: "All organisations", count: visible.length }, { id: "attention", label: "Needs attention", count: visible.filter((org) => org.attentionTone !== "ok" && org.status === "live").length }, { id: "onboarding", label: "Onboarding", count: visible.filter((org) => org.status === "onboarding").length }, { id: "suspended", label: "Suspended", count: visible.filter((org) => org.status === "suspended").length }]} />
      <Panel className="p-0">
        <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
          <SearchField value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search organisation name or ID" />
          <SelectFilter label="Status" value={status} options={["All statuses", "Live", "Onboarding", "Suspended"]} onChange={(value) => { setStatus(value); setPage(1); }} />
          <SelectFilter label="Earnings source" value={source} options={["All earnings sources", "Payroll sync", "Salary accrual", "Manual upload"]} onChange={(value) => { setSource(value); setPage(1); }} />
        </div>
        {load.phase === "loading" ? <SkeletonRows /> : load.phase === "error" ? <ErrorState onRetry={load.retry} /> : paged.total === 0 ? <EmptyState title={visible.length === 0 ? "No organisations" : "No results"} body={visible.length === 0 ? "Add an organisation to start onboarding." : "Try a different name, status or earnings source."} /> : (
          <DataTable columns={["Organisation", "Status", "Employees", "Available balance", "Earnings source", "Attention", ""]}>
            {paged.slice.map((org) => (
              <tr key={org.id} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3"><Link href={`/organisations/${org.id}`} className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-subtle text-[12px] font-medium">{org.initials}</span><span><span className="block font-medium">{org.name}</span><span className="text-[12px] text-muted">{org.id}</span></span></Link></td>
                <td className="px-3 py-3"><Badge tone={org.status === "live" ? "ok" : org.status === "suspended" ? "danger" : "neutral"}>{org.status === "live" ? "Live" : org.status === "onboarding" ? "Onboarding" : "Suspended"}</Badge></td>
                <td className="px-3 py-3">{org.employees.toLocaleString()}</td>
                <td className="px-3 py-3">{naira(org.balance)}</td>
                <td className="px-3 py-3">{org.source}</td>
                <td className="px-3 py-3"><Badge tone={org.attentionTone}>{org.attention}</Badge></td>
                <td className="px-3 py-3 text-right"><Link href={`/organisations/${org.id}`} aria-label={`Open ${org.name}`} className="inline-flex size-8 items-center justify-center rounded-lg bg-subtle">›</Link></td>
              </tr>
            ))}
          </DataTable>
        )}
        <p className="px-3 pt-3 text-[12px] text-muted">Archived organisations are excluded from this view.</p>
        <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
      </Panel>
      {invite ? <InviteModal onClose={() => setInvite(false)} /> : null}
    </div>
  );
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { inviteOrganisation } = useAdmin();
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", owner: "", ownerEmail: "", source: "Payroll sync" as EarningsMethod });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter the organisation name.";
    if (!isEmail(form.email)) next.email = "Enter a valid business email.";
    if (!form.owner.trim()) next.owner = "Enter the owner’s name.";
    if (!isEmail(form.ownerEmail)) next.ownerEmail = "Enter a valid owner email.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const result = inviteOrganisation(form);
    toast({ title: result.ok ? "Invitation recorded" : "Could not invite", body: result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) onClose();
  };
  return (
    <Modal title="Invite organisation" description="Create an onboarding record. No invitation email is sent from this preview." onClose={onClose}>
      <div className="space-y-3">
        <Field label="Organisation name" error={errors.name}><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
        <Field label="Business email" error={errors.email}><input className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
        <Field label="Owner name" error={errors.owner}><input className={inputClass} value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} /></Field>
        <Field label="Owner email" error={errors.ownerEmail}><input className={inputClass} value={form.ownerEmail} onChange={(event) => setForm({ ...form, ownerEmail: event.target.value })} /></Field>
        <Field label="Earnings source"><select className={inputClass} value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value as EarningsMethod })}><option>Payroll sync</option><option>Salary accrual</option><option>Manual upload</option></select></Field>
        <div className="flex justify-end gap-2"><Button kind="quiet" onClick={onClose}>Cancel</Button><Button kind="primary" onClick={submit}>Send invitation</Button></div>
        <PreviewNote />
      </div>
    </Modal>
  );
}

export function ArchivePage() {
  const { organisations, restoreOrganisation, session } = useAdmin();
  const toast = useToast();
  const [target, setTarget] = useState<Organisation | null>(null);
  const archived = organisations.filter((org) => org.status === "archived");
  return (
    <div className="space-y-4">
      <PageIntro title="Archive" intro="Organisations removed from the live directory. Restore them before the removal date." />
      <Panel className="bg-subtle"><p className="font-medium">Recovery window</p><p className="mt-1 text-[13px] text-secondary">Archived organisations stay here until the removal date. Restoring returns them to the live directory in this preview only.</p></Panel>
      <Panel className="p-0">
        {archived.length === 0 ? <EmptyState title="Archive is empty" body="Deleted organisations will appear here until their removal date." /> : (
          <DataTable columns={["Organisation", "Deleted on", "Removal date", "Previous access", ""]}>
            {archived.map((org) => (
              <tr key={org.id} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3 font-medium">{org.name}<span className="block text-[12px] font-normal text-muted">{org.id}</span></td>
                <td className="px-3 py-3">{org.deletedOn}</td>
                <td className="px-3 py-3">{org.removalDate}</td>
                <td className="px-3 py-3">{org.previousAccess}</td>
                <td className="px-3 py-3 text-right">{can(session!.role, "org.restore") ? <Button kind="quiet" onClick={() => setTarget(org)}>Restore</Button> : null}</td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
      {target ? (
        <Modal title={`Restore ${target.name}`} description="The organisation returns to the live directory in this preview." onClose={() => setTarget(null)}>
          <div className="flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setTarget(null)}>Cancel</Button>
            <Button kind="primary" onClick={() => { const result = restoreOrganisation(target.id); toast({ title: result.ok ? "Organisation restored" : "Could not restore", body: result.message, tone: result.ok ? "ok" : "error" }); setTarget(null); }}>Restore</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function OrganisationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const org = store.organisations.find((item) => item.id === id);
  const [edit, setEdit] = useState(false);
  const [suspend, setSuspend] = useState(false);
  const [remove, setRemove] = useState(false);
  const [reset, setReset] = useState(false);
  const [reason, setReason] = useState("");
  const [form, setForm] = useState({ name: org?.name ?? "", email: org?.email ?? "", owner: org?.owner ?? "" });
  const [emailError, setEmailError] = useState("");
  if (!org) return <EmptyState title="Organisation not found" body="It may have been removed from this preview." action={<Link href="/organisations" className="text-[13px] font-medium text-active">Back to organisations</Link>} />;
  const role = store.session!.role;
  const more = [
    ...(can(role, "org.suspend") && org.status !== "suspended" ? [{ label: "Suspend organisation", danger: true, onSelect: () => setSuspend(true) }] : []),
    ...(can(role, "org.restore") && org.status === "suspended" ? [{ label: "Restore organisation", onSelect: () => { const result = store.setOrganisationStatus(org.id, "live", "Restored"); toast({ title: "Organisation restored", body: result.message }); } }] : []),
    ...(can(role, "org.reset") ? [{ label: "Send password reset", onSelect: () => setReset(true) }] : []),
    ...(can(role, "org.delete") ? [{ label: "Delete organisation", danger: true, onSelect: () => setRemove(true) }] : []),
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-[32px] font-semibold leading-9">{org.name} <Badge tone={org.status === "live" ? "ok" : org.status === "suspended" ? "danger" : "neutral"}>{org.status === "live" ? "Live" : org.status}</Badge></h1>
          <p className="mt-2 text-[15px] text-secondary">Organisation overview. Balances and operations for {org.name}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(role, "org.edit") ? <Button kind="secondary" onClick={() => { setForm({ name: org.name, email: org.email, owner: org.owner }); setEdit(true); }}>Edit organisation</Button> : null}
          {more.length ? <Menu label="More actions" items={more} /> : null}
        </div>
      </div>
      <div className="grid gap-3 rounded-[18px] border border-border p-4 sm:grid-cols-3">
        <div><p className="text-[12px] text-secondary">Earnings source</p><p className="font-medium">{org.source}</p></div>
        <div><p className="text-[12px] text-secondary">Next payday</p><p className="font-medium">{org.nextPayday}</p></div>
        <div><p className="text-[12px] text-secondary">Time zone</p><p className="font-medium">{org.timezone}</p></div>
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <Panel>
          <p className="text-[14px] font-medium">Employer funding balance</p>
          <p className="mt-2 text-[40px] font-semibold leading-none">{naira(org.balance)}</p>
          <p className="mt-2 text-[13px] text-secondary">Funds currently available for this organisation.</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-[13px]">
            {[["Funding status", org.fundingStatus], ["Low balance", String(org.lowBalance)], ["Unmatched transfers", String(org.unmatched)]].map(([label, value]) => <div key={label} className="rounded-xl bg-subtle p-3"><p className="text-[11px] text-secondary">{label}</p><p className="mt-1 font-semibold">{value}</p></div>)}
          </div>
        </Panel>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/transactions" className="rounded-[18px] bg-brand p-4 text-white"><p>Paid to employees</p><p className="mt-2 text-[28px] font-semibold">{nairaCompact(org.paidThisWeek)}</p><p className="mt-1 text-[12px] text-white/80">{org.attempts - org.processing - org.failed} successful payouts · This week</p></Link>
          <div className="rounded-[18px] bg-subtle p-4"><p>Withdrawal attempts</p><p className="mt-2 text-[28px] font-semibold">{org.attempts}</p><p className="mt-1 text-[12px] text-secondary">{org.processing} processing · {org.failed} failed · This week</p></div>
          <div className="rounded-[18px] bg-subtle p-4 sm:col-span-2"><p>Linked employees</p><p className="mt-2 text-[28px] font-semibold">{org.employees.toLocaleString()}</p><p className="text-[12px] text-secondary">Wageet accounts linked to {org.name.split(" ")[0]}</p></div>
        </div>
      </div>
      <div className="grid gap-3 xl:grid-cols-[1.4fr_0.8fr]">
        <Panel>
          <h2 className="text-[20px] font-semibold">Needs attention</h2>
          <p className="text-[13px] text-secondary">Current issues. Eligible withdrawals run automatically.</p>
          {org.attentionTone === "ok" ? <p className="mt-4 rounded-xl bg-subtle p-3 text-[13px]">Other checks are clear. Earnings records are up to date.</p> : (
            <div className="mt-3 flex items-center justify-between gap-3">
              <span><span className="block font-medium">{org.attention}</span><span className="text-[12px] text-secondary">{org.name}</span></span>
              <Link href={org.attention.includes("Sync") ? "/earnings/sources" : org.attention.includes("balance") || org.attention.includes("Low") ? "/funding/balances" : "/transactions/reconciliation"} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">Inspect</Link>
            </div>
          )}
        </Panel>
        <div className="space-y-3">
          <Panel className="bg-subtle"><div className="flex justify-between"><p>Employer allowance</p><p className="text-[20px] font-semibold">{org.allowance}%</p></div><p className="mt-1 text-[12px] text-secondary">Within Wageet’s {store.settings.accessCap}% platform cap.</p></Panel>
          <Panel>
            <h2 className="font-semibold">Organisation info</h2>
            <dl className="mt-2 space-y-2 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-secondary">Organisation ID</dt><dd>{org.id}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-secondary">Business email</dt><dd>{org.email}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-secondary">Owner</dt><dd>{org.owner}</dd></div>
            </dl>
          </Panel>
        </div>
      </div>
      {edit ? (
        <Modal title="Edit organisation" description="Changes stay in this preview." onClose={() => setEdit(false)}>
          <div className="space-y-3">
            <Field label="Organisation name"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Business email" error={emailError}><input className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
            <Field label="Owner"><input className={inputClass} value={form.owner} onChange={(event) => setForm({ ...form, owner: event.target.value })} /></Field>
            <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setEdit(false)}>Cancel</Button><Button kind="primary" onClick={() => { if (!isEmail(form.email)) { setEmailError("Enter a valid email address."); return; } const result = store.updateOrganisation(org.id, form); toast({ title: result.ok ? "Organisation updated" : "Not saved", body: result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setEdit(false); }}>Save</Button></div>
          </div>
        </Modal>
      ) : null}
      {suspend ? (
        <Modal title="Suspend organisation" description="Employees will not be able to withdraw while the organisation is suspended in this preview." onClose={() => setSuspend(false)}>
          <Field label="Reason"><textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
          <div className="mt-3 flex justify-end gap-2"><Button kind="quiet" onClick={() => setSuspend(false)}>Cancel</Button><Button kind="danger" disabled={!reason.trim()} onClick={() => { const result = store.setOrganisationStatus(org.id, "suspended", reason); toast({ title: "Organisation suspended", body: result.message }); setSuspend(false); }}>Suspend</Button></div>
        </Modal>
      ) : null}
      {remove ? (
        <Modal title="Delete organisation" description="Organisations with a balance or linked employees cannot be deleted. Otherwise the record moves to the archive in this preview." onClose={() => setRemove(false)}>
          <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setRemove(false)}>Cancel</Button><Button kind="danger" onClick={() => { const result = store.deleteOrganisation(org.id); toast({ title: result.ok ? "Moved to archive" : "Deletion blocked", body: result.message, tone: result.ok ? "ok" : "error" }); setRemove(false); }}>Delete</Button></div>
        </Modal>
      ) : null}
      {reset ? (
        <Modal title="Send reset link" description="Records a password reset for the organisation owner. No email is sent." onClose={() => setReset(false)}>
          <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setReset(false)}>Cancel</Button><Button kind="primary" onClick={() => { const result = store.resetEmployerPassword(org.id); toast({ title: result.ok ? "Reset link recorded" : "Not sent", body: result.message, tone: result.ok ? "ok" : "error" }); setReset(false); }}>Send reset link</Button></div>
        </Modal>
      ) : null}
    </div>
  );
}

export function useOrgName() {
  const store = useAdmin();
  return useMemo(() => (id: string) => store.organisations.find((org) => org.id === id)?.name ?? id, [store.organisations]);
}

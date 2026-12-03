"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { downloadCsv, naira } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import { Badge, Button, DataTable, EmptyState, Field, inputClass, Menu, Modal, PageIntro, Panel, SearchField, SelectFilter, Tabs, useToast } from "@/components/ui";

export function EmployeesPage() {
  const { employees, organisations, session } = useAdmin();
  const toast = useToast();
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("attention") ? "attention" : "all");
  const [query, setQuery] = useState("");
  const [org, setOrg] = useState("All organisations");
  const [access, setAccess] = useState("All account access");
  const rows = employees.filter((employee) => {
    const organisation = organisations.find((item) => item.id === employee.orgId);
    const tabOk = tab === "all" || employee.attentionTone !== "ok" || employee.accountAccess === "Restricted" || employee.workplaceAccess === "Restricted";
    const queryOk = `${employee.name} ${employee.email} ${employee.id}`.toLowerCase().includes(query.toLowerCase().trim());
    const orgOk = org === "All organisations" || organisation?.name === org;
    const accessOk = access === "All account access" || employee.accountAccess === access || (access === "Restricted" && (employee.accountAccess === "Restricted" || employee.workplaceAccess === "Restricted"));
    return tabOk && queryOk && orgOk && accessOk;
  });
  return (
    <div className="space-y-4">
      <PageIntro title="Employees" intro="Find employees across organisations and resolve issues with their access." actions={<Button kind="secondary" onClick={() => { downloadCsv("employees.csv", [["Name", "ID", "Organisation", "Account", "Attention"], ...rows.map((employee) => [employee.name, employee.id, employee.orgId, employee.accountAccess, employee.attention])]); toast({ title: "Export ready", body: "Downloaded from the local preview." }); }}>Export</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "all", label: "All employees" }, { id: "attention", label: "Needs attention" }]} />
      <Panel className="p-0">
        <div className="flex flex-col gap-2 p-3 lg:flex-row">
          <SearchField value={query} onChange={setQuery} placeholder="Search name, email or ID" />
          <SelectFilter label="Organisation" value={org} options={["All organisations", ...organisations.filter((item) => item.status !== "archived").map((item) => item.name)]} onChange={setOrg} />
          <SelectFilter label="Account access" value={access} options={["All account access", "Active", "Restricted"]} onChange={setAccess} />
        </div>
        {rows.length === 0 ? <EmptyState title="No employees" body="No one matches these filters." /> : (
          <DataTable columns={["Employee", "Workplaces", "Account access", "Workplace access", "Needs attention", ""]}>
            {rows.map((employee) => {
              const organisation = organisations.find((item) => item.id === employee.orgId);
              return (
                <tr key={employee.id} className="border-b border-divider text-[13px]">
                  <td className="px-3 py-3"><Link href={`/employees/${employee.id}`} className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-subtle text-[12px] font-medium">{employee.initials}</span><span><span className="block font-medium">{employee.name}</span><span className="text-[12px] text-muted">{employee.id}</span></span></Link></td>
                  <td className="px-3 py-3">{organisation?.name}<span className="block text-[12px] text-muted">{employee.extraWorkplaces.length ? `+${employee.extraWorkplaces.length} workplace` : "1 workplace"}</span></td>
                  <td className="px-3 py-3"><Badge tone={employee.accountAccess === "Active" ? "ok" : "danger"}>{employee.accountAccess}</Badge></td>
                  <td className="px-3 py-3"><Badge tone={employee.workplaceAccess === "All active" ? "neutral" : "warning"}>{employee.workplaceAccess}</Badge></td>
                  <td className="px-3 py-3"><span className={employee.attentionTone === "danger" ? "text-error" : employee.attentionTone === "warning" ? "text-warning" : "text-secondary"}>{employee.attention}</span></td>
                  <td className="px-3 py-3 text-right"><Link href={`/employees/${employee.id}`} aria-label={`Open ${employee.name}`}>›</Link></td>
                </tr>
              );
            })}
          </DataTable>
        )}
        <p className="px-3 py-3 text-[12px] text-muted">Showing {rows.length} employees. Account access applies across Wageet. Workplace access applies to an individual employer.</p>
      </Panel>
      <p className="sr-only">{session?.role}</p>
    </div>
  );
}

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const employee = store.employees.find((item) => item.id === id);
  const [tab, setTab] = useState("employment");
  const [dialog, setDialog] = useState<"workplace" | "account" | "restore" | null>(null);
  const [reason, setReason] = useState("");
  const [payout, setPayout] = useState<string | null>(null);
  const withdrawals = useMemo(() => store.withdrawals.filter((item) => item.employeeId === id), [store.withdrawals, id]);
  if (!employee) return <EmptyState title="Employee not found" body="This account is not in the preview directory." />;
  const org = store.organisations.find((item) => item.id === employee.orgId);
  const role = store.session!.role;
  const run = (scope: "account" | "workplace", mode: "restrict" | "restore") => {
    if (mode === "restrict" && !reason.trim()) return;
    const result = store.setEmployeeAccess(employee.id, scope, mode, reason || "Restored by staff");
    toast({ title: result.ok ? (mode === "restrict" ? "Access restricted" : "Access restored") : "Not changed", body: result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) { setDialog(null); setReason(""); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-[32px] font-semibold">{employee.name} <Badge tone={employee.accountAccess === "Active" ? "ok" : "danger"}>{employee.accountAccess}</Badge></h1>
          <p className="mt-1 text-[13px] text-secondary">{employee.id} · {employee.email}</p>
        </div>
        {can(role, "employee.restrict") || can(role, "employee.restore") ? (
          <Menu label="Manage access" items={[
            ...(can(role, "employee.restrict") ? [{ label: "Restrict workplace", onSelect: () => setDialog("workplace") }, { label: "Restrict platform account", danger: true, onSelect: () => setDialog("account") }] : []),
            ...(can(role, "employee.restore") ? [{ label: "Restore access", onSelect: () => setDialog("restore") }] : []),
          ]} />
        ) : <p className="text-[12px] text-muted">Only super admins can restrict access.</p>}
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "employment", label: "Employment" }, { id: "withdrawals", label: "Withdrawals" }, { id: "activity", label: "Activity" }]} />
      {tab === "employment" ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel><h2 className="font-semibold">Workplace</h2><p className="mt-2 text-[14px] font-medium">{org?.name}</p><p className="text-[13px] text-secondary">{employee.employment}</p>{employee.extraWorkplaces.map((place) => <p key={place} className="text-[13px] text-secondary">Also linked to {place}</p>)}</Panel>
          <Panel><h2 className="font-semibold">Bank account</h2><p className="mt-2">{employee.bank}</p><p className="text-[13px] text-secondary">{employee.bankOwner}</p>{employee.attentionTone !== "ok" ? <p className="mt-2 text-[13px] text-warning">{employee.attention}</p> : null}</Panel>
          <Panel><h2 className="font-semibold">Access</h2><p className="mt-2 text-[13px]">{employee.eligible}</p><p className="mt-1 text-[12px] text-muted">Phone {employee.phone}</p></Panel>
          <Panel><h2 className="font-semibold">Support</h2><p className="mt-2 text-[13px] text-secondary">{store.tickets.filter((ticket) => ticket.requester === employee.name).length} open requests.</p><Link href="/support" className="mt-2 inline-flex text-[13px] font-medium text-active">Open support</Link></Panel>
        </div>
      ) : null}
      {tab === "withdrawals" ? (
        <Panel className="p-0">
          <div className="flex justify-end p-3"><Menu label="Export" items={[{ label: "Download CSV", onSelect: () => { downloadCsv(`${employee.id}-withdrawals.csv`, [["Reference", "Amount", "Status", "Requested"], ...withdrawals.map((item) => [item.id, item.amount, item.status, item.requested])]); toast({ title: "Export ready", body: "Local preview download." }); } }]} /></div>
          {withdrawals.length === 0 ? <EmptyState title="No withdrawals" body="This employee has no attempts in the preview." /> : (
            <DataTable columns={["Reference", "Requested", "Amount", "Status", ""]}>
              {withdrawals.map((item) => (
                <tr key={item.id} className="border-b border-divider text-[13px]">
                  <td className="px-3 py-3 font-medium">{item.id}</td>
                  <td className="px-3 py-3">{item.requested}</td>
                  <td className="px-3 py-3">{naira(item.amount)}</td>
                  <td className="px-3 py-3"><Badge tone={item.status === "Paid" ? "ok" : item.status === "Failed" ? "danger" : "warning"}>{item.status}</Badge></td>
                  <td className="px-3 py-3 text-right"><button type="button" className="text-[13px] font-medium text-active" onClick={() => setPayout(item.id)}>Details</button></td>
                </tr>
              ))}
            </DataTable>
          )}
        </Panel>
      ) : null}
      {tab === "activity" ? (
        <Panel>
          <h2 className="font-semibold">Recent activity</h2>
          <ul className="mt-3 space-y-3 text-[13px]">
            <li>Account reviewed · {employee.attention}</li>
            <li>Workplace {org?.name} · {employee.workplaceAccess}</li>
            <li>Bank record {employee.bank}</li>
          </ul>
        </Panel>
      ) : null}
      {dialog ? (
        <Modal title={dialog === "restore" ? "Restore access" : dialog === "account" ? "Restrict platform account" : "Restrict workplace access"} description={dialog === "restore" ? "Clears workplace and platform restrictions in this preview." : "A reason is required. This does not change the live Wageet account."} onClose={() => setDialog(null)}>
          {dialog !== "restore" ? <Field label="Reason" error={!reason.trim() ? "Enter a reason to continue." : undefined}><textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => setReason(event.target.value)} /></Field> : null}
          <div className="mt-3 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setDialog(null)}>Cancel</Button>
            <Button kind={dialog === "restore" ? "primary" : "danger"} onClick={() => run(dialog === "workplace" ? "workplace" : "account", dialog === "restore" ? "restore" : "restrict")}>{dialog === "restore" ? "Restore" : "Restrict"}</Button>
          </div>
        </Modal>
      ) : null}
      {payout ? (
        <Modal title={payout} description={withdrawals.find((item) => item.id === payout)?.result} onClose={() => setPayout(null)}>
          <p className="text-[13px] text-secondary">Requested {withdrawals.find((item) => item.id === payout)?.requested}. Amount {naira(withdrawals.find((item) => item.id === payout)?.amount ?? 0)}.</p>
          <div className="mt-3 flex justify-end"><Button kind="quiet" onClick={() => setPayout(null)}>Close</Button></div>
        </Modal>
      ) : null}
    </div>
  );
}

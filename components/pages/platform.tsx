"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { isEmail, naira } from "@/lib/format";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { Announcement, RoleId } from "@/lib/types";
import { Badge, Button, DataTable, EmptyState, Field, inputClass, Modal, PageIntro, Panel, SearchField, SelectFilter, Tabs, useToast } from "@/components/ui";

const MODULES = ["Dashboard", "Organisations", "Employees", "Earnings", "Funding", "Transactions", "Support", "Policies", "Integrations", "Communications", "Team", "Audit", "Settings"];

export function PoliciesPage() {
  const store = useAdmin();
  const toast = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [access, setAccess] = useState(40);
  const [perTx, setPerTx] = useState(20000);
  const rule = store.rules.find((item) => item.orgId === editing);
  return (
    <div className="space-y-4">
      <PageIntro title="Organisation rules" intro="Access percentage and withdrawal limits each employer has set, inside the platform cap." />
      <Panel className="p-0">
        <DataTable columns={["Organisation", "Access percentage", "Per transaction", "Per day", "Per payroll cycle", "Status", ""]}>
          {store.rules.map((item) => {
            const org = store.organisations.find((entry) => entry.id === item.orgId);
            return (
              <tr key={item.orgId} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3 font-medium">{org?.name}<span className="block text-[12px] font-normal text-muted">{item.orgId}</span></td>
                <td className="px-3 py-3">{item.access}%</td>
                <td className="px-3 py-3">{naira(item.perTransaction)}</td>
                <td className="px-3 py-3">{naira(item.perDay)}</td>
                <td className="px-3 py-3">{naira(item.perCycle)}</td>
                <td className="px-3 py-3"><Badge tone={item.status === "At cap" ? "warning" : "ok"}>{item.status}</Badge></td>
                <td className="px-3 py-3">{can(store.session!.role, "policy.edit") ? <button type="button" className="font-medium text-active" onClick={() => { setEditing(item.orgId); setAccess(item.access); setPerTx(item.perTransaction); }}>Edit</button> : null}</td>
              </tr>
            );
          })}
        </DataTable>
      </Panel>
      {editing && rule ? (
        <Modal title="Edit organisation limits" description={`Cap is ${store.settings.accessCap}%. Values above the cap are refused.`} onClose={() => setEditing(null)}>
          <div className="space-y-3">
            <Field label="Access percentage" error={access > store.settings.accessCap ? `Cannot exceed the ${store.settings.accessCap}% cap.` : undefined}><input className={inputClass} type="number" value={access} onChange={(event) => setAccess(Number(event.target.value))} /></Field>
            <Field label="Per transaction"><input className={inputClass} type="number" value={perTx} onChange={(event) => setPerTx(Number(event.target.value))} /></Field>
            <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setEditing(null)}>Cancel</Button><Button kind="primary" onClick={() => { if (access > store.settings.accessCap || access < 1) return; const result = store.updateRule(editing, { access, perTransaction: perTx }); toast({ title: result.ok ? "Limits saved in preview" : "Not saved", body: result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setEditing(null); }}>Save</Button></div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function PlatformRulesPage() {
  const store = useAdmin();
  const toast = useToast();
  const [cap, setCap] = useState(String(store.settings.accessCap));
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageIntro title="Platform rules" intro="Rules Wageet applies to every organisation." actions={can(store.session!.role, "rules.edit") ? <Button kind="primary" onClick={() => setOpen(true)}>Edit access cap</Button> : null} />
      <div className="grid gap-3 lg:grid-cols-3">
        <Panel><p className="text-[13px] text-secondary">Access cap</p><p className="text-[40px] font-semibold">{store.settings.accessCap}%</p><p className="text-[13px] text-secondary">The most any employer can set.</p></Panel>
        <Panel><p className="text-[13px] text-secondary">Applies to</p><p className="text-[28px] font-semibold">{store.organisations.filter((org) => org.status !== "archived").length} organisations</p></Panel>
        <Panel><p className="text-[13px] text-secondary">Scheduled changes</p><p className="font-medium">Not set up</p></Panel>
      </div>
      <Panel>
        <h2 className="font-semibold">Built-in withdrawal rules</h2>
        <ul className="mt-3 space-y-2 text-[13px] text-secondary">
          <li>Confirmed earnings — only employer-confirmed earnings can be withdrawn.</li>
          <li>Employee eligibility — active employment and a verified identity.</li>
          <li>Receiving account — a verified employer-provided bank account.</li>
          <li>Authorisation — the employee authorises each withdrawal.</li>
          <li>Payroll cut-off — withdrawals pause at {store.settings.cutoff}.</li>
          <li>Daily limits reset at midnight, Africa/Lagos.</li>
        </ul>
      </Panel>
      {open ? (
        <Modal title="Update access cap" description="Employers already above the new cap will show as needing review." onClose={() => setOpen(false)}>
          <Field label="Access cap (%)"><input className={inputClass} value={cap} onChange={(event) => setCap(event.target.value)} /></Field>
          <div className="mt-3 flex justify-end gap-2"><Button kind="quiet" onClick={() => setOpen(false)}>Cancel</Button><Button kind="primary" onClick={() => { const value = Number(cap); if (!value || value < 1 || value > 100) { toast({ title: "Enter a cap between 1 and 100", tone: "error" }); return; } const result = store.updateCap(value); toast({ title: result.ok ? "Cap saved in preview" : "Not saved", body: result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setOpen(false); }}>Save cap</Button></div>
        </Modal>
      ) : null}
    </div>
  );
}

export function IntegrationsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [method, setMethod] = useState("All methods");
  const [credential, setCredential] = useState("All credential states");
  const rows = store.integrations.filter((item) => (method === "All methods" || item.method === method) && (credential === "All credential states" || item.credential === credential));
  return (
    <div className="space-y-4">
      <PageIntro title="Integrations" intro="Payroll connections, credentials and webhook delivery." />
      <Panel className="p-0">
        <div className="flex flex-wrap gap-2 p-3">
          <SelectFilter label="Method" value={method} options={["All methods", "Payroll API", "Spreadsheet upload", "Secure file transfer"]} onChange={setMethod} />
          <SelectFilter label="Credential" value={credential} options={["All credential states", "Valid", "Expiring", "Needs rotation"]} onChange={setCredential} />
        </div>
        {rows.length === 0 ? <EmptyState title="No connections" body="No integrations match these filters." /> : (
          <DataTable columns={["Organisation", "Method", "Employee group", "Credential", "Webhook", "Last delivery", ""]}>
            {rows.map((item) => (
              <tr key={item.id} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3 font-medium">{store.organisations.find((org) => org.id === item.orgId)?.name}</td>
                <td className="px-3 py-3">{item.method}{item.paused ? " · Paused" : ""}</td>
                <td className="px-3 py-3">{item.group}</td>
                <td className="px-3 py-3"><Badge tone={item.credential === "Valid" ? "ok" : "warning"}>{item.credential}</Badge></td>
                <td className="px-3 py-3"><Badge tone={item.webhook === "Failing" ? "danger" : "neutral"}>{item.webhook}</Badge></td>
                <td className="px-3 py-3">{item.lastDelivery}</td>
                <td className="px-3 py-3">{can(store.session!.role, "integration.pause") ? <Button kind="quiet" className="h-9" onClick={() => { const result = store.toggleIntegration(item.id); toast({ title: result.ok ? "Connection updated in preview" : "Not updated", body: result.message, tone: result.ok ? "ok" : "error" }); }}>{item.paused ? "Resume" : "Pause"}</Button> : null}</td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
    </div>
  );
}

export function AnnouncementsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", audience: "All employers", channels: "Email", sends: "" });
  const [cancelId, setCancelId] = useState<string | null>(null);
  const save = (status: Announcement["status"]) => {
    if (!form.title.trim()) { toast({ title: "Add a title", tone: "error" }); return; }
    const result = store.saveAnnouncement({ id: `AN-${Date.now()}`, title: form.title, author: store.session?.name ?? "Staff", audience: form.audience, recipients: "Preview audience", channels: form.channels, sends: form.sends || "Not scheduled", status });
    toast({ title: result.ok ? (status === "Draft" ? "Draft saved" : "Scheduled in preview") : "Not saved", body: result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) setOpen(false);
  };
  return (
    <div className="space-y-4">
      <PageIntro title="Announcements" intro="Messages Wageet sends to employers and employees." actions={can(store.session!.role, "announcement.send") ? <Button kind="primary" onClick={() => setOpen(true)}>New announcement</Button> : null} />
      <Panel className="p-0">
        <DataTable columns={["Announcement", "Audience", "Channels", "Sends (WAT)", "Status", ""]}>
          {store.announcements.map((item) => (
            <tr key={item.id} className="border-b border-divider text-[13px]">
              <td className="px-3 py-3 font-medium">{item.title}<span className="block text-[12px] font-normal text-muted">By {item.author}</span></td>
              <td className="px-3 py-3">{item.audience}<span className="block text-[12px] text-muted">{item.recipients}</span></td>
              <td className="px-3 py-3">{item.channels}</td>
              <td className="px-3 py-3">{item.sends}</td>
              <td className="px-3 py-3"><Badge tone={item.status === "Scheduled" ? "info" : item.status === "Cancelled" ? "neutral" : "ok"}>{item.status}</Badge></td>
              <td className="px-3 py-3">{item.status === "Scheduled" && can(store.session!.role, "announcement.send") ? <button type="button" className="text-error" onClick={() => setCancelId(item.id)}>Cancel</button> : null}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
      {open ? (
        <Modal title="New announcement" description="Scheduling here does not message anyone." onClose={() => setOpen(false)}>
          <div className="space-y-3">
            <Field label="Title"><input className={inputClass} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Audience"><select className={inputClass} value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })}><option>All employers</option><option>All employees</option><option>All employers and employees</option></select></Field>
            <Field label="Channels"><select className={inputClass} value={form.channels} onChange={(event) => setForm({ ...form, channels: event.target.value })}><option>Email</option><option>In-app</option><option>In-app · Email</option></select></Field>
            <Field label="Send time"><input className={inputClass} placeholder="4 Dec 2026, 09:00" value={form.sends} onChange={(event) => setForm({ ...form, sends: event.target.value })} /></Field>
            <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => save("Draft")}>Save draft</Button><Button kind="primary" onClick={() => save("Scheduled")}>Schedule</Button></div>
          </div>
        </Modal>
      ) : null}
      {cancelId ? (
        <Modal title="Cancel sending" description="The announcement stays in the list as cancelled. Nobody is notified." onClose={() => setCancelId(null)}>
          <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setCancelId(null)}>Keep scheduled</Button><Button kind="danger" onClick={() => { const result = store.setAnnouncementStatus(cancelId, "Cancelled"); toast({ title: "Sending cancelled", body: result.message }); setCancelId(null); }}>Cancel sending</Button></div>
        </Modal>
      ) : null}
    </div>
  );
}

export function TemplatesPage() {
  const store = useAdmin();
  const [category, setCategory] = useState("All categories");
  const [channel, setChannel] = useState("All channels");
  const rows = store.templates.filter((item) => (category === "All categories" || item.category === category) && (channel === "All channels" || item.channels.includes(channel.replace("All channels", "")) || channel === "All channels"));
  return (
    <div className="space-y-4">
      <PageIntro title="Notification templates" intro="Messages Wageet sends when something happens for an employee or employer." />
      <Panel className="p-0">
        <div className="flex flex-wrap gap-2 p-3">
          <SelectFilter label="Category" value={category} options={["All categories", ...Array.from(new Set(store.templates.map((item) => item.category)))]} onChange={setCategory} />
          <SelectFilter label="Channel" value={channel} options={["All channels", "Push", "In-app", "Email"]} onChange={setChannel} />
        </div>
        {rows.length === 0 ? <EmptyState title="Nothing needs review" body="No templates match these filters." /> : (
          <DataTable columns={["Template", "Category", "Audience", "Channels", "Status", "Last edited"]}>
            {rows.map((item) => (
              <tr key={item.id} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3 font-medium"><Link href={`/communications/templates/${item.id}`}>{item.name}</Link><span className="block text-[12px] font-normal text-muted">{item.summary}</span></td>
                <td className="px-3 py-3">{item.category}</td>
                <td className="px-3 py-3">{item.audience}</td>
                <td className="px-3 py-3">{item.channels}</td>
                <td className="px-3 py-3"><Badge tone={item.status === "Active" ? "ok" : "warning"}>{item.status}</Badge></td>
                <td className="px-3 py-3">{item.edited}</td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
    </div>
  );
}

export function TemplateDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const template = store.templates.find((item) => item.id === id);
  const [body, setBody] = useState(template?.body ?? "");
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (!template) return <EmptyState title="Template not found" body="This template is not in the preview." />;
  const missing = template.requiredVars.filter((variable) => !body.includes(`{{${variable}}}`));
  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-4">
        <PageIntro title={template.name} intro={`${template.summary} · ${template.channels}`} actions={can(store.session!.role, "template.edit") ? <Button kind="primary" onClick={() => setEditing(true)}>Edit</Button> : null} />
        <Panel><h2 className="font-semibold">Content</h2><p className="mt-2 text-[14px]">{template.body}</p></Panel>
        <Panel><h2 className="font-semibold">When it sends</h2><p className="mt-2 text-[13px] text-secondary">{template.summary}</p><p className="mt-2 text-[12px] text-muted">Variables: {template.requiredVars.map((item) => `{{${item}}}`).join(", ")}</p></Panel>
      </div>
      <Panel>
        <h2 className="font-semibold">Preview</h2>
        <p className="mt-1 text-[12px] text-muted">Employee app · Notifications</p>
        <p className="mt-3 rounded-xl bg-subtle p-3 text-[13px]">{template.body.replaceAll("{{amount}}", "₦12,000").replaceAll("{{organisation}}", "Acme Foods Ltd").replaceAll("{{reason}}", "the bank could not receive it").replaceAll("{{status}}", "active").replaceAll("{{request}}", "WGT-1051")}</p>
      </Panel>
      {editing ? (
        <Modal title={`Edit ${template.name}`} description="Required variables must stay in the message." onClose={() => setEditing(false)}>
          <Field label="Message" error={missing.length ? `Missing ${missing.map((item) => `{{${item}}}`).join(", ")}` : undefined}><textarea className={`${inputClass} h-32 py-2`} value={body} onChange={(event) => setBody(event.target.value)} /></Field>
          <div className="mt-3 flex justify-end gap-2"><Button kind="quiet" onClick={() => setEditing(false)}>Cancel</Button><Button kind="primary" onClick={() => { if (missing.length) return; setConfirm(true); }}>Review save</Button></div>
        </Modal>
      ) : null}
      {confirm ? (
        <Modal title="Save template" description="Live notifications are not changed. This updates the preview copy only." onClose={() => setConfirm(false)}>
          <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setConfirm(false)}>Back</Button><Button kind="primary" onClick={() => { const result = store.saveTemplate(template.id, body); toast({ title: result.ok ? "Template saved in preview" : "Not saved", body: result.message, tone: result.ok ? "ok" : "error" }); setConfirm(false); setEditing(false); }}>Save template</Button></div>
        </Modal>
      ) : null}
    </div>
  );
}

export function StaffPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("Active");
  const [role, setRole] = useState("All roles");
  const [invite, setInvite] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "support_agent" as RoleId });
  const [error, setError] = useState("");
  const rows = store.staff.filter((member) => member.status === tab && (role === "All roles" || ROLE_LABEL[member.role] === role));
  return (
    <div className="space-y-4">
      <PageIntro title="Staff members" intro="People who can sign in to Wageet internal admin." actions={can(store.session!.role, "staff.invite") ? <Button kind="primary" onClick={() => setInvite(true)}>Invite staff</Button> : null} />
      <Tabs value={tab} onChange={setTab} tabs={["Active", "Invited", "Suspended", "Archived"].map((id) => ({ id, label: id, count: store.staff.filter((member) => member.status === id).length }))} />
      <Panel className="p-0">
        <div className="p-3"><SelectFilter label="Role" value={role} options={["All roles", ...Object.values(ROLE_LABEL)]} onChange={setRole} /></div>
        {rows.length === 0 ? <EmptyState title={tab === "Archived" ? "Archive is empty" : `No ${tab.toLowerCase()} staff`} body="Try another role or status." /> : (
          <DataTable columns={["Staff member", "Role", "Access", "Status", "Last active", ""]}>
            {rows.map((member) => (
              <tr key={member.id} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3 font-medium"><Link href={`/team/staff/${member.id}`}>{member.name}</Link><span className="block text-[12px] font-normal text-muted">{member.email}</span></td>
                <td className="px-3 py-3">{ROLE_LABEL[member.role]}</td>
                <td className="px-3 py-3">{member.access}</td>
                <td className="px-3 py-3"><Badge tone={member.status === "Active" ? "ok" : member.status === "Suspended" ? "danger" : "neutral"}>{member.status}</Badge></td>
                <td className="px-3 py-3">{member.lastActive}</td>
                <td className="px-3 py-3"><Link href={`/team/staff/${member.id}`}>Open</Link></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
      {invite ? (
        <Modal title="Invite staff" description="No invitation email is sent from this preview." onClose={() => setInvite(false)}>
          <div className="space-y-3">
            <Field label="Name"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Email" error={error}><input className={inputClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
            <Field label="Role"><select className={inputClass} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as RoleId })}>{(Object.keys(ROLE_LABEL) as RoleId[]).filter((item) => item !== "super_admin").map((item) => <option key={item} value={item}>{ROLE_LABEL[item]}</option>)}</select></Field>
            <div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setInvite(false)}>Cancel</Button><Button kind="primary" onClick={() => { if (!form.name.trim() || !isEmail(form.email)) { setError("Enter a valid work email."); return; } const result = store.inviteStaff(form); toast({ title: result.ok ? "Invitation recorded" : "Not invited", body: result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setInvite(false); }}>Send invitation</Button></div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function StaffDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const member = store.staff.find((item) => item.id === id);
  const [dialog, setDialog] = useState<string | null>(null);
  const [role, setRole] = useState<RoleId>(member?.role ?? "support_agent");
  const [email, setEmail] = useState(member?.email ?? "");
  if (!member) return <EmptyState title="Staff member not found" body="This person is not in the preview directory." />;
  const allowed = store.session!.role;
  const run = (note: string, patch: Partial<typeof member>) => {
    const result = store.updateStaff(member.id, patch, note);
    toast({ title: result.ok ? note : "Not updated", body: result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) setDialog(null);
  };
  return (
    <div className="space-y-4">
      <PageIntro title={member.name} intro={`${member.email} · ${ROLE_LABEL[member.role]}`} actions={can(allowed, "staff.edit") ? <Button kind="secondary" onClick={() => setDialog("edit")}>Edit</Button> : null} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel><p className="text-[12px] text-secondary">Status</p><Badge tone={member.status === "Active" ? "ok" : "warning"}>{member.status}</Badge></Panel>
        <Panel><p className="text-[12px] text-secondary">Access</p><p>{member.access}</p></Panel>
        <Panel><p className="text-[12px] text-secondary">Last active</p><p>{member.lastActive}</p></Panel>
      </div>
      <div className="flex flex-wrap gap-2">
        {can(allowed, "staff.role") && member.role !== "super_admin" ? <Button kind="quiet" onClick={() => setDialog("role")}>Change role</Button> : null}
        {can(allowed, "staff.reset") ? <Button kind="quiet" onClick={() => setDialog("reset")}>Send password reset</Button> : null}
        {can(allowed, "staff.suspend") && member.status === "Active" && member.role !== "super_admin" ? <Button kind="danger" onClick={() => setDialog("suspend")}>Suspend access</Button> : null}
        {can(allowed, "staff.suspend") && member.status === "Suspended" ? <Button kind="primary" onClick={() => run("Access reinstated in preview", { status: "Active" })}>Reinstate access</Button> : null}
        {can(allowed, "staff.delete") && member.status !== "Archived" && member.role !== "super_admin" ? <Button kind="danger" onClick={() => setDialog("archive")}>Move to archive</Button> : null}
        {can(allowed, "staff.transfer") && member.role !== "super_admin" && member.status === "Active" ? <Button kind="quiet" onClick={() => setDialog("transfer")}>Transfer super admin</Button> : null}
      </div>
      {dialog === "edit" ? <Modal title="Edit staff member" onClose={() => setDialog(null)}><Field label="Email" error={isEmail(email) ? undefined : "Enter a valid email."}><input className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} /></Field><div className="mt-3 flex justify-end gap-2"><Button kind="quiet" onClick={() => setDialog(null)}>Cancel</Button><Button kind="primary" onClick={() => { if (!isEmail(email)) return; run("Details updated in preview", { email }); }}>Save</Button></div></Modal> : null}
      {dialog === "role" ? <Modal title="Change role" onClose={() => setDialog(null)}><Field label="Role"><select className={inputClass} value={role} onChange={(event) => setRole(event.target.value as RoleId)}>{(Object.keys(ROLE_LABEL) as RoleId[]).filter((item) => item !== "super_admin").map((item) => <option key={item} value={item}>{ROLE_LABEL[item]}</option>)}</select></Field><div className="mt-3 flex justify-end"><Button kind="primary" onClick={() => run("Role changed in preview", { role })}>Save role</Button></div></Modal> : null}
      {dialog === "reset" ? <Modal title="Send password reset link" description="No email is sent." onClose={() => setDialog(null)}><div className="flex justify-end"><Button kind="primary" onClick={() => run("Reset link recorded in preview", {})}>Record reset link</Button></div></Modal> : null}
      {dialog === "suspend" ? <Modal title="Suspend access" description="They will not be able to sign in to this preview." onClose={() => setDialog(null)}><div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setDialog(null)}>Cancel</Button><Button kind="danger" onClick={() => run("Access suspended in preview", { status: "Suspended" })}>Suspend</Button></div></Modal> : null}
      {dialog === "archive" ? <Modal title="Move to archive" description="Permanent deletion is a separate step and still only affects this preview." onClose={() => setDialog(null)}><div className="flex justify-end gap-2"><Button kind="quiet" onClick={() => setDialog(null)}>Cancel</Button><Button kind="danger" onClick={() => run("Moved to archive in preview", { status: "Archived" })}>Archive</Button></div></Modal> : null}
      {dialog === "transfer" ? <Modal title="Transfer super admin access" description="Recorded as pending. The other person is not asked to accept, and access does not move." onClose={() => setDialog(null)}><div className="flex justify-end"><Button kind="primary" onClick={() => run("Transfer requested in preview", {})}>Request transfer</Button></div></Modal> : null}
    </div>
  );
}

export function RolesPage() {
  const { session } = useAdmin();
  const [selected, setSelected] = useState<RoleId>("super_admin");
  const roles: { id: RoleId; members: string; kind: string; summary: string }[] = [
    { id: "super_admin", members: "1 member", kind: "System role", summary: "Full access to every module, including settings and destructive actions." },
    { id: "support_agent", members: "2 members", kind: "Custom role", summary: "Reply to support, notify employers, and view employee access." },
    { id: "payments_operations", members: "1 member", kind: "Custom role", summary: "Resolve payouts, match funding and re-sync earnings sources." },
    { id: "employer_onboarding", members: "0 members", kind: "Custom role", summary: "Invite organisations and edit employer profile details." },
    { id: "compliance_reviewer", members: "1 member", kind: "Custom role", summary: "View audit, policies, transactions and settings. No actions." },
  ];
  const current = roles.find((role) => role.id === selected)!;
  return (
    <div className="space-y-4">
      <PageIntro title="Roles & permissions" intro="What each internal role can view and change. Frontend visibility is not a substitute for backend checks." />
      <div className="grid gap-3 lg:grid-cols-[280px_1fr]">
        <Panel className="space-y-1 p-2">
          {roles.map((role) => (
            <button key={role.id} type="button" onClick={() => setSelected(role.id)} className={`w-full rounded-xl px-3 py-2 text-left ${selected === role.id ? "bg-selected" : "hover:bg-subtle"}`}>
              <span className="block text-[14px] font-medium">{ROLE_LABEL[role.id]}</span>
              <span className="text-[12px] text-muted">{role.members} · {role.kind}</span>
            </button>
          ))}
        </Panel>
        <Panel>
          <h2 className="text-[20px] font-semibold">{ROLE_LABEL[current.id]}</h2>
          <p className="mt-1 text-[13px] text-secondary">{current.summary}</p>
          <p className="mt-3 text-[12px] text-muted">{current.members}. You are signed in as {ROLE_LABEL[session!.role]}.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13px]">
              <thead className="text-[12px] text-secondary"><tr><th className="py-2">Module</th><th>View</th><th>Notify or escalate</th><th>Act</th></tr></thead>
              <tbody>
                {MODULES.map((module) => {
                  const view = current.id === "super_admin" || (current.id === "compliance_reviewer" && ["Dashboard", "Organisations", "Transactions", "Policies", "Audit", "Settings"].includes(module)) || (current.id === "support_agent" && ["Dashboard", "Organisations", "Employees", "Earnings", "Support", "Communications", "Audit"].includes(module)) || (current.id === "payments_operations" && ["Dashboard", "Organisations", "Earnings", "Funding", "Transactions", "Integrations"].includes(module)) || (current.id === "employer_onboarding" && ["Dashboard", "Organisations", "Employees", "Integrations", "Communications"].includes(module));
                  const act = current.id === "super_admin" || (current.id === "support_agent" && module === "Support") || (current.id === "payments_operations" && ["Funding", "Transactions"].includes(module)) || (current.id === "employer_onboarding" && module === "Organisations");
                  return <tr key={module} className="border-t border-divider"><td className="py-2">{module}</td><td>{view ? "Yes" : "—"}</td><td>{view && module !== "Settings" ? "Yes" : "—"}</td><td>{act ? "Yes" : "—"}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[12px] text-muted">Account numbers are masked. System roles cannot be deleted. Custom role edits require the Wageet API and are not available in this preview.</p>
        </Panel>
      </div>
    </div>
  );
}

export function AuditPage() {
  const store = useAdmin();
  const [action, setAction] = useState("All actions");
  const [outcome, setOutcome] = useState("All outcomes");
  const [query, setQuery] = useState("");
  const [sensitive, setSensitive] = useState(false);
  const rows = store.audit.filter((event) => (action === "All actions" || event.area === action) && (outcome === "All outcomes" || event.outcome === outcome) && (!sensitive || event.sensitivity === "Sensitive") && `${event.actor} ${event.action} ${event.resource}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="space-y-4">
      <PageIntro title="Audit log" intro="Who did what, for which organisation, and whether it completed." />
      <Panel className="p-0">
        <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center">
          <SearchField value={query} onChange={setQuery} placeholder="Search actor, action or resource" />
          <SelectFilter label="Area" value={action} options={["All actions", ...Array.from(new Set(store.audit.map((event) => event.area)))]} onChange={setAction} />
          <SelectFilter label="Outcome" value={outcome} options={["All outcomes", "Completed", "Denied", "Pending"]} onChange={setOutcome} />
          <button type="button" onClick={() => setSensitive((value) => !value)} className={`h-10 rounded-lg border px-3 text-[13px] font-medium ${sensitive ? "border-brand bg-selected" : "border-border"}`}>Sensitive only</button>
        </div>
        {rows.length === 0 ? <EmptyState title="No results" body="No audit events match these filters." /> : (
          <DataTable columns={["Recorded", "Performed by", "Action", "Resource", "Sensitivity", "Outcome"]}>
            {rows.map((event) => (
              <tr key={event.id} className="border-b border-divider text-[13px]">
                <td className="px-3 py-3">{event.day}<span className="block text-[12px] text-muted">{event.at}</span></td>
                <td className="px-3 py-3">{event.actor}<span className="block text-[12px] text-muted">{event.actorRole}</span></td>
                <td className="px-3 py-3 font-medium"><Link href={`/audit/${event.id}`}>{event.action}</Link><span className="block text-[12px] font-normal text-muted">{event.area}</span></td>
                <td className="px-3 py-3">{event.resource}</td>
                <td className="px-3 py-3"><Badge tone={event.sensitivity === "Sensitive" ? "warning" : "neutral"}>{event.sensitivity}</Badge></td>
                <td className="px-3 py-3"><Badge tone={event.outcome === "Completed" ? "ok" : event.outcome === "Denied" ? "danger" : "warning"}>{event.outcome}</Badge></td>
              </tr>
            ))}
          </DataTable>
        )}
      </Panel>
    </div>
  );
}

export function AuditDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const event = store.audit.find((item) => item.id === id);
  if (!event) return <EmptyState title="Event not found" body="This audit event is not in the preview." />;
  return (
    <div className="space-y-4">
      <PageIntro title={event.action} intro={`${event.day} ${event.at} · ${event.actor}`} />
      <Panel>
        <dl className="grid gap-3 text-[13px] sm:grid-cols-2">
          <div><dt className="text-secondary">Area</dt><dd>{event.area}</dd></div>
          <div><dt className="text-secondary">Outcome</dt><dd>{event.outcome}</dd></div>
          <div><dt className="text-secondary">Resource</dt><dd>{event.resource}</dd></div>
          <div><dt className="text-secondary">Sensitivity</dt><dd>{event.sensitivity}</dd></div>
        </dl>
        <p className="mt-4 text-[14px]">{event.detail}</p>
      </Panel>
    </div>
  );
}

export function SettingsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("general");
  const settings = store.settings;
  const editable = can(store.session!.role, "settings.edit");
  const [profile, setProfile] = useState({ name: settings.name, supportEmail: settings.supportEmail, supportPhone: settings.supportPhone });
  const [profileError, setProfileError] = useState("");
  const [security, setSecurity] = useState({ idleMinutes: settings.idleMinutes, failedAttempts: settings.failedAttempts, lockMinutes: settings.lockMinutes });
  const [thresholds, setThresholds] = useState({ supportAmberHours: settings.supportAmberHours, supportRedHours: settings.supportRedHours, stuckPayoutMinutes: settings.stuckPayoutMinutes, unmatchedHours: settings.unmatchedHours });
  const [dialog, setDialog] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [legal, setLegal] = useState({ version: "2.2", summary: "" });
  return (
    <div className="space-y-4">
      <PageIntro title="Platform settings" intro={editable ? "Super admin controls for Wageet. Changes stay in this preview." : "You can view these settings. Changing them needs a super admin."} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "general", label: "General" }, { id: "security", label: "Security" }, { id: "legal", label: "Legal and data" }, { id: "controls", label: "Controls" }, { id: "thresholds", label: "Thresholds" }]} />
      {tab === "general" ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel>
            <h2 className="font-semibold">Wageet profile</h2>
            <div className="mt-3 space-y-3">
              <Field label="Name"><input className={inputClass} disabled={!editable} value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></Field>
              <Field label="Support email" error={profileError}><input className={inputClass} disabled={!editable} value={profile.supportEmail} onChange={(event) => setProfile({ ...profile, supportEmail: event.target.value })} /></Field>
              <Field label="Support phone"><input className={inputClass} disabled={!editable} value={profile.supportPhone} onChange={(event) => setProfile({ ...profile, supportPhone: event.target.value })} /></Field>
              {editable ? <Button kind="primary" onClick={() => { if (!isEmail(profile.supportEmail) || !profile.name.trim()) { setProfileError("Enter a name and a valid support email."); return; } setProfileError(""); const result = store.updateSettings(profile, "Profile saved in preview"); toast({ title: "Profile saved in preview", body: result.message }); }}>Save profile</Button> : null}
            </div>
          </Panel>
          <Panel>
            <h2 className="font-semibold">Maintenance</h2>
            <p className="mt-2 text-[13px]">Next window {settings.maintenance}</p>
            <p className="text-[13px] text-secondary">{settings.maintenanceAnnouncement}</p>
            <h3 className="mt-4 font-semibold">Region and format</h3>
            <p className="mt-2 text-[13px]">{settings.timezone}</p>
            <p className="text-[13px]">{settings.currency} · {settings.dateFormat}</p>
            <p className="text-[13px]">Payroll cut-off {settings.cutoff}</p>
          </Panel>
        </div>
      ) : null}
      {tab === "security" ? (
        <Panel>
          <h2 className="font-semibold">Sessions and lockout</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Sign out after (minutes)"><input className={inputClass} disabled={!editable} type="number" value={security.idleMinutes} onChange={(event) => setSecurity({ ...security, idleMinutes: Number(event.target.value) })} /></Field>
            <Field label="Failed attempts"><input className={inputClass} disabled={!editable} type="number" value={security.failedAttempts} onChange={(event) => setSecurity({ ...security, failedAttempts: Number(event.target.value) })} /></Field>
            <Field label="Lock duration (minutes)"><input className={inputClass} disabled={!editable} type="number" value={security.lockMinutes} onChange={(event) => setSecurity({ ...security, lockMinutes: Number(event.target.value) })} /></Field>
          </div>
          <p className="mt-3 text-[13px] text-secondary">Password reset links stay valid for {settings.resetMinutes} minutes. Two-step verification is required for staff.</p>
          {editable ? <Button className="mt-3" kind="primary" onClick={() => setDialog("security")}>Review security changes</Button> : null}
        </Panel>
      ) : null}
      {tab === "legal" ? (
        <Panel>
          <h2 className="font-semibold">Legal documents</h2>
          <p className="mt-2 text-[13px]">Terms of Use version {settings.termsVersion} · Privacy Policy version {settings.privacyVersion}</p>
          <p className="mt-2 text-[13px] text-secondary">Audit log kept for {settings.auditYears} years. Archived staff removed after {settings.archiveDays} days. Export links expire after 24 hours.</p>
          {editable ? <div className="mt-3 space-y-3"><Field label="New terms version"><input className={inputClass} value={legal.version} onChange={(event) => setLegal({ ...legal, version: event.target.value })} /></Field><Field label="What changed" error={legal.summary.trim() ? undefined : "Describe the change before publishing."}><textarea className={`${inputClass} h-20 py-2`} value={legal.summary} onChange={(event) => setLegal({ ...legal, summary: event.target.value })} /></Field><Button kind="primary" onClick={() => { if (!legal.summary.trim() || !legal.version.trim()) return; setDialog("legal"); }}>Review publication</Button></div> : null}
        </Panel>
      ) : null}
      {tab === "controls" ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel>
            <h2 className="font-semibold">Withdrawals</h2>
            <p className="mt-2 text-[13px]">{settings.withdrawalsPaused ? "Paused across the platform." : "New withdrawals are accepted."}</p>
            <p className="text-[12px] text-muted">Organisations covered: {store.organisations.filter((org) => org.status === "live").length}</p>
            {can(store.session!.role, "controls.pause") ? <Button className="mt-3" kind={settings.withdrawalsPaused ? "primary" : "danger"} onClick={() => setDialog(settings.withdrawalsPaused ? "resume" : "pause")}>{settings.withdrawalsPaused ? "Resume withdrawals" : "Pause all withdrawals"}</Button> : null}
          </Panel>
          <Panel>
            <h2 className="font-semibold">Payout routes</h2>
            <p className="mt-2 text-[13px]">Primary payout partner · {settings.primaryRoutePaused ? "Paused" : "99.4% success"}</p>
            <p className="text-[13px]">Backup payout partner · Standby</p>
            {can(store.session!.role, "controls.pause") ? <Button className="mt-3" kind="quiet" onClick={() => setDialog("route")}>{settings.primaryRoutePaused ? "Resume payout route" : "Pause payout route"}</Button> : null}
          </Panel>
        </div>
      ) : null}
      {tab === "thresholds" ? (
        <Panel>
          <h2 className="font-semibold">Attention thresholds</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Support turns amber after (hours)"><input disabled={!can(store.session!.role, "thresholds.edit")} className={inputClass} type="number" value={thresholds.supportAmberHours} onChange={(event) => setThresholds({ ...thresholds, supportAmberHours: Number(event.target.value) })} /></Field>
            <Field label="Support turns red after (hours)"><input disabled={!can(store.session!.role, "thresholds.edit")} className={inputClass} type="number" value={thresholds.supportRedHours} onChange={(event) => setThresholds({ ...thresholds, supportRedHours: Number(event.target.value) })} /></Field>
            <Field label="Payout counts as stuck after (minutes)"><input disabled={!can(store.session!.role, "thresholds.edit")} className={inputClass} type="number" value={thresholds.stuckPayoutMinutes} onChange={(event) => setThresholds({ ...thresholds, stuckPayoutMinutes: Number(event.target.value) })} /></Field>
            <Field label="Unmatched transfer needs attention after (hours)"><input disabled={!can(store.session!.role, "thresholds.edit")} className={inputClass} type="number" value={thresholds.unmatchedHours} onChange={(event) => setThresholds({ ...thresholds, unmatchedHours: Number(event.target.value) })} /></Field>
          </div>
          {thresholds.supportRedHours <= thresholds.supportAmberHours ? <p className="mt-2 text-[12px] text-error">Red must be later than amber.</p> : null}
          {can(store.session!.role, "thresholds.edit") ? <Button className="mt-3" kind="primary" onClick={() => { if (thresholds.supportRedHours <= thresholds.supportAmberHours) return; setDialog("thresholds"); }}>Review thresholds</Button> : null}
        </Panel>
      ) : null}
      {dialog ? (
        <Modal title="Confirm change" description="This updates the local preview only. It does not pause live Wageet payouts or publish a legal document." onClose={() => setDialog(null)}>
          <Field label="Reason"><textarea className={`${inputClass} h-20 py-2`} value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
          <div className="mt-3 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setDialog(null)}>Cancel</Button>
            <Button kind="primary" disabled={!reason.trim()} onClick={() => {
              const note = reason;
              const result = dialog === "security" ? store.updateSettings(security, note) : dialog === "legal" ? store.updateSettings({ termsVersion: legal.version }, note) : dialog === "pause" ? store.updateSettings({ withdrawalsPaused: true, pauseReason: note }, note) : dialog === "resume" ? store.updateSettings({ withdrawalsPaused: false }, note) : dialog === "route" ? store.updateSettings({ primaryRoutePaused: !settings.primaryRoutePaused }, note) : store.updateSettings(thresholds, note);
              toast({ title: result.ok ? "Saved in preview" : "Not saved", body: result.message, tone: result.ok ? "ok" : "error" });
              if (result.ok) { setDialog(null); setReason(""); }
            }}>Confirm</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

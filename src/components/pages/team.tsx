"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { downloadCsv, isEmail } from "@/lib/format";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { RoleId } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, Menu, Modal, useToast } from "@/components/ui";

type StaffStatus = "Active" | "Invited" | "Suspended" | "Archived";
type Tab = StaffStatus;
type DialogKind = "invite" | "edit" | "role" | "reset" | "suspend" | "reinstate" | "archive" | "restore" | "cancel" | "resend" | "transfer" | "purge" | null;

type Activity = { title: string; ref: string; href: string; when: string };
type Person = {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: string;
  status: StaffStatus;
  lastActive: string;
  joined: string;
  setBy: string;
  lastSignIn: string;
  twoStep: string;
  sessions: string;
  passwordChanged: string;
  suspendedOn?: string;
  reason?: string;
  review?: string;
  deletedOn?: string;
  deletedBy?: string;
  deletedWhen?: string;
  removal?: string;
  removalWhen?: string;
  timeLeft?: string;
  daysLeft?: string;
  archiveReason?: string;
  invitedAt?: string;
  invitedBy?: string;
  expires?: string;
  expiresNote?: string;
  expiresAt?: string;
  roleNote?: string;
  activity: Activity[];
};

type ModuleRow = { group: string; key: string; name: string; detail: string; act: boolean };
type Grant = { view: string[]; notify: string[]; numbers: boolean; export: boolean; blurb: string; system?: boolean };
type CustomRole = { id: string; name: string; description: string; view: string[]; notify: string[]; numbers: boolean; export: boolean };

const PREVIEW = "This is saved in the preview only. No email was sent, and access was not changed at a live directory.";
const MODULE_ROWS: ModuleRow[] = [
  { group: "Overview", key: "dashboard", name: "Dashboard", detail: "Platform snapshot and queues", act: false },
  { group: "Employer operations", key: "organisations", name: "Organisations", detail: "Employer accounts and setup", act: true },
  { group: "Employer operations", key: "earnings", name: "Earnings & payroll", detail: "Work records, sources and payroll cycles", act: true },
  { group: "Employer operations", key: "funding", name: "Funding", detail: "Balances, accounts and unmatched transfers", act: true },
  { group: "Employer operations", key: "transactions", name: "Transactions", detail: "Withdrawals, deposits and reconciliation", act: true },
  { group: "Employer operations", key: "integrations", name: "Integrations", detail: "Payroll connections and credentials", act: true },
  { group: "Employee operations", key: "employees", name: "Employees", detail: "Employee accounts and workplace access", act: true },
  { group: "Employee operations", key: "support", name: "Support", detail: "Replies, resolve and close requests", act: true },
  { group: "Platform", key: "policies", name: "Policies & limits", detail: "Access cap and organisation rules", act: true },
  { group: "Platform", key: "communications", name: "Communications", detail: "Announcements and templates", act: true },
  { group: "Platform", key: "audit", name: "Audit log", detail: "Who did what, and when", act: false },
  { group: "Platform", key: "settings", name: "Platform settings", detail: "Platform-wide configuration", act: true },
];
const ALL_KEYS = MODULE_ROWS.map((row) => row.key);
const NOTIFY_KEYS = ["organisations", "earnings", "funding", "transactions", "integrations", "employees", "support"];

const BUILTIN: Record<RoleId, Grant> = {
  super_admin: {
    view: ALL_KEYS,
    notify: NOTIFY_KEYS,
    numbers: true,
    export: true,
    system: true,
    blurb: "Full access to every module, including Act actions, staff and roles. Only one person holds this role.",
  },
  support_agent: {
    view: ["dashboard", "organisations", "employees", "earnings", "transactions", "support"],
    notify: ["transactions", "support"],
    numbers: false,
    export: false,
    blurb: "Answers employer and employee requests, notifies employers and escalates to the super admin.",
  },
  payments_operations: {
    view: ["dashboard", "organisations", "earnings", "funding", "transactions"],
    notify: ["earnings", "funding", "transactions"],
    numbers: false,
    export: true,
    blurb: "Monitors funding, payouts and payroll cycles and chases employers.",
  },
  employer_onboarding: {
    view: ["dashboard", "organisations", "earnings", "integrations", "employees"],
    notify: ["organisations", "earnings", "integrations"],
    numbers: false,
    export: false,
    blurb: "Sets up new employers and their payroll connections.",
  },
  compliance_reviewer: {
    view: ["dashboard", "organisations", "earnings", "transactions", "integrations", "employees", "support", "policies", "communications", "audit", "settings"],
    notify: [],
    numbers: false,
    export: true,
    blurb: "Reviews activity across the platform. View only.",
  },
};

const SEED: Person[] = [
  { id: "ST-01", name: "Shai Hulud", initials: "SH", email: "shai.hulud@wageet.example", role: "super_admin", status: "Active", lastActive: "30 Nov, 16:41", joined: "1 Jun 2026", setBy: "System role", lastSignIn: "30 Nov 2026, 08:30 WAT", twoStep: "On", sessions: "2 devices", passwordChanged: "12 Oct 2026", activity: [
    { title: "Matched ₦500,000 to Acme Foods Ltd", ref: "TRF-FD-3317", href: "/funding", when: "28 Nov, 11:05 WAT" },
    { title: "Confirmed failure and resolved review", ref: "WG-RV-009409", href: "/transactions/reconciliation", when: "28 Nov, 10:58 WAT" },
    { title: "Returned batch to employer", ref: "WR-0238", href: "/earnings", when: "28 Nov, 10:52 WAT" },
  ] },
  { id: "ST-02", name: "Tolu Adeyemi", initials: "TA", email: "tolu.adeyemi@wageet.example", role: "support_agent", status: "Active", lastActive: "30 Nov, 16:52", joined: "3 Sep 2026", setBy: "Shai Hulud · 3 Sep 2026", lastSignIn: "30 Nov 2026, 08:58 WAT", twoStep: "On", sessions: "1 device", passwordChanged: "2 Nov 2026", activity: [
    { title: "Escalated review", ref: "WG-RV-009409", href: "/transactions/reconciliation", when: "28 Nov, 11:02 WAT" },
    { title: "Notified Acme Foods Ltd about", ref: "WGT-009409", href: "/transactions", when: "28 Nov, 09:41 WAT" },
    { title: "Notified Northstar Services about", ref: "WR-0238", href: "/earnings", when: "27 Nov, 16:05 WAT" },
  ] },
  { id: "ST-03", name: "Chinwe Obi", initials: "CO", email: "chinwe.obi@wageet.example", role: "support_agent", status: "Active", lastActive: "30 Nov, 09:12", joined: "14 Jul 2026", setBy: "Shai Hulud · 14 Jul 2026", lastSignIn: "30 Nov 2026, 09:12 WAT", twoStep: "On", sessions: "1 device", passwordChanged: "18 Oct 2026", activity: [
    { title: "Replied on a support request", ref: "SUP-014", href: "/support", when: "28 Nov, 15:10 WAT" },
  ] },
  { id: "ST-04", name: "Amina Yusuf", initials: "AY", email: "amina.yusuf@wageet.example", role: "payments_operations", status: "Active", lastActive: "30 Nov, 15:20", joined: "2 Aug 2026", setBy: "Shai Hulud · 2 Aug 2026", lastSignIn: "30 Nov 2026, 15:20 WAT", twoStep: "On", sessions: "1 device", passwordChanged: "9 Nov 2026", activity: [
    { title: "Reviewed an unmatched transfer", ref: "TRF-FD-3317", href: "/funding", when: "28 Nov, 14:22 WAT" },
  ] },
  { id: "ST-05", name: "Emeka Nwosu", initials: "EN", email: "emeka.nwosu@wageet.example", role: "compliance_reviewer", status: "Active", lastActive: "30 Nov, 08:30", joined: "9 Sep 2026", setBy: "Shai Hulud · 9 Sep 2026", lastSignIn: "30 Nov 2026, 08:30 WAT", twoStep: "On", sessions: "1 device", passwordChanged: "21 Oct 2026", activity: [
    { title: "Opened the audit log", ref: "AUD-01", href: "/audit", when: "28 Nov, 08:40 WAT" },
  ] },
  { id: "ST-06", name: "Ibrahim Musa", initials: "IM", email: "ibrahim.musa@wageet.example", role: "payments_operations", status: "Invited", lastActive: "Not signed in yet", joined: "27 Nov 2026", setBy: "Chosen in the invitation", lastSignIn: "Not signed in yet", twoStep: "Not set", sessions: "None", passwordChanged: "Not set", roleNote: "Chosen in the invitation", invitedAt: "27 Nov 2026, 14:20 WAT", invitedBy: "Shai Hulud · Super admin", expires: "4 Dec", expiresNote: "Valid for 7 days", expiresAt: "4 Dec 2026, 14:20 WAT", activity: [] },
  { id: "ST-09", name: "Funke Adebayo", initials: "FA", email: "funke.adebayo@wageet.example", role: "support_agent", status: "Invited", lastActive: "Not signed in yet", joined: "26 Nov 2026", setBy: "Chosen in the invitation", lastSignIn: "Not signed in yet", twoStep: "Not set", sessions: "None", passwordChanged: "Not set", roleNote: "Chosen in the invitation", invitedAt: "26 Nov 2026, 11:05 WAT", invitedBy: "Shai Hulud · Super admin", expires: "3 Dec", expiresNote: "Valid for 7 days", expiresAt: "3 Dec 2026, 11:05 WAT", activity: [] },
  { id: "ST-07", name: "Kelechi Okafor", initials: "KO", email: "kelechi.okafor@wageet.example", role: "payments_operations", status: "Suspended", lastActive: "25 Nov, 16:20", joined: "3 Sep 2026", setBy: "Shai Hulud · 3 Sep 2026", lastSignIn: "25 Nov 2026, 06:44 WAT", twoStep: "On", sessions: "0 devices", passwordChanged: "2 Nov 2026", suspendedOn: "26 Nov 2026", reason: "By Shai Hulud", review: "Under review", activity: [
    { title: "Viewed unmatched transfer", ref: "TRF-FD-3317", href: "/funding", when: "25 Nov, 16:20 WAT" },
    { title: "Notified Acme Foods Ltd about", ref: "WGT-009417", href: "/transactions", when: "24 Nov, 11:40 WAT" },
  ] },
  { id: "ST-08", name: "Ibe Chukwu", initials: "IC", email: "ibe.chukwu@wageet.example", role: "support_agent", status: "Archived", lastActive: "Archived", joined: "11 Mar 2026", setBy: "Shai Hulud · 11 Mar 2026", lastSignIn: "2 Nov 2026, 11:18 WAT", twoStep: "Off", sessions: "None", passwordChanged: "11 Mar 2026", deletedOn: "12 Nov 2026", deletedBy: "Shai Hulud", deletedWhen: "12 Nov 2026, 17:00 WAT", removal: "12 Dec 2026", removalWhen: "12 Dec 2026, 17:00 WAT", timeLeft: "12 days", daysLeft: "12 days left", archiveReason: "Left the support team", activity: [
    { title: "Notified Acme Foods Ltd about", ref: "WGT-009418", href: "/transactions", when: "11 Nov, 15:10 WAT" },
    { title: "Notified Northstar Services about", ref: "WR-0238", href: "/earnings", when: "10 Nov, 09:48 WAT" },
    { title: "Notified Acme Foods Ltd about", ref: "WGT-009417", href: "/transactions", when: "6 Nov, 14:02 WAT" },
  ] },
  { id: "ST-10", name: "Sade Bello", initials: "SB", email: "sade.bello@wageet.example", role: "payments_operations", status: "Archived", lastActive: "Archived", joined: "20 Jan 2026", setBy: "Shai Hulud · 20 Jan 2026", lastSignIn: "1 Nov 2026, 09:04 WAT", twoStep: "Off", sessions: "None", passwordChanged: "20 Jan 2026", deletedOn: "3 Nov 2026", deletedBy: "Shai Hulud", deletedWhen: "3 Nov 2026, 11:00 WAT", removal: "3 Dec 2026", removalWhen: "3 Dec 2026, 11:00 WAT", timeLeft: "5 days", daysLeft: "5 days left", archiveReason: "Left the team", activity: [
    { title: "Reviewed an unmatched transfer", ref: "TRF-FD-3317", href: "/funding", when: "1 Nov, 09:04 WAT" },
  ] },
];

function cloneGrant(grant: Grant): Grant {
  return { ...grant, view: [...grant.view], notify: [...grant.notify] };
}

const memory: { people: Person[]; roles: CustomRole[]; grants: Record<string, Grant>; removed: string[]; listeners: Set<() => void> } = {
  people: SEED.map((person) => ({ ...person, activity: person.activity.map((item) => ({ ...item })) })),
  roles: [],
  grants: Object.fromEntries(Object.entries(BUILTIN).map(([id, grant]) => [id, cloneGrant(grant)])),
  removed: [],
  listeners: new Set(),
};

function publish() {
  memory.listeners.forEach((listener) => listener());
}

function useMemory() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((value) => value + 1);
    memory.listeners.add(listener);
    return () => { memory.listeners.delete(listener); };
  }, []);
  return memory;
}

function roleName(id: string) {
  if (id in ROLE_LABEL) return ROLE_LABEL[id as RoleId];
  return memory.roles.find((role) => role.id === id)?.name ?? id;
}

function grantFor(id: string): Grant {
  if (memory.grants[id]) return memory.grants[id];
  const custom = memory.roles.find((role) => role.id === id);
  if (!custom) return memory.grants.compliance_reviewer;
  return { view: custom.view, notify: custom.notify, numbers: custom.numbers, export: custom.export, blurb: custom.description || "Custom role in this preview." };
}

function roleSummary(id: string) {
  const grant = grantFor(id);
  const notify = grant.notify.length;
  return `${roleName(id)} can view ${grant.view.length} modules${notify ? ` and notify or escalate in ${notify}` : ""}. Act actions stay with the super admin.`;
}

function accessLabel(id: string) {
  if (id === "super_admin") return "All modules";
  if (id === "compliance_reviewer") return "View only";
  const count = grantFor(id).view.length;
  return `${count} module${count === 1 ? "" : "s"}`;
}

function membersOf(id: string, people: Person[]) {
  return people.filter((person) => person.role === id && person.status !== "Invited" && person.status !== "Archived");
}

function patch(id: string, next: Partial<Person>) {
  memory.people = memory.people.map((person) => (person.id === id ? { ...person, ...next } : person));
  publish();
}

export function StaffPage() {
  const store = useAdmin();
  const { people } = useMemory();
  const toast = useToast();
  const admin = can(store.session?.role ?? "compliance_reviewer", "staff.invite");
  const [tab, setTab] = useState<Tab>("Active");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("All roles");
  const [exportOpen, setExportOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const counts = {
    Active: people.filter((person) => person.status === "Active").length,
    Invited: people.filter((person) => person.status === "Invited").length,
    Suspended: people.filter((person) => person.status === "Suspended").length,
    Archived: people.filter((person) => person.status === "Archived").length,
  };
  const roleOptions = ["All roles", ...Object.values(ROLE_LABEL), ...memory.roles.map((item) => item.name)];
  const rows = people.filter((person) => {
    if (person.status !== tab) return false;
    if (role !== "All roles" && roleName(person.role) !== role) return false;
    const haystack = `${person.name} ${person.email}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });
  const noun = tab === "Active" ? "active staff" : tab === "Invited" ? "invitations" : tab === "Suspended" ? "suspended staff" : "archived staff";

  function exportRows() {
    const header = tab === "Suspended"
      ? ["Staff member", "Email", "Role", "Suspended on", "Reason", "Status"]
      : tab === "Archived"
        ? ["Staff member", "Email", "Role", "Deleted on", "Removal date", "Time left"]
        : ["Staff member", "Email", "Role", "Access", "Status", "Last active (WAT)"];
    const body = rows.map((person) => tab === "Suspended"
      ? [person.name, person.email, roleName(person.role), person.suspendedOn ?? "", person.reason ?? "", person.review ?? "Suspended"]
      : tab === "Archived"
        ? [person.name, person.email, roleName(person.role), person.deletedOn ?? "", person.removal ?? "", person.timeLeft ?? ""]
        : [person.name, person.email, roleName(person.role), accessLabel(person.role), person.status, person.lastActive]);
    return [header, ...body];
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-9 text-ink">Staff members</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">People with access to the Wageet internal portal, and what their role lets them do.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu open={exportOpen} setOpen={setExportOpen} onPdf={() => { setExportOpen(false); toast({ title: "Export is being prepared in this preview.", body: "Use your browser to print or share this list." }); window.print(); }} onCsv={() => { setExportOpen(false); downloadCsv("wageet-staff.csv", exportRows()); toast({ title: "Export is being prepared in this preview.", body: "The spreadsheet was downloaded on this device." }); }} />
          {admin ? <Button kind="primary" onClick={() => setInviteOpen(true)}>Invite staff</Button> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["Active", "Invited", "Suspended", "Archived"] as Tab[]).map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[13px] ${tab === item ? "bg-selected font-medium text-ink" : "text-secondary"}`}>
            {item} <span className="text-muted">{counts[item]}</span>
          </button>
        ))}
      </div>
      <section className="rounded-2xl border border-outline">
        <div className="flex flex-wrap items-center gap-2 p-3">
          <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Image src="/icons/imgInternalIconSearch.svg" alt="" width={16} height={16} unoptimized />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name or email" className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted" />
          </label>
          <FilterMenu label={role} options={roleOptions} onChange={setRole} />
        </div>
        {rows.length === 0 ? (
          <div className="px-3 pb-6">
            <EmptyState title={emptyTitle(tab, query, role)} body={emptyBody(tab, query, role)} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="bg-subtle text-[12px] text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Staff member</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  {tab === "Suspended" ? <><th className="px-3 py-3 font-medium">Suspended on</th><th className="px-3 py-3 font-medium">Reason</th><th className="px-3 py-3 font-medium">Status</th></> : null}
                  {tab === "Archived" ? <><th className="px-3 py-3 font-medium">Deleted on</th><th className="px-3 py-3 font-medium">Removal date</th><th className="px-3 py-3 font-medium">Time left</th></> : null}
                  {tab === "Active" || tab === "Invited" ? <><th className="px-3 py-3 font-medium">Access</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Last active (WAT)</th></> : null}
                  <th className="px-3 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((person) => (
                  <tr key={person.id} className="border-t border-divider">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-inset text-[12px] font-medium">{person.initials}</span>
                        <span>
                          <span className="block font-medium text-ink">{person.name}</span>
                          <span className="block text-[12px] text-muted">{person.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">{roleName(person.role)}</td>
                    {tab === "Suspended" ? <><td className="px-3 py-3">{person.suspendedOn}</td><td className="px-3 py-3">{person.reason}</td><td className="px-3 py-3"><Badge tone="warning">{person.review ?? "Suspended"}</Badge></td></> : null}
                    {tab === "Archived" ? <><td className="px-3 py-3"><span className="block">{person.deletedOn}</span><span className="block text-[12px] text-muted">By {person.deletedBy}</span></td><td className="px-3 py-3">{person.removal}</td><td className="px-3 py-3">{person.timeLeft}</td></> : null}
                    {tab === "Active" || tab === "Invited" ? <><td className="px-3 py-3">{accessLabel(person.role)}</td><td className="px-3 py-3"><Badge tone={person.status === "Active" ? "ok" : "info"}>{person.status}</Badge></td><td className="px-3 py-3">{person.lastActive}</td></> : null}
                    <td className="px-3 py-3">
                      <Link href={`/team/staff/${person.id}`} aria-label={`Open ${person.name}`} className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-subtle">
                        <Image src="/icons/imgOverviewChevronRight.svg" alt="" width={16} height={16} unoptimized />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="border-t border-divider px-4 py-3 text-[12px] text-muted">Showing {rows.length === 0 ? "0" : `1–${rows.length}`} of {rows.length} {noun}</p>
      </section>
      {inviteOpen ? <InviteDialog people={people} onClose={() => setInviteOpen(false)} /> : null}
    </div>
  );
}

function emptyTitle(tab: Tab, query: string, role: string) {
  if (query || role !== "All roles") return "No results";
  if (tab === "Invited") return "No pending invitations";
  if (tab === "Suspended") return "No one is suspended";
  if (tab === "Archived") return "The archive is empty";
  return "No active staff";
}

function emptyBody(tab: Tab, query: string, role: string) {
  if (query || role !== "All roles") return "Try another name, email, or role.";
  if (tab === "Invited") return "Invite a colleague and choose the role they should have.";
  if (tab === "Suspended") return "Suspended staff can’t sign in.";
  if (tab === "Archived") return "Deleted staff stay here for 30 days, then the removal date passes.";
  return "Invite a colleague to give them access.";
}

export function StaffDetail() {
  const params = useParams<{ id: string }>();
  const store = useAdmin();
  const { people } = useMemory();
  const person = people.find((item) => item.id === params.id);
  const [dialog, setDialog] = useState<DialogKind>(null);
  if (!person) return <EmptyState title="Staff member not found" body="This profile is not in the preview directory." />;
  const grant = grantFor(person.role);
  const role = store.session?.role ?? "compliance_reviewer";
  const admin = can(role, "staff.edit");
  const allow = {
    edit: can(role, "staff.edit"),
    role: can(role, "staff.role"),
    suspend: can(role, "staff.suspend"),
    remove: can(role, "staff.delete"),
    reset: can(role, "staff.reset"),
    transfer: can(role, "staff.transfer"),
  };
  const menu = menuFor(person, admin, allow, setDialog);
  const superAdmin = person.role === "super_admin" && person.status === "Active";
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-inset text-[16px] font-medium">{person.initials}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[32px] font-semibold leading-9">{person.name}</h1>
              <Badge tone={person.status === "Active" ? "ok" : person.status === "Suspended" ? "warning" : person.status === "Archived" ? "danger" : "info"}>{person.status}</Badge>
            </div>
            <p className="mt-1 text-[13px] text-secondary">{subtitle(person)}</p>
          </div>
        </div>
        <ProfileActions person={person} allow={allow} menu={menu} onDialog={setDialog} />
      </div>
      {person.status === "Suspended" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning-bg px-4 py-3">
          <div>
            <p className="font-semibold">Access suspended</p>
            <p className="text-[13px] text-secondary">Suspended on {person.suspendedOn} by Shai Hulud. Reason: {person.review ?? "Under review"}. They can’t sign in until access is reinstated.</p>
          </div>
          {allow.suspend ? <Button kind="quiet" onClick={() => setDialog("reinstate")}>Reinstate access</Button> : null}
        </div>
      ) : null}
      {person.status === "Archived" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-error-bg px-4 py-3">
          <div>
            <p className="font-semibold">Scheduled for permanent deletion</p>
            <p className="text-[13px] text-secondary">Removed for good on {person.removalWhen ?? person.removal} ({person.timeLeft} left). Restore before then to return their role and access.</p>
          </div>
          {allow.remove ? <Button kind="quiet" onClick={() => setDialog("restore")}>Restore</Button> : null}
        </div>
      ) : null}
      <ProfileCards person={person} grant={grant} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-outline p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[20px] font-semibold">Access</h2>
            {superAdmin ? <Badge>Super admin</Badge> : <Badge tone="info">{roleName(person.role)}</Badge>}
          </div>
          {superAdmin ? <SuperAccess /> : <AccessList grant={grant} />}
        </section>
        {person.status === "Invited" ? <InvitationCard person={person} /> : person.status === "Archived" ? <ArchiveCard person={person} /> : <AccountCard person={person} canReset={allow.reset} onReset={() => setDialog("reset")} />}
      </div>
      <section className="rounded-2xl border border-outline p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[20px] font-semibold">Recent activity</h2>
          {person.activity.length > 0 ? <Link href={`/audit?q=${encodeURIComponent(person.name)}`} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">View all activity</Link> : null}
        </div>
        {person.activity.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-[14px] font-medium">No activity yet</p>
            <p className="mt-1 text-[13px] text-secondary">{person.status === "Invited" ? "Activity appears here after they accept the invitation and sign in." : "No activity in this preview."}</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-divider">
            {person.activity.map((item) => (
              <li key={`${item.ref}-${item.when}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-[13px] font-medium">{item.title}</p>
                  <p className="text-[12px] text-muted">{item.when}</p>
                </div>
                <Link href={item.href} className="text-[13px] font-medium text-active">{item.ref} →</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {dialog === "edit" ? <EditDialog person={person} people={people} onClose={() => setDialog(null)} /> : null}
      {dialog === "role" ? <RoleDialog person={person} onClose={() => setDialog(null)} /> : null}
      {dialog === "reset" ? <ConfirmDialog title="Send reset link" body={`A reset link would go to ${person.email}. Nothing is emailed from this preview, and the password is not changed.`} confirm="Send reset link" onClose={() => setDialog(null)} onConfirm={() => { setDialog(null); return "Reset link was not emailed."; }} /> : null}
      {dialog === "suspend" ? <SuspendDialog person={person} onClose={() => setDialog(null)} /> : null}
      {dialog === "reinstate" ? <ConfirmDialog title="Reinstate access" body="They return to the active directory in this preview. A live account is not changed." confirm="Reinstate" onClose={() => setDialog(null)} onConfirm={() => { patch(person.id, { status: "Active", lastActive: "28 Nov, 10:42", review: undefined, suspendedOn: undefined, reason: undefined }); return "Reinstated in this preview."; }} /> : null}
      {dialog === "archive" ? <ReasonDialog title="Move to archive" body="They leave the directory and stay in the archive until the removal date. This preview does not delete a live account." confirm="Move to archive" danger onClose={() => setDialog(null)} onConfirm={(reason) => { patch(person.id, { status: "Archived", deletedOn: "28 Nov 2026", deletedBy: "By Shai Hulud", removal: "28 Dec 2026", timeLeft: "30 days", reason }); return "Moved to the archive in this preview."; }} /> : null}
      {dialog === "restore" ? <ConfirmDialog title="Restore from archive" body="They return as an active staff member in this preview." confirm="Restore" onClose={() => setDialog(null)} onConfirm={() => { patch(person.id, { status: "Active", lastActive: "28 Nov, 10:42" }); return "Restored in this preview."; }} /> : null}
      {dialog === "cancel" ? <ConfirmDialog title="Cancel invitation" body="The invitation will no longer be waiting. No email is sent." confirm="Cancel invitation" danger onClose={() => setDialog(null)} onConfirm={() => { memory.people = memory.people.filter((item) => item.id !== person.id); publish(); return "Invitation cancelled in this preview."; }} /> : null}
      {dialog === "resend" ? <ConfirmDialog title="Resend invitation" body={`Another invitation would go to ${person.email}. Nothing is emailed from this preview.`} confirm="Resend invitation" onClose={() => setDialog(null)} onConfirm={() => "Invitation recorded again in this preview."} /> : null}
      {dialog === "purge" ? <ConfirmDialog title="Delete permanently" body="This removes them from the preview archive. A live account is not deleted." confirm="Delete permanently" danger onClose={() => setDialog(null)} onConfirm={() => { memory.people = memory.people.filter((item) => item.id !== person.id); publish(); return "Removed from this preview only."; }} /> : null}
      {dialog === "transfer" && self ? <TransferDialog people={people} onClose={() => setDialog(null)} /> : null}
    </div>
  );
}

function subtitle(person: Person) {
  if (person.role === "super_admin" && person.status === "Active") return `${person.email} · Protected role · Only one super admin at a time`;
  if (person.status === "Invited") return `${person.email} · Invited ${person.invitedAt ?? person.joined} by Shai Hulud`;
  if (person.status === "Archived") return `${person.email} · Deleted ${person.deletedOn} by ${person.deletedBy ?? "Shai Hulud"}`;
  const last = person.lastActive.includes("WAT") || !/\d/.test(person.lastActive) ? person.lastActive : `${person.lastActive} WAT`;
  return `${person.email} · Joined ${person.joined} · Last active ${last}`;
}

function menuFor(person: Person, admin: boolean, allow: Record<string, boolean>, setDialog: (kind: DialogKind) => void) {
  if (!admin && !allow.role && !allow.suspend && !allow.remove) return [];
  const item = (label: string, kind: DialogKind, danger = false) => ({ label, danger, onSelect: () => setDialog(kind) });
  if (person.status === "Invited") return [allow.remove ? item("Cancel invitation", "cancel", true) : null].filter(Boolean) as { label: string; danger?: boolean; onSelect: () => void }[];
  if (person.status === "Suspended") return [allow.role ? item("Change role", "role") : null, allow.remove ? item("Move to archive", "archive", true) : null].filter(Boolean) as { label: string; danger?: boolean; onSelect: () => void }[];
  if (person.status === "Archived" || person.role === "super_admin") return [];
  return [allow.role ? item("Change role", "role") : null, allow.suspend ? item("Suspend access", "suspend") : null, allow.remove ? item("Move to archive", "archive", true) : null].filter(Boolean) as { label: string; danger?: boolean; onSelect: () => void }[];
}

function ProfileActions({ person, allow, menu, onDialog }: { person: Person; allow: Record<string, boolean>; menu: { label: string; danger?: boolean; onSelect: () => void }[]; onDialog: (kind: DialogKind) => void }) {
  const more = menu.length > 0 ? <Menu label={<span className="inline-flex items-center gap-2">More actions <Image src="/icons/imgIconsPackDown.svg" alt="" width={16} height={16} unoptimized /></span>} items={menu} /> : null;
  if (person.role === "super_admin" && person.status === "Active") return allow.transfer ? <Button kind="quiet" onClick={() => onDialog("transfer")}>Transfer super admin access</Button> : null;
  if (person.status === "Invited") return <div className="flex flex-wrap gap-2">{allow.edit ? <Button kind="quiet" onClick={() => onDialog("resend")}>Resend invite</Button> : null}{more}</div>;
  if (person.status === "Archived") return <div className="flex flex-wrap gap-2">{allow.remove ? <Button kind="quiet" onClick={() => onDialog("restore")}>Restore</Button> : null}{allow.remove ? <Button kind="danger" onClick={() => onDialog("purge")}>Delete permanently</Button> : null}</div>;
  return <div className="flex flex-wrap gap-2">{allow.edit ? <Button kind="quiet" onClick={() => onDialog("edit")}>Edit staff member</Button> : null}{more}</div>;
}

function ProfileCards({ person, grant }: { person: Person; grant: Grant }) {
  if (person.role === "super_admin" && person.status === "Active") {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <Metric tone="bg-selected" label="Role" value="Super admin" note="System role · cannot be edited" />
        <Metric tone="bg-subtle" label="Access" value="All modules" note="Including Act actions and team" />
        <Metric tone="bg-info-bg" label="Holders" value="1" note="Only one at a time" />
      </div>
    );
  }
  if (person.status === "Invited") {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <Metric tone="bg-selected" label="Role" value={roleName(person.role)} note={person.roleNote ?? "Chosen in the invitation"} />
        <Metric tone="bg-subtle" label="Access" value={accessLabel(person.role)} note={grant.notify.length ? `${grant.notify.length} can notify or escalate` : "View only"} />
        <Metric tone="bg-warning-bg" label="Invitation" value={`Expires ${person.expires ?? "in 7 days"}`} note={person.expiresNote ?? "Valid for 7 days"} />
      </div>
    );
  }
  if (person.status === "Suspended") {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <Metric tone="bg-selected" label="Role" value={roleName(person.role)} note={`Set by ${person.setBy}`} />
        <Metric tone="bg-warning-bg" label="Access" value="Suspended" note="Sign-in is blocked" />
        <Metric tone="bg-info-bg" label="Act actions" value="None" note="Super admin only" />
      </div>
    );
  }
  if (person.status === "Archived") {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        <Metric tone="bg-selected" label="Role at deletion" value={roleName(person.role)} note="Access is switched off" />
        <Metric tone="bg-warning-bg" label="Time left" value={person.timeLeft ?? "30 days"} note={`Removal ${person.removal ?? ""}`} />
        <Metric tone="bg-subtle" label="Deleted by" value={person.deletedBy ?? "Shai Hulud"} note={person.deletedWhen ?? person.deletedOn ?? ""} />
      </div>
    );
  }
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Metric tone="bg-selected" label="Role" value={roleName(person.role)} note={`Set by ${person.setBy}`} />
      <Metric tone="bg-subtle" label="Access" value={accessLabel(person.role)} note={grant.notify.length ? `${grant.notify.length} can notify or escalate` : "View only"} />
      <Metric tone="bg-info-bg" label="Act actions" value="None" note="Super admin only" />
    </div>
  );
}

function Metric({ tone, label, value, note }: { tone: string; label: string; value: string; note: string }) {
  return (
    <div className={`rounded-2xl p-4 ${tone}`}>
      <p className="text-[12px] text-secondary">{label}</p>
      <p className="mt-1 text-[22px] font-semibold leading-7">{value}</p>
      <p className="mt-1 text-[12px] text-secondary">{note}</p>
    </div>
  );
}

function AccessList({ grant }: { grant: Grant }) {
  const view = MODULE_ROWS.filter((row) => grant.view.includes(row.key));
  const notify = MODULE_ROWS.filter((row) => grant.notify.includes(row.key));
  return (
    <div className="mt-4 flex flex-col gap-4">
      <ChipGroup label="Can view" items={view.map((row) => row.name)} />
      <ChipGroup label="Can notify or escalate" items={notify.map((row) => row.name)} tone="bg-info-bg" empty="None" />
      <div>
        <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Act actions</p>
        <p className="mt-2 inline-flex rounded-full bg-warning-bg px-2 py-1 text-[12px] font-medium text-warning">Super admin only</p>
      </div>
      <div className="flex flex-col gap-2 border-t border-divider pt-3 text-[13px]">
        <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Data access</p>
        <Row label="Full account numbers" value={grant.numbers ? "Allowed" : "Hidden"} />
        <Row label="Export and receipts" value={grant.export ? "Allowed" : "Not allowed"} />
      </div>
    </div>
  );
}

function SuperAccess() {
  return (
    <div className="mt-4 flex flex-col gap-4">
      <ChipGroup label="Can view" items={["Every module"]} />
      <ChipGroup label="Can notify or escalate" items={["Every module"]} tone="bg-info-bg" />
      <div>
        <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Act actions</p>
        <p className="mt-2 inline-flex rounded-full bg-warning-bg px-2 py-1 text-[12px] font-medium text-warning">All actions, with a reason and an audit log entry</p>
      </div>
      <div>
        <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Team</p>
        <p className="mt-2 inline-flex h-8 items-center rounded-full bg-subtle px-3 text-[12px]">Staff and roles</p>
      </div>
    </div>
  );
}

function ChipGroup({ label, items, empty, tone = "bg-subtle" }: { label: string; items: string[]; empty?: string; tone?: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.length === 0 ? <span className="text-[13px] text-secondary">{empty}</span> : items.map((item) => <span key={item} className={`inline-flex h-8 items-center rounded-full px-3 text-[12px] ${tone}`}>{item}</span>)}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3"><span className="text-secondary">{label}</span><span className="text-right font-medium">{value}</span></div>;
}

function InvitationCard({ person }: { person: Person }) {
  return (
    <section className="rounded-2xl border border-outline p-4">
      <h2 className="text-[20px] font-semibold">Invitation</h2>
      <div className="mt-3 flex flex-col gap-3 text-[13px]">
        <div className="flex items-center justify-between gap-3"><span className="text-secondary">Status</span><Badge tone="warning">Awaiting acceptance</Badge></div>
        <Row label="Invited by" value={person.invitedBy ?? "Shai Hulud · Super admin"} />
        <Row label="Invited at" value={person.invitedAt ?? person.joined} />
        <Row label="Expires" value={person.expiresAt ?? "In 7 days"} />
      </div>
    </section>
  );
}

function ArchiveCard({ person }: { person: Person }) {
  return (
    <section className="rounded-2xl border border-outline p-4">
      <h2 className="text-[20px] font-semibold">Archive</h2>
      <div className="mt-3 flex flex-col gap-3 text-[13px]">
        <Row label="Deleted on" value={person.deletedWhen ?? person.deletedOn ?? ""} />
        <Row label="Deleted by" value={`${person.deletedBy ?? "Shai Hulud"} · Super admin`} />
        <Row label="Reason" value={person.archiveReason ?? "Left the team"} />
        <Row label="Removal date" value={person.removalWhen ?? person.removal ?? ""} />
        <div className="flex items-center justify-between gap-3"><span className="text-secondary">Time left</span><Badge tone="warning">{person.daysLeft ?? person.timeLeft}</Badge></div>
      </div>
      <p className="mt-3 text-[12px] text-muted">Their past actions stay in the audit log under their name.</p>
    </section>
  );
}

function AccountCard({ person, canReset, onReset }: { person: Person; canReset: boolean; onReset: () => void }) {
  return (
    <section className="rounded-2xl border border-outline p-4">
      <h2 className="text-[20px] font-semibold">Account</h2>
      <div className="mt-3 flex flex-col gap-3 text-[13px]">
        <Row label="Sign-in email" value={person.email} />
        <Row label="Last sign-in" value={person.lastSignIn} />
        <Row label="Two-step verification" value={person.twoStep} />
        <Row label="Active sessions" value={person.sessions} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-info-bg p-3">
        <div>
          <p className="text-[13px] font-medium">Password</p>
          <p className="text-[12px] text-secondary">Last changed {person.passwordChanged}</p>
        </div>
        {canReset ? <Button kind="quiet" onClick={onReset}>Send reset link</Button> : null}
      </div>
    </section>
  );
}

export function RolesPage() {
  const store = useAdmin();
  const { people, roles, removed } = useMemory();
  const toast = useToast();
  const admin = can(store.session?.role ?? "compliance_reviewer", "staff.role");
  const builtins = (Object.keys(BUILTIN) as RoleId[]).filter((id) => !removed.includes(id));
  const [selected, setSelected] = useState<string>("super_admin");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const grant = grantFor(selected);
  const members = membersOf(selected, people);
  const roleLabel = roleName(selected);

  function exportMatrix() {
    const header = ["Module", "View", "Notify or escalate", "Act"];
    const body = MODULE_ROWS.map((row) => [row.name, grant.view.includes(row.key) ? "Yes" : "No", grant.notify.includes(row.key) ? "Yes" : "No", row.act ? "Super admin" : "No"]);
    downloadCsv("wageet-role.csv", [header, ...body]);
    toast({ title: "Export is being prepared in this preview.", body: "The spreadsheet describes this role. It does not change access." });
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Roles & permissions</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Choose what each staff role can see and do. Act actions stay with the super admin.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu open={exportOpen} setOpen={setExportOpen} onPdf={() => { setExportOpen(false); toast({ title: "Export is being prepared in this preview." }); window.print(); }} onCsv={() => { setExportOpen(false); exportMatrix(); }} />
          {admin ? <Button kind="primary" onClick={() => setCreating(true)}>Create role</Button> : null}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <section className="h-fit rounded-2xl border border-outline p-3">
          <h2 className="px-2 py-2 text-[16px] font-semibold">Roles</h2>
          <div className="flex flex-col gap-1">
            {builtins.map((id) => <RoleButton key={id} name={ROLE_LABEL[id]} count={membersOf(id, people).length} system={id === "super_admin"} selected={selected === id && !creating && !editing} onClick={() => { setCreating(false); setEditing(false); setSelected(id); }} />)}
            {roles.map((role) => <RoleButton key={role.id} name={role.name} count={membersOf(role.id, people).length} selected={selected === role.id && !creating && !editing} onClick={() => { setCreating(false); setEditing(false); setSelected(role.id); }} />)}
          </div>
        </section>
        {creating ? <CreateRole onCancel={() => setCreating(false)} onCreated={(id) => { setSelected(id); setCreating(false); }} /> : editing ? <EditRole id={selected} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} /> : (
          <section className="flex flex-col gap-4">
            <div className="rounded-2xl border border-outline p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[24px] font-semibold">{roleLabel}</h2>
                    {grant.system ? <Badge>System role</Badge> : <Badge tone="info">Custom role</Badge>}
                  </div>
                  <p className="mt-1 max-w-[640px] text-[13px] leading-5 text-secondary">{grant.blurb}</p>
                </div>
                {grant.system ? <p className="text-[12px] text-secondary">Protected · cannot be edited</p> : admin ? (
                  <div className="flex gap-2">
                    <Button kind="quiet" onClick={() => setEditing(true)}>Edit role</Button>
                    <Button kind="quiet" onClick={() => setDeleting(true)}>Delete role</Button>
                  </div>
                ) : null}
              </div>
            </div>
            <section className="rounded-2xl border border-outline p-4">
              <h3 className="text-[16px] font-semibold">Members ({members.length})</h3>
              {members.length === 0 ? <p className="mt-2 text-[13px] text-secondary">No one has this role yet. Invite staff or change an existing member’s role.</p> : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {members.map((person) => (
                    <Link key={person.id} href={`/team/staff/${person.id}`} className="inline-flex h-9 items-center gap-2 rounded-full bg-subtle px-3 text-[13px]">
                      <span className="font-medium">{person.initials}</span> {person.name}
                    </Link>
                  ))}
                </div>
              )}
            </section>
            <Matrix grant={grant} />
            <DataAccess grant={grant} />
          </section>
        )}
        {deleting ? <DeleteRoleDialog name={roleLabel} members={members} onClose={() => setDeleting(false)} onDeleted={() => { setDeleting(false); setSelected("super_admin"); }} id={selected} /> : null}
      </div>
    </div>
  );
}

function RoleButton({ name, count, system, selected, onClick }: { name: string; count: number; system?: boolean; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left ${selected ? "bg-selected" : "hover:bg-subtle"}`}>
      <span>
        <span className="block text-[14px] font-medium">{name}</span>
        <span className="block text-[12px] text-secondary">{count} member{count === 1 ? "" : "s"} · {system ? "System role" : "Custom role"}</span>
      </span>
      {system ? <span aria-hidden className="text-[12px]">Protected</span> : null}
    </button>
  );
}

function Matrix({ grant }: { grant: Grant }) {
  let group = "";
  return (
    <section className="overflow-x-auto rounded-2xl border border-outline">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead className="bg-subtle text-[12px] text-secondary">
          <tr>
            <th className="px-4 py-3 font-medium">Module</th>
            <th className="px-3 py-3 font-medium">View</th>
            <th className="px-3 py-3 font-medium">Notify or escalate</th>
            <th className="px-3 py-3 font-medium">Act</th>
          </tr>
        </thead>
        <tbody>
          {MODULE_ROWS.map((row) => {
            const heading = row.group !== group;
            group = row.group;
            return (
              <tr key={row.key} className="border-t border-divider">
                <td className="px-4 py-3">
                  {heading ? <p className="mb-1 text-[11px] font-medium tracking-wide text-muted uppercase">{row.group}</p> : null}
                  <p className="font-medium">{row.name}</p>
                  <p className="text-[12px] text-muted">{row.detail}</p>
                </td>
                <td className="px-3 py-3">{grant.view.includes(row.key) ? <Check /> : <span className="text-muted">—</span>}</td>
                <td className="px-3 py-3">{grant.notify.includes(row.key) ? <Check /> : <span className="text-muted">—</span>}</td>
                <td className="px-3 py-3">{row.act ? <span className="inline-flex rounded-full bg-warning-bg px-2 py-1 text-[12px] font-medium text-warning">Super admin</span> : <span className="text-muted">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function DataAccess({ grant }: { grant: Grant }) {
  return (
    <section className="rounded-2xl border border-outline p-4">
      <h3 className="text-[16px] font-semibold">Data access</h3>
      <p className="mt-1 text-[13px] text-secondary">Account numbers are masked to the last four digits and PINs are never visible to any role.</p>
      <div className="mt-3 flex flex-col gap-3 text-[13px]">
        <div className="flex gap-3 border-t border-divider pt-3">
          <span className="mt-0.5 text-muted">{grant.numbers ? "✓" : "—"}</span>
          <div>
            <p className="font-medium">See full bank account numbers</p>
            <p className="text-[12px] text-muted">Shows complete account numbers on transfers, credits and receipts.</p>
          </div>
        </div>
        <div className="flex gap-3 border-t border-divider pt-3">
          <span className="mt-0.5 text-muted">{grant.export ? "✓" : "—"}</span>
          <div>
            <p className="font-medium">Export data and download receipts</p>
            <p className="text-[12px] text-muted">PDF and CSV exports and credit receipts. Every export is recorded in the audit log.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Check() {
  return <span className="inline-flex size-5 items-center justify-center rounded-full bg-selected text-[12px] text-active" aria-label="Allowed">✓</span>;
}

function CreateRole({ onCancel, onCreated }: { onCancel: () => void; onCreated: (id: string) => void }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [view, setView] = useState<string[]>([]);
  const [notify, setNotify] = useState<string[]>([]);
  const [numbers, setNumbers] = useState(false);
  const [allowExport, setAllowExport] = useState(false);
  const [error, setError] = useState("");

  function toggle(list: string[], key: string, set: (next: string[]) => void) {
    set(list.includes(key) ? list.filter((item) => item !== key) : [...list, key]);
  }

  function save() {
    const trimmed = name.trim();
    if (!trimmed || view.length === 0) { setError(trimmed ? "Choose at least one module." : "Enter a role name."); return; }
    const taken = Object.values(ROLE_LABEL).some((label) => label.toLowerCase() === trimmed.toLowerCase()) || memory.roles.some((role) => role.name.toLowerCase() === trimmed.toLowerCase());
    if (taken) { setError("A role with this name already exists."); return; }
    const id = `role-${memory.roles.length + 1}`;
    memory.roles = [...memory.roles, { id, name: trimmed, description: description.trim(), view, notify: notify.filter((key) => view.includes(key)), numbers, export: allowExport }];
    publish();
    toast({ title: "Role saved in this preview.", body: "It does not change who can sign in." });
    onCreated(id);
  }

  let group = "";
  return (
    <section className="rounded-2xl border border-outline p-4">
      <h2 className="text-[24px] font-semibold">New role</h2>
      <p className="mt-1 text-[13px] text-secondary">Act actions stay with the super admin. This role is stored in the preview only.</p>
      <div className="mt-4 grid gap-3">
        <Field label="Role name *" error={error}>
          <input className={inputClass} value={name} placeholder="e.g. Finance reviewer" onChange={(event) => { setName(event.target.value); setError(""); }} />
        </Field>
        <Field label="Description (optional)">
          <input className={inputClass} value={description} placeholder="What this role is for" onChange={(event) => setDescription(event.target.value)} />
        </Field>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="text-[12px] text-secondary"><tr><th className="py-2 font-medium">Module</th><th className="py-2 font-medium">View</th><th className="py-2 font-medium">Notify or escalate</th><th className="py-2 font-medium">Act</th></tr></thead>
          <tbody>
            {MODULE_ROWS.map((row) => {
              const heading = row.group !== group;
              group = row.group;
              return (
                <tr key={row.key} className="border-t border-divider">
                  <td className="py-2 pr-3">
                    {heading ? <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{row.group}</p> : null}
                    <p className="font-medium">{row.name}</p>
                    <p className="text-[12px] text-muted">{row.detail}</p>
                  </td>
                  <td><Choice on={view.includes(row.key)} onClick={() => toggle(view, row.key, setView)} label={`View ${row.name}`} /></td>
                  <td>{NOTIFY_KEYS.includes(row.key) ? <Choice on={notify.includes(row.key)} onClick={() => toggle(notify, row.key, setNotify)} label={`Notify ${row.name}`} /> : <span className="text-muted">—</span>}</td>
                  <td>{row.act ? <span className="inline-flex rounded-full bg-warning-bg px-2 py-1 text-[12px] font-medium text-warning">Super admin</span> : <span className="text-muted">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <Choice on={numbers} onClick={() => setNumbers((value) => !value)} label="See full bank account numbers" />
        <Choice on={allowExport} onClick={() => setAllowExport((value) => !value)} label="Export data and download receipts" />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-subtle px-3 py-3">
        <p className="text-[13px] text-secondary">Choose a name and at least one module.</p>
        <div className="flex gap-2">
          <Button kind="quiet" onClick={onCancel}>Cancel</Button>
          <Button kind="primary" onClick={save}>Create role</Button>
        </div>
      </div>
    </section>
  );
}

function EditRole({ id, onCancel, onSaved }: { id: string; onCancel: () => void; onSaved: () => void }) {
  const toast = useToast();
  const current = grantFor(id);
  const [view, setView] = useState<string[]>(current.view);
  const [notify, setNotify] = useState<string[]>(current.notify);
  const [numbers, setNumbers] = useState(current.numbers);
  const [allowExport, setAllowExport] = useState(current.export);
  function toggle(list: string[], key: string, set: (next: string[]) => void) {
    set(list.includes(key) ? list.filter((item) => item !== key) : [...list, key]);
  }
  function save() {
    if (view.length === 0) return;
    const next = { ...current, view, notify: notify.filter((key) => view.includes(key)), numbers, export: allowExport };
    if (memory.grants[id]) memory.grants[id] = next;
    else memory.roles = memory.roles.map((role) => role.id === id ? { ...role, description: next.blurb, view: next.view, notify: next.notify, numbers, export: allowExport } : role);
    publish();
    toast({ title: "Role saved in this preview.", body: "Who can sign in was not changed." });
    onSaved();
  }
  let group = "";
  return (
    <section className="rounded-2xl border border-outline p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[24px] font-semibold">{roleName(id)}</h2>
        <Badge tone="info">Custom role</Badge>
      </div>
      <p className="mt-1 text-[13px] text-secondary">{current.blurb}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="text-[12px] text-secondary"><tr><th className="py-2 font-medium">Module</th><th className="py-2 font-medium">View</th><th className="py-2 font-medium">Notify or escalate</th><th className="py-2 font-medium">Act</th></tr></thead>
          <tbody>
            {MODULE_ROWS.map((row) => {
              const heading = row.group !== group;
              group = row.group;
              return (
                <tr key={row.key} className="border-t border-divider">
                  <td className="py-2 pr-3">
                    {heading ? <p className="text-[11px] font-medium tracking-wide text-muted uppercase">{row.group}</p> : null}
                    <p className="font-medium">{row.name}</p>
                    <p className="text-[12px] text-muted">{row.detail}</p>
                  </td>
                  <td><Choice on={view.includes(row.key)} onClick={() => toggle(view, row.key, setView)} label={`View ${row.name}`} /></td>
                  <td>{NOTIFY_KEYS.includes(row.key) ? <Choice on={notify.includes(row.key)} onClick={() => toggle(notify, row.key, setNotify)} label={`Notify ${row.name}`} /> : <span className="text-muted">—</span>}</td>
                  <td>{row.act ? <span className="inline-flex rounded-full bg-warning-bg px-2 py-1 text-[12px] font-medium text-warning">Super admin</span> : <span className="text-muted">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <Choice on={numbers} onClick={() => setNumbers((value) => !value)} label="See full bank account numbers" />
        <Choice on={allowExport} onClick={() => setAllowExport((value) => !value)} label="Export data and download receipts" />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-subtle px-3 py-3">
        <p className="text-[13px] text-secondary">You have unsaved changes to {roleName(id)}.</p>
        <div className="flex gap-2">
          <Button kind="quiet" onClick={onCancel}>Cancel</Button>
          <Button kind="primary" onClick={save}>Save changes</Button>
        </div>
      </div>
    </section>
  );
}

function DeleteRoleDialog({ id, name, members, onClose, onDeleted }: { id: string; name: string; members: Person[]; onClose: () => void; onDeleted: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  if (members.length > 0) {
    const names = members.map((person) => person.name).join(" and ");
    return (
      <TeamDialog title={`Delete ${name}?`} onClose={onClose}>
        <p className="text-[13px] text-secondary">Custom role · {members.length} member{members.length === 1 ? "" : "s"}</p>
        <div className="mt-3 rounded-xl bg-warning-bg px-3 py-3 text-[13px] text-secondary">
          <p>{name} still has {members.length} member{members.length === 1 ? "" : "s"}: {names}.</p>
          <p className="mt-1">Move them to another role before deleting, or this role can’t be removed.</p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button kind="quiet" onClick={onClose}>Close</Button>
          <Link href="/team/staff" className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-[14px] font-medium text-white">View staff members</Link>
        </div>
      </TeamDialog>
    );
  }
  return (
    <TeamDialog title={`Delete ${name}?`} onClose={onClose}>
      <p className="text-[13px] text-secondary">Custom role · 0 members</p>
      <div className="mt-3 rounded-xl bg-warning-bg px-3 py-3 text-[13px] text-secondary">
        <p>The role is removed and can’t be restored.</p>
        <p>No one loses access, because no one has this role.</p>
        <p>The role’s history stays in the audit log.</p>
      </div>
      <Field label="Reason *" error={error}>
        <input className={inputClass} value={reason} placeholder="Role is no longer needed" onChange={(event) => { setReason(event.target.value); setError(""); }} />
      </Field>
      <p className="mt-2 text-[12px] text-muted">Recorded in the audit log as Shai Hulud, with the date and time you confirm. This preview does not delete a live role.</p>
      <div className="mt-4 flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button kind="primary" onClick={() => {
          if (!reason.trim()) { setError("Add a reason."); return; }
          if (memory.grants[id]) memory.removed = [...memory.removed, id];
          else memory.roles = memory.roles.filter((role) => role.id !== id);
          publish();
          toast({ title: "Role removed from this preview.", body: "A live role was not deleted." });
          onDeleted();
        }}>Delete role</Button>
      </div>
    </TeamDialog>
  );
}

function TeamDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-[520px] overflow-auto rounded-[18px] border border-border bg-white p-5 shadow-lg" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[20px] font-semibold leading-7">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full bg-inset px-3 text-[13px] font-medium">Close</button>
        </div>
        <div className="mt-3 flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}

function SuspendDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  return (
    <TeamDialog title={`Suspend access for ${person.name}`} onClose={onClose}>
      <p className="text-[13px] text-secondary">{roleName(person.role)} · {person.email}</p>
      <div className="rounded-xl bg-warning-bg px-3 py-3 text-[13px] text-secondary">
        <p>They can’t sign in until access is reinstated.</p>
        <p>Their open sessions end immediately.</p>
        <p>Items they raised stay with the team.</p>
      </div>
      <Field label="Reason *" error={error}>
        <input className={inputClass} value={reason} placeholder="Under review" onChange={(event) => { setReason(event.target.value); setError(""); }} />
      </Field>
      <p className="text-[12px] text-muted">Recorded in the audit log as Shai Hulud, with the date and time you confirm. This preview does not lock a live account.</p>
      <div className="flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button className="!border-[#80570c] !bg-[#80570c] !text-white" onClick={() => {
          if (!reason.trim()) { setError("Add a reason."); return; }
          patch(person.id, { status: "Suspended", suspendedOn: "28 Nov 2026", reason: "By Shai Hulud", review: reason.trim(), sessions: "0 devices" });
          toast({ title: "Suspension recorded in this preview.", body: PREVIEW });
          onClose();
        }}>Suspend access</Button>
      </div>
    </TeamDialog>
  );
}

function Choice({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={`inline-flex size-4 items-center justify-center rounded border ${on ? "border-active bg-active text-white" : "border-border bg-white"}`}>
      {on ? <span className="text-[10px] leading-none">✓</span> : null}
    </button>
  );
}

function InviteDialog({ people, onClose }: { people: Person[]; onClose: () => void }) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("support_agent");
  const [error, setError] = useState("");
  const options = [...(Object.keys(BUILTIN) as RoleId[]).filter((id) => id !== "super_admin" && !memory.removed.includes(id)), ...memory.roles.map((item) => item.id)];

  function send() {
    const value = email.trim().toLowerCase();
    if (!isEmail(value)) { setError("Enter a work email like name@wageet.example."); return; }
    if (people.some((person) => person.email.toLowerCase() === value)) { setError("This email already has access."); return; }
    const local = value.split("@")[0] ?? "colleague";
    const name = local.split(/[._-]/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ") || "Invited colleague";
    const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    memory.people = [...memory.people, { id: `ST-${String(memory.people.length + 1).padStart(2, "0")}`, name, initials, email: value, role, status: "Invited", lastActive: "Not signed in yet", joined: "Invite sent 28 Nov", setBy: "Shai Hulud · 28 Nov 2026", lastSignIn: "Not signed in yet", twoStep: "Not set", sessions: "None", passwordChanged: "Not set", activity: [] }];
    publish();
    toast({ title: "Invitation recorded in this preview.", body: "No email was sent." });
    onClose();
  }

  return (
    <TeamDialog title="Invite staff" onClose={onClose}>
      <p className="text-[13px] text-secondary">They get access to Wageet internal only. The invitation expires in 7 days.</p>
      <Field label="Work email *" error={error}>
        <input className={inputClass} value={email} placeholder="name@wageet.example" onChange={(event) => { setEmail(event.target.value); setError(""); }} />
      </Field>
      <Field label="Role *">
        <select className={inputClass} value={role} onChange={(event) => setRole(event.target.value)}>
          {options.map((id) => <option key={id} value={id}>{roleName(id)}</option>)}
        </select>
      </Field>
      <p className="rounded-xl bg-subtle px-3 py-2 text-[12px] leading-4 text-secondary">{roleSummary(role)}</p>
      <div className="flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button kind="primary" onClick={send}>Send invitation</Button>
      </div>
    </TeamDialog>
  );
}

function EditDialog({ person, people, onClose }: { person: Person; people: Person[]; onClose: () => void }) {
  const toast = useToast();
  const [email, setEmail] = useState(person.email);
  const [error, setError] = useState("");
  function save() {
    const value = email.trim().toLowerCase();
    if (!isEmail(value)) { setError("Enter a work email like name@wageet.example."); return; }
    if (people.some((item) => item.id !== person.id && item.email.toLowerCase() === value)) { setError("This email already has access."); return; }
    patch(person.id, { email: value });
    toast({ title: "Details saved in this preview.", body: "Sign-in was not changed." });
    onClose();
  }
  return (
    <Modal title="Edit staff member" description={`${person.name} keeps the same role.`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Field label="Work email *" error={error}>
          <input className={inputClass} value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button kind="quiet" onClick={onClose}>Cancel</Button>
          <Button kind="primary" onClick={save}>Save</Button>
        </div>
        <p className="text-[12px] text-muted">{PREVIEW}</p>
      </div>
    </Modal>
  );
}

function RoleDialog({ person, onClose }: { person: Person; onClose: () => void }) {
  const toast = useToast();
  const [role, setRole] = useState(person.role === "super_admin" ? "support_agent" : person.role);
  const options = [...(Object.keys(BUILTIN) as RoleId[]).filter((id) => id !== "super_admin" && !memory.removed.includes(id)), ...memory.roles.map((item) => item.id)];
  return (
    <Modal title="Change role" description="Super admin stays with one person. Use Transfer to move it." onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Field label="Role *">
          <select className={inputClass} value={role} onChange={(event) => setRole(event.target.value)}>
            {options.map((id) => <option key={id} value={id}>{roleName(id)}</option>)}
          </select>
        </Field>
        <p className="text-[12px] leading-4 text-secondary">{grantFor(role).blurb}</p>
        <div className="flex justify-end gap-2">
          <Button kind="quiet" onClick={onClose}>Cancel</Button>
          <Button kind="primary" onClick={() => { patch(person.id, { role, setBy: "Shai Hulud · 28 Nov 2026" }); toast({ title: "Role updated in this preview.", body: "Access was not changed at an identity provider." }); onClose(); }}>Save</Button>
        </div>
      </div>
    </Modal>
  );
}

function TransferDialog({ people, onClose }: { people: Person[]; onClose: () => void }) {
  const toast = useToast();
  const candidates = people.filter((person) => person.status === "Active" && person.role !== "super_admin");
  const [target, setTarget] = useState(candidates[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  return (
    <Modal title="Transfer super admin access" description="Only one person can hold super admin. This records a request and does not move access." onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Field label="Transfer to *">
          <select className={inputClass} value={target} onChange={(event) => setTarget(event.target.value)}>
            {candidates.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
          </select>
        </Field>
        <Field label="Reason *" error={error}>
          <textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => { setReason(event.target.value); setError(""); }} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button kind="quiet" onClick={onClose}>Cancel</Button>
          <Button kind="primary" onClick={() => { if (!reason.trim() || !target) { setError("Add a reason."); return; } toast({ title: "Transfer requested in this preview.", body: `${people.find((person) => person.id === target)?.name ?? "They"} did not receive super admin access.` }); onClose(); }}>Request transfer</Button>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmDialog({ title, body, confirm, danger, onClose, onConfirm }: { title: string; body: string; confirm: string; danger?: boolean; onClose: () => void; onConfirm: () => string }) {
  const toast = useToast();
  return (
    <Modal title={title} description={body} onClose={onClose}>
      <div className="flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button kind={danger ? "danger" : "primary"} onClick={() => { const message = onConfirm(); toast({ title: message, body: PREVIEW }); }}>{confirm}</Button>
      </div>
    </Modal>
  );
}

function ReasonDialog({ title, body, confirm, danger, onClose, onConfirm }: { title: string; body: string; confirm: string; danger?: boolean; onClose: () => void; onConfirm: (reason: string) => string }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  return (
    <Modal title={title} description={body} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <Field label="Reason *" error={error}>
          <textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => { setReason(event.target.value); setError(""); }} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button kind="quiet" onClick={onClose}>Cancel</Button>
          <Button kind={danger ? "danger" : "primary"} onClick={() => { if (!reason.trim()) { setError("Add a reason."); return; } toast({ title: onConfirm(reason.trim()), body: PREVIEW }); onClose(); }}>{confirm}</Button>
        </div>
      </div>
    </Modal>
  );
}

function FilterMenu({ label, options, onChange }: { label: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)} className="inline-flex h-10 min-w-[160px] items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
        {label}
        <Image src="/icons/imgIconsPackDown.svg" alt="" width={16} height={16} unoptimized />
      </button>
      {open ? (
        <div id={id} role="menu" className="absolute right-0 z-30 mt-2 max-h-72 min-w-[220px] overflow-auto rounded-xl border border-border bg-white p-1 shadow-md">
          {options.map((option) => (
            <button key={option} type="button" role="menuitem" onClick={() => { onChange(option); setOpen(false); }} className={`flex min-h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === label ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ExportMenu({ open, setOpen, onPdf, onCsv }: { open: boolean; setOpen: (open: boolean) => void; onPdf: () => void; onCsv: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [setOpen]);
  return (
    <div className="relative" ref={ref}>
      <Button kind="secondary" onClick={() => setOpen(!open)}>Export</Button>
      {open ? (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-[260px] rounded-xl border border-border bg-white p-1 shadow-md">
          <button type="button" role="menuitem" onClick={onPdf} className="flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-subtle">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-error-bg text-[10px] font-semibold text-error">PDF</span>
            <span><span className="block text-[13px] font-medium">PDF document</span><span className="block text-[12px] text-muted">Share or print this list</span></span>
          </button>
          <button type="button" role="menuitem" onClick={onCsv} className="flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-subtle">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-success-bg text-[10px] font-semibold text-success">CSV</span>
            <span><span className="block text-[13px] font-medium">Spreadsheet CSV</span><span className="block text-[12px] text-muted">Open the data in a spreadsheet</span></span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { isApiConfigured } from "./api/client";
import {
  accounts as seedAccounts,
  announcements as seedAnnouncements,
  auditSeed,
  batches as seedBatches,
  cycles as seedCycles,
  employees as seedEmployees,
  integrations as seedIntegrations,
  organisations as seedOrganisations,
  orgRules as seedRules,
  reconItems as seedRecon,
  sources as seedSources,
  staff as seedStaff,
  templates as seedTemplates,
  tickets as seedTickets,
  transactions as seedTransactions,
  withdrawals as seedWithdrawals,
} from "./mock/seed";
import { can } from "./permissions";
import type {
  ActionId,
  Announcement,
  AuditEvent,
  EarningsBatch,
  EarningsSourceRecord,
  Employee,
  FundingAccount,
  Integration,
  Organisation,
  OrgRule,
  PayrollCycle,
  PreviewResult,
  ReconItem,
  RoleId,
  SessionUser,
  StaffMember,
  SupportTicket,
  Template,
  Transaction,
  Withdrawal,
} from "./types";

export interface SettingsState {
  name: string;
  supportEmail: string;
  supportPhone: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  cutoff: string;
  maintenance: string;
  maintenanceAnnouncement: string;
  idleMinutes: number;
  failedAttempts: number;
  lockMinutes: number;
  resetMinutes: number;
  termsVersion: string;
  privacyVersion: string;
  auditYears: number;
  archiveDays: number;
  withdrawalsPaused: boolean;
  pauseReason: string;
  pauseBanner: string;
  primaryRoutePaused: boolean;
  backupRoutePaused: boolean;
  supportAmberHours: number;
  supportRedHours: number;
  closeAfterDays: number;
  credentialDays: number;
  keyMonths: number;
  webhookFailures: number;
  stuckPayoutMinutes: number;
  sourceOverdueHours: number;
  unmatchedHours: number;
  accessCap: number;
}

const initialSettings: SettingsState = {
  name: "Wageet",
  supportEmail: "support@wageet.example",
  supportPhone: "+234 700 000 0000",
  timezone: "Africa/Lagos · WAT (UTC+01:00)",
  currency: "Nigerian naira (₦)",
  dateFormat: "1 Dec 2026",
  cutoff: "23:59 WAT",
  maintenance: "5 Dec 2026, 01:00–03:00 WAT",
  maintenanceAnnouncement: "Scheduled maintenance on 5 Dec",
  idleMinutes: 30,
  failedAttempts: 3,
  lockMinutes: 15,
  resetMinutes: 60,
  termsVersion: "2.1",
  privacyVersion: "3.0",
  auditYears: 7,
  archiveDays: 30,
  withdrawalsPaused: false,
  pauseReason: "",
  pauseBanner: "We’re fixing a problem with payouts. New withdrawals are paused.",
  primaryRoutePaused: false,
  backupRoutePaused: false,
  supportAmberHours: 1,
  supportRedHours: 4,
  closeAfterDays: 7,
  credentialDays: 14,
  keyMonths: 11,
  webhookFailures: 3,
  stuckPayoutMinutes: 30,
  sourceOverdueHours: 2,
  unmatchedHours: 24,
  accessCap: 70,
};

const defaultSession: SessionUser = {
  staffId: "ST-01",
  name: "Shai Hulud",
  email: "shai.hulud@wageet.example",
  role: "super_admin",
  title: "Platform owner",
  initials: "SH",
};

interface AdminState {
  organisations: Organisation[];
  employees: Employee[];
  withdrawals: Withdrawal[];
  batches: EarningsBatch[];
  sources: EarningsSourceRecord[];
  cycles: PayrollCycle[];
  accounts: FundingAccount[];
  transactions: Transaction[];
  recon: ReconItem[];
  tickets: SupportTicket[];
  rules: OrgRule[];
  integrations: Integration[];
  announcements: Announcement[];
  templates: Template[];
  staff: StaffMember[];
  audit: AuditEvent[];
  settings: SettingsState;
  session: SessionUser | null;
}

function preview(message: string): PreviewResult {
  return { ok: true, simulated: true, message };
}

function denied(): PreviewResult {
  return { ok: false, simulated: true, message: "Your role cannot perform this action." };
}

type Store = AdminState & {
  apiConfigured: boolean;
  signIn: (email: string) => PreviewResult;
  signOut: () => void;
  guard: (action: ActionId) => PreviewResult | null;
  record: (event: Omit<AuditEvent, "id" | "day" | "at">) => void;
  inviteOrganisation: (input: { name: string; email: string; owner: string; ownerEmail: string; source: Organisation["source"] }) => PreviewResult;
  updateOrganisation: (id: string, patch: Partial<Organisation>) => PreviewResult;
  setOrganisationStatus: (id: string, status: Organisation["status"], note: string) => PreviewResult;
  restoreOrganisation: (id: string) => PreviewResult;
  deleteOrganisation: (id: string) => PreviewResult;
  resetEmployerPassword: (id: string) => PreviewResult;
  setEmployeeAccess: (id: string, scope: "account" | "workplace", mode: "restrict" | "restore", reason: string) => PreviewResult;
  notifyEmployer: (orgId: string, about: string) => PreviewResult;
  updateBatch: (id: string, status: EarningsBatch["status"], note: string) => PreviewResult;
  updateSource: (id: string, patch: Partial<EarningsSourceRecord>, note: string) => PreviewResult;
  resolveRecon: (id: string, note: string) => PreviewResult;
  replyTicket: (id: string, message: string) => PreviewResult;
  assignTicket: (id: string, assignee: string) => PreviewResult;
  updateRule: (orgId: string, patch: Partial<OrgRule>) => PreviewResult;
  updateCap: (cap: number) => PreviewResult;
  toggleIntegration: (id: string) => PreviewResult;
  saveAnnouncement: (item: Announcement) => PreviewResult;
  setAnnouncementStatus: (id: string, status: Announcement["status"]) => PreviewResult;
  saveTemplate: (id: string, body: string) => PreviewResult;
  inviteStaff: (input: { name: string; email: string; role: RoleId }) => PreviewResult;
  updateStaff: (id: string, patch: Partial<StaffMember>, note: string) => PreviewResult;
  updateSettings: (patch: Partial<SettingsState>, note: string) => PreviewResult;
};

const AdminContext = createContext<Store | null>(null);

let auditCounter = auditSeed.length;

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminState>({
    organisations: seedOrganisations,
    employees: seedEmployees,
    withdrawals: seedWithdrawals,
    batches: seedBatches,
    sources: seedSources,
    cycles: seedCycles,
    accounts: seedAccounts,
    transactions: seedTransactions,
    recon: seedRecon,
    tickets: seedTickets,
    rules: seedRules,
    integrations: seedIntegrations,
    announcements: seedAnnouncements,
    templates: seedTemplates,
    staff: seedStaff,
    audit: auditSeed,
    settings: initialSettings,
    session: defaultSession,
  });

  const api = useMemo<Store>(() => {
    const session = state.session;

    const record: Store["record"] = (event) => {
      auditCounter += 1;
      const entry: AuditEvent = { ...event, id: `AU-${auditCounter}`, day: "3 Dec", at: "00:57" };
      setState((current) => ({ ...current, audit: [entry, ...current.audit] }));
    };

    const guard = (action: ActionId): PreviewResult | null => {
      if (!session) return { ok: false, simulated: true, message: "Sign in to continue." };
      if (!can(session.role, action)) return denied();
      if (isApiConfigured()) return null;
      return null;
    };

    const act = (action: ActionId, message: string, mutate: (current: AdminState) => AdminState, auditEvent?: Omit<AuditEvent, "id" | "day" | "at">) => {
      const blocked = guard(action);
      if (blocked && !blocked.ok) return blocked;
      setState((current) => mutate(current));
      if (auditEvent && session) {
        auditCounter += 1;
        const entry: AuditEvent = { ...auditEvent, id: `AU-L${auditCounter}`, day: "3 Dec", at: "Now" };
        setState((current) => ({ ...current, audit: [entry, ...current.audit] }));
      }
      return preview(message);
    };

    return {
      ...state,
      apiConfigured: isApiConfigured(),
      record,
      guard,
      signIn: (email) => {
        const person = state.staff.find((member) => member.email.toLowerCase() === email.trim().toLowerCase());
        if (!person || person.status === "Archived" || person.status === "Suspended") {
          return { ok: false, simulated: true, message: person ? "This staff account cannot sign in." : "No Wageet staff account uses that email." };
        }
        if (person.status === "Invited") {
          return { ok: false, simulated: true, message: "This invitation has not been accepted." };
        }
        const titles: Record<RoleId, string> = {
          super_admin: "Platform owner",
          support_agent: "Support agent",
          payments_operations: "Payments operations",
          employer_onboarding: "Employer onboarding",
          compliance_reviewer: "Compliance reviewer",
        };
        setState((current) => ({
          ...current,
          session: { staffId: person.id, name: person.name, email: person.email, role: person.role, title: titles[person.role], initials: person.initials },
        }));
        return preview(`Signed in as ${person.name}. This is a local preview session.`);
      },
      signOut: () => setState((current) => ({ ...current, session: null })),
      inviteOrganisation: (input) =>
        act("org.invite", `${input.name} was added to this preview. No invitation was sent to Wageet.`, (current) => ({
          ...current,
          organisations: [
            {
              id: `WG-ORG-${100 + current.organisations.length}`,
              name: input.name,
              initials: input.name.slice(0, 2).toUpperCase(),
              status: "onboarding",
              employees: 0,
              balance: 0,
              source: input.source,
              attention: "Invite pending",
              attentionTone: "neutral",
              email: input.email,
              owner: input.owner,
              timezone: "Africa/Lagos",
              nextPayday: "Not scheduled",
              fundingMethod: "Permanent account",
              fundingStatus: "Pending",
              lowBalance: 0,
              unmatched: 0,
              paidThisWeek: 0,
              attempts: 0,
              processing: 0,
              failed: 0,
              allowance: Math.min(50, current.settings.accessCap),
              lastDeposit: "—",
              pendingTopUp: "—",
            },
            ...current.organisations,
          ],
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Invited organisation",
          area: "Organisations",
          resource: input.name,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: "Preview only. The employer was not emailed.",
        }),
      updateOrganisation: (id, patch) =>
        act("org.edit", "Organisation details were updated in this preview.", (current) => ({
          ...current,
          organisations: current.organisations.map((org) => (org.id === id ? { ...org, ...patch } : org)),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated organisation",
          area: "Organisations",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      setOrganisationStatus: (id, status, note) =>
        act(status === "live" ? "org.restore" : "org.suspend", status === "suspended" ? "Organisation access was suspended in this preview." : "Organisation status was updated in this preview.", (current) => ({
          ...current,
          organisations: current.organisations.map((org) => org.id === id ? { ...org, status, attention: status === "suspended" ? "Suspended" : org.attention, attentionTone: status === "suspended" ? "danger" : org.attentionTone, suspendReason: status === "suspended" ? note : undefined, suspendActor: status === "suspended" ? session?.name ?? "Shai Hulud" : undefined, suspendedAt: status === "suspended" ? "28 Nov 2026, 10:45 WAT" : undefined } : org),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: status === "suspended" ? "Suspended organisation" : "Updated organisation status",
          area: "Organisations",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: note,
        }),
      restoreOrganisation: (id) =>
        act("org.restore", "Organisation was restored from the archive in this preview.", (current) => ({
          ...current,
          organisations: current.organisations.map((org) => {
            if (org.id !== id) return org;
            const status: Organisation["status"] = org.previousAccess === "Suspended" ? "suspended" : org.previousAccess === "Onboarding" ? "onboarding" : "live";
            return { ...org, status, attention: status === "suspended" ? "Access blocked" : status === "onboarding" ? "Setup pending" : "No issues", attentionTone: status === "suspended" ? "danger" : status === "onboarding" ? "warning" : "ok", deletedOn: undefined, removalDate: undefined };
          }),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Restored organisation",
          area: "Organisations",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      deleteOrganisation: (id) => {
        const accessLabel = { live: "Live", onboarding: "Onboarding", suspended: "Suspended", archived: "Archived" } as const;
        return act("org.delete", "Organisation moved to the archive in this preview. It was not deleted from Wageet.", (current) => ({
          ...current,
          organisations: current.organisations.map((item) => item.id === id ? { ...item, status: "archived", attention: "Archived", attentionTone: "neutral", deletedOn: "28 Nov 2026", removalDate: "28 Dec 2026", previousAccess: accessLabel[item.status] } : item),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Archived organisation",
          area: "Organisations",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only. Removal is scheduled, not executed.",
        });
      },
      resetEmployerPassword: (id) =>
        act("org.reset", "A reset link was recorded in this preview. No email was sent.", (current) => current, {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Sent password reset link",
          area: "Sign-in & access",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only. No message left Wageet.",
        }),
      setEmployeeAccess: (id, scope, mode, reason) =>
        act(mode === "restore" ? "employee.restore" : "employee.restrict", mode === "restrict" ? "Access was restricted in this preview." : "Access was restored in this preview.", (current) => ({
          ...current,
          employees: current.employees.map((employee) => {
            if (employee.id !== id) return employee;
            if (mode === "restore") {
              return { ...employee, accountAccess: "Active", workplaceAccess: "All active", attention: "No issues", attentionTone: "ok", eligible: "Eligible." };
            }
            if (scope === "account") {
              return { ...employee, accountAccess: "Restricted", attention: "Platform restriction", attentionTone: "danger", eligible: reason };
            }
            return { ...employee, workplaceAccess: "Restricted", attention: "Workplace restricted", attentionTone: "warning", eligible: reason };
          }),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: mode === "restrict" ? "Restricted employee access" : "Restored employee access",
          area: "Employees",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: reason,
        }),
      notifyEmployer: (orgId, about) =>
        act("earnings.notify", "Notification recorded in this preview. The employer was not contacted.", (current) => current, {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Notified employer",
          area: "Earnings",
          resource: orgId,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: about,
        }),
      updateBatch: (id, status, note) =>
        act(status === "Awaiting confirmation" ? "earnings.return" : "earnings.revalidate", note, (current) => ({
          ...current,
          batches: current.batches.map((batch) => batch.id === id ? { ...batch, status, issue: status === "Confirmed" ? undefined : note } : batch),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated earnings batch",
          area: "Earnings",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      updateSource: (id, patch, note) =>
        act(patch.health === "Paused" ? "source.pause" : "source.resync", note, (current) => ({
          ...current,
          sources: current.sources.map((source) => source.id === id ? { ...source, ...patch } : source),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated earnings source",
          area: "Earnings",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: note,
        }),
      resolveRecon: (id, note) =>
        act(note.includes("match") ? "funding.match" : "recon.resolve", "The item was marked resolved in this preview. No money moved.", (current) => ({
          ...current,
          recon: current.recon.map((item) => item.id === id ? { ...item, status: "Resolved" } : item),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Resolved reconciliation item",
          area: "Transactions",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: note,
        }),
      replyTicket: (id, message) =>
        act("support.reply", "Reply saved in this preview. It was not sent to the requester.", (current) => ({
          ...current,
          tickets: current.tickets.map((ticket) => ticket.id === id ? { ...ticket, status: "Waiting", waiting: "Replied" } : ticket),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Replied to support request",
          area: "Support",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: message,
        }),
      assignTicket: (id, assignee) =>
        act("support.assign", "Assignee updated in this preview.", (current) => ({
          ...current,
          tickets: current.tickets.map((ticket) => ticket.id === id ? { ...ticket, assignee } : ticket),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Assigned support request",
          area: "Support",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: assignee,
        }),
      updateRule: (orgId, patch) =>
        act("policy.edit", "Organisation limits were saved in this preview.", (current) => ({
          ...current,
          rules: current.rules.map((rule) => rule.orgId === orgId ? { ...rule, ...patch, status: (patch.access ?? rule.access) >= current.settings.accessCap ? "At cap" : "Within cap" } : rule),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated organisation rules",
          area: "Policies",
          resource: orgId,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      updateCap: (cap) =>
        act("rules.edit", "The platform access cap was saved in this preview.", (current) => ({
          ...current,
          settings: { ...current.settings, accessCap: cap },
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated platform access cap",
          area: "Policies",
          resource: `${cap}%`,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      toggleIntegration: (id) =>
        act("integration.pause", "Connection status was updated in this preview. Nothing was paused at the provider.", (current) => ({
          ...current,
          integrations: current.integrations.map((item) => item.id === id ? { ...item, paused: !item.paused } : item),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated integration",
          area: "Integrations",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      saveAnnouncement: (item) =>
        act("announcement.send", item.status === "Draft" ? "Draft saved in this preview." : "Announcement scheduled in this preview. Nobody was notified.", (current) => ({
          ...current,
          announcements: [item, ...current.announcements.filter((existing) => existing.id !== item.id)],
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: item.status === "Draft" ? "Saved announcement draft" : "Scheduled announcement",
          area: "Communications",
          resource: item.title,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      setAnnouncementStatus: (id, status) =>
        act("announcement.send", status === "Cancelled" ? "Sending was cancelled in this preview." : "Announcement updated in this preview.", (current) => ({
          ...current,
          announcements: current.announcements.map((item) => item.id === id ? { ...item, status } : item),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated announcement",
          area: "Communications",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: status,
        }),
      saveTemplate: (id, body) =>
        act("template.edit", "Template saved in this preview. Live messages were not changed.", (current) => ({
          ...current,
          templates: current.templates.map((template) => template.id === id ? { ...template, body, status: "Active", edited: "3 Dec 2026" } : template),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Saved notification template",
          area: "Communications",
          resource: id,
          sensitivity: "Standard",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      inviteStaff: (input) =>
        act("staff.invite", "Invitation recorded in this preview. No email was sent.", (current) => ({
          ...current,
          staff: [...current.staff, { id: `ST-${current.staff.length + 1}`, name: input.name, initials: input.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase(), email: input.email, role: input.role, access: "Pending", status: "Invited", lastActive: "Invite pending" }],
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Invited staff member",
          area: "People & roles",
          resource: input.email,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only.",
        }),
      updateStaff: (id, patch, note) => {
        const action: ActionId = patch.status === "Suspended" || patch.status === "Active" ? "staff.suspend" : patch.role ? "staff.role" : patch.status === "Archived" ? "staff.delete" : "staff.edit";
        return act(action, note, (current) => ({
          ...current,
          staff: current.staff.map((member) => member.id === id ? { ...member, ...patch } : member).filter((member) => !(patch.status === "Archived" && member.id === id && note.includes("permanently") ? false : false)),
        }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: note,
          area: "People & roles",
          resource: id,
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: "Preview only.",
        });
      },
      updateSettings: (patch, note) => {
        const action: ActionId = patch.withdrawalsPaused !== undefined || patch.primaryRoutePaused !== undefined ? "controls.pause" : patch.supportAmberHours !== undefined ? "thresholds.edit" : "settings.edit";
        return act(action, note, (current) => ({ ...current, settings: { ...current.settings, ...patch } }), {
          actor: session?.name ?? "Staff",
          actorRole: "Staff",
          action: "Updated platform settings",
          area: "Settings",
          resource: "Platform settings",
          sensitivity: "Sensitive",
          outcome: "Completed",
          detail: note,
        });
      },
    };
  }, [state]);

  return <AdminContext.Provider value={api}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin must be used within AdminProvider");
  return value;
}

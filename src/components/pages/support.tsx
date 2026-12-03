"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { downloadCsv, paginate } from "@/lib/format";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { AttentionTone, RoleId } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

type Priority = "Urgent" | "High" | "Normal";
type Queue = "needs" | "waiting" | "resolved";
type Note = { author: string; role: string; initials: string; at: string; body: string; kind: "requester" | "reply" | "internal"; attachment?: string };
type Ticket = {
  id: string;
  subject: string;
  requester: string;
  role: string;
  initials: string;
  topic: string;
  assignee: string;
  assigneeInitials: string;
  priority: Priority;
  waiting: string;
  waitingTone: AttentionTone;
  waitingDetail: string;
  queue: Queue;
  orgId?: string;
  orgName: string;
  channel: string;
  opened: string;
  kind: "Employer request" | "Employee report";
  escalated?: { by: string; at: string; because: string; note: string };
  resolvedBy?: string;
  resolvedAt?: string;
  duration?: string;
  related?: { label: string; value: string; href: string }[];
  notes: Note[];
};

const ORG: Record<string, string> = {
  "Acme Foods Ltd": "WG-ORG-001",
  "Cedar Logistics": "WG-ORG-002",
  "Havilah Retail": "WG-ORG-003",
  "Atlas Manufacturing": "WG-ORG-005",
  "Brightpath Education": "WG-ORG-006",
  "Evergreen Foods Ltd": "WG-ORG-009",
  "Kano Textiles": "WG-ORG-012",
};

function ask(author: string, role: string, initials: string, at: string, body: string, attachment?: string): Note {
  return { author, role, initials, at, body, kind: "requester", attachment };
}

const TICKETS: Ticket[] = [
  {
    id: "WGT-1051", subject: "Withdrawal failed but I was charged", requester: "Mariam Bello", role: "Employee · Acme Foods Ltd", initials: "MB", topic: "Withdrawal", assignee: "Unassigned", assigneeInitials: "", priority: "Urgent", waiting: "4 h 20 min", waitingTone: "danger", waitingDetail: "Since the report at 16:49 WAT.", queue: "needs", orgId: "WG-ORG-001", orgName: "Acme Foods Ltd", channel: "Employee app", opened: "30 Nov 2026, 16:49 WAT", kind: "Employee report",
    related: [{ label: "Transaction", value: "WGT-009409", href: "/transactions/WGT-009409" }, { label: "Payout review", value: "WG-RV-009409", href: "/transactions/reconciliation" }, { label: "Organisation", value: "Acme Foods Ltd", href: "/organisations/WG-ORG-001" }],
    notes: [ask("Mariam Bello", "Employee · Acme Foods Ltd", "MB", "30 Nov 2026, 16:49 WAT", "My withdrawal of ₦8,000 failed, but the amount still left my account.", "bank-debit-screenshot.png")],
  },
  {
    id: "WGT-1040", subject: "Funding transfer missing", requester: "Ngozi Eze", role: "Employer admin · Acme Foods Ltd", initials: "NE", topic: "Funding & payouts", assignee: "Tolu Adeyemi", assigneeInitials: "TA", priority: "High", waiting: "1 h 05 min", waitingTone: "warning", waitingDetail: "Since the requester’s last message at 20:04 WAT.", queue: "needs", orgId: "WG-ORG-001", orgName: "Acme Foods Ltd", channel: "Employer portal", opened: "30 Nov 2026, 19:41 WAT", kind: "Employer request",
    escalated: { by: "Tolu Adeyemi (Support)", at: "30 Nov 2026, 21:12 WAT", because: "their role can’t match transfers", note: "The ₦500,000 unmatched transfer needs matching to Acme Foods Ltd today." },
    related: [{ label: "Transfer", value: "TRF-FD-3317", href: "/funding/accounts/unmatched/TRF-FD-3317" }, { label: "Organisation", value: "Acme Foods Ltd", href: "/organisations/WG-ORG-001" }],
    notes: [
      ask("Ngozi Eze", "Employer admin · Acme Foods Ltd", "NE", "30 Nov 2026, 19:41 WAT", "Our bank transfer was debited, but I can’t see a funding credit in Transactions. Can you check the reference?"),
      { author: "Tolu Adeyemi", role: "Support agent", initials: "TA", at: "30 Nov 2026, 19:58 WAT", body: "Please send the transfer reference from your bank receipt so we can trace the top-up.", kind: "reply" },
      ask("Ngozi Eze", "Employer admin · Acme Foods Ltd", "NE", "30 Nov 2026, 20:04 WAT", "The transfer reference is TRF-FD-3317. It was sent at 09:16 this morning for ₦500,000."),
      { author: "Tolu Adeyemi", role: "Support agent", initials: "TA", at: "30 Nov 2026, 20:10 WAT", body: "This matches the ₦500,000 unmatched transfer from this morning. It needs a super admin to match it to Acme Foods Ltd.", kind: "internal" },
    ],
  },
  {
    id: "WGT-1048", subject: "Cannot sign in to the portal", requester: "Kemi Salau", role: "Employer admin · Atlas Manufacturing", initials: "KS", topic: "Team & connections", assignee: "Unassigned", assigneeInitials: "", priority: "Normal", waiting: "2 h 40 min", waitingTone: "warning", waitingDetail: "Since the requester’s last message.", queue: "needs", orgId: "WG-ORG-005", orgName: "Atlas Manufacturing", channel: "Employer portal", opened: "28 Nov 2026, 08:02 WAT", kind: "Employer request",
    related: [{ label: "Organisation", value: "Atlas Manufacturing", href: "/organisations/WG-ORG-005" }],
    notes: [ask("Kemi Salau", "Employer admin · Atlas Manufacturing", "KS", "28 Nov 2026, 08:02 WAT", "The sign-in email code never arrives.")],
  },
  {
    id: "WGT-1049", subject: "Payroll sync stopped", requester: "Tunde Bello", role: "Employer admin · Cedar Logistics", initials: "TB", topic: "Team & connections", assignee: "Tolu Adeyemi", assigneeInitials: "TA", priority: "High", waiting: "1 h 50 min", waitingTone: "warning", waitingDetail: "Since the requester’s last message.", queue: "needs", orgId: "WG-ORG-002", orgName: "Cedar Logistics", channel: "Employer portal", opened: "28 Nov 2026, 08:52 WAT", kind: "Employer request",
    related: [{ label: "Organisation", value: "Cedar Logistics", href: "/organisations/WG-ORG-002" }, { label: "Source", value: "Cedar Logistics", href: "/earnings/sources/SRC-002" }],
    notes: [ask("Tunde Bello", "Employer admin · Cedar Logistics", "TB", "28 Nov 2026, 08:52 WAT", "No earnings have posted since 25 Nov.")],
  },
  {
    id: "WGT-1041", subject: "Funding top-up missing", requester: "Chinedu Obi", role: "Employer admin · Port Harcourt Oil", initials: "CO", topic: "Funding & payouts", assignee: "Amina Yusuf", assigneeInitials: "AY", priority: "High", waiting: "55 min", waitingTone: "warning", waitingDetail: "Since the requester’s last message.", queue: "needs", orgName: "Port Harcourt Oil", channel: "Employer portal", opened: "28 Nov 2026, 09:47 WAT", kind: "Employer request",
    notes: [ask("Chinedu Obi", "Employer admin · Port Harcourt Oil", "CO", "28 Nov 2026, 09:47 WAT", "A one-time transfer from yesterday is not showing.")],
  },
  {
    id: "WGT-1050", subject: "Forgot my PIN", requester: "Femi Balogun", role: "Employee · Acme Foods Ltd", initials: "FB", topic: "Account access", assignee: "Unassigned", assigneeInitials: "", priority: "Normal", waiting: "25 min", waitingTone: "warning", waitingDetail: "Since the requester’s last message.", queue: "needs", orgId: "WG-ORG-001", orgName: "Acme Foods Ltd", channel: "Employee app", opened: "28 Nov 2026, 10:17 WAT", kind: "Employee report",
    related: [{ label: "Organisation", value: "Acme Foods Ltd", href: "/organisations/WG-ORG-001" }],
    notes: [ask("Femi Balogun", "Employee · Acme Foods Ltd", "FB", "28 Nov 2026, 10:17 WAT", "I cannot remember my withdrawal PIN.")],
  },
  {
    id: "WGT-1047", subject: "Employee invitation not received", requester: "Lara Dosunmu", role: "Employee · Brightpath Education", initials: "LD", topic: "Workplace connection", assignee: "Chinwe Obi", assigneeInitials: "CO", priority: "Normal", waiting: "Confirmed", waitingTone: "ok", waitingDetail: "The requester confirmed the last reply.", queue: "waiting", orgId: "WG-ORG-006", orgName: "Brightpath Education", channel: "Employee app", opened: "26 Nov 2026, 11:10 WAT", kind: "Employee report",
    related: [{ label: "Organisation", value: "Brightpath Education", href: "/organisations/WG-ORG-006" }],
    notes: [
      ask("Lara Dosunmu", "Employee · Brightpath Education", "LD", "26 Nov 2026, 11:10 WAT", "I was invited but the email never arrived."),
      { author: "Chinwe Obi", role: "Support agent", initials: "CO", at: "26 Nov 2026, 14:02 WAT", body: "We sent the invitation again. Please confirm it arrived.", kind: "reply" },
    ],
  },
  {
    id: "WGT-1042", subject: "Why is my withdrawal pending?", requester: "Chika Obi", role: "Employee · Harvest Innovations LLC", initials: "CO", topic: "Withdrawal", assignee: "Chinwe Obi", assigneeInitials: "CO", priority: "High", waiting: "2 h", waitingTone: "warning", waitingDetail: "Since the last reply.", queue: "waiting", orgName: "Harvest Innovations LLC", channel: "Employee app", opened: "28 Nov 2026, 08:40 WAT", kind: "Employee report",
    notes: [
      ask("Chika Obi", "Employee · Harvest Innovations LLC", "CO", "28 Nov 2026, 08:40 WAT", "Why is my withdrawal still pending?"),
      { author: "Chinwe Obi", role: "Support agent", initials: "CO", at: "28 Nov 2026, 08:55 WAT", body: "The bank has not confirmed it yet. Please check again in two hours.", kind: "reply" },
    ],
  },
  {
    id: "WGT-1052", subject: "Invitation email bounced", requester: "Ola Adewale", role: "Employer admin · Havilah Retail", initials: "OA", topic: "Employee setup", assignee: "Tolu Adeyemi", assigneeInitials: "TA", priority: "Normal", waiting: "6 h", waitingTone: "warning", waitingDetail: "Since the last reply.", queue: "waiting", orgId: "WG-ORG-003", orgName: "Havilah Retail", channel: "Employer portal", opened: "28 Nov 2026, 04:30 WAT", kind: "Employer request",
    related: [{ label: "Organisation", value: "Havilah Retail", href: "/organisations/WG-ORG-003" }],
    notes: [
      ask("Ola Adewale", "Employer admin · Havilah Retail", "OA", "28 Nov 2026, 04:30 WAT", "The invitation email bounced."),
      { author: "Tolu Adeyemi", role: "Support agent", initials: "TA", at: "28 Nov 2026, 05:10 WAT", body: "Please send another email address for this employee.", kind: "reply" },
    ],
  },
  {
    id: "WGT-1053", subject: "Payout delayed to Access Bank", requester: "Wale Ajayi", role: "Employee · Sunrise Pharma", initials: "WA", topic: "Withdrawal", assignee: "Amina Yusuf", assigneeInitials: "AY", priority: "High", waiting: "7 h", waitingTone: "warning", waitingDetail: "Since the last reply.", queue: "waiting", orgName: "Sunrise Pharma", channel: "Employee app", opened: "28 Nov 2026, 03:20 WAT", kind: "Employee report",
    notes: [
      ask("Wale Ajayi", "Employee · Sunrise Pharma", "WA", "28 Nov 2026, 03:20 WAT", "My Access Bank payout is delayed."),
      { author: "Amina Yusuf", role: "Payments operations", initials: "AY", at: "28 Nov 2026, 03:40 WAT", body: "We are waiting on the bank. This preview does not contact Access Bank.", kind: "reply" },
    ],
  },
  {
    id: "WGT-1046", subject: "Update withdrawal limit", requester: "Hassan Bello", role: "Employer admin · Evergreen Foods Ltd", initials: "HB", topic: "Withdrawal limits", assignee: "Amina Yusuf", assigneeInitials: "AY", priority: "Normal", waiting: "5 h", waitingTone: "warning", waitingDetail: "Since the last reply.", queue: "waiting", orgId: "WG-ORG-009", orgName: "Evergreen Foods Ltd", channel: "Employer portal", opened: "28 Nov 2026, 05:40 WAT", kind: "Employer request",
    related: [{ label: "Organisation", value: "Evergreen Foods Ltd", href: "/organisations/WG-ORG-009" }],
    notes: [
      ask("Hassan Bello", "Employer admin · Evergreen Foods Ltd", "HB", "28 Nov 2026, 05:40 WAT", "Please raise the withdrawal limit."),
      { author: "Amina Yusuf", role: "Payments operations", initials: "AY", at: "28 Nov 2026, 06:00 WAT", body: "Which limit should change, and for which employees?", kind: "reply" },
    ],
  },
  {
    id: "WGT-1045", subject: "Missing work records for October", requester: "Ife Okoro", role: "Employer admin · Brightpath Education", initials: "IO", topic: "Payroll & records", assignee: "Tolu Adeyemi", assigneeInitials: "TA", priority: "Normal", waiting: "1 d 2 h", waitingTone: "warning", waitingDetail: "Since the last reply.", queue: "waiting", orgId: "WG-ORG-006", orgName: "Brightpath Education", channel: "Employer portal", opened: "27 Nov 2026, 08:20 WAT", kind: "Employer request",
    related: [{ label: "Organisation", value: "Brightpath Education", href: "/organisations/WG-ORG-006" }],
    notes: [
      ask("Ife Okoro", "Employer admin · Brightpath Education", "IO", "27 Nov 2026, 08:20 WAT", "October work records are missing."),
      { author: "Tolu Adeyemi", role: "Support agent", initials: "TA", at: "27 Nov 2026, 09:10 WAT", body: "Please confirm the pay cycle you expected to see.", kind: "reply" },
    ],
  },
  {
    id: "WGT-1044", subject: "Change bank account on file", requester: "Sade Eze", role: "Employee · Kano Textiles", initials: "SE", topic: "Account access", assignee: "Chinwe Obi", assigneeInitials: "CO", priority: "Normal", waiting: "1 d 6 h", waitingTone: "warning", waitingDetail: "Since the last reply.", queue: "waiting", orgId: "WG-ORG-012", orgName: "Kano Textiles", channel: "Employee app", opened: "27 Nov 2026, 04:10 WAT", kind: "Employee report",
    related: [{ label: "Organisation", value: "Kano Textiles", href: "/organisations/WG-ORG-012" }],
    notes: [
      ask("Sade Eze", "Employee · Kano Textiles", "SE", "27 Nov 2026, 04:10 WAT", "I need the bank account on file changed."),
      { author: "Chinwe Obi", role: "Support agent", initials: "CO", at: "27 Nov 2026, 05:00 WAT", body: "Your employer updates the bank account. Please ask them to send the new details.", kind: "reply" },
    ],
  },
  {
    id: "WGT-1043", subject: "Add a second payroll admin", requester: "Biodun Fashola", role: "Employer admin · Lagoon Telecom", initials: "BF", topic: "Team & connections", assignee: "Amina Yusuf", assigneeInitials: "AY", priority: "Normal", waiting: "9 d · inactive", waitingTone: "warning", waitingDetail: "No reply for 9 days.", queue: "waiting", orgName: "Lagoon Telecom", channel: "Employer portal", opened: "19 Nov 2026, 09:00 WAT", kind: "Employer request",
    notes: [
      ask("Biodun Fashola", "Employer admin · Lagoon Telecom", "BF", "19 Nov 2026, 09:00 WAT", "Please add a second payroll admin."),
      { author: "Amina Yusuf", role: "Payments operations", initials: "AY", at: "19 Nov 2026, 10:20 WAT", body: "Send the name and email of the second admin.", kind: "reply" },
    ],
  },
  resolved("WGT-1039", "Employee invitation email", "Ngozi Eze", "NE", "Employer admin · Acme Foods Ltd", "Employee setup", "Chinwe Obi", "CO", "13 Nov, 15:06", "34 min", "13 Nov 2026, 14:32 WAT", "Acme Foods Ltd", "I need help locating an employee invitation.", "We linked the existing invitation. The employee can sign in."),
  resolved("WGT-1038", "Where is my receipt?", "Ada Okafor", "AO", "Employee · Acme Foods Ltd", "Withdrawal", "Tolu Adeyemi", "TA", "12 Nov, 11:20", "18 min", "12 Nov 2026, 11:02 WAT", "Acme Foods Ltd", "Where is my receipt?", "The receipt is on the withdrawal. This preview does not issue a bank file."),
  resolved("WGT-1037", "Cut-off time question", "Kemi Salau", "KS", "Employer admin · Atlas Manufacturing", "Payroll & records", "Amina Yusuf", "AY", "11 Nov, 16:45", "1 h 12 min", "11 Nov 2026, 15:33 WAT", "Atlas Manufacturing", "What is the cut-off time for this cycle?", "The cut-off for this cycle was 16:00 WAT."),
  resolved("WGT-1036", "Reset my password", "Tunde Bello", "TB", "Employer admin · Cedar Logistics", "Team & connections", "Chinwe Obi", "CO", "11 Nov, 09:30", "9 min", "11 Nov 2026, 09:21 WAT", "Cedar Logistics", "I need a password reset.", "A reset link was recorded in this preview. No email was sent."),
  resolved("WGT-1035", "Connect payroll provider", "Chinedu Obi", "CO", "Employer admin · Port Harcourt Oil", "Team & connections", "Tolu Adeyemi", "TA", "10 Nov, 14:02", "3 h 5 min", "10 Nov 2026, 10:57 WAT", "Port Harcourt Oil", "We want to connect our payroll provider.", "The connection steps are in Integrations. This preview does not connect a provider."),
  resolved("WGT-1034", "Wrong amount shown", "Sam Udoh", "SU", "Employee · Lagoon Telecom", "Withdrawal", "Amina Yusuf", "AY", "10 Nov, 10:48", "52 min", "10 Nov 2026, 09:56 WAT", "Lagoon Telecom", "The amount shown is wrong.", "The amount matches the work record the employer sent."),
  resolved("WGT-1033", "Update company name", "Ife Okoro", "IO", "Employer admin · Brightpath Education", "Something else", "Chinwe Obi", "CO", "9 Nov, 17:12", "27 min", "9 Nov 2026, 16:45 WAT", "Brightpath Education", "Please update the company name.", "The display name was updated in this preview."),
  resolved("WGT-1032", "Locked out after PIN attempts", "Seun Adeleke", "SA", "Employee · Cedar Logistics", "Account access", "Tolu Adeyemi", "TA", "9 Nov, 08:55", "14 min", "9 Nov 2026, 08:41 WAT", "Cedar Logistics", "I am locked out after too many PIN attempts.", "The lock was cleared in this preview. The employee was not contacted."),
  resolved("WGT-1031", "Funding account number", "Hassan Bello", "HB", "Employer admin · Evergreen Foods Ltd", "Funding & payouts", "Amina Yusuf", "AY", "8 Nov, 15:30", "41 min", "8 Nov 2026, 14:49 WAT", "Evergreen Foods Ltd", "Where is our funding account number?", "The account number is on the funding page for this organisation."),
];

function resolved(id: string, subject: string, requester: string, initials: string, role: string, topic: string, by: string, byInitials: string, at: string, duration: string, opened: string, orgName: string, question: string, answer: string): Ticket {
  const orgId = ORG[orgName];
  return {
    id, subject, requester, role, initials, topic, assignee: by, assigneeInitials: byInitials, priority: "Normal", waiting: duration, waitingTone: "ok", waitingDetail: `Resolved in ${duration}.`, queue: "resolved", orgId, orgName, channel: role.startsWith("Employee") ? "Employee app" : "Employer portal", opened, kind: role.startsWith("Employee") ? "Employee report" : "Employer request",
    resolvedBy: by, resolvedAt: at.replace(", ", " 2026, ") + " WAT", duration,
    related: orgId ? [{ label: "Organisation", value: orgName, href: `/organisations/${orgId}` }] : undefined,
    notes: [
      ask(requester, role, initials, opened, question),
      { author: by, role: "Support agent", initials: byInitials, at: at.replace(", ", " 2026, ") + " WAT", body: answer, kind: "reply" },
    ],
  };
}

function findTicket(id: string) {
  return TICKETS.find((ticket) => ticket.id === id);
}

function priorityTone(priority: Priority): AttentionTone {
  if (priority === "Urgent") return "danger";
  if (priority === "High") return "warning";
  return "neutral";
}

function statusLabel(queue: Queue) {
  if (queue === "resolved") return "Resolved";
  if (queue === "waiting") return "Waiting";
  return "Needs reply";
}

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
}

function Avatar({ initials, size = "md" }: { initials: string; size?: "sm" | "md" }) {
  const box = size === "sm" ? "size-7 text-[11px]" : "size-9 text-[12px]";
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-subtle font-medium ${box}`}>{initials || "—"}</span>;
}

function CardTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-divider px-4 py-4">
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-subtle"><Mark src={icon} /></span>
      <h2 className="text-[16px] font-semibold">{children}</h2>
    </div>
  );
}

function ExportMenu({ open, onToggle, onPdf, onCsv }: { open: boolean; onToggle: () => void; onPdf: () => void; onCsv: () => void }) {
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
          <p className="px-2 pt-1 text-[13px] font-semibold">Export support requests</p>
          <p className="px-2 pb-2 text-[12px] text-secondary">Requests matching your current filters</p>
          <button type="button" onClick={onPdf} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-error-bg text-[10px] font-semibold text-error">PDF</span><span><span className="block text-[13px] font-medium">PDF document</span><span className="block text-[12px] text-secondary">Share or print this list</span></span></button>
          <button type="button" onClick={onCsv} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-subtle"><span className="inline-flex size-8 items-center justify-center rounded-lg bg-success-bg text-[10px] font-semibold text-success">CSV</span><span><span className="block text-[13px] font-medium">Spreadsheet CSV</span><span className="block text-[12px] text-secondary">Open the data in a spreadsheet</span></span></button>
        </div>
      ) : null}
    </div>
  );
}

function FilterMenu({ value, options, onChange }: { value: string; options: string[]; onChange: (value: string) => void }) {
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
    <div ref={ref} className="relative w-full lg:w-[170px]">
      <button type="button" onClick={() => setOpen((current) => !current)} className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
        <span className="truncate">{value}</span>
        <Mark src="/icons/imgIconsPackDown.svg" />
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 max-h-72 w-full min-w-[190px] overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-lg">
          {options.map((option) => (
            <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Tabs({ tabs, value, onChange }: { tabs: { id: Queue; label: string; count: number }[]; value: Queue; onChange: (id: Queue) => void }) {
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

export function SupportPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Queue>("needs");
  const [topic, setTopic] = useState("All topics");
  const [requester, setRequester] = useState("All requesters");
  const [assignee, setAssignee] = useState("All assignees");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const inTab = TICKETS.filter((ticket) => ticket.queue === tab);
  const rows = inTab.filter((ticket) => {
    const haystack = `${ticket.id} ${ticket.subject} ${ticket.requester}`.toLowerCase();
    return (topic === "All topics" || ticket.topic === topic) && (requester === "All requesters" || ticket.requester === requester) && (assignee === "All assignees" || ticket.assignee === assignee) && haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(rows, page, 8);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 8 + 1;
  const to = Math.min(paged.page * 8, rows.length);
  const topics = ["All topics", ...Array.from(new Set(TICKETS.map((ticket) => ticket.topic)))];
  const requesters = ["All requesters", ...Array.from(new Set(inTab.map((ticket) => ticket.requester)))];
  const assignees = ["All assignees", ...Array.from(new Set(inTab.map((ticket) => ticket.assignee)))];
  const empty = query ? { title: "No results", body: "Check the spelling or try another request or person." } : tab === "waiting" ? { title: "Nothing waiting on requesters", body: "Requests you have replied to will appear here." } : { title: "All caught up", body: tab === "resolved" ? "Resolved requests will appear here." : "No requests are waiting for a Wageet reply." };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Support</h1>
          <p className="mt-1 max-w-[720px] text-[15px] leading-[19px] text-secondary">Requests from employers and employees, who is handling them, and how long they have been waiting.</p>
        </div>
        <ExportMenu open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your support export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { downloadCsv("support-requests.csv", [["Request", "ID", "Requester", "Topic", "Assigned to", "Priority", "Waiting"], ...rows.map((ticket) => [ticket.subject, ticket.id, ticket.requester, ticket.topic, ticket.assignee, ticket.priority, ticket.waiting])]); toast({ title: "Export requested", body: "Your support export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "needs", label: "Needs reply", count: TICKETS.filter((ticket) => ticket.queue === "needs").length }, { id: "waiting", label: "Waiting on requester", count: TICKETS.filter((ticket) => ticket.queue === "waiting").length }, { id: "resolved", label: "Resolved", count: TICKETS.filter((ticket) => ticket.queue === "resolved").length }]} value={tab} onChange={(id) => { setTab(id); setPage(1); setTopic("All topics"); setRequester("All requesters"); setAssignee("All assignees"); }} />
      <section className="min-w-0 overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-border px-3 lg:w-[250px]">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search request or person" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <div className="hidden flex-1 lg:block" />
          <FilterMenu value={topic} options={topics} onChange={(value) => { setTopic(value); setPage(1); }} />
          <FilterMenu value={requester} options={requesters} onChange={(value) => { setRequester(value); setPage(1); }} />
          <FilterMenu value={assignee} options={assignees} onChange={(value) => { setAssignee(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? <EmptyState title={empty.title} body={empty.body} /> : tab === "resolved" ? (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Request", "Requester", "Topic", "Resolved by", "Resolved at (WAT)", "Time to resolve", ""].map((column) => <th key={column || "open"} className="px-4 py-3 font-medium">{column}</th>)}</tr></thead>
              <tbody>
                {paged.slice.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-divider text-[13px]">
                    <td className="max-w-[210px] px-4 py-3"><Link href={`/support/${ticket.id}`} className="font-medium">{ticket.subject}</Link><span className="block text-[12px] text-muted">{ticket.id}</span></td>
                    <td className="px-4 py-3"><span className="flex items-center gap-3"><Avatar initials={ticket.initials} /><span><span className="block font-medium">{ticket.requester}</span><span className="text-[12px] text-muted">{ticket.role}</span></span></span></td>
                    <td className="px-4 py-3">{ticket.topic}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-2"><Avatar initials={ticket.assigneeInitials} size="sm" />{ticket.resolvedBy}</span></td>
                    <td className="px-4 py-3">{ticket.resolvedAt?.replace(" 2026", "").replace(" WAT", "")}</td>
                    <td className="px-4 py-3">{ticket.duration}</td>
                    <td className="px-4 py-3 text-right"><Link href={`/support/${ticket.id}`} aria-label={`Open ${ticket.id}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead><tr className="bg-subtle text-[11px] text-secondary">{["Request", "Requester", "Topic", "Assigned to", "Priority", "Waiting", ""].map((column) => <th key={column || "open"} className="px-4 py-3 font-medium">{column}</th>)}</tr></thead>
              <tbody>
                {paged.slice.map((ticket) => (
                  <tr key={ticket.id} className="border-t border-divider text-[13px]">
                    <td className="max-w-[220px] px-4 py-3"><Link href={`/support/${ticket.id}`} className="font-medium">{ticket.subject}</Link><span className="block text-[12px] text-muted">{ticket.id}</span></td>
                    <td className="px-4 py-3"><span className="flex items-center gap-3"><Avatar initials={ticket.initials} /><span><span className="block font-medium">{ticket.requester}</span><span className="text-[12px] text-muted">{ticket.role}</span></span></span></td>
                    <td className="px-4 py-3">{ticket.topic}</td>
                    <td className="px-4 py-3">{ticket.assignee === "Unassigned" ? <Badge tone="warning">Unassigned</Badge> : <span className="inline-flex items-center gap-2"><Avatar initials={ticket.assigneeInitials} size="sm" />{ticket.assignee}</span>}</td>
                    <td className="px-4 py-3"><Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge></td>
                    <td className="px-4 py-3"><Badge tone={ticket.waitingTone}>{ticket.waiting}</Badge></td>
                    <td className="px-4 py-3 text-right"><Link href={`/support/${ticket.id}`} aria-label={`Open ${ticket.id}`} className="inline-flex size-8 items-center justify-center"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-divider px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] text-secondary">Showing {from}–{to} of {rows.length} {rows.length === 1 ? "request" : "requests"}{tab === "needs" ? " · oldest waiting first" : ""}</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={paged.page <= 1} onClick={() => setPage(paged.page - 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Previous</button>
            <span className="text-[13px] text-secondary">Page {paged.page}</span>
            <button type="button" disabled={paged.page >= paged.pages} onClick={() => setPage(paged.page + 1)} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}

const ASSIGNEES = ["Tolu Adeyemi · Support agent", "Chinwe Obi · Support agent", "Amina Yusuf · Payments operations", "Unassigned"];

export function SupportDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const ticket = findTicket(id);
  const [notes, setNotes] = useState<Note[]>(ticket?.notes ?? []);
  const [assignee, setAssignee] = useState(ticket?.assignee ?? "Unassigned");
  const [queue, setQueue] = useState<Queue>(ticket?.queue ?? "needs");
  const [escalated, setEscalated] = useState(ticket?.escalated);
  const [composer, setComposer] = useState<"reply" | "internal">("reply");
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<"escalate" | "reassign" | "resolve" | "reopen" | null>(null);
  const [reason, setReason] = useState("");
  const [resolution, setResolution] = useState("");
  const [priority, setPriority] = useState<Priority>(ticket?.priority ?? "High");
  const [nextAssignee, setNextAssignee] = useState(ASSIGNEES[1]);
  useEffect(() => {
    const next = findTicket(id);
    setNotes(next?.notes ?? []);
    setAssignee(next?.assignee ?? "Unassigned");
    setQueue(next?.queue ?? "needs");
    setEscalated(next?.escalated);
    setPriority(next?.priority ?? "High");
    setDraft("");
    setComposer("reply");
    setMode(null);
  }, [id]);
  if (!ticket) return <EmptyState title="Request not found" body="This support request is not in the preview." />;
  const role = store.session!.role;
  const resolved = queue === "resolved";
  const initialsOf = (name: string) => name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  const send = () => {
    if (!draft.trim()) return;
    const author = store.session?.name ?? "Wageet staff";
    setNotes((current) => [...current, { author, role: ROLE_LABEL[role], initials: initialsOf(author), at: "28 Nov 2026, 10:42 WAT", body: draft.trim(), kind: composer === "reply" ? "reply" : "internal" }]);
    if (composer === "reply" && store.tickets.some((item) => item.id === ticket.id)) store.replyTicket(ticket.id, draft.trim());
    if (composer === "reply") setQueue("waiting");
    toast({ title: "Recorded in this preview", body: composer === "reply" ? "The reply was saved in this preview. The requester was not contacted." : "The internal note stays in this preview. The requester cannot see it." });
    setDraft("");
  };
  const confirm = () => {
    if (!reason.trim() || (mode === "resolve" && !resolution.trim())) return;
    const name = nextAssignee.split(" · ")[0];
    if (mode === "reassign") {
      setAssignee(name);
      if (store.tickets.some((item) => item.id === ticket.id)) store.assignTicket(ticket.id, name);
    }
    if (mode === "escalate") setEscalated({ by: `${store.session?.name ?? "Staff"} (${ROLE_LABEL[role]})`, at: "28 Nov 2026, 10:42 WAT", because: reason.trim(), note: reason.trim() });
    if (mode === "resolve") setQueue("resolved");
    if (mode === "reopen") setQueue("needs");
    toast({ title: "Recorded in this preview", body: mode === "escalate" ? "The super admin was noted in this preview. Nobody was emailed." : mode === "reassign" ? "The assignee was updated in this preview. The requester was not contacted." : mode === "resolve" ? "The request was marked resolved in this preview. The requester was not emailed." : "The request was reopened in this preview. The requester was not contacted." });
    setMode(null);
    setReason("");
    setResolution("");
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span>{ticket.id}</span>
            <Badge tone={resolved ? "ok" : "warning"}>{statusLabel(queue)}</Badge>
            <Badge tone={priorityTone(priority)}>{priority}</Badge>
          </div>
          <h1 className="mt-2 text-[32px] font-semibold leading-9">{ticket.subject}</h1>
          <p className="mt-1 text-[15px] leading-[19px] text-secondary">{ticket.kind} · {ticket.orgName} · Opened {ticket.opened}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!resolved && assignee === "Unassigned" && can(role, "support.assign") && role !== "super_admin" ? <button type="button" onClick={() => { const name = store.session?.name ?? "You"; setAssignee(name); if (store.tickets.some((item) => item.id === ticket.id)) store.assignTicket(ticket.id, name); toast({ title: "Recorded in this preview", body: "You are the assignee in this preview." }); }} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-[13px] font-medium">Assign to me</button> : null}
          {!resolved && role !== "super_admin" && can(role, "support.reply") ? <button type="button" onClick={() => { setReason(""); setMode("escalate"); }} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-[13px] font-medium">Escalate to super admin</button> : null}
          {!resolved && role === "super_admin" ? <button type="button" onClick={() => { setReason(""); setMode("reassign"); }} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-[13px] font-medium">Reassign</button> : null}
          {resolved && role === "super_admin" ? <button type="button" onClick={() => { setReason(""); setMode("reopen"); }} className="inline-flex h-10 items-center rounded-full border border-border bg-white px-4 text-[13px] font-medium">Reopen</button> : null}
        </div>
      </div>
      {resolved ? (
        <section className="flex items-start gap-3 rounded-[18px] border border-border bg-success-bg/50 p-4">
          <span className="inline-flex size-10 items-center justify-center rounded-full bg-white"><Mark src="/icons/imgIcon5.svg" /></span>
          <span>
            <span className="block text-[16px] font-semibold">Resolved by {ticket.resolvedBy ?? store.session?.name}</span>
            <span className="mt-1 block text-[13px] text-secondary">{ticket.resolvedAt ?? "28 Nov 2026, 10:42 WAT"} · Time to resolve {ticket.duration ?? "Just now"}</span>
          </span>
        </section>
      ) : null}
      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.72fr)]">
        <div className="min-w-0 space-y-3">
          <section className="min-w-0 overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIconsPackSupport.svg">Conversation</CardTitle>
            <ul className="space-y-3 p-4">
              {notes.map((note) => (
                <li key={`${note.at}-${note.body}`} className={`rounded-2xl border p-4 ${note.kind === "internal" ? "border-warning/20 bg-warning-bg" : note.kind === "reply" ? "border-success/15 bg-success-bg" : "border-divider bg-white"}`}>
                  <div className="flex items-start gap-3">
                    <Avatar initials={note.initials} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-medium">{note.author}</span>
                        {note.kind === "reply" ? <Badge tone="success">Wageet Support</Badge> : null}
                        {note.kind === "internal" ? <Badge tone="warning">Internal note</Badge> : null}
                      </div>
                      <p className="text-[12px] text-muted">{note.role}</p>
                    </div>
                    <span className="shrink-0 text-[12px] text-muted">{note.at.replace("2026, ", "")}</span>
                  </div>
                  <p className="mt-3 text-[13px] leading-5">{note.body}</p>
                  {note.attachment ? <p className="mt-3 inline-flex items-center rounded-lg border border-border bg-white px-3 py-2 text-[12px] font-medium">{note.attachment}</p> : null}
                </li>
              ))}
            </ul>
          </section>
          {resolved || !can(role, "support.reply") ? null : (
            <section className="rounded-[18px] border border-border bg-inset p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setComposer("reply")} className={`inline-flex h-9 items-center rounded-full px-3 text-[13px] ${composer === "reply" ? "bg-white font-medium shadow-sm" : "text-secondary"}`}>Reply to requester</button>
                  <button type="button" onClick={() => setComposer("internal")} className={`inline-flex h-9 items-center rounded-full px-3 text-[13px] ${composer === "internal" ? "bg-white font-medium shadow-sm" : "text-secondary"}`}>Internal note</button>
                </div>
                <p className="text-[12px] text-secondary">Replying as {store.session?.name} · {ROLE_LABEL[role as RoleId]}</p>
              </div>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={composer === "reply" ? "Add a detail or update for the requester." : "Add a note only Wageet staff can see."} className={`${inputClass} mt-3 h-24 bg-white py-2`} />
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-secondary">{composer === "reply" ? "Employers see this reply under Help & support in their portal. This preview does not send it." : "Only Wageet staff can see an internal note. The requester is not contacted."}</p>
                <div className="flex justify-end gap-2">
                  <Button kind="quiet" onClick={() => setDraft("")}>Cancel</Button>
                  <Button kind="primary" disabled={!draft.trim()} onClick={send}>{composer === "reply" ? "Send reply" : "Add note"}</Button>
                </div>
              </div>
            </section>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          {role === "super_admin" && !resolved ? (
            <section className="rounded-[18px] border border-border bg-info-bg/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold">Super admin actions</h2>
                <span className="text-[12px] text-info">Super admin only</span>
              </div>
              <p className="mt-2 text-[13px] text-secondary">Only super admins see this card. Every action needs a reason and is recorded in this preview.</p>
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
                  <span><span className="block text-[13px] font-medium">Resolve without confirmation</span><span className="block text-[12px] text-secondary">Staff resolve after the requester confirms or goes quiet. Use this to override.</span></span>
                  <Button kind="primary" onClick={() => { setReason(""); setResolution(""); setMode("resolve"); }}>Resolve</Button>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
                  <span><span className="block text-[13px] font-medium">Reassign</span><span className="block text-[12px] text-secondary">Hands the request to another agent.</span></span>
                  <Button kind="quiet" onClick={() => { setReason(""); setMode("reassign"); }}>Reassign</Button>
                </div>
              </div>
            </section>
          ) : null}
          {role === "super_admin" && escalated && !resolved ? (
            <section className="rounded-[18px] border border-warning/30 bg-warning-bg p-4">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold">Escalated to you</h2>
                <Badge tone="danger">Urgent</Badge>
              </div>
              <p className="mt-2 text-[13px] text-secondary">{escalated.by} escalated this request on {escalated.at} because {escalated.because}.</p>
              <p className="mt-3 rounded-xl bg-white px-3 py-3 text-[13px]">{escalated.note}</p>
            </section>
          ) : null}
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">Request information</CardTitle>
            <dl className="px-4">
              {[["Topic", ticket.topic], ["Requester", `${ticket.requester} · ${ticket.role.split(" · ")[0]}`], ["Organisation", ticket.orgName], ["Channel", ticket.channel], ["Opened", ticket.opened]].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-3 border-t border-divider py-3 first:border-t-0">
                  <dt className="text-[13px] text-secondary">{label}</dt>
                  <dd className="max-w-[220px] text-right text-[13px] font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">Assignment</CardTitle>
            <div className="flex items-center gap-3 px-4 py-4">
              <Avatar initials={assignee === "Unassigned" ? "" : initialsOf(assignee)} />
              <span>
                <span className="block text-[13px] font-medium">{assignee === "Unassigned" ? "Unassigned" : assignee}</span>
                <span className="text-[12px] text-muted">{assignee === "Unassigned" ? "Nobody is handling this yet." : assignee === "Amina Yusuf" ? "Payments operations" : "Support agent"}</span>
              </span>
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Waiting</CardTitle>
            <p className="flex items-start gap-2 px-4 py-4 text-[13px]"><Badge tone={resolved ? "ok" : ticket.waitingTone}>{resolved ? ticket.duration ?? "Resolved" : ticket.waiting}</Badge><span className="text-secondary">{resolved ? `Resolved in ${ticket.duration ?? "this preview"}.` : ticket.waitingDetail}</span></p>
          </section>
          {ticket.related?.length ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIconsPackTransactions.svg">Related records</CardTitle>
              <ul className="px-4">
                {ticket.related.map((item) => (
                  <li key={item.label} className="flex items-center justify-between gap-3 border-t border-divider py-3 first:border-t-0">
                    <span className="text-[13px] text-secondary">{item.label}</span>
                    <Link href={item.href} className="inline-flex items-center gap-1 rounded-full bg-info-bg px-3 py-1 text-[13px] font-medium text-info">{item.value} <Mark src="/icons/imgOverviewChevronRight.svg" /></Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
      {mode ? (
        <Dialog title={mode === "escalate" ? "Escalate to super admin" : mode === "reassign" ? "Reassign request" : mode === "resolve" ? "Resolve request" : "Reopen request"} onClose={() => setMode(null)}>
          <p className="text-[13px] text-secondary">{ticket.id} · {ticket.subject}{mode === "reassign" ? ` · currently ${assignee}` : ` · ${ticket.orgName}`}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px] text-secondary">
            {mode === "escalate" ? <><li>The super admin is noted in this preview. Nobody is emailed.</li><li>The request stays open and shows as escalated.</li><li>Your note is visible to the super admin in this preview.</li></> : null}
            {mode === "reassign" ? <><li>The new assignee is noted in this preview.</li><li>The requester sees no change and is not contacted.</li></> : null}
            {mode === "resolve" ? <><li>The request is marked resolved in this preview and leaves Needs reply.</li><li>The requester is not emailed.</li><li>A super admin can reopen it from this preview.</li></> : null}
            {mode === "reopen" ? <><li>The request returns to Needs reply and keeps its history.</li><li>The requester is not told it was reopened.</li></> : null}
          </ul>
          {mode === "escalate" ? (
            <div className="mt-3">
              <Field label="Priority">
                <select className={inputClass} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                  {(["Normal", "High", "Urgent"] as Priority[]).map((item) => <option key={item}>{item}</option>)}
                </select>
              </Field>
            </div>
          ) : null}
          {mode === "reassign" ? (
            <div className="mt-3">
              <Field label="Reassign to *">
                <select className={inputClass} value={nextAssignee} onChange={(event) => setNextAssignee(event.target.value)}>
                  {ASSIGNEES.map((name) => <option key={name}>{name}</option>)}
                </select>
              </Field>
            </div>
          ) : null}
          {mode === "resolve" ? (
            <div className="mt-3">
              <Field label="Resolution note *"><textarea className={`${inputClass} h-24 py-2`} value={resolution} onChange={(event) => setResolution(event.target.value)} placeholder="What the requester would see as Resolved by Wageet Support" /></Field>
              <p className="mt-1 text-[12px] text-secondary">Stored in this preview. The requester does not see an email.</p>
            </div>
          ) : null}
          <div className="mt-3"><Field label={mode === "resolve" || mode === "reassign" || mode === "reopen" ? "Reason *" : "Note *"}><textarea className={`${inputClass} h-24 py-2`} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={mode === "escalate" ? "What should the super admin look at?" : "Why you are changing this request"} /></Field></div>
          <p className="mt-2 text-[12px] text-secondary">Recorded in this preview as {store.session?.name}. Wageet systems are not changed.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setMode(null)}>Cancel</Button>
            <Button kind="primary" disabled={!reason.trim() || (mode === "resolve" && !resolution.trim())} onClick={confirm}>{mode === "escalate" ? "Escalate" : mode === "reassign" ? "Reassign" : mode === "resolve" ? "Resolve" : "Reopen"}</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

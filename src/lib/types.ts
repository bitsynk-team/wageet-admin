export type RoleId =
  | "super_admin"
  | "support_agent"
  | "payments_operations"
  | "employer_onboarding"
  | "compliance_reviewer";

export type ModuleId =
  | "dashboard"
  | "organisations"
  | "employees"
  | "earnings"
  | "funding"
  | "transactions"
  | "support"
  | "policies"
  | "integrations"
  | "communications"
  | "team"
  | "audit"
  | "settings";

export type ActionId =
  | "org.invite"
  | "org.edit"
  | "org.suspend"
  | "org.restore"
  | "org.delete"
  | "org.reset"
  | "employee.restrict"
  | "employee.restore"
  | "earnings.notify"
  | "earnings.return"
  | "earnings.revalidate"
  | "source.resync"
  | "source.pause"
  | "funding.match"
  | "recon.resolve"
  | "support.reply"
  | "support.assign"
  | "policy.edit"
  | "rules.edit"
  | "integration.pause"
  | "announcement.send"
  | "template.edit"
  | "staff.invite"
  | "staff.edit"
  | "staff.suspend"
  | "staff.delete"
  | "staff.role"
  | "staff.reset"
  | "staff.transfer"
  | "role.edit"
  | "settings.edit"
  | "controls.pause"
  | "thresholds.edit";

export type OrgStatus = "live" | "onboarding" | "suspended" | "archived";
export type EarningsMethod = "Payroll sync" | "Salary accrual" | "Manual upload";
export type AttentionTone = "ok" | "warning" | "danger" | "neutral";

export interface Organisation {
  id: string;
  name: string;
  initials: string;
  status: OrgStatus;
  employees: number;
  balance: number;
  source: EarningsMethod;
  attention: string;
  attentionTone: AttentionTone;
  email: string;
  owner: string;
  timezone: string;
  nextPayday: string;
  fundingMethod: "Permanent account" | "One-time transfer";
  fundingStatus: "Funded" | "Low" | "Pending";
  lowBalance: number;
  unmatched: number;
  paidThisWeek: number;
  attempts: number;
  processing: number;
  failed: number;
  allowance: number;
  lastDeposit: string;
  pendingTopUp: string;
  deletedOn?: string;
  removalDate?: string;
  previousAccess?: string;
  bank?: string;
  phone?: string;
  suspendReason?: string;
  suspendActor?: string;
  suspendedAt?: string;
}

export interface Employee {
  id: string;
  name: string;
  initials: string;
  email: string;
  orgId: string;
  extraWorkplaces: string[];
  accountAccess: "Active" | "Restricted";
  workplaceAccess: "All active" | "Restricted";
  attention: string;
  attentionTone: AttentionTone;
  bank: string;
  bankOwner: string;
  employment: string;
  eligible: string;
  phone: string;
}

export interface Withdrawal {
  id: string;
  employeeId: string;
  orgId: string;
  amount: number;
  status: "Paid" | "Processing" | "Failed";
  requested: string;
  result: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  at: string;
  scope: string;
}

export interface EarningsBatch {
  id: string;
  orgId: string;
  source: EarningsMethod;
  period: string;
  amount: number;
  status: "Confirmed" | "Needs attention" | "Awaiting confirmation";
  submitted: string;
  issue?: string;
}

export interface EarningsSourceRecord {
  id: string;
  orgId: string;
  method: EarningsMethod;
  expected: string;
  lastSuccess: string;
  health: "Healthy" | "Overdue" | "Paused" | "Needs attention";
  records: number;
}

export interface PayrollCycle {
  id: string;
  orgId: string;
  period: string;
  payday: string;
  cutoff: string;
  status: "Open" | "Closing" | "Closed" | "Needs attention";
  pendingExcluded: number;
  variance: number;
}

export interface FundingAccount {
  id: string;
  orgId: string;
  accountName: string;
  banks: string;
  status: "Active" | "Pending" | "Restricted";
  lastCredit: string;
}

export interface Transaction {
  id: string;
  type: "Withdrawal" | "Funding";
  title: string;
  person: string;
  orgId: string;
  requested: string;
  amount: number;
  status: "Paid" | "Processing" | "Failed" | "Received";
  cycle: string;
}

export interface ReconItem {
  id: string;
  issue: string;
  reference: string;
  orgId: string;
  raisedBy: string;
  amount: number;
  opened: string;
  kind: "Review" | "Unmatched" | "Stuck payout";
  status: "Open" | "Resolved";
}

export interface SupportTicket {
  id: string;
  subject: string;
  requester: string;
  requesterRole: string;
  topic: "Withdrawal" | "Funding & payouts" | "Team & connections" | "Access";
  assignee: string;
  priority: "High" | "Normal" | "Low";
  waiting: string;
  status: "Needs reply" | "Waiting" | "Closed";
  body: string;
  orgId: string;
}

export interface OrgRule {
  orgId: string;
  access: number;
  perTransaction: number;
  perDay: number;
  perCycle: number;
  status: "Within cap" | "At cap" | "Needs review";
}

export interface Integration {
  id: string;
  orgId: string;
  method: "Payroll API" | "Spreadsheet upload" | "Secure file transfer";
  group: string;
  credential: "Valid" | "Expiring" | "Needs rotation";
  webhook: "Delivering" | "Failing" | "Not used";
  lastDelivery: string;
  paused: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  author: string;
  audience: string;
  recipients: string;
  channels: string;
  sends: string;
  status: "Scheduled" | "Draft" | "Sent" | "Cancelled";
}

export interface Template {
  id: string;
  name: string;
  summary: string;
  category: string;
  audience: string;
  channels: string;
  status: "Active" | "Needs review";
  edited: string;
  body: string;
  requiredVars: string[];
}

export interface StaffMember {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: RoleId;
  access: string;
  status: "Active" | "Invited" | "Suspended" | "Archived";
  lastActive: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  day: string;
  actor: string;
  actorRole: string;
  action: string;
  area: string;
  resource: string;
  sensitivity: "Standard" | "Sensitive";
  outcome: "Completed" | "Denied" | "Pending";
  detail: string;
}

export interface SessionUser {
  staffId: string;
  name: string;
  email: string;
  role: RoleId;
  title: string;
  initials: string;
}

export interface PreviewResult {
  ok: boolean;
  simulated: true;
  message: string;
}

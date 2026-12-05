import type {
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
  ReconItem,
  StaffMember,
  SupportTicket,
  Template,
  Transaction,
  Withdrawal,
} from "../types";

export const organisations: Organisation[] = [
  { id: "WG-ORG-001", name: "Acme Foods Ltd", initials: "AF", status: "live", employees: 1240, balance: 12400000, source: "Payroll sync", attention: "2 issues", attentionTone: "warning", email: "finance@acmefoods.example", owner: "Ngozi Eze", timezone: "Africa/Lagos", nextPayday: "30 November 2026", fundingMethod: "Permanent account", fundingStatus: "Funded", lowBalance: 0, unmatched: 1, paidThisWeek: 4600000, attempts: 263, processing: 10, failed: 5, allowance: 40, lastDeposit: "₦5,000,000 · 26 Nov", pendingTopUp: "—", bank: "Wema · GTBank · Access" },
  { id: "WG-ORG-002", name: "Cedar Logistics", initials: "CL", status: "live", employees: 840, balance: 8250000, source: "Payroll sync", attention: "Sync issue", attentionTone: "danger", email: "payroll@cedarlogistics.example", owner: "Tunde Bello", timezone: "Africa/Lagos", nextPayday: "30 November 2026", fundingMethod: "Permanent account", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 2100000, attempts: 140, processing: 4, failed: 2, allowance: 70, lastDeposit: "₦3,000,000 · 27 Nov", pendingTopUp: "—", bank: "Wema · GTBank · Access" },
  { id: "WG-ORG-003", name: "Havilah Retail", initials: "HR", status: "live", employees: 560, balance: 85000, source: "Salary accrual", attention: "Low balance", attentionTone: "warning", email: "accounts@havilah.example", owner: "Adaeze Okonkwo", timezone: "Africa/Lagos", nextPayday: "27 November 2026", fundingMethod: "One-time transfer", fundingStatus: "Low", lowBalance: 1, unmatched: 0, paidThisWeek: 640000, attempts: 88, processing: 2, failed: 1, allowance: 40, lastDeposit: "₦100,000 · 21 Nov", pendingTopUp: "₦250,000", bank: "Access" },
  { id: "WG-ORG-004", name: "Northstar Services", initials: "NS", status: "live", employees: 310, balance: 6800000, source: "Manual upload", attention: "Bank checks", attentionTone: "warning", email: "hr@northstar.example", owner: "Ibrahim Musa", timezone: "Africa/Lagos", nextPayday: "30 November 2026", fundingMethod: "Permanent account", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 980000, attempts: 54, processing: 1, failed: 0, allowance: 50, lastDeposit: "₦2,500,000 · 25 Nov", pendingTopUp: "—", bank: "GTBank" },
  { id: "WG-ORG-005", name: "Atlas Manufacturing", initials: "AM", status: "live", employees: 920, balance: 4100000, source: "Payroll sync", attention: "Sync issue", attentionTone: "danger", email: "ops@atlas.example", owner: "Kemi Salau", timezone: "Africa/Lagos", nextPayday: "30 November 2026", fundingMethod: "Permanent account", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 1750000, attempts: 190, processing: 6, failed: 3, allowance: 65, lastDeposit: "₦1,500,000 · 24 Nov", pendingTopUp: "—", bank: "Wema · Access" },
  { id: "WG-ORG-006", name: "Brightpath Education", initials: "BE", status: "live", employees: 166, balance: 2150000, source: "Salary accrual", attention: "No issues", attentionTone: "ok", email: "finance@brightpath.example", owner: "Funke Ade", timezone: "Africa/Lagos", nextPayday: "28 November 2026", fundingMethod: "One-time transfer", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 420000, attempts: 31, processing: 0, failed: 0, allowance: 45, lastDeposit: "₦800,000 · 20 Nov", pendingTopUp: "—", bank: "GTBank" },
  { id: "WG-ORG-007", name: "Blue Oak Studios", initials: "BO", status: "live", employees: 74, balance: 960000, source: "Manual upload", attention: "Bank checks", attentionTone: "warning", email: "studio@blueoak.example", owner: "Seyi Ade", timezone: "Africa/Lagos", nextPayday: "30 November 2026", fundingMethod: "One-time transfer", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 180000, attempts: 22, processing: 1, failed: 2, allowance: 35, lastDeposit: "₦400,000 · 18 Nov", pendingTopUp: "—", bank: "Access" },
  { id: "WG-ORG-008", name: "Kite Health", initials: "KH", status: "onboarding", employees: 40, balance: 0, source: "Payroll sync", attention: "Setup", attentionTone: "neutral", email: "admin@kitehealth.example", owner: "Lara Bassey", timezone: "Africa/Lagos", nextPayday: "Not scheduled", fundingMethod: "Permanent account", fundingStatus: "Pending", lowBalance: 0, unmatched: 0, paidThisWeek: 0, attempts: 0, processing: 0, failed: 0, allowance: 50, lastDeposit: "—", pendingTopUp: "—", bank: "Pending" },
  { id: "WG-ORG-009", name: "Evergreen Foods Ltd", initials: "EF", status: "live", employees: 410, balance: 5400000, source: "Payroll sync", attention: "No issues", attentionTone: "ok", email: "pay@evergreen.example", owner: "Chidi Okeke", timezone: "Africa/Lagos", nextPayday: "30 November 2026", fundingMethod: "Permanent account", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 1100000, attempts: 96, processing: 2, failed: 0, allowance: 55, lastDeposit: "₦4,000,000 · 26 Nov", pendingTopUp: "—", bank: "Wema · GTBank" },
  { id: "WG-ORG-010", name: "Lagos Freight", initials: "LF", status: "suspended", employees: 220, balance: 300000, source: "Salary accrual", attention: "Suspended", attentionTone: "danger", email: "hr@lagosfreight.example", owner: "Bola Kanu", timezone: "Africa/Lagos", nextPayday: "Paused", fundingMethod: "One-time transfer", fundingStatus: "Low", lowBalance: 1, unmatched: 0, paidThisWeek: 0, attempts: 0, processing: 0, failed: 0, allowance: 30, lastDeposit: "₦200,000 · 2 Nov", pendingTopUp: "—", bank: "GTBank", suspendReason: "Compliance review", suspendActor: "Shai Hulud", suspendedAt: "28 Nov 2026, 10:45 WAT" },
  { id: "WG-ORG-011", name: "Nourish Enterprises", initials: "NE", status: "onboarding", employees: 18, balance: 0, source: "Manual upload", attention: "Invite pending", attentionTone: "neutral", email: "hello@nourish.example", owner: "Zainab Lawal", timezone: "Africa/Lagos", nextPayday: "Not scheduled", fundingMethod: "Permanent account", fundingStatus: "Pending", lowBalance: 0, unmatched: 0, paidThisWeek: 0, attempts: 0, processing: 0, failed: 0, allowance: 40, lastDeposit: "—", pendingTopUp: "—", bank: "Pending" },
  { id: "WG-ORG-012", name: "Kano Textiles", initials: "KT", status: "live", employees: 260, balance: 1900000, source: "Salary accrual", attention: "No issues", attentionTone: "ok", email: "accounts@kanotextiles.example", owner: "Musa Danladi", timezone: "Africa/Lagos", nextPayday: "29 November 2026", fundingMethod: "One-time transfer", fundingStatus: "Funded", lowBalance: 0, unmatched: 0, paidThisWeek: 510000, attempts: 44, processing: 1, failed: 0, allowance: 40, lastDeposit: "₦900,000 · 22 Nov", pendingTopUp: "—", bank: "Access" },
  { id: "WG-ORG-013", name: "Meadow Markets", initials: "MM", status: "archived", employees: 0, balance: 0, source: "Manual upload", attention: "Archived", attentionTone: "neutral", email: "closed@meadow.example", owner: "Former owner", timezone: "Africa/Lagos", nextPayday: "—", fundingMethod: "One-time transfer", fundingStatus: "Pending", lowBalance: 0, unmatched: 0, paidThisWeek: 0, attempts: 0, processing: 0, failed: 0, allowance: 40, lastDeposit: "—", pendingTopUp: "—", deletedOn: "12 Nov 2026", removalDate: "12 Dec 2026", previousAccess: "Live", bank: "—" },
  { id: "WG-ORG-014", name: "Palm Grove Hotels", initials: "PG", status: "archived", employees: 0, balance: 0, source: "Payroll sync", attention: "Archived", attentionTone: "neutral", email: "closed@palmgrove.example", owner: "Former owner", timezone: "Africa/Lagos", nextPayday: "—", fundingMethod: "Permanent account", fundingStatus: "Pending", lowBalance: 0, unmatched: 0, paidThisWeek: 0, attempts: 0, processing: 0, failed: 0, allowance: 50, lastDeposit: "—", pendingTopUp: "—", deletedOn: "4 Nov 2026", removalDate: "4 Dec 2026", previousAccess: "Suspended", bank: "—" },
];

export const employees: Employee[] = [
  { id: "WG-10428", name: "Amina Yusuf", initials: "AY", email: "amina.yusuf@acme.example", orgId: "WG-ORG-001", extraWorkplaces: ["Blue Oak Studios"], accountAccess: "Active", workplaceAccess: "All active", attention: "Bank issue · Blue Oak", attentionTone: "warning", bank: "Access ····4412", bankOwner: "Employer provided", employment: "Active · Acme Foods Ltd", eligible: "Eligible at Acme. Blue Oak bank needs a check.", phone: "+234 803 000 1128" },
  { id: "WG-10429", name: "David Okafor", initials: "DO", email: "david.okafor@acme.example", orgId: "WG-ORG-001", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "No issues", attentionTone: "ok", bank: "GTBank ····2290", bankOwner: "Employer provided", employment: "Active · Acme Foods Ltd", eligible: "Eligible. Confirmed earnings are available.", phone: "+234 802 000 1042" },
  { id: "WG-10430", name: "Tunde Bello", initials: "TB", email: "tunde.bello@acme.example", orgId: "WG-ORG-001", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "Bank details missing", attentionTone: "warning", bank: "Not provided", bankOwner: "Missing", employment: "Active · Acme Foods Ltd", eligible: "Not eligible until a bank account is added.", phone: "+234 809 000 3301" },
  { id: "WG-10431", name: "Ifeoma Eze", initials: "IE", email: "ifeoma.eze@blueoak.example", orgId: "WG-ORG-007", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "Bank verification failed", attentionTone: "danger", bank: "Access ····9188", bankOwner: "Name mismatch", employment: "Active · Blue Oak Studios", eligible: "Not eligible until the bank name matches.", phone: "+234 701 000 4410" },
  { id: "WG-10432", name: "Emeka Obi", initials: "EO", email: "emeka.obi@blueoak.example", orgId: "WG-ORG-007", extraWorkplaces: [], accountAccess: "Restricted", workplaceAccess: "All active", attention: "Platform restriction", attentionTone: "danger", bank: "GTBank ····1022", bankOwner: "Employer provided", employment: "Active · Blue Oak Studios", eligible: "Account restricted across Wageet.", phone: "+234 815 000 2294" },
  { id: "WG-10433", name: "Ada Okafor", initials: "AO", email: "ada.okafor@acme.example", orgId: "WG-ORG-001", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "No issues", attentionTone: "ok", bank: "Wema ····7741", bankOwner: "Employer provided", employment: "Active · Acme Foods Ltd", eligible: "Eligible.", phone: "+234 803 111 0091" },
  { id: "WG-10434", name: "Femi Balogun", initials: "FB", email: "femi.balogun@acme.example", orgId: "WG-ORG-001", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "No issues", attentionTone: "ok", bank: "GTBank ····5503", bankOwner: "Employer provided", employment: "Active · Acme Foods Ltd", eligible: "Eligible.", phone: "+234 802 222 4411" },
  { id: "WG-10435", name: "Mariam Bello", initials: "MB", email: "mariam.bello@acme.example", orgId: "WG-ORG-001", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "No issues", attentionTone: "ok", bank: "Access ····3308", bankOwner: "Employer provided", employment: "Active · Acme Foods Ltd", eligible: "Eligible.", phone: "+234 809 555 1200" },
  { id: "WG-10440", name: "Seun Adeleke", initials: "SA", email: "seun.adeleke@cedar.example", orgId: "WG-ORG-002", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "All active", attention: "No issues", attentionTone: "ok", bank: "GTBank ····6612", bankOwner: "Employer provided", employment: "Active · Cedar Logistics", eligible: "Eligible.", phone: "+234 701 888 2210" },
  { id: "WG-10441", name: "Chidi Nwosu", initials: "CN", email: "chidi.nwosu@cedar.example", orgId: "WG-ORG-002", extraWorkplaces: [], accountAccess: "Active", workplaceAccess: "Restricted", attention: "Workplace restricted", attentionTone: "warning", bank: "Wema ····1904", bankOwner: "Employer provided", employment: "Active · Cedar Logistics", eligible: "Workplace access is restricted.", phone: "+234 803 414 7781" },
];

export const withdrawals: Withdrawal[] = [
  { id: "WGT-009418", employeeId: "WG-10433", orgId: "WG-ORG-001", amount: 12500, status: "Paid", requested: "28 Nov, 10:42", result: "₦12,500 delivered" },
  { id: "WGT-009417", employeeId: "WG-10434", orgId: "WG-ORG-001", amount: 5000, status: "Processing", requested: "28 Nov, 10:15", result: "Awaiting confirmation" },
  { id: "WGT-009409", employeeId: "WG-10435", orgId: "WG-ORG-001", amount: 8000, status: "Failed", requested: "28 Nov, 09:16", result: "Not delivered" },
  { id: "WGT-009405", employeeId: "WG-10440", orgId: "WG-ORG-002", amount: 20000, status: "Paid", requested: "28 Nov, 08:40", result: "₦20,000 delivered" },
  { id: "WGT-009399", employeeId: "WG-10441", orgId: "WG-ORG-002", amount: 6500, status: "Paid", requested: "27 Nov, 16:20", result: "₦6,500 delivered" },
  { id: "WGT-009391", employeeId: "WG-10429", orgId: "WG-ORG-001", amount: 15000, status: "Failed", requested: "27 Nov, 11:02", result: "Bank rejected the payout" },
];

export const batches: EarningsBatch[] = [
  { id: "WR-0241", orgId: "WG-ORG-001", source: "Payroll sync", period: "1–30 Nov", amount: 98400000, status: "Confirmed", submitted: "28 Nov, 08:02" },
  { id: "WR-0240", orgId: "WG-ORG-002", source: "Payroll sync", period: "1–30 Nov", amount: 0, status: "Needs attention", submitted: "28 Nov, 08:00", issue: "Sync returned no rows." },
  { id: "WR-0239", orgId: "WG-ORG-003", source: "Salary accrual", period: "1–30 Nov", amount: 41300000, status: "Awaiting confirmation", submitted: "28 Nov, 06:45" },
  { id: "WR-0238", orgId: "WG-ORG-004", source: "Manual upload", period: "1–30 Nov", amount: 22870000, status: "Needs attention", submitted: "27 Nov, 18:12", issue: "12 rows could not be matched." },
  { id: "WR-0237", orgId: "WG-ORG-005", source: "Payroll sync", period: "1–30 Nov", amount: 55100000, status: "Confirmed", submitted: "27 Nov, 08:04" },
  { id: "WR-0236", orgId: "WG-ORG-006", source: "Salary accrual", period: "1–30 Nov", amount: 6400000, status: "Confirmed", submitted: "26 Nov, 21:10" },
  { id: "WR-0235", orgId: "WG-ORG-009", source: "Payroll sync", period: "1–30 Nov", amount: 18700000, status: "Confirmed", submitted: "26 Nov, 08:01" },
];

export const sources: EarningsSourceRecord[] = [
  { id: "SRC-002", orgId: "WG-ORG-002", method: "Payroll sync", expected: "Daily · 08:00 WAT", lastSuccess: "25 Nov, 08:00", health: "Overdue", records: 0 },
  { id: "SRC-005", orgId: "WG-ORG-005", method: "Payroll sync", expected: "Daily · 08:00 WAT", lastSuccess: "27 Nov, 08:00", health: "Needs attention", records: 920 },
  { id: "SRC-001", orgId: "WG-ORG-001", method: "Payroll sync", expected: "Daily · 08:00 WAT", lastSuccess: "28 Nov, 08:00", health: "Healthy", records: 1240 },
  { id: "SRC-003", orgId: "WG-ORG-003", method: "Salary accrual", expected: "Daily · 23:00 WAT", lastSuccess: "27 Nov, 23:00", health: "Healthy", records: 560 },
  { id: "SRC-004", orgId: "WG-ORG-004", method: "Manual upload", expected: "On demand", lastSuccess: "28 Nov, 09:12", health: "Healthy", records: 310 },
  { id: "SRC-009", orgId: "WG-ORG-009", method: "Payroll sync", expected: "Daily · 06:00 WAT", lastSuccess: "28 Nov, 06:00", health: "Healthy", records: 410 },
];

export const cycles: PayrollCycle[] = [
  { id: "CY-001", orgId: "WG-ORG-001", period: "1–30 Nov", payday: "30 Nov", cutoff: "28 Nov, 23:59", status: "Open", pendingExcluded: 15000, variance: 2000 },
  { id: "CY-002", orgId: "WG-ORG-002", period: "1–30 Nov", payday: "30 Nov", cutoff: "28 Nov, 23:59", status: "Needs attention", pendingExcluded: 0, variance: 0 },
  { id: "CY-003", orgId: "WG-ORG-003", period: "1–27 Nov", payday: "27 Nov", cutoff: "27 Nov, 23:59", status: "Closing", pendingExcluded: 0, variance: 4000 },
  { id: "CY-004", orgId: "WG-ORG-004", period: "1–30 Nov", payday: "30 Nov", cutoff: "28 Nov, 23:59", status: "Open", pendingExcluded: 0, variance: 0 },
  { id: "CY-005", orgId: "WG-ORG-005", period: "1–30 Nov", payday: "30 Nov", cutoff: "28 Nov, 23:59", status: "Open", pendingExcluded: 8000, variance: 0 },
  { id: "CY-006", orgId: "WG-ORG-006", period: "1–28 Nov", payday: "28 Nov", cutoff: "27 Nov, 23:59", status: "Closed", pendingExcluded: 24000, variance: 0 },
];

export const accounts: FundingAccount[] = [
  { id: "FA-001", orgId: "WG-ORG-001", accountName: "Wageet / Acme Foods Ltd", banks: "Wema · GTBank · Access", status: "Active", lastCredit: "₦5,000,000 · 26 Nov" },
  { id: "FA-002", orgId: "WG-ORG-002", accountName: "Wageet / Cedar Logistics", banks: "Wema · GTBank · Access", status: "Active", lastCredit: "₦3,000,000 · 27 Nov" },
  { id: "FA-004", orgId: "WG-ORG-004", accountName: "Wageet / Northstar Services", banks: "GTBank", status: "Active", lastCredit: "₦2,500,000 · 25 Nov" },
  { id: "FA-005", orgId: "WG-ORG-005", accountName: "Wageet / Atlas Manufacturing", banks: "Wema · Access", status: "Active", lastCredit: "₦1,500,000 · 24 Nov" },
  { id: "FA-009", orgId: "WG-ORG-009", accountName: "Wageet / Evergreen Foods Ltd", banks: "Wema · GTBank", status: "Active", lastCredit: "₦4,000,000 · 26 Nov" },
  { id: "FA-008", orgId: "WG-ORG-008", accountName: "Wageet / Kite Health", banks: "Pending", status: "Pending", lastCredit: "—" },
];

export const transactions: Transaction[] = [
  { id: "WGT-009418", type: "Withdrawal", title: "Withdrawal", person: "Ada Okafor", orgId: "WG-ORG-001", requested: "28 Nov, 10:42", amount: 12500, status: "Paid", cycle: "Nov 2026" },
  { id: "WGT-009417", type: "Withdrawal", title: "Withdrawal", person: "Femi Balogun", orgId: "WG-ORG-001", requested: "28 Nov, 10:15", amount: 5000, status: "Processing", cycle: "Nov 2026" },
  { id: "WGT-009409", type: "Withdrawal", title: "Withdrawal", person: "Mariam Bello", orgId: "WG-ORG-001", requested: "28 Nov, 09:16", amount: 8000, status: "Failed", cycle: "Nov 2026" },
  { id: "WGT-009405", type: "Withdrawal", title: "Withdrawal", person: "Seun Adeleke", orgId: "WG-ORG-002", requested: "28 Nov, 08:40", amount: 20000, status: "Paid", cycle: "Nov 2026" },
  { id: "WGT-009399", type: "Withdrawal", title: "Withdrawal", person: "Chidi Nwosu", orgId: "WG-ORG-002", requested: "27 Nov, 16:20", amount: 6500, status: "Paid", cycle: "Nov 2026" },
  { id: "WGT-FD-061", type: "Funding", title: "Funding credit", person: "Funding credit", orgId: "WG-ORG-001", requested: "26 Nov, 11:20", amount: 5000000, status: "Received", cycle: "Nov 2026" },
];

export const reconItems: ReconItem[] = [
  { id: "WG-RV-009409", issue: "Review of WGT-009409", reference: "WGT-009409", orgId: "WG-ORG-001", raisedBy: "Mariam Bello · Employer", amount: 8000, opened: "28 Nov, 09:40", kind: "Review", status: "Open" },
  { id: "TRF-FD-3317", issue: "Received 28 Nov, 09:16", reference: "Titan Trust ····4101", orgId: "WG-ORG-001", raisedBy: "System · Bank notification", amount: 500000, opened: "28 Nov, 09:16", kind: "Unmatched", status: "Open" },
  { id: "WGT-009417", issue: "Withdrawal · 47 min", reference: "WGT-009417", orgId: "WG-ORG-001", raisedBy: "Provider status check", amount: 5000, opened: "28 Nov, 10:15", kind: "Stuck payout", status: "Open" },
  { id: "WGT-009416", issue: "Withdrawal · 51 min", reference: "WGT-009416", orgId: "WG-ORG-002", raisedBy: "Seun Adeleke", amount: 9000, opened: "28 Nov, 10:11", kind: "Stuck payout", status: "Open" },
  { id: "WGT-009391", issue: "Withdrawal · 23 h", reference: "WGT-009391", orgId: "WG-ORG-001", raisedBy: "David Okafor", amount: 15000, opened: "27 Nov, 11:02", kind: "Review", status: "Open" },
];

export const tickets: SupportTicket[] = [
  { id: "WGT-1051", subject: "Withdrawal failed but I was charged", requester: "Mariam Bello", requesterRole: "Employee · Acme Foods Ltd", topic: "Withdrawal", assignee: "Tolu Adeyemi", priority: "High", waiting: "2 h", status: "Needs reply", body: "My withdrawal WGT-009409 failed, but the amount still shows as used.", orgId: "WG-ORG-001" },
  { id: "WGT-1040", subject: "Funding transfer missing", requester: "Ngozi Eze", requesterRole: "Employer admin · Acme Foods Ltd", topic: "Funding & payouts", assignee: "Amina Yusuf", priority: "High", waiting: "16 min", status: "Needs reply", body: "We sent ₦500,000 and it is not on the balance.", orgId: "WG-ORG-001" },
  { id: "WGT-1048", subject: "Cannot sign in to the portal", requester: "Kemi Salau", requesterRole: "Employer admin · Atlas Manufacturing", topic: "Team & connections", assignee: "Unassigned", priority: "Normal", waiting: "5 h", status: "Needs reply", body: "The sign-in email code never arrives.", orgId: "WG-ORG-005" },
  { id: "WGT-1049", subject: "Payroll sync stopped", requester: "Tunde Bello", requesterRole: "Employer admin · Cedar Logistics", topic: "Team & connections", assignee: "Chinwe Obi", priority: "High", waiting: "1 d", status: "Waiting", body: "No earnings have posted since 25 Nov.", orgId: "WG-ORG-002" },
  { id: "WGT-1041", subject: "Funding top-up missing", requester: "Adaeze Okonkwo", requesterRole: "Employer admin · Havilah Retail", topic: "Funding & payouts", assignee: "Amina Yusuf", priority: "Normal", waiting: "3 h", status: "Needs reply", body: "A one-time transfer from yesterday is not showing.", orgId: "WG-ORG-003" },
];

export const orgRules: OrgRule[] = [
  { orgId: "WG-ORG-001", access: 60, perTransaction: 40000, perDay: 60000, perCycle: 300000, status: "Within cap" },
  { orgId: "WG-ORG-002", access: 70, perTransaction: 50000, perDay: 100000, perCycle: 400000, status: "At cap" },
  { orgId: "WG-ORG-003", access: 40, perTransaction: 20000, perDay: 40000, perCycle: 150000, status: "Within cap" },
  { orgId: "WG-ORG-004", access: 50, perTransaction: 30000, perDay: 60000, perCycle: 250000, status: "Within cap" },
  { orgId: "WG-ORG-005", access: 65, perTransaction: 45000, perDay: 80000, perCycle: 350000, status: "Within cap" },
  { orgId: "WG-ORG-006", access: 45, perTransaction: 25000, perDay: 40000, perCycle: 120000, status: "Within cap" },
];

export const integrations: Integration[] = [
  { id: "INT-001", orgId: "WG-ORG-001", method: "Payroll API", group: "Hourly staff", credential: "Valid", webhook: "Delivering", lastDelivery: "28 Nov, 08:00", paused: false },
  { id: "INT-002", orgId: "WG-ORG-002", method: "Payroll API", group: "All employees", credential: "Needs rotation", webhook: "Failing", lastDelivery: "25 Nov, 08:00", paused: false },
  { id: "INT-005", orgId: "WG-ORG-005", method: "Payroll API", group: "All employees", credential: "Expiring", webhook: "Delivering", lastDelivery: "27 Nov, 08:00", paused: false },
  { id: "INT-004", orgId: "WG-ORG-004", method: "Spreadsheet upload", group: "Contract staff", credential: "Valid", webhook: "Not used", lastDelivery: "28 Nov, 09:12", paused: false },
  { id: "INT-009", orgId: "WG-ORG-009", method: "Secure file transfer", group: "All employees", credential: "Valid", webhook: "Delivering", lastDelivery: "28 Nov, 06:00", paused: false },
  { id: "INT-012", orgId: "WG-ORG-012", method: "Spreadsheet upload", group: "All employees", credential: "Valid", webhook: "Not used", lastDelivery: "27 Nov, 19:40", paused: false },
];

export const announcements: Announcement[] = [
  { id: "AN-01", title: "Scheduled maintenance on 5 Dec", author: "Shai Hulud", audience: "All employers and employees", recipients: "12,892 recipients", channels: "In-app · Email", sends: "4 Dec 2026, 09:00", status: "Scheduled" },
  { id: "AN-02", title: "New payroll cut-off times", author: "Shai Hulud", audience: "All employers", recipients: "412 admins", channels: "Email", sends: "7 Dec 2026, 10:00", status: "Scheduled" },
  { id: "AN-03", title: "Holiday payout schedule", author: "Tolu Adeyemi", audience: "All employees", recipients: "12,480 employees", channels: "In-app", sends: "18 Dec 2026, 09:00", status: "Draft" },
];

export const templates: Template[] = [
  { id: "TPL-01", name: "Withdrawal successful", summary: "When a withdrawal reaches the employee’s bank.", category: "Withdrawal updates", audience: "Employee", channels: "Push · In-app", status: "Active", edited: "12 Oct 2026", body: "Your withdrawal of {{amount}} from {{organisation}} was paid.", requiredVars: ["amount", "organisation"] },
  { id: "TPL-02", name: "Withdrawal failed", summary: "When a withdrawal can’t be completed.", category: "Withdrawal updates", audience: "Employee", channels: "Push · In-app · Email", status: "Needs review", edited: "3 Nov 2026", body: "We could not pay {{amount}}. {{reason}}", requiredVars: ["amount", "reason"] },
  { id: "TPL-03", name: "Withdrawal reversed", summary: "When a bank returns a payout.", category: "Withdrawal updates", audience: "Employee", channels: "Push · Email", status: "Active", edited: "3 Nov 2026", body: "{{amount}} was returned by the bank.", requiredVars: ["amount"] },
  { id: "TPL-04", name: "Work records updated", summary: "When an employer submits new records.", category: "Earnings & work records", audience: "Employee", channels: "In-app", status: "Active", edited: "8 Oct 2026", body: "{{organisation}} updated your earnings.", requiredVars: ["organisation"] },
  { id: "TPL-05", name: "Workplace access changed", summary: "When employment status or access changes.", category: "Workplace updates", audience: "Employee", channels: "In-app", status: "Active", edited: "2 Oct 2026", body: "Your access at {{organisation}} is now {{status}}.", requiredVars: ["organisation", "status"] },
  { id: "TPL-06", name: "Sign-in email changed", summary: "When an administrator changes a sign-in email.", category: "Security", audience: "Employer admin", channels: "Email", status: "Active", edited: "21 Sep 2026", body: "The sign-in email for {{organisation}} was changed.", requiredVars: ["organisation"] },
  { id: "TPL-07", name: "Support reply received", summary: "When Wageet replies to a request.", category: "Support", audience: "Employee", channels: "Push · Email", status: "Active", edited: "18 Sep 2026", body: "Wageet replied to {{request}}.", requiredVars: ["request"] },
];

export const staff: StaffMember[] = [
  { id: "ST-01", name: "Shai Hulud", initials: "SH", email: "shai.hulud@wageet.example", role: "super_admin", access: "All modules", status: "Active", lastActive: "30 Nov, 16:41" },
  { id: "ST-02", name: "Tolu Adeyemi", initials: "TA", email: "tolu.adeyemi@wageet.example", role: "support_agent", access: "6 modules", status: "Active", lastActive: "30 Nov, 16:52" },
  { id: "ST-03", name: "Chinwe Obi", initials: "CO", email: "chinwe.obi@wageet.example", role: "support_agent", access: "6 modules", status: "Active", lastActive: "30 Nov, 09:12" },
  { id: "ST-04", name: "Amina Yusuf", initials: "AY", email: "amina.yusuf@wageet.example", role: "payments_operations", access: "5 modules", status: "Active", lastActive: "30 Nov, 15:20" },
  { id: "ST-05", name: "Emeka Nwosu", initials: "EN", email: "emeka.nwosu@wageet.example", role: "compliance_reviewer", access: "View only", status: "Active", lastActive: "30 Nov, 08:30" },
  { id: "ST-06", name: "Ibrahim Musa", initials: "IM", email: "ibrahim.musa@wageet.example", role: "employer_onboarding", access: "4 modules", status: "Invited", lastActive: "Invite sent 29 Nov" },
  { id: "ST-07", name: "Kelechi Okafor", initials: "KO", email: "kelechi.okafor@wageet.example", role: "support_agent", access: "6 modules", status: "Suspended", lastActive: "18 Nov, 12:04" },
  { id: "ST-08", name: "Ibe Chukwu", initials: "IC", email: "ibe.chukwu@wageet.example", role: "payments_operations", access: "None", status: "Archived", lastActive: "Archived 2 Nov" },
];

export const auditSeed: AuditEvent[] = [
  { id: "AU-01", at: "17:55", day: "30 Nov", actor: "Shai Hulud", actorRole: "Staff · Super admin", action: "Sent password reset link", area: "Sign-in & access", resource: "Acme Foods Ltd · Ngozi Eze", sensitivity: "Sensitive", outcome: "Completed", detail: "A single-use reset link was issued for the employer admin." },
  { id: "AU-02", at: "17:40", day: "30 Nov", actor: "Shai Hulud", actorRole: "Staff · Super admin", action: "Deleted staff permanently", area: "People & roles", resource: "Ibe Chukwu", sensitivity: "Sensitive", outcome: "Completed", detail: "Archived staff member removed before the retention date." },
  { id: "AU-03", at: "17:30", day: "30 Nov", actor: "Shai Hulud", actorRole: "Staff · Super admin", action: "Requested super admin transfer", area: "People & roles", resource: "Amina Yusuf", sensitivity: "Sensitive", outcome: "Pending", detail: "Transfer waits for Amina Yusuf to accept." },
  { id: "AU-04", at: "17:15", day: "30 Nov", actor: "Shai Hulud", actorRole: "Staff · Super admin", action: "Suspended staff access", area: "People & roles", resource: "Tolu Adeyemi", sensitivity: "Sensitive", outcome: "Completed", detail: "Support agent access suspended." },
  { id: "AU-05", at: "15:20", day: "30 Nov", actor: "Mariam Bello", actorRole: "Employer admin · Payroll manager", action: "Assigned role", area: "People & roles", resource: "Acme Foods Ltd", sensitivity: "Standard", outcome: "Completed", detail: "Employer assigned a payroll manager role." },
  { id: "AU-06", at: "10:42", day: "28 Nov", actor: "Ada Okafor", actorRole: "Employee", action: "Requested withdrawal", area: "Withdrawals", resource: "WGT-009418", sensitivity: "Standard", outcome: "Completed", detail: "₦12,500 paid to the employer-provided account." },
  { id: "AU-07", at: "09:16", day: "28 Nov", actor: "Mariam Bello", actorRole: "Employee", action: "Requested withdrawal", area: "Withdrawals", resource: "WGT-009409", sensitivity: "Standard", outcome: "Denied", detail: "Payout failed and did not leave Wageet." },
];

export const chart = [
  { day: "22", paid: 2.25, processing: 0.09, failed: 0.19 },
  { day: "23", paid: 3.0, processing: 0.09, failed: 0.28 },
  { day: "24", paid: 2.63, processing: 0.09, failed: 0.19 },
  { day: "25", paid: 3.84, processing: 0.19, failed: 0.28 },
  { day: "26", paid: 3.66, processing: 0.09, failed: 0.19 },
  { day: "27", paid: 4.13, processing: 0.09, failed: 0.28 },
  { day: "28", paid: 3.75, processing: 0.19, failed: 0.19 },
];

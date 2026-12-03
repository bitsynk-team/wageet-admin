import type { ActionId, ModuleId, RoleId } from "./types";

const ALL_MODULES: ModuleId[] = [
  "dashboard",
  "organisations",
  "employees",
  "earnings",
  "funding",
  "transactions",
  "support",
  "policies",
  "integrations",
  "communications",
  "team",
  "audit",
  "settings",
];

const MODULES: Record<RoleId, ModuleId[]> = {
  super_admin: ALL_MODULES,
  support_agent: ["dashboard", "organisations", "employees", "earnings", "support", "communications", "audit"],
  payments_operations: ["dashboard", "organisations", "earnings", "funding", "transactions", "integrations"],
  employer_onboarding: ["dashboard", "organisations", "employees", "integrations", "communications"],
  compliance_reviewer: ["dashboard", "organisations", "transactions", "policies", "audit", "settings"],
};

const ACTIONS: Record<RoleId, ActionId[] | "*"> = {
  super_admin: "*",
  support_agent: ["earnings.notify", "support.reply", "support.assign", "employee.restore"],
  payments_operations: ["funding.match", "recon.resolve", "source.resync", "earnings.notify"],
  employer_onboarding: ["org.invite", "org.edit"],
  compliance_reviewer: [],
};

export const ROLE_LABEL: Record<RoleId, string> = {
  super_admin: "Super admin",
  support_agent: "Support agent",
  payments_operations: "Payments operations",
  employer_onboarding: "Employer onboarding",
  compliance_reviewer: "Compliance reviewer",
};

export function canView(role: RoleId, module: ModuleId) {
  return MODULES[role].includes(module);
}

export function can(role: RoleId, action: ActionId) {
  const allowed = ACTIONS[role];
  return allowed === "*" || allowed.includes(action);
}

export function visibleModules(role: RoleId) {
  return MODULES[role];
}

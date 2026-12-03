import type { ModuleId } from "./types";

export function moduleForPath(pathname: string): ModuleId {
  if (pathname.startsWith("/organisations")) return "organisations";
  if (pathname.startsWith("/employees")) return "employees";
  if (pathname.startsWith("/earnings")) return "earnings";
  if (pathname.startsWith("/funding")) return "funding";
  if (pathname.startsWith("/transactions")) return "transactions";
  if (pathname.startsWith("/support")) return "support";
  if (pathname.startsWith("/policies")) return "policies";
  if (pathname.startsWith("/integrations")) return "integrations";
  if (pathname.startsWith("/communications")) return "communications";
  if (pathname.startsWith("/team")) return "team";
  if (pathname.startsWith("/audit")) return "audit";
  if (pathname.startsWith("/settings")) return "settings";
  return "dashboard";
}

export interface NavLink {
  label: string;
  href: string;
  module: ModuleId;
}

export interface NavItem {
  label: string;
  icon: string;
  module: ModuleId;
  href?: string;
  children?: NavLink[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", icon: "dashboard", href: "/dashboard", module: "dashboard" }],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Organisations",
        icon: "organisations",
        module: "organisations",
        children: [
          { label: "All organisations", href: "/organisations", module: "organisations" },
          { label: "Archive", href: "/organisations/archive", module: "organisations" },
        ],
      },
      { label: "Employees", icon: "employees", href: "/employees", module: "employees" },
      {
        label: "Earnings & payroll",
        icon: "earnings",
        module: "earnings",
        children: [
          { label: "Earnings records", href: "/earnings/records", module: "earnings" },
          { label: "Earnings sources", href: "/earnings/sources", module: "earnings" },
          { label: "Payroll cycles", href: "/earnings/cycles", module: "earnings" },
        ],
      },
      {
        label: "Funding",
        icon: "funding",
        module: "funding",
        children: [
          { label: "Organisation balances", href: "/funding/balances", module: "funding" },
          { label: "Funding accounts", href: "/funding/accounts", module: "funding" },
        ],
      },
      {
        label: "Transactions",
        icon: "transactions",
        module: "transactions",
        children: [
          { label: "All transactions", href: "/transactions", module: "transactions" },
          { label: "Reconciliation", href: "/transactions/reconciliation", module: "transactions" },
        ],
      },
      { label: "Support", icon: "support", href: "/support", module: "support" },
    ],
  },
  {
    label: "Platform controls",
    items: [
      {
        label: "Policies & limits",
        icon: "policies",
        module: "policies",
        children: [
          { label: "Organisation rules", href: "/policies", module: "policies" },
          { label: "Platform rules", href: "/policies/platform", module: "policies" },
        ],
      },
      { label: "Integrations", icon: "integrations", href: "/integrations", module: "integrations" },
      {
        label: "Communications",
        icon: "communications",
        module: "communications",
        children: [
          { label: "Announcements", href: "/communications/announcements", module: "communications" },
          { label: "Notification templates", href: "/communications/templates", module: "communications" },
        ],
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        label: "Team & permissions",
        icon: "team",
        module: "team",
        children: [
          { label: "Staff members", href: "/team/staff", module: "team" },
          { label: "Roles & permissions", href: "/team/roles", module: "team" },
        ],
      },
      { label: "Audit log", icon: "audit", href: "/audit", module: "audit" },
      { label: "Platform settings", icon: "settings", href: "/settings", module: "settings" },
    ],
  },
];

export function titleForPath(pathname: string) {
  if (pathname.startsWith("/organisations/") && pathname !== "/organisations/archive") return "Back";
  if (pathname === "/organisations" || pathname === "/organisations/archive") return "Organisations";
  if (pathname.startsWith("/employees/")) return "Back";
  if (pathname.startsWith("/earnings/records/")) return "Back";
  if (pathname.startsWith("/earnings/sources/")) return "Back";
  if (pathname.startsWith("/earnings/cycles/")) return "Back";
  if (pathname.startsWith("/funding/balances/") || pathname.startsWith("/funding/accounts/")) return "Back";
  if (pathname === "/transactions/reconciliation") return "Reconciliation";
  if (pathname.startsWith("/transactions/") && pathname !== "/transactions/reconciliation") return "Back";
  if (pathname === "/transactions") return "All transactions";
  if (pathname.startsWith("/support/")) return "Back";
  if (pathname === "/policies" || pathname === "/policies/platform") return "Policies & limits";
  if (pathname.startsWith("/policies/")) return "Back";
  if (pathname.startsWith("/integrations/")) return "Back";
  if (pathname === "/communications/announcements" || pathname === "/communications/templates") return "Communications";
  if (pathname.startsWith("/communications/")) return "Back";
  if (pathname.startsWith("/team/staff/")) return "Back";
  if (pathname.startsWith("/audit/")) return "Back";
  if (pathname.startsWith("/settings/")) return "Back";
  const match = navigation.flatMap((group) => group.items.flatMap((item) => item.children ?? (item.href ? [{ label: item.label, href: item.href, module: item.module }] : []))).find((link) => pathname === link.href || pathname.startsWith(`${link.href}/`));
  return match?.label ?? "Wageet";
}

export function backHref(pathname: string) {
  if (pathname.startsWith("/organisations/")) return "/organisations";
  if (pathname.startsWith("/employees/")) return "/employees";
  if (pathname.startsWith("/earnings/records/")) return "/earnings/records";
  if (pathname.startsWith("/earnings/sources/")) return "/earnings/sources";
  if (pathname.startsWith("/earnings/cycles/")) return "/earnings/cycles";
  if (pathname.includes("/credits/")) return `/funding/balances/${pathname.split("/")[3]}`;
  if (pathname.startsWith("/funding/balances/")) return "/funding/balances";
  if (pathname.startsWith("/funding/accounts/")) return "/funding/accounts";
  if (pathname.startsWith("/transactions/") && !pathname.endsWith("reconciliation")) return "/transactions";
  if (pathname.startsWith("/support/")) return "/support";
  if (pathname.startsWith("/policies/") && pathname !== "/policies/platform") return "/policies";
  if (pathname.startsWith("/integrations/")) return "/integrations";
  if (pathname.startsWith("/communications/announcements")) return "/communications/announcements";
  if (/^\/communications\/templates\/[^/]+\/edit$/.test(pathname)) return pathname.replace(/\/edit$/, "");
  if (pathname.startsWith("/communications/templates")) return "/communications/templates";
  if (pathname.startsWith("/team/staff/")) return "/team/staff";
  if (pathname.startsWith("/audit/")) return "/audit";
  if (pathname.startsWith("/settings/")) return "/settings";
  return "/dashboard";
}

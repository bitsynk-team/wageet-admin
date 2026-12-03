"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { downloadCsv, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { AttentionTone } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

type Method = "Payroll API" | "Spreadsheet upload" | "Secure file transfer";
type Tab = "all" | "credentials" | "webhooks";
type Event = { name: string; at: string; code: number };

type Connection = {
  id: string;
  name: string;
  initials: string;
  group: string;
  method: Method;
  credential: string;
  webhook: string;
  last: string;
  schedule: string;
  latest: string;
  location?: string;
  endpoint?: string;
  subscribed?: string;
  secret?: string;
  events?: Event[];
  token?: { ending: string; expires: string; tested: string };
  key?: { masked: string; rotated: string; used: string };
  review?: { kind: string; state: string; rotated: string; used: string };
  issue?: { endpoint: string; events: string; last: string; window: string };
  history: { title: string; at: string; detail: string }[];
  contact: string;
  orgHref?: string;
  sourceHref?: string;
};

const LINKED: Record<string, { source?: string }> = {
  "WG-ORG-001": { source: "SRC-001" },
  "WG-ORG-002": { source: "SRC-002" },
  "WG-ORG-004": { source: "SRC-004" },
  "WG-ORG-005": { source: "SRC-005" },
  "WG-ORG-009": { source: "SRC-009" },
};

const CONNECTIONS: Connection[] = [
  row("WG-ORG-001", "Acme Foods Ltd", "AF", "Payroll API", "Hourly staff", "Valid", "Active", "28 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "28 Nov 2026, 08:05 WAT · 120 rows", location: "https://payroll.acme.example/approvals", endpoint: "payroll.acme.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••k4m2",
    events: [{ name: "Export completed", at: "28 Nov, 09:20", code: 200 }, { name: "Snapshot frozen", at: "28 Nov, 09:10", code: 200 }, { name: "Export completed", at: "21 Nov, 09:20", code: 200 }],
    token: { ending: "6842", expires: "14 Jan 2027", tested: "28 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••6842", rotated: "14 Jan 2026", used: "28 Nov 2026, 08:02 WAT" },
    history: [{ title: "Webhook settings saved", at: "6 Nov 2026, 14:03 WAT", detail: "Ngozi Eze · Employer admin" }, { title: "Connected", at: "14 Jan 2026, 11:20 WAT", detail: "Ngozi Eze · Employer admin" }], contact: "Ngozi Eze",
  }),
  row("WG-ORG-002", "Cedar Logistics", "CL", "Payroll API", "All employees", "Token rejected", "Active", "25 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "25 Nov 2026, 08:02 WAT · rejected", location: "https://payroll.cedar.example/sync", endpoint: "hooks.cedar.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••c2d8",
    events: [{ name: "Export completed", at: "25 Nov, 08:12", code: 401 }, { name: "Snapshot frozen", at: "25 Nov, 08:10", code: 401 }],
    token: { ending: "2204", expires: "Rejected", tested: "25 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••2204", rotated: "2 Mar 2026", used: "25 Nov 2026, 08:00 WAT" },
    review: { kind: "Payroll API token", state: "Rejected", rotated: "2 Mar 2026", used: "25 Nov, 08:00" },
    history: [{ title: "Token rejected", at: "25 Nov 2026, 08:00 WAT", detail: "The payroll service refused the token." }, { title: "Connected", at: "2 Mar 2026, 09:10 WAT", detail: "Tunde Bakare · Employer admin" }], contact: "Tunde Bakare",
  }),
  row("WG-ORG-005", "Atlas Manufacturing", "AM", "Payroll API", "Hourly staff", "Expires in 2 days", "Failing", "27 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "28 Nov 2026, 08:05 WAT · 10 rows", location: "https://payroll.atlas.example/", endpoint: "hooks.atlas.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••h93V",
    events: [{ name: "Export completed", at: "28 Nov, 08:12", code: 503 }, { name: "Snapshot frozen", at: "28 Nov, 08:10", code: 503 }, { name: "Export completed", at: "27 Nov, 08:12", code: 504 }, { name: "Snapshot frozen", at: "26 Nov, 08:10", code: 200 }],
    token: { ending: "3271", expires: "3 Dec 2026", tested: "28 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••3271", rotated: "3 Dec 2025", used: "28 Nov 2026, 08:02 WAT" },
    review: { kind: "Payroll API token", state: "Expires in 2 days", rotated: "3 Dec 2025", used: "28 Nov, 08:00" },
    issue: { endpoint: "hooks.atlas.example", events: "Snapshot · Export", last: "28 Nov, 08:12", window: "4 of 12 failed" },
    history: [{ title: "Webhook endpoint changed", at: "12 Nov 2026, 09:14 WAT", detail: "Kemi Salau · Employer admin" }, { title: "Token replaced", at: "3 Dec 2025, 10:02 WAT", detail: "Kemi Salau · Employer admin" }, { title: "Connected", at: "3 Dec 2025, 09:40 WAT", detail: "Kemi Salau · Employer admin" }], contact: "Kemi Salau",
  }),
  row("WG-ORG-004", "Northstar Services", "NS", "Spreadsheet upload", "Contract staff", "Not needed", "Off", "28 Nov, 09:12", {
    schedule: "On demand", latest: "28 Nov 2026, 09:12 WAT · 18 records",
    history: [{ title: "Connected", at: "9 Mar 2026, 10:30 WAT", detail: "Chioma Obi · Employer admin" }], contact: "Chioma Obi",
  }),
  row("WG-ORG-009", "Evergreen Foods Ltd", "EF", "Secure file transfer", "Contract staff", "Valid", "Active", "28 Nov, 06:00", {
    schedule: "Daily · 06:00 WAT", latest: "28 Nov 2026, 06:04 WAT · 42 rows", location: "sftp://files.evergreen.example/payroll", endpoint: "hooks.evergreen.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••e9f1",
    events: [{ name: "Export completed", at: "28 Nov, 06:12", code: 200 }, { name: "Snapshot frozen", at: "28 Nov, 06:08", code: 200 }],
    key: { masked: "ssh_••••e9f1", rotated: "18 Aug 2026", used: "28 Nov 2026, 06:00 WAT" },
    history: [{ title: "Connected", at: "18 Aug 2026, 08:20 WAT", detail: "Hassan Bello · Employer admin" }], contact: "Hassan Bello",
  }),
  row("WG-ORG-011", "Kano Textiles", "KT", "Secure file transfer", "Hourly staff", "Expires in 9 days", "Off", "28 Nov, 06:00", {
    schedule: "Daily · 06:00 WAT", latest: "28 Nov 2026, 06:02 WAT · 16 rows", location: "sftp://files.kano.example/payroll",
    key: { masked: "ssh_••••k811", rotated: "10 Dec 2025", used: "28 Nov 2026, 06:00 WAT" },
    review: { kind: "SSH credential", state: "Expires in 9 days", rotated: "10 Dec 2025", used: "28 Nov, 06:00" },
    history: [{ title: "Connected", at: "10 Dec 2025, 11:05 WAT", detail: "Amina Yusuf · Employer admin" }], contact: "Amina Yusuf",
  }),
  row("WG-ORG-012", "Lagoon Telecom", "LT", "Payroll API", "All employees", "Valid", "Retrying", "28 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "28 Nov 2026, 08:03 WAT · retry queued", location: "https://payroll.lagoon.example/sync", endpoint: "api.lagoon.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••l3p0",
    events: [{ name: "Export completed", at: "28 Nov, 08:03", code: 504 }, { name: "Snapshot frozen", at: "27 Nov, 08:10", code: 200 }],
    token: { ending: "5510", expires: "14 Jun 2027", tested: "28 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••5510", rotated: "14 Jan 2026", used: "28 Nov 2026, 08:02 WAT" },
    review: { kind: "API key", state: "Key 10 months old", rotated: "14 Jan 2026", used: "28 Nov, 08:02" },
    issue: { endpoint: "api.lagoon.example", events: "Snapshot · Export", last: "28 Nov, 08:03", window: "1 of 9 failed" },
    history: [{ title: "Connected", at: "14 Jan 2026, 09:40 WAT", detail: "Bola Adeyemi · Employer admin" }], contact: "Bola Adeyemi",
  }),
  row("WG-ORG-013", "Sunrise Pharma", "SP", "Spreadsheet upload", "Contract staff", "Not needed", "Off", "26 Nov, 14:10", {
    schedule: "On demand", latest: "26 Nov 2026, 14:10 WAT · 9 records",
    history: [{ title: "Connected", at: "4 Feb 2026, 13:15 WAT", detail: "Seyi Okafor · Employer admin" }], contact: "Seyi Okafor",
  }),
  row("WG-ORG-014", "Delta Packaging", "DP", "Payroll API", "Hourly staff", "Key 13 months old", "Disabled", "28 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "28 Nov 2026, 08:01 WAT · key accepted", location: "https://payroll.delta.example/sync", endpoint: "payroll.delta.example/wageet", subscribed: "Snapshot frozen", secret: "••••••••d7q4",
    events: [{ name: "Snapshot frozen", at: "12 Nov, 08:02", code: 0 }],
    token: { ending: "9088", expires: "18 Apr 2027", tested: "28 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••9088", rotated: "18 Oct 2025", used: "28 Nov 2026, 08:01 WAT" },
    review: { kind: "API key", state: "Key 13 months old", rotated: "18 Oct 2025", used: "28 Nov, 08:01" },
    issue: { endpoint: "payroll.delta.example", events: "Snapshot", last: "12 Nov, 08:02", window: "No deliveries" },
    history: [{ title: "Webhook disabled", at: "12 Nov 2026, 16:40 WAT", detail: "Employer turned the endpoint off." }, { title: "Connected", at: "18 Oct 2025, 10:12 WAT", detail: "Amaka Eze · Employer admin" }], contact: "Amaka Eze",
  }),
  row("WG-ORG-015", "Zaria Grains", "ZG", "Secure file transfer", "Contract staff", "Expired", "Off", "24 Nov, 06:00", {
    schedule: "Daily · 06:00 WAT", latest: "24 Nov 2026, 06:01 WAT · credential expired", location: "sftp://files.zaria.example/payroll",
    key: { masked: "ssh_••••z440", rotated: "11 Dec 2025", used: "24 Nov 2026, 06:00 WAT" },
    review: { kind: "SSH credential", state: "Expired", rotated: "11 Dec 2025", used: "24 Nov, 06:00" },
    history: [{ title: "Credential expired", at: "24 Nov 2026, 06:00 WAT", detail: "The SSH credential was past its expiry." }, { title: "Connected", at: "11 Dec 2025, 08:30 WAT", detail: "Nneka Obi · Employer admin" }], contact: "Nneka Obi",
  }),
  row("WG-ORG-016", "Brookside Hotels", "BH", "Payroll API", "All employees", "Valid", "Active", "28 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "28 Nov 2026, 08:06 WAT · 64 rows", location: "https://payroll.brookside.example/sync", endpoint: "hooks.brookside.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••b1h6",
    events: [{ name: "Export completed", at: "28 Nov, 08:14", code: 200 }, { name: "Snapshot frozen", at: "28 Nov, 08:10", code: 200 }],
    token: { ending: "4419", expires: "2 Mar 2027", tested: "28 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••4419", rotated: "2 Sep 2026", used: "28 Nov 2026, 08:02 WAT" },
    history: [{ title: "Connected", at: "2 Sep 2026, 09:00 WAT", detail: "Ifeoma Nwankwo · Employer admin" }], contact: "Ifeoma Nwankwo",
  }),
  row("WG-ORG-017", "Orient Shipping", "OS", "Secure file transfer", "Hourly staff", "Valid", "Off", "28 Nov, 06:00", {
    schedule: "Daily · 06:00 WAT", latest: "28 Nov 2026, 06:03 WAT · 21 rows", location: "sftp://files.orient.example/payroll",
    key: { masked: "ssh_••••o217", rotated: "6 Jun 2026", used: "28 Nov 2026, 06:00 WAT" },
    history: [{ title: "Connected", at: "6 Jun 2026, 07:45 WAT", detail: "Chinedu Okeke · Employer admin" }], contact: "Chinedu Okeke",
  }),
  row("WG-ORG-018", "Nile Breweries", "NB", "Payroll API", "All employees", "Valid", "Active", "28 Nov, 08:00", {
    schedule: "Daily · 08:00 WAT", latest: "28 Nov 2026, 08:07 WAT · 88 rows", location: "https://payroll.nile.example/sync", endpoint: "hooks.nile.example/wageet", subscribed: "Snapshot frozen · Export completed", secret: "••••••••n8b3",
    events: [{ name: "Export completed", at: "28 Nov, 08:16", code: 200 }, { name: "Snapshot frozen", at: "28 Nov, 08:11", code: 200 }],
    token: { ending: "7730", expires: "19 May 2027", tested: "28 Nov 2026, 08:00 WAT" }, key: { masked: "wg_live_••••7730", rotated: "19 May 2026", used: "28 Nov 2026, 08:02 WAT" },
    history: [{ title: "Connected", at: "19 May 2026, 10:05 WAT", detail: "Fatima Bello · Employer admin" }], contact: "Fatima Bello",
  }),
];

const METHODS = ["All methods", "Payroll API", "Secure file transfer", "Spreadsheet upload"];
const CREDENTIALS = ["All credential states", "Valid", "Expiring soon", "Rejected", "Expired", "Not needed"];

function row(id: string, name: string, initials: string, method: Method, group: string, credential: string, webhook: string, last: string, extra: Omit<Connection, "id" | "name" | "initials" | "method" | "group" | "credential" | "webhook" | "last" | "schedule" | "latest" | "history" | "contact"> & Pick<Connection, "schedule" | "latest" | "history" | "contact">): Connection {
  const linked = LINKED[id];
  return { id, name, initials, method, group, credential, webhook, last, orgHref: linked ? `/organisations/${id}` : undefined, sourceHref: linked?.source ? `/earnings/sources/${linked.source}` : undefined, ...extra };
}

function credentialTone(value: string): AttentionTone {
  if (value === "Valid" || value === "Active") return "ok";
  if (value === "Token rejected" || value === "Rejected" || value === "Expired" || value === "Failing") return "danger";
  if (value === "Not needed" || value === "Off" || value === "Disabled") return "neutral";
  return "warning";
}

function matchesCredential(item: Connection, filter: string) {
  if (filter === "All credential states") return true;
  if (filter === "Valid") return item.credential === "Valid";
  if (filter === "Expiring soon") return item.credential.startsWith("Expires") || item.credential.startsWith("Key");
  if (filter === "Rejected") return item.credential === "Token rejected";
  if (filter === "Expired") return item.credential === "Expired";
  return item.credential === "Not needed";
}

function Mark({ src }: { src: string }) {
  return <Image src={src} alt="" width={16} height={16} unoptimized className="size-4 shrink-0" />;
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
          <p className="px-2 pt-1 text-[13px] font-semibold">Export connections</p>
          <p className="px-2 pb-2 text-[12px] text-secondary">Rows matching your current filters</p>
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
    <div ref={ref} className="relative w-full sm:w-[190px]">
      <button type="button" onClick={() => setOpen((current) => !current)} className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
        <span className="truncate">{value}</span>
        <Mark src="/icons/imgIconsPackDown.svg" />
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-full min-w-[190px] rounded-xl border border-border bg-white p-1 shadow-lg">
          {options.map((option) => (
            <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Tabs({ tabs, value, onChange }: { tabs: { id: Tab; label: string; count: number }[]; value: Tab; onChange: (id: Tab) => void }) {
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

function OrgCell({ item }: { item: Connection }) {
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-subtle text-[12px] font-semibold">{item.initials}</span>
      <span className="min-w-0">
        <span className="block truncate font-medium">{item.name}</span>
        <span className="block text-[12px] text-secondary">{item.id}</span>
      </span>
    </div>
  );
}

function RowLink({ id }: { id: string }) {
  return <Link href={`/integrations/${id}`} aria-label="Open connection" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-subtle"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link>;
}

export function IntegrationsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("all");
  const [method, setMethod] = useState("All methods");
  const [credential, setCredential] = useState("All credential states");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const inTab = CONNECTIONS.filter((item) => tab === "all" || (tab === "credentials" && item.review) || (tab === "webhooks" && item.issue));
  const rows = inTab.filter((item) => (method === "All methods" || item.method === method) && matchesCredential(item, credential) && `${item.name} ${item.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  const paged = paginate(rows, page, 8);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 8 + 1;
  const to = Math.min(paged.page * 8, rows.length);
  const filtered = Boolean(query.trim()) || method !== "All methods" || credential !== "All credential states";
  const empty = filtered
    ? { title: "No results", body: "Check the spelling or try another organisation, method or credential state." }
    : tab === "credentials"
      ? { title: "All credentials healthy", body: "Every connection has a current credential." }
      : { title: "No webhook issues", body: "Every webhook delivered in the last 7 days." };
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Integrations</h1>
          <p className="mt-1 max-w-[760px] text-[15px] leading-[19px] text-secondary">How organisations connect their payroll to Wageet, and whether their credentials and webhooks are healthy.</p>
        </div>
        <ExportMenu open={exportOpen} onToggle={() => setExportOpen((open) => !open)} onPdf={() => { setExportOpen(false); toast({ title: "Export requested", body: "Your connections export is being prepared in this preview." }); window.setTimeout(() => window.print(), 200); }} onCsv={() => { downloadCsv("integrations.csv", [["Organisation", "ID", "Method", "Employee group", "Credential", "Webhook", "Last delivery"], ...rows.map((item) => [item.name, item.id, item.method, item.group, item.credential, item.webhook, item.last])]); toast({ title: "Export requested", body: "Your connections export is being prepared in this preview." }); setExportOpen(false); }} />
      </div>
      <Tabs tabs={[{ id: "all", label: "All connections", count: CONNECTIONS.length }, { id: "credentials", label: "Credentials to review", count: CONNECTIONS.filter((item) => item.review).length }, { id: "webhooks", label: "Webhook issues", count: CONNECTIONS.filter((item) => item.issue).length }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="min-w-0 overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-border px-3 lg:w-[300px]">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search organisation" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <div className="hidden flex-1 lg:block" />
          <FilterMenu value={method} options={METHODS} onChange={(value) => { setMethod(value); setPage(1); }} />
          <FilterMenu value={credential} options={CREDENTIALS} onChange={(value) => { setCredential(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? <EmptyState title={empty.title} body={empty.body} /> : (
          <div className="overflow-x-auto">
            {tab === "credentials" ? (
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead className="bg-subtle text-[12px] text-secondary"><tr>{["Organisation", "Credential", "State", "Last rotated", "Last used", ""].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead>
                <tbody>
                  {paged.slice.map((item) => (
                    <tr key={item.id} className="border-t border-divider">
                      <td className="px-4 py-3"><OrgCell item={item} /></td>
                      <td className="px-4 py-3">{item.review?.kind}</td>
                      <td className="px-4 py-3"><Badge tone={credentialTone(item.review?.state ?? item.credential)}>{item.review?.state}</Badge></td>
                      <td className="px-4 py-3">{item.review?.rotated}</td>
                      <td className="px-4 py-3">{item.review?.used}</td>
                      <td className="px-4 py-3 text-right"><RowLink id={item.id} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : tab === "webhooks" ? (
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead className="bg-subtle text-[12px] text-secondary"><tr>{["Organisation", "Endpoint", "Events", "Last delivery", "Last 7 days", "Status", ""].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead>
                <tbody>
                  {paged.slice.map((item) => (
                    <tr key={item.id} className="border-t border-divider">
                      <td className="px-4 py-3"><OrgCell item={item} /></td>
                      <td className="px-4 py-3">{item.issue?.endpoint}</td>
                      <td className="px-4 py-3">{item.issue?.events}</td>
                      <td className="px-4 py-3">{item.issue?.last}</td>
                      <td className="px-4 py-3">{item.issue?.window}</td>
                      <td className="px-4 py-3"><Badge tone={credentialTone(item.webhook)}>{item.webhook}</Badge></td>
                      <td className="px-4 py-3 text-right"><RowLink id={item.id} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full min-w-[980px] text-left text-[13px]">
                <thead className="bg-subtle text-[12px] text-secondary"><tr>{["Organisation", "Method", "Employee group", "Credential", "Webhook", "Last delivery", ""].map((heading) => <th key={heading} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead>
                <tbody>
                  {paged.slice.map((item) => (
                    <tr key={item.id} className="border-t border-divider">
                      <td className="px-4 py-3"><OrgCell item={item} /></td>
                      <td className="px-4 py-3">{item.method}</td>
                      <td className="px-4 py-3">{item.group}</td>
                      <td className="px-4 py-3"><Badge tone={credentialTone(item.credential)}>{item.credential}</Badge></td>
                      <td className="px-4 py-3"><Badge tone={credentialTone(item.webhook)}>{item.webhook}</Badge></td>
                      <td className="px-4 py-3">{item.last}</td>
                      <td className="px-4 py-3 text-right"><RowLink id={item.id} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {paged.total > 0 ? (
          <div className="flex flex-col gap-3 border-t border-divider px-4 py-3 text-[13px] text-secondary sm:flex-row sm:items-center sm:justify-between">
            <p>Showing {from}–{to} of {rows.length} connections</p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={paged.page === 1} onClick={() => setPage(paged.page - 1)} className="inline-flex h-10 items-center rounded-full border border-border px-4 disabled:opacity-40">Previous</button>
              <span>Page {paged.page}</span>
              <button type="button" disabled={paged.page === paged.pages} onClick={() => setPage(paged.page + 1)} className="inline-flex h-10 items-center rounded-full border border-border bg-inset px-4 disabled:opacity-40">Next</button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function Metric({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <div className="rounded-[18px] border border-border p-4">
      <p className="text-[12px] text-secondary">{label}</p>
      <div className="mt-2 text-[16px] font-semibold">{value}</div>
      <p className="mt-1 text-[13px] text-secondary">{note}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-divider py-3 last:border-0 sm:flex-row sm:justify-between">
      <p className="text-[13px] text-secondary">{label}</p>
      <div className="text-[13px] sm:max-w-[60%] sm:text-right">{value}</div>
    </div>
  );
}

function banner(item: Connection) {
  if (item.credential === "Expires in 2 days") return { tone: "warning" as const, title: "Deliveries stop in 2 days unless the token is replaced", body: "The payroll token expires on 3 Dec 2026." };
  if (item.credential === "Token rejected") return { tone: "danger" as const, title: "The payroll token was rejected", body: "Deliveries cannot run until the employer replaces the token." };
  if (item.credential === "Expired") return { tone: "danger" as const, title: "The credential has expired", body: "Deliveries cannot run until it is replaced." };
  if (item.credential.startsWith("Expires")) return { tone: "warning" as const, title: item.credential, body: "Replace the credential before deliveries stop." };
  if (item.credential.startsWith("Key")) return { tone: "warning" as const, title: item.credential, body: "Rotate the key if it may have been shared outside the company." };
  if (item.webhook === "Failing") return { tone: "danger" as const, title: "Webhook deliveries are failing", body: item.issue?.window ?? "Recent deliveries did not succeed." };
  if (item.webhook === "Retrying") return { tone: "warning" as const, title: "A webhook delivery is being retried", body: item.issue?.window ?? "A recent delivery did not succeed." };
  return null;
}

export function IntegrationDetail() {
  const params = useParams<{ id: string }>();
  const item = CONNECTIONS.find((connection) => connection.id === params.id);
  const store = useAdmin();
  const toast = useToast();
  const admin = store.session ? can(store.session.role, "integration.pause") : false;
  const [notify, setNotify] = useState(false);
  const [revoke, setRevoke] = useState(false);
  const [disable, setDisable] = useState(false);
  const [message, setMessage] = useState(item?.credential === "Expires in 2 days" ? "Your payroll token expires on 3 Dec 2026. Deliveries stop in 2 days unless it is replaced." : "");
  const [reason, setReason] = useState("");
  const [revoked, setRevoked] = useState(false);
  const [webhookOff, setWebhookOff] = useState(item?.webhook === "Off" || item?.webhook === "Disabled");
  if (!item) return <EmptyState title="Connection not in this preview" body="This connection is not in the designed integrations list." />;
  const alert = banner(item);
  const spreadsheet = item.method === "Spreadsheet upload";
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-subtle text-[14px] font-semibold">{item.initials}</span>
          <div className="min-w-0">
            <h1 className="text-[32px] font-semibold leading-9">{item.name}</h1>
            <p className="mt-1 text-[13px] text-secondary">{item.id} · {item.group} · Connected</p>
          </div>
        </div>
        <Button kind="secondary" onClick={() => { setMessage(item.credential === "Expires in 2 days" ? "Your payroll token expires on 3 Dec 2026. Deliveries stop in 2 days unless it is replaced." : ""); setNotify(true); }}>Notify employer</Button>
      </div>
      {alert ? (
        <div className={`rounded-[18px] border px-4 py-3 ${alert.tone === "danger" ? "border-error/20 bg-error-bg" : "border-warning/20 bg-warning-bg"}`}>
          <p className="text-[14px] font-semibold">{alert.title}</p>
          <p className="mt-1 text-[13px] text-secondary">{alert.body}</p>
        </div>
      ) : null}
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Connection" value={item.method} note={item.schedule} />
        <Metric label="Credential" value={<Badge tone={revoked ? "danger" : credentialTone(item.credential)}>{revoked ? "Revoked in preview" : item.credential}</Badge>} note={spreadsheet ? "Uploads don’t use credentials" : item.token ? `Token ending ${item.token.ending} · ${item.token.expires}` : item.key ? `Last rotated ${item.key.rotated}` : "No credential on file"} />
        <Metric label="Webhook" value={<Badge tone={webhookOff && item.webhook !== "Off" ? "neutral" : credentialTone(item.webhook)}>{webhookOff && item.webhook !== "Off" && item.webhook !== "Disabled" ? "Disabled in preview" : item.webhook}</Badge>} note={item.issue?.window ?? (item.endpoint ? "Deliveries in the last 7 days" : "No endpoint set up")} />
      </div>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIconsPackTransactions.svg">Connection</CardTitle>
            <div className="px-4">
              <Fact label="Source" value={item.method} />
              <Fact label="Employee group" value={item.group} />
              <Fact label="Method" value={spreadsheet ? "CSV or Excel file" : item.method === "Secure file transfer" ? "Secure file transfer" : "API connection"} />
              <Fact label="Location" value={item.location ?? "Uploaded by the employer"} />
              <Fact label="Expected" value={item.schedule} />
              <Fact label="Latest" value={item.latest} />
              {item.sourceHref ? <Fact label="Earnings source" value={<Link href={item.sourceHref} className="font-medium text-active">{item.name}</Link>} /> : null}
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIconsPackSupport.svg">Webhook</CardTitle>
            {item.endpoint && !webhookOff ? (
              <div className="px-4 pb-4">
                <Fact label="Endpoint" value={item.endpoint} />
                <Fact label="Subscribed" value={item.subscribed} />
                <Fact label="Signing secret" value={item.secret} />
                <Fact label="State" value={<Badge tone={credentialTone(item.webhook)}>{item.webhook}</Badge>} />
                {item.events?.length ? (
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-[13px]">
                      <thead className="text-[12px] text-secondary"><tr>{["Event", "When", "Result"].map((heading) => <th key={heading} className="px-2 py-2 font-medium">{heading}</th>)}</tr></thead>
                      <tbody>
                        {item.events.map((event) => (
                          <tr key={`${event.name}-${event.at}`} className="border-t border-divider">
                            <td className="px-2 py-2">{event.name}</td>
                            <td className="px-2 py-2">{event.at}</td>
                            <td className="px-2 py-2"><Badge tone={event.code >= 200 && event.code < 300 ? "ok" : "danger"}>{event.code === 0 ? "Not sent" : event.code}</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="px-4 py-4 text-[13px] text-secondary">{webhookOff && item.endpoint ? "This webhook is off in this preview. The employer’s endpoint was not changed." : "This organisation hasn’t set up a webhook. Wageet does not send events for this connection."}</p>
            )}
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">Credentials</CardTitle>
            {spreadsheet || (!item.token && !item.key) ? (
              <p className="px-4 py-4 text-[13px] text-secondary">Spreadsheet uploads don’t use a token or API key. Wageet staff never see token or key values.</p>
            ) : (
              <div className="px-4 pb-2">
                {item.token ? <Fact label="Payroll token" value={revoked ? "Marked revoked in this preview" : `Expires ${item.token.expires} · last tested ${item.token.tested}`} /> : null}
                {item.key ? <Fact label="API key" value={revoked ? "Marked revoked in this preview" : `Last rotated ${item.key.rotated} · last used ${item.key.used}`} /> : null}
                <p className="py-3 text-[12px] text-secondary">Wageet staff never see token or key values. The masked ending is the only part stored in this preview.</p>
              </div>
            )}
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          {admin && (item.key || item.endpoint) ? (
            <section className="overflow-hidden rounded-[18px] border border-border">
              <CardTitle icon="/icons/imgIcon5.svg">Super admin actions</CardTitle>
              <div className="space-y-3 px-4 py-4">
                <p className="text-[12px] text-secondary">Only super admins see this card. Nothing here contacts the provider.</p>
                {item.key ? <Button kind="danger" className="w-full" disabled={revoked} onClick={() => { setReason(""); setRevoke(true); }}>{revoked ? "API key marked revoked" : "Revoke API key"}</Button> : null}
                {item.endpoint ? <Button kind="secondary" className="w-full" disabled={webhookOff} onClick={() => { setReason(""); setDisable(true); }}>{webhookOff ? "Webhook marked off" : "Disable webhook"}</Button> : null}
              </div>
            </section>
          ) : null}
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">Related</CardTitle>
            <div className="px-4">
              {item.sourceHref ? <Fact label="Earnings source" value={<Link href={item.sourceHref} className="font-medium text-active">{item.name}</Link>} /> : <Fact label="Earnings source" value="No source in this preview" />}
              <Fact label="Organisation" value={item.orgHref ? <Link href={item.orgHref} className="font-medium text-active">{item.name}</Link> : item.name} />
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">History</CardTitle>
            <ul className="px-4 py-2">
              {item.history.map((entry) => (
                <li key={entry.title} className="border-b border-divider py-3 last:border-0">
                  <p className="text-[13px] font-medium">{entry.title}</p>
                  <p className="text-[12px] text-secondary">{entry.at}</p>
                  <p className="text-[12px] text-secondary">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {notify ? (
        <Dialog title="Notify employer" onClose={() => setNotify(false)}>
          <p className="text-[13px] text-secondary">{item.name} · {item.contact}</p>
          <p className="mt-2 text-[13px]">By email and on their Integrations page. They can reply from Help & support.</p>
          <p className="mt-2 text-[12px] text-secondary">This preview records the note only. No email is sent and the employer is not contacted.</p>
          <Field label="Message"><textarea value={message} onChange={(event) => setMessage(event.target.value)} className={`${inputClass} min-h-28 py-2`} /></Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setNotify(false)}>Cancel</Button>
            <Button kind="primary" disabled={!message.trim()} onClick={() => { setNotify(false); toast({ title: "Notification recorded", body: "The note stays in this preview. No email was sent and the employer was not contacted." }); }}>Record note</Button>
          </div>
        </Dialog>
      ) : null}
      {revoke ? (
        <Dialog title="Revoke API key" onClose={() => setRevoke(false)}>
          <p className="text-[13px] text-secondary">{item.name} · {item.key?.masked}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px]">
            <li>In a live system the key would stop authenticating.</li>
            <li>{item.name}’s payroll connection would need a new key.</li>
            <li>Earlier deliveries and records stay as they are.</li>
          </ul>
          <p className="mt-2 text-[12px] text-secondary">This preview only marks the key revoked. The provider is not contacted.</p>
          <Field label="Reason"><input value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass} placeholder="Key shared outside the company" /></Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setRevoke(false)}>Cancel</Button>
            <Button kind="danger" disabled={!reason.trim()} onClick={() => { setRevoked(true); setRevoke(false); toast({ title: "API key marked revoked", body: "The key was not revoked at the provider. This preview only records the reason." }); }}>Mark revoked</Button>
          </div>
        </Dialog>
      ) : null}
      {disable ? (
        <Dialog title="Disable webhook" onClose={() => setDisable(false)}>
          <p className="text-[13px] text-secondary">{item.endpoint}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px]">
            <li>In a live system Wageet would stop sending events to this endpoint.</li>
            <li>The employer can turn it on again from their settings.</li>
            <li>Events that happen while it is off are not replayed here.</li>
          </ul>
          <p className="mt-2 text-[12px] text-secondary">This preview only marks the webhook off. The endpoint is not changed.</p>
          <Field label="Reason"><input value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass} placeholder="Endpoint keeps failing" /></Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setDisable(false)}>Cancel</Button>
            <Button kind="danger" disabled={!reason.trim()} onClick={() => { setWebhookOff(true); setDisable(false); toast({ title: "Webhook marked off", body: "The webhook was not disabled at the provider. This preview only records the reason." }); }}>Mark off</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

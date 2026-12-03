"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { downloadCsv, paginate } from "@/lib/format";
import { Badge, Button, EmptyState, useToast } from "@/components/ui";

type Kind = "staff" | "employer" | "employee" | "system";
type Sensitivity = "Routine" | "Sensitive" | "Critical";
type Outcome = "Recorded" | "Denied" | "Failed";
type Tab = "all" | "staff" | "employer" | "employee" | "sensitive";
type Change = { label: string; from: string; to: string; tone?: "ok" | "warning" | "danger" | "neutral" };

type Event = {
  id: string;
  day: string;
  time: string;
  recorded: string;
  actor: string;
  initials: string;
  actorRole: string;
  kind: Kind;
  action: string;
  category: string;
  resource: string;
  resourceNote: string;
  href?: string;
  sensitivity: Sensitivity;
  outcome: Outcome;
  organisation: string;
  reason?: string;
  ip: string;
  device: string;
  location: string;
  profile?: string;
  changes: Change[];
};

const RANGES = ["Last 7 days · 24–30 Nov", "Today · 30 Nov", "1–23 Nov"] as const;

const EVENTS: Event[] = [
  event("AUD-20261130-0455", "30 Nov", "17:55", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Sent password reset link", "Sign-in & access", "WG-ORG-001", "Acme Foods Ltd · Ngozi Eze", "Sensitive", "Recorded", "Acme Foods Ltd", { href: "/organisations/WG-ORG-001", profile: "/team/staff/ST-01", reason: "The employer admin asked for a new link.", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Reset link", from: "None", to: "Issued", tone: "ok" }] }),
  event("AUD-20261130-0440", "30 Nov", "17:40", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Deleted staff permanently", "People & roles", "Ibe Chukwu", "Former staff member", "Critical", "Recorded", "Wageet internal", { href: "/team/staff/ST-08", profile: "/team/staff/ST-01", reason: "Removed before the retention date.", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Directory", from: "Archived", to: "Deleted", tone: "danger" }] }),
  event("AUD-20261130-0430", "30 Nov", "17:30", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Requested super admin transfer", "People & roles", "Amina Yusuf", "Pending acceptance", "Critical", "Recorded", "Wageet internal", { href: "/team/staff/ST-04", profile: "/team/staff/ST-01", reason: "Waiting for Amina Yusuf to accept.", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Super admin", from: "Shai Hulud", to: "Requested", tone: "warning" }] }),
  event("AUD-20261130-0415", "30 Nov", "17:15", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Suspended staff access", "People & roles", "Tolu Adeyemi", "Support agent", "Sensitive", "Recorded", "Wageet internal", { href: "/team/staff/ST-02", profile: "/team/staff/ST-01", reason: "Under review", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Access status", from: "Active", to: "Suspended", tone: "warning" }, { label: "Sign-in", from: "Allowed", to: "Blocked", tone: "danger" }, { label: "Open sessions", from: "1 device", to: "Ended", tone: "neutral" }] }),
  event("AUD-20261130-0338", "30 Nov", "15:20", "Mariam Bello", "MB", "Employer admin · Payroll manager", "employer", "Assigned role", "People & roles", "Team access", "Acme Foods Ltd", "Routine", "Recorded", "Acme Foods Ltd", { href: "/organisations/WG-ORG-001", profile: "/organisations/WG-ORG-001", ip: "197.210.54.•••", device: "Chrome on Windows", location: "Lagos, Nigeria", changes: [{ label: "Role", from: "Payroll manager", to: "Payroll reviewer", tone: "neutral" }] }),
  event("AUD-20261130-0291", "30 Nov", "09:12", "Chinwe Obi", "CO", "Staff · Support agent", "staff", "Sign-in attempt", "Sign-in & access", "Staff portal", "3 failed attempts", "Sensitive", "Denied", "Wageet internal", { profile: "/team/staff/ST-03", ip: "105.112.18.•••", device: "Safari on iPhone", location: "Abuja, Nigeria", changes: [{ label: "Failed attempts", from: "0", to: "3", tone: "danger" }, { label: "Account lock", from: "None", to: "15 minutes", tone: "warning" }] }),
  event("AUD-20261129-0210", "29 Nov", "11:40", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Restricted workplace access", "Sign-in & access", "Amina Yusuf", "Acme Foods Ltd", "Sensitive", "Recorded", "Acme Foods Ltd", { href: "/team/staff/ST-04", profile: "/team/staff/ST-01", reason: "Workplace access limited to the employer portal.", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Workplace access", from: "Full", to: "Restricted", tone: "warning" }] }),
  event("AUD-20261128-0204", "28 Nov", "11:05", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Matched transfer", "Money & funding", "TRF-FD-3317", "Acme Foods Ltd", "Sensitive", "Recorded", "Acme Foods Ltd", { href: "/funding", profile: "/team/staff/ST-01", reason: "Matched ₦500,000 to the employer balance.", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Transfer", from: "Unmatched", to: "Matched", tone: "ok" }] }),
  event("AUD-20261128-0187", "28 Nov", "10:42", "Ada Okafor", "AO", "Employee · Acme Foods Ltd", "employee", "Requested withdrawal", "Money & funding", "WGT-009418", "Acme Foods Ltd", "Routine", "Recorded", "Acme Foods Ltd", { href: "/transactions/WGT-009418", profile: "/organisations/WG-ORG-001", ip: "Not recorded", device: "Wageet app on Android", location: "Lagos, Nigeria", changes: [{ label: "Amount", from: "—", to: "₦12,500", tone: "neutral" }, { label: "Destination", from: "—", to: "GTBank ····4821", tone: "neutral" }, { label: "Status", from: "Requested", to: "Successful", tone: "ok" }] }),
  event("AUD-20261128-0194", "28 Nov", "11:02", "Tolu Adeyemi", "TA", "Staff · Support agent", "staff", "Escalated payout review", "Money & funding", "WG-RV-009409", "Acme Foods Ltd", "Sensitive", "Recorded", "Acme Foods Ltd", { href: "/transactions/reconciliation", profile: "/team/staff/ST-02", ip: "102.88.12.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Review", from: "Open", to: "Escalated", tone: "warning" }] }),
  event("AUD-20261128-0191", "28 Nov", "10:58", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Confirmed payout failure", "Money & funding", "WG-RV-009409", "Acme Foods Ltd", "Sensitive", "Recorded", "Acme Foods Ltd", { href: "/transactions/reconciliation", profile: "/team/staff/ST-01", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Payout", from: "Processing", to: "Failed", tone: "danger" }] }),
  event("AUD-20261128-0188", "28 Nov", "10:52", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Returned earnings batch", "Payroll & earnings", "WR-0238", "Northstar Services", "Sensitive", "Recorded", "Northstar Services", { href: "/earnings/records/WR-0238", profile: "/team/staff/ST-01", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Batch", from: "With Wageet", to: "Returned", tone: "warning" }] }),
  event("AUD-20261128-0160", "28 Nov", "08:00", "System", "S", "System · Payroll sync", "system", "Payroll sync failed", "Payroll & earnings", "Cedar Logistics", "Authentication failed", "Critical", "Failed", "Cedar Logistics", { ip: "Not recorded", device: "Payroll connection", location: "Not recorded", changes: [{ label: "Sync", from: "Scheduled", to: "Failed", tone: "danger" }] }),
  event("AUD-20261127-0155", "27 Nov", "16:05", "Tolu Adeyemi", "TA", "Staff · Support agent", "staff", "Notified employer", "Payroll & earnings", "WR-0238", "Northstar Services", "Routine", "Recorded", "Northstar Services", { href: "/earnings/records/WR-0238", profile: "/team/staff/ST-02", ip: "102.88.12.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Notice", from: "None", to: "Sent", tone: "ok" }] }),
  event("AUD-20261127-0142", "27 Nov", "14:30", "Ada Okafor", "AO", "Employee · Acme Foods Ltd", "employee", "Changed PIN", "Sign-in & access", "ACM-0018", "Acme Foods Ltd", "Sensitive", "Recorded", "Acme Foods Ltd", { profile: "/organisations/WG-ORG-001", ip: "Not recorded", device: "Wageet app on Android", location: "Lagos, Nigeria", changes: [{ label: "PIN", from: "Previous", to: "Changed", tone: "warning" }] }),
  event("AUD-20261127-0110", "27 Nov", "09:05", "Mariam Bello", "MB", "Employer admin · Payroll manager", "employer", "Exported payroll snapshot", "Data exports", "ACM-OCT-2026", "Acme Foods Ltd", "Sensitive", "Recorded", "Acme Foods Ltd", { profile: "/organisations/WG-ORG-001", ip: "197.210.54.•••", device: "Chrome on Windows", location: "Lagos, Nigeria", changes: [{ label: "Export", from: "None", to: "Downloaded", tone: "neutral" }] }),
  event("AUD-20261126-0088", "26 Nov", "10:20", "Ngozi Eze", "NE", "Employer admin · People operations", "employer", "Rotated API key", "Settings", "Key rotation", "Acme Foods Ltd", "Critical", "Recorded", "Acme Foods Ltd", { profile: "/organisations/WG-ORG-001", ip: "197.210.22.•••", device: "Chrome on Windows", location: "Lagos, Nigeria", changes: [{ label: "API key", from: "Previous key", to: "Rotated", tone: "warning" }] }),
];

const memory: { events: Event[]; listeners: Set<() => void> } = {
  events: EVENTS.map((item) => ({ ...item, changes: item.changes.map((change) => ({ ...change })) })),
  listeners: new Set(),
};

function event(id: string, day: string, time: string, actor: string, initials: string, actorRole: string, kind: Kind, action: string, category: string, resource: string, resourceNote: string, sensitivity: Sensitivity, outcome: Outcome, organisation: string, extra: Partial<Event> & { changes: Change[] }): Event {
  return { id, day, time, recorded: `${day} 2026, ${time} WAT`, actor, initials, actorRole, kind, action, category, resource, resourceNote, sensitivity, outcome, organisation, ip: extra.ip ?? "Not recorded", device: extra.device ?? "Not recorded", location: extra.location ?? "Not recorded", changes: extra.changes, href: extra.href, profile: extra.profile, reason: extra.reason };
}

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
  return memory.events;
}

function inRange(item: Event, range: string) {
  if (range.startsWith("Today")) return item.day === "30 Nov";
  if (range.startsWith("1–23")) return false;
  return true;
}

export function AuditPage() {
  const events = useMemory();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [action, setAction] = useState("All actions");
  const [organisation, setOrganisation] = useState("All organisations");
  const [outcome, setOutcome] = useState("All outcomes");
  const [range, setRange] = useState<string>(RANGES[0]);
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("q");
    if (value) setQuery(value);
  }, []);
  const counts = {
    all: events.length,
    staff: events.filter((item) => item.kind === "staff").length,
    employer: events.filter((item) => item.kind === "employer").length,
    employee: events.filter((item) => item.kind === "employee").length,
    sensitive: events.filter((item) => item.sensitivity !== "Routine").length,
  };
  const filtered = events.filter((item) => {
    if (tab === "staff" && item.kind !== "staff") return false;
    if (tab === "employer" && item.kind !== "employer") return false;
    if (tab === "employee" && item.kind !== "employee") return false;
    if (tab === "sensitive" && item.sensitivity === "Routine") return false;
    if (action !== "All actions" && item.category !== action) return false;
    if (organisation !== "All organisations" && item.organisation !== organisation) return false;
    if (outcome !== "All outcomes" && item.outcome !== outcome) return false;
    if (!inRange(item, range)) return false;
    const haystack = `${item.actor} ${item.action} ${item.resource} ${item.resourceNote}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });
  const paged = paginate(filtered, page, 8);
  const actions = ["All actions", ...Array.from(new Set(events.map((item) => item.category)))];
  const organisations = ["All organisations", ...Array.from(new Set(events.map((item) => item.organisation)))];
  const empty = emptyCopy(filtered.length, query, action, tab, range);

  function exportRows() {
    return [["Recorded at (WAT)", "Performed by", "Role", "Action", "Category", "Resource", "Sensitivity", "Outcome"], ...filtered.map((item) => [`${item.day} ${item.time}`, item.actor, item.actorRole, item.action, item.category, item.resource, item.sensitivity, item.outcome])];
  }

  function recordExport() {
    const entry = event("AUD-20261128-1042", "28 Nov", "10:42", "Shai Hulud", "SH", "Staff · Super admin", "staff", "Exported audit log", "Data exports", "Audit log", "This preview", "Sensitive", "Recorded", "Wageet internal", { profile: "/team/staff/ST-01", reason: "Export downloaded on this device.", ip: "102.89.34.•••", device: "Chrome on macOS", location: "Lagos, Nigeria", changes: [{ label: "Export", from: "None", to: "Downloaded", tone: "neutral" }] });
    if (!memory.events.some((item) => item.id === entry.id)) {
      memory.events = [entry, ...memory.events];
      publish();
    }
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Audit log</h1>
          <p className="mt-1 max-w-[760px] text-[15px] leading-[19px] text-secondary">Who did what on the platform, and when. Records are read-only and can’t be edited or deleted.</p>
        </div>
        <ExportMenu open={exportOpen} setOpen={setExportOpen} onPdf={() => { setExportOpen(false); recordExport(); toast({ title: "Export is being prepared in this preview.", body: "Use your browser to print or share this list. The export was recorded here only." }); window.print(); }} onCsv={() => { setExportOpen(false); downloadCsv("wageet-audit.csv", exportRows()); recordExport(); toast({ title: "Export is being prepared in this preview.", body: "The spreadsheet was downloaded on this device. The export was recorded here only." }); }} />
      </div>
      <div className="flex flex-wrap gap-2">
        {([["all", "All activity", counts.all], ["staff", "Staff", counts.staff], ["employer", "Employers", counts.employer], ["employee", "Employees", counts.employee], ["sensitive", "Sensitive", counts.sensitive]] as [Tab, string, number][]).map(([id, label, count]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[13px] ${tab === id ? "bg-selected font-medium text-ink" : "text-secondary"}`}>
            {label} <span className="text-muted">{count}</span>
          </button>
        ))}
      </div>
      <section className="rounded-2xl border border-outline">
        <div className="flex flex-wrap items-center gap-2 p-3">
          <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-border px-3">
            <Image src="/icons/imgInternalIconSearch.svg" alt="" width={16} height={16} unoptimized />
            <input value={query} onChange={(input) => { setQuery(input.target.value); setPage(1); }} placeholder="Search person or record" className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted" />
          </label>
          <FilterMenu label={action} options={actions} onChange={(value) => { setAction(value); setPage(1); }} />
          <FilterMenu label={organisation} options={organisations} onChange={(value) => { setOrganisation(value); setPage(1); }} />
          <FilterMenu label={outcome} options={["All outcomes", "Recorded", "Denied", "Failed"]} onChange={(value) => { setOutcome(value); setPage(1); }} />
          <FilterMenu label={range} options={[...RANGES]} onChange={(value) => { setRange(value); setPage(1); }} />
        </div>
        {filtered.length === 0 ? <div className="px-3 pb-6"><EmptyState title={empty.title} body={empty.body} /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-[13px]">
              <thead className="bg-subtle text-[12px] text-secondary">
                <tr>
                  {["Recorded at (WAT)", "Performed by", "Action", "Resource", "Sensitivity", "Outcome", ""].map((label) => <th key={label || "open"} className="px-3 py-3 font-medium">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {paged.slice.map((item) => (
                  <tr key={item.id} className="border-t border-divider">
                    <td className="px-4 py-3 whitespace-nowrap"><span className="block font-medium">{item.day}</span><span className="text-[12px] text-muted">{item.time}</span></td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-medium ${avatarTone(item.kind)}`}>{item.initials}</span>
                        <span><span className="block font-medium">{item.actor}</span><span className="block text-[12px] text-muted">{item.actorRole}</span></span>
                      </div>
                    </td>
                    <td className="px-3 py-3"><span className="block font-medium">{item.action}</span><span className="block text-[12px] text-muted">{item.category}</span></td>
                    <td className="px-3 py-3">
                      {item.href ? <Link href={item.href} className="font-medium text-active">{item.resource} →</Link> : <span className="font-medium">{item.resource}</span>}
                      <span className="block text-[12px] text-muted">{item.resourceNote}</span>
                    </td>
                    <td className="px-3 py-3"><Badge tone={item.sensitivity === "Routine" ? "neutral" : item.sensitivity === "Critical" ? "danger" : "warning"}>{item.sensitivity}</Badge></td>
                    <td className="px-3 py-3"><Badge tone={item.outcome === "Recorded" ? "ok" : "danger"}>{item.outcome}</Badge></td>
                    <td className="px-3 py-3">
                      <Link href={`/audit/${item.id}`} aria-label={`Open ${item.action}`} className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-subtle">
                        <Image src="/icons/imgOverviewChevronRight.svg" alt="" width={16} height={16} unoptimized />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider px-4 py-3 text-[12px] text-muted">
          <p>Showing {filtered.length === 0 ? "0" : `${(paged.page - 1) * 8 + 1}–${Math.min(paged.page * 8, filtered.length)}`} of {filtered.length} events · {range}</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={paged.page <= 1} onClick={() => setPage(paged.page - 1)} className="inline-flex h-9 items-center rounded-full border border-border px-3 disabled:opacity-40">Previous</button>
            <span>Page {paged.page}</span>
            <button type="button" disabled={paged.page >= paged.pages} onClick={() => setPage(paged.page + 1)} className="inline-flex h-9 items-center rounded-full border border-border px-3 disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}

function emptyCopy(count: number, query: string, action: string, tab: Tab, range: string) {
  if (count > 0) return { title: "", body: "" };
  if (range.startsWith("1–23")) return { title: "No activity in this range", body: "Nothing was recorded between 1 and 23 Nov." };
  if (tab === "sensitive" && !query && action === "All actions") return { title: "No sensitive events in this range", body: "Sensitive and critical actions show up here." };
  return { title: "No matching events", body: "Try a different person, record, or filter." };
}

function avatarTone(kind: Kind) {
  if (kind === "staff") return "bg-selected text-active";
  if (kind === "employer") return "bg-info-bg text-info";
  return "bg-subtle text-secondary";
}

export function AuditDetail() {
  const params = useParams<{ id: string }>();
  const events = useMemory();
  const item = events.find((event) => event.id === params.id);
  if (!item) return <EmptyState title="Event not found" body="This audit event is not in the preview." />;
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-start gap-3">
        <span className={`inline-flex size-12 items-center justify-center rounded-2xl ${item.sensitivity === "Routine" ? "bg-subtle" : item.sensitivity === "Critical" ? "bg-error-bg" : "bg-warning-bg"}`}>
          <Image src="/icons/imgIconsPackPolicies.svg" alt="" width={22} height={22} unoptimized />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{item.action}</h1>
            <Badge tone={item.sensitivity === "Routine" ? "neutral" : item.sensitivity === "Critical" ? "danger" : "warning"}>{item.sensitivity}</Badge>
            <Badge tone={item.outcome === "Recorded" ? "ok" : "danger"}>{item.outcome}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-secondary">A read-only record. {item.id}. It can’t be edited or deleted.</p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-outline p-4">
          <h2 className="text-[20px] font-semibold">Event details</h2>
          <div className="mt-3 flex flex-col text-[13px]">
            <Detail label="Action" value={item.action} />
            <Detail label="Category" value={item.category} />
            <Detail label="Performed by" value={`${item.actor} · ${item.actorRole}`} />
            <Detail label="Resource" value={item.href ? <Link href={item.href} className="font-medium text-active">{item.resource} →</Link> : item.resource} />
            <Detail label="Organisation" value={item.organisation} />
            <Detail label="Recorded at" value={item.recorded} />
            {item.reason ? <Detail label="Reason" value={item.reason} /> : null}
          </div>
        </section>
        <section className="rounded-2xl border border-outline p-4">
          <h2 className="text-[20px] font-semibold">Record status</h2>
          <div className="mt-3 flex flex-col text-[13px]">
            <Detail label="Status" value={<Badge tone={item.outcome === "Recorded" ? "ok" : "danger"}>{item.outcome}</Badge>} />
            <Detail label="Event ID" value={item.id} />
            <Detail label="Time zone" value="Africa/Lagos" />
            <Detail label="Storage" value="Read-only" />
          </div>
        </section>
        <section className="rounded-2xl border border-outline p-4">
          <h2 className="text-[20px] font-semibold">What changed</h2>
          <div className="mt-2">
            {item.changes.map((change) => (
              <div key={change.label} className="flex flex-wrap items-center justify-between gap-2 border-t border-divider py-3 text-[13px]">
                <span className="text-secondary">{change.label}</span>
                <span className="flex items-center gap-2">
                  <span className="inline-flex h-7 items-center rounded-full bg-subtle px-2 text-[12px]">{change.from}</span>
                  <span className="text-muted">→</span>
                  <span className={`inline-flex h-7 items-center rounded-full px-2 text-[12px] font-medium ${changeTone(change.tone)}`}>{change.to}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-outline p-4">
            <h2 className="text-[20px] font-semibold">Performed by</h2>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`inline-flex size-9 items-center justify-center rounded-full text-[12px] font-medium ${avatarTone(item.kind)}`}>{item.initials}</span>
                <span><span className="block text-[13px] font-medium">{item.actor}</span><span className="block text-[12px] text-muted">{item.actorRole}</span></span>
              </div>
              {item.profile ? <Link href={item.profile} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">View profile</Link> : null}
            </div>
          </section>
          <section className="rounded-2xl border border-outline p-4">
            <h2 className="text-[20px] font-semibold">Where from</h2>
            <div className="mt-3 flex flex-col text-[13px]">
              <Detail label="IP address" value={item.ip} />
              <Detail label="Device" value={item.device} />
              <Detail label="Location" value={item.location} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return <div className="flex items-center justify-between gap-3 border-t border-divider py-3"><span className="text-secondary">{label}</span><span className="text-right font-medium">{value}</span></div>;
}

function changeTone(tone: Change["tone"]) {
  if (tone === "ok") return "bg-success-bg text-success";
  if (tone === "warning") return "bg-warning-bg text-warning";
  if (tone === "danger") return "bg-error-bg text-error";
  return "bg-subtle text-ink";
}

function FilterMenu({ label, options, onChange }: { label: string; options: string[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const close = (input: MouseEvent) => { if (!ref.current?.contains(input.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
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
    const close = (input: MouseEvent) => { if (!ref.current?.contains(input.target as Node)) setOpen(false); };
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

"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { AttentionTone } from "@/lib/types";
import { Badge, Button, EmptyState, Field, inputClass, useToast } from "@/components/ui";

type AnnouncementStatus = "Scheduled" | "Sent" | "Draft" | "Cancelled";
type TemplateStatus = "Live" | "Needs review" | "Draft";
type AnnouncementTab = "scheduled" | "sent" | "drafts";
type TemplateTab = "all" | "review";

type Announcement = {
  id: string;
  title: string;
  author: string;
  audience: string;
  recipients: string;
  recipientNote: string;
  channels: string;
  sends: string;
  status: AnnouncementStatus;
  message: string;
  edited?: string;
  opened?: string;
  openedCount?: string;
  delivered?: string;
  notDelivered?: string;
  timeline: { title: string; at: string; detail: string }[];
};

type Template = {
  id: string;
  name: string;
  summary: string;
  category: string;
  audience: string;
  channels: string;
  status: TemplateStatus;
  edited: string;
  review?: string;
  reviewBody?: string;
  title: string;
  message: string;
  sender: string;
  trigger: string;
  setting: string;
  sent: string;
  variables: { name: string; required: boolean }[];
  preview: string;
  sample: string;
  history: { version: string; at: string; detail: string }[];
};

const AUDIENCES = ["All employers and employees", "All employers", "All employees", "Selected organisations"];
const RECIPIENTS: Record<string, { count: string; note: string }> = {
  "All employers and employees": { count: "12,892", note: "412 employer admins and 12,480 employees" },
  "All employers": { count: "412", note: "412 employer admins" },
  "All employees": { count: "12,480", note: "12,480 employees" },
  "Selected organisations": { count: "38", note: "Selected organisation admins" },
};

const memory: { announcements: Announcement[]; templates: Template[]; listeners: Set<() => void> } = {
  announcements: [
    item("AN-01", "Scheduled maintenance on 5 Dec", "All employers and employees", "12,892 recipients", "412 employer admins and 12,480 employees", "In-app · Email", "4 Dec 2026, 09:00", "Scheduled", "Wageet will be unavailable on Saturday 5 December from 01:00 to 03:00 WAT while we upgrade our systems. Withdrawals made before 01:00 are not affected, and anything you request during the window will be processed afterwards.", [{ title: "Scheduled", at: "30 Nov 2026, 17:58 WAT", detail: "Shai Hulud · Super admin · For 4 Dec, 09:00." }, { title: "Created", at: "30 Nov 2026, 17:50 WAT", detail: "Shai Hulud · Super admin" }]),
    item("AN-02", "New payroll cut-off times", "All employers", "412 admins", "412 employer admins", "In-app · Email", "7 Dec 2026, 10:00", "Scheduled", "Payroll files now need to arrive by 16:00 WAT on the working day before payday.", [{ title: "Scheduled", at: "30 Nov 2026, 16:10 WAT", detail: "Shai Hulud · Super admin · For 7 Dec, 10:00." }, { title: "Created", at: "30 Nov 2026, 16:02 WAT", detail: "Shai Hulud · Super admin" }]),
    item("AN-03", "Holiday payout schedule", "All employees", "12,480 employees", "12,480 employees", "In-app", "18 Dec 2026, 09:00", "Scheduled", "Withdrawals requested on the public holidays are paid on the next working day.", [{ title: "Scheduled", at: "29 Nov 2026, 11:20 WAT", detail: "Shai Hulud · Super admin · For 18 Dec, 09:00." }, { title: "Created", at: "29 Nov 2026, 11:12 WAT", detail: "Shai Hulud · Super admin" }]),
    item("AN-04", "Year-end payroll checklist", "All employers", "412 admins", "412 employer admins", "In-app · Email", "30 Nov 2026, 17:40", "Draft", "A checklist for closing the December payroll cycle.", [{ title: "Edited", at: "30 Nov 2026, 17:40 WAT", detail: "Shai Hulud · Super admin" }]),
    item("AN-05", "New bank partner", "All employees", "12,480 employees", "12,480 employees", "In-app", "27 Nov 2026, 11:05", "Draft", "Wageet is adding another bank for employer-provided accounts.", [{ title: "Edited", at: "27 Nov 2026, 11:05 WAT", detail: "Shai Hulud · Super admin" }]),
    { ...sent("AN-06", "Introducing biometric login", "All employees", "12,480 employees", "12,480 employees", "In-app", "12 Nov 2026, 14:00", "You can now use your fingerprint or face to unlock Wageet after an inactivity timeout. Turn it on in Settings under Password & Security.", "62%", "7,738 opened", "12,461", "19"), timeline: [{ title: "Sent", at: "12 Nov 2026, 14:00 WAT", detail: "Delivered to 12,461 of 12,480 employees." }, { title: "Scheduled", at: "11 Nov 2026, 16:24 WAT", detail: "Shai Hulud · Super admin · For 12 Nov, 14:00." }, { title: "Created", at: "11 Nov 2026, 16:20 WAT", detail: "Shai Hulud · Super admin" }] },
    sent("AN-07", "Updated payroll file format", "All employers", "412 admins", "412 employer admins", "In-app · Email", "3 Nov 2026, 10:00", "The payroll file now uses the December column order.", "88%", "363 opened", "410", "2"),
    sent("AN-08", "Quarterly limits review", "Selected organisations (12)", "38 admins", "12 organisations", "Email", "28 Oct 2026, 11:30", "Your organisation’s withdrawal limits are due for the quarterly review.", "95%", "36 opened", "38", "0"),
    sent("AN-09", "Never share your PIN", "All employees", "12,480 employees", "12,480 employees", "In-app", "15 Oct 2026, 09:00", "Wageet will never ask for your PIN. Do not share it with anyone.", "71%", "8,861 opened", "12,470", "10"),
    sent("AN-10", "Welcome to Wageet for employers", "All employers", "398 admins", "398 employer admins", "In-app · Email", "1 Oct 2026, 09:00", "Your employer portal is ready. Funding, employees and payroll connections are in the menu.", "91%", "362 opened", "398", "0"),
    sent("AN-11", "Bank transfer reminder", "Selected organisations (4)", "9 admins", "4 organisations", "Email", "22 Sep 2026, 16:10", "Use the account on your funding page so the transfer can be matched.", "100%", "9 opened", "9", "0"),
  ],
  templates: [
    template("TPL-01", "Withdrawal successful", "When a withdrawal reaches the employee’s bank", "Withdrawal updates", "Employee", "Push · In-app", "Live", "12 Oct 2026", { title: "Withdrawal successful", message: "₦{{amount}} was sent to your employer-provided bank account.", sender: "Wageet · {{employer_name}}", trigger: "A withdrawal reaches the employee’s bank", setting: "Push follows “Withdrawal updates”. In-app always shows.", sent: "4,212", preview: "₦12,000 was sent to your employer-provided bank account.", sample: "Sample values: ₦12,000 · Acme Foods · WGT-009417", variables: [{ name: "amount", required: true }, { name: "employer_name", required: false }, { name: "reference", required: false }], history: [{ version: "Version 4", at: "12 Oct 2026, 09:40 WAT", detail: "Shai Hulud · Super admin · Clarified the bank wording." }, { version: "Version 3", at: "8 Sep 2026, 15:02 WAT", detail: "Shai Hulud · Super admin · Added the employer name." }, { version: "Version 1", at: "14 Jan 2026, 10:00 WAT", detail: "Shai Hulud · Super admin · Launch wording." }] }),
    template("TPL-02", "Withdrawal failed", "When a withdrawal can’t be completed", "Withdrawal updates", "Employee", "Push · In-app · Email", "Needs review", "3 Nov 2026", { review: "The email has no support link", reviewBody: "Employees who read this by email can’t see how to contact support. Add {{support_link}} to the email body.", message: "Your ₦{{amount}} withdrawal could not be completed. Nothing was taken from your earnings.", sender: "Wageet · {{employer_name}}", trigger: "A withdrawal can’t be completed", setting: "Push follows “Withdrawal updates”. In-app and email always show.", sent: "338", preview: "Your ₦8,000 withdrawal could not be completed. Nothing was taken from your earnings.", sample: "Sample values: ₦8,000 · Acme Foods · WGT-009417", variables: [{ name: "amount", required: true }, { name: "employer_name", required: false }, { name: "support_link", required: false }], history: [{ version: "Version 2", at: "3 Nov 2026, 11:15 WAT", detail: "Shai Hulud · Super admin · Added the email channel." }, { version: "Version 1", at: "14 Jan 2026, 10:00 WAT", detail: "Shai Hulud · Super admin · Launch wording." }] }),
    template("TPL-03", "Withdrawal reversed", "When a bank returns a payout", "Withdrawal updates", "Employee", "Push · In-app", "Live", "12 Oct 2026", { message: "{{amount}} was returned by the bank.", trigger: "A bank returns a payout", variables: [{ name: "amount", required: true }] }),
    template("TPL-04", "Work records updated", "When an employer submits new records", "Earnings & work records", "Employee", "Push · In-app", "Live", "8 Oct 2026", { message: "{{organisation}} updated your earnings.", trigger: "An employer submits new records", variables: [{ name: "organisation", required: true }] }),
    template("TPL-05", "Workplace access changed", "When employment status or access changes", "Workplace updates", "Employee", "In-app", "Live", "8 Oct 2026", { message: "Your access at {{organisation}} is now {{status}}.", trigger: "Employment status or access changes", variables: [{ name: "organisation", required: true }, { name: "status", required: true }] }),
    template("TPL-06", "Sign-in email changed", "When an administrator changes their sign-in email", "Security", "Employer admin", "Email", "Live", "21 Sep 2026", { message: "The sign-in email for {{organisation}} was changed.", trigger: "An administrator changes a sign-in email", variables: [{ name: "organisation", required: true }] }),
    template("TPL-07", "Support reply received", "When Wageet replies to a request", "Support", "Employer admin", "Email · In-app", "Live", "30 Sep 2026", { message: "Wageet replied to {{request}}.", trigger: "Wageet replies to a request", variables: [{ name: "request", required: true }] }),
    template("TPL-08", "Funding transfer notice", "Sent from Notify employer on a transfer", "Employer notices", "Employer admin", "Email · In-app", "Live", "14 Oct 2026", { message: "A note was recorded about a transfer for {{organisation}}.", trigger: "Notify employer is used on a transfer", variables: [{ name: "organisation", required: true }] }),
    template("TPL-09", "Earnings delay notice", "Sent from Notify employer on a batch", "Employer notices", "Employer admin", "Email · In-app", "Live", "14 Oct 2026", { message: "A note was recorded about earnings for {{organisation}}.", trigger: "Notify employer is used on a batch", variables: [{ name: "organisation", required: true }] }),
    template("TPL-10", "Policy review notice", "Sent from Notify employer on a policy", "Employer notices", "Employer admin", "Email · In-app", "Live", "1 Dec 2026", { message: "A note was recorded about withdrawal rules for {{organisation}}.", trigger: "Notify employer is used on a policy", variables: [{ name: "organisation", required: true }] }),
    template("TPL-11", "Integration notice", "Sent when a token or webhook needs attention", "Employer notices", "Employer admin", "Email · In-app", "Needs review", "1 Dec 2026", { review: "Uses a variable that no longer exists", message: "Your connection {{connection_name}} needs attention.", trigger: "A token or webhook needs attention", variables: [{ name: "organisation", required: true }] }),
    template("TPL-12", "Password reset link", "When an administrator asks for a reset", "Security", "Employer admin and staff", "Email", "Live", "21 Sep 2026", { message: "A password reset was requested for {{organisation}}.", trigger: "An administrator asks for a reset", variables: [{ name: "organisation", required: true }] }),
    template("TPL-13", "Staff invitation", "When a super admin invites a staff member", "Security", "Staff", "Email", "Live", "30 Nov 2026", { message: "{{name}} was invited to Wageet internal admin.", trigger: "A super admin invites a staff member", variables: [{ name: "name", required: true }] }),
    template("TPL-14", "Biometric login enabled", "When an employee turns on biometric sign-in", "Security", "Employee", "Push · In-app", "Draft", "10 Nov 2026", { message: "Biometric sign-in is now on for this device.", trigger: "An employee turns on biometric sign-in", variables: [] }),
  ],
  listeners: new Set(),
};

function item(id: string, title: string, audience: string, recipients: string, recipientNote: string, channels: string, sends: string, status: AnnouncementStatus, message: string, timeline: Announcement["timeline"]): Announcement {
  return { id, title, author: "Shai Hulud", audience, recipients, recipientNote, channels, sends, status, message, timeline };
}

function sent(id: string, title: string, audience: string, recipients: string, recipientNote: string, channels: string, sends: string, message: string, opened: string, openedCount: string, delivered: string, notDelivered: string): Announcement {
  return { ...item(id, title, audience, recipients, recipientNote, channels, sends, "Sent", message, [{ title: "Sent", at: `${sends} WAT`, detail: `Delivered to ${delivered}.` }, { title: "Created", at: sends, detail: "Shai Hulud · Super admin" }]), opened, openedCount, delivered, notDelivered };
}

function template(id: string, name: string, summary: string, category: string, audience: string, channels: string, status: TemplateStatus, edited: string, extra: Partial<Template> & { message: string; trigger: string; variables: Template["variables"] }): Template {
  return { id, name, summary, category, audience, channels, status, edited, title: extra.title ?? name, sender: extra.sender ?? "Wageet", setting: extra.setting ?? "In-app always shows.", sent: extra.sent ?? "—", preview: extra.preview ?? extra.message, sample: extra.sample ?? "Sample values are filled in this preview.", history: extra.history ?? [{ version: "Current", at: edited, detail: "Shai Hulud · Super admin" }], ...extra };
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
  return memory;
}

function announcementTone(status: AnnouncementStatus): AttentionTone | "info" {
  if (status === "Scheduled") return "info";
  if (status === "Sent") return "ok";
  return "neutral";
}

function templateTone(status: TemplateStatus): AttentionTone {
  if (status === "Live") return "ok";
  if (status === "Needs review") return "warning";
  return "neutral";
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
    <div ref={ref} className="relative w-full sm:w-[210px]">
      <button type="button" onClick={() => setOpen((current) => !current)} className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 text-[13px]">
        <span className="truncate">{value}</span>
        <Mark src="/icons/imgIconsPackDown.svg" />
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 max-h-72 w-full min-w-[210px] overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-lg">
          {options.map((option) => (
            <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }} className={`flex min-h-9 w-full items-center rounded-lg px-2 py-1 text-left text-[13px] ${option === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>{option}</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count: number }[]; value: T; onChange: (id: T) => void }) {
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

function PreviewCard({ title, message }: { title: string; message: string }) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-subtle p-3 text-[13px]">
        <p className="text-[12px] text-secondary">Employee app · Notifications</p>
        <p className="mt-2 font-medium">{title || "Announcement title"}</p>
        <p>{message || "Your message appears here."}</p>
        <p className="text-[12px] text-secondary">Wageet · Announcement</p>
      </div>
      <div className="rounded-xl bg-subtle p-3 text-[13px]">
        <p className="text-[12px] text-secondary">Employer portal · Email</p>
        <p className="mt-2 text-[12px] text-secondary">From Wageet · Announcement</p>
        <p className="font-medium">{title || "Announcement title"}</p>
        <p>{message || "Your message appears here."}</p>
      </div>
    </div>
  );
}

export function AnnouncementsPage() {
  const data = useMemory();
  const store = useAdmin();
  const admin = store.session ? can(store.session.role, "announcement.send") : false;
  const [tab, setTab] = useState<AnnouncementTab>("scheduled");
  const [audience, setAudience] = useState("All audiences");
  const [channel, setChannel] = useState("All channels");
  const [query, setQuery] = useState("");
  const visible = data.announcements.filter((item) => item.status !== "Cancelled");
  const inTab = visible.filter((item) => (tab === "scheduled" && item.status === "Scheduled") || (tab === "sent" && item.status === "Sent") || (tab === "drafts" && item.status === "Draft"));
  const rows = inTab.filter((item) => (audience === "All audiences" || item.audience === audience) && (channel === "All channels" || item.channels.includes(channel)) && item.title.toLowerCase().includes(query.trim().toLowerCase()));
  const filtered = Boolean(query.trim()) || audience !== "All audiences" || channel !== "All channels";
  const empty = filtered
    ? { title: "No matching announcements", body: "Try a different title or clear the filters." }
    : tab === "drafts"
      ? { title: "No drafts", body: "Announcements you start and save will appear here." }
      : tab === "sent"
        ? { title: "Nothing has been sent", body: "Announcements that have gone out will appear here." }
        : { title: "Nothing is scheduled", body: "Announcements waiting to go out will appear here." };
  const noun = tab === "scheduled" ? "scheduled announcements" : tab === "sent" ? "sent announcements" : "drafts";
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Announcements</h1>
          <p className="mt-1 max-w-[760px] text-[15px] leading-[19px] text-secondary">Messages Wageet sends to employers and employees, and when they go out.</p>
        </div>
        {admin ? <Link href="/communications/announcements/new" className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-[13px] font-medium text-white">New announcement</Link> : null}
      </div>
      <Tabs tabs={[{ id: "scheduled", label: "Scheduled", count: visible.filter((item) => item.status === "Scheduled").length }, { id: "sent", label: "Sent", count: visible.filter((item) => item.status === "Sent").length }, { id: "drafts", label: "Drafts", count: visible.filter((item) => item.status === "Draft").length }]} value={tab} onChange={setTab} />
      <section className="min-w-0 overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-border px-3 lg:w-[300px]">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search announcements" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <div className="hidden flex-1 lg:block" />
          <FilterMenu value={audience} options={["All audiences", ...Array.from(new Set(visible.map((item) => item.audience)))]} onChange={setAudience} />
          <FilterMenu value={channel} options={["All channels", "In-app", "Email"]} onChange={setChannel} />
        </div>
        {rows.length === 0 ? <EmptyState title={empty.title} body={empty.body} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="bg-subtle text-[12px] text-secondary">
                <tr>{[ "Announcement", "Audience", "Channels", tab === "sent" ? "Sent (WAT)" : tab === "drafts" ? "Last edited (WAT)" : "Sends (WAT)", tab === "sent" ? "Opened" : tab === "drafts" ? "" : "Status", "" ].map((heading) => <th key={heading || "end"} className="px-4 py-3 font-medium">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-divider">
                    <td className="px-4 py-3"><span className="block font-medium">{row.title}</span><span className="block text-[12px] text-secondary">By {row.author}</span></td>
                    <td className="px-4 py-3"><span className="block font-medium">{row.audience}</span><span className="block text-[12px] text-secondary">{row.recipients}</span></td>
                    <td className="px-4 py-3">{row.channels}</td>
                    <td className="px-4 py-3">{tab === "drafts" ? row.edited ?? row.sends : row.sends}</td>
                    <td className="px-4 py-3">{tab === "sent" ? <span><span className="block font-medium">{row.opened}</span><span className="block text-[12px] text-secondary">{row.openedCount}</span></span> : tab === "drafts" ? null : <Badge tone={announcementTone(row.status)}>{row.status}</Badge>}</td>
                    <td className="px-4 py-3 text-right"><Link href={`/communications/announcements/${row.id}`} aria-label="Open announcement" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-subtle"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > 0 ? <p className="border-t border-divider px-4 py-3 text-[13px] text-secondary">Showing 1–{rows.length} of {rows.length} {noun}</p> : null}
      </section>
    </div>
  );
}

function grouped(value?: string) {
  const amount = Number((value ?? "").replace(/[^\d]/g, ""));
  return amount ? amount.toLocaleString("en-US") : "—";
}

function reached(part?: string, whole?: string) {
  const delivered = Number((part ?? "").replace(/[^\d]/g, ""));
  const recipients = Number((whole ?? "").replace(/[^\d]/g, ""));
  if (!delivered || !recipients) return "";
  return `${((delivered / recipients) * 100).toFixed(1).replace(/\.0$/, "")}% reached the notification list`;
}

function Choice({ on, radio, title, body, onClick }: { on: boolean; radio?: boolean; title: string; body: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left ${on ? "border-active bg-selected" : "border-border bg-white"}`}>
      <span className={`mt-0.5 inline-flex size-4 shrink-0 items-center justify-center border ${radio ? "rounded-full" : "rounded-[4px]"} ${on ? "border-active bg-active" : "border-border bg-white"}`}>{on && !radio ? <span className="text-[10px] leading-none text-white">✓</span> : null}{on && radio ? <span className="size-1.5 rounded-full bg-white" /> : null}</span>
      <span><span className="block text-[13px] font-medium">{title}</span><span className="block text-[12px] text-secondary">{body}</span></span>
    </button>
  );
}

export function AnnouncementDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const data = useMemory();
  const store = useAdmin();
  const toast = useToast();
  const admin = store.session ? can(store.session.role, "announcement.send") : false;
  const row = data.announcements.find((item) => item.id === params.id);
  const [cancel, setCancel] = useState(false);
  const [reason, setReason] = useState("");
  if (!row) return <EmptyState title="Announcement not in this preview" body="This announcement is not in the designed list." />;
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{row.title}</h1>
            <Badge tone={announcementTone(row.status)}>{row.status}</Badge>
          </div>
          <p className="mt-1 text-[13px] text-secondary">{row.status === "Sent" ? `Sent ${row.sends} WAT by ${row.author} · ${row.audience} · ${row.channels}` : row.status === "Draft" ? `Draft by ${row.author}` : `Scheduled by ${row.author} · ${row.audience} · ${row.channels}`}</p>
        </div>
        {admin && row.status !== "Sent" && row.status !== "Cancelled" ? (
          <div className="flex gap-2">
            <Link href={`/communications/announcements/new?edit=${row.id}`} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Edit</Link>
            {row.status === "Scheduled" ? <Button kind="secondary" onClick={() => { setReason(""); setCancel(true); }}>Cancel sending</Button> : null}
          </div>
        ) : null}
        {admin && row.status === "Sent" ? <Button kind="secondary" onClick={() => { const id = `AN-${Date.now()}`; const copy: Announcement = { ...row, id, title: `Copy of ${row.title}`, status: "Draft", sends: "28 Nov 2026, 10:42", edited: "28 Nov 2026, 10:42", opened: undefined, openedCount: undefined, delivered: undefined, notDelivered: undefined, timeline: [{ title: "Duplicated", at: "28 Nov 2026, 10:42 WAT", detail: "Copied in this preview. Nothing was sent." }] }; memory.announcements = [copy, ...memory.announcements]; publish(); toast({ title: "Draft saved", body: "A copy was saved in this preview. Nothing was sent." }); router.push(`/communications/announcements/${id}`); }}>Duplicate announcement</Button> : null}
      </div>
      {row.status === "Scheduled" ? (
        <div className="rounded-[18px] border border-info/20 bg-info-bg px-4 py-3">
          <p className="text-[14px] font-semibold">Goes out on {row.sends} WAT</p>
          <p className="mt-1 text-[13px] text-secondary">To {grouped(row.recipients)} recipients: {row.recipientNote}. You can edit or cancel until it sends.</p>
        </div>
      ) : null}
      {row.status === "Sent" ? (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-[18px] bg-info-bg p-4"><p className="text-[12px] text-secondary">Recipients</p><p className="mt-1 text-[24px] font-semibold leading-8">{grouped(row.recipients)}</p><p className="text-[13px] text-secondary">{row.audience}</p></div>
          <div className="rounded-[18px] bg-success-bg p-4"><p className="text-[12px] text-secondary">Delivered</p><p className="mt-1 text-[24px] font-semibold leading-8">{grouped(row.delivered)}</p><p className="text-[13px] text-secondary">{reached(row.delivered, row.recipients)}</p></div>
          <div className="rounded-[18px] border border-border p-4"><p className="text-[12px] text-secondary">Opened</p><p className="mt-1 text-[24px] font-semibold leading-8">{grouped(row.openedCount)}</p><p className="text-[13px] text-secondary">{row.opened} of those delivered</p></div>
        </div>
      ) : null}
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">Message</CardTitle>
            <div className="px-4 py-4">
              <p className="font-semibold">{row.title}</p>
              <p className="mt-2 text-[13px] leading-5">{row.message}</p>
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">What recipients see</CardTitle>
            <div className="px-4 py-4"><PreviewCard title={row.title} message={row.message} /></div>
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">{row.status === "Sent" ? "Audience and delivery" : "Audience and channels"}</CardTitle>
            <div className="px-4 py-2 text-[13px]">
              <Fact label="Audience" value={row.audience} />
              <Fact label="Recipients" value={row.recipients} />
              <Fact label="Channels" value={row.channels} />
              {row.status === "Sent" ? <Fact label="Delivered" value={row.delivered ?? "—"} /> : null}
              {row.status === "Sent" ? <Fact label="Not delivered" value={<span className={row.notDelivered && row.notDelivered !== "0" ? "font-medium text-warning" : ""}>{row.notDelivered ?? "—"}</span>} /> : null}
              {row.status === "Sent" ? <Fact label="Opened" value={`${grouped(row.openedCount)} · ${row.opened ?? ""}`} /> : <Fact label={row.status === "Draft" ? "Last edited" : "Sends"} value={row.status === "Draft" ? row.edited ?? row.sends : `${row.sends} WAT`} />}
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon5.svg">Timeline</CardTitle>
            <ul className="px-4 py-2">
              {row.timeline.map((entry) => (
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
      {cancel ? (
        <Dialog title="Cancel sending" onClose={() => setCancel(false)}>
          <p className="text-[13px] font-medium">{row.title}</p>
          <p className="mt-2 text-[13px]">The announcement will not go out. It is marked cancelled in this preview and the copy is kept. Nobody is notified.</p>
          <Field label="Reason"><input value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass} placeholder="Maintenance moved to another day" /></Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setCancel(false)}>Keep scheduled</Button>
            <Button kind="danger" disabled={!reason.trim()} onClick={() => { memory.announcements = memory.announcements.map((item) => item.id === row.id ? { ...item, status: "Cancelled", timeline: [{ title: "Cancelled", at: "28 Nov 2026, 10:42 WAT", detail: `${reason.trim()} · Preview only. Nobody was notified.` }, ...item.timeline] } : item); publish(); setCancel(false); toast({ title: "Sending cancelled", body: "The announcement was not sent. This preview only marked it cancelled." }); }}>Cancel sending</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-divider py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between">
      <p className="text-secondary">{label}</p>
      <div className="sm:max-w-[60%] sm:text-right">{value}</div>
    </div>
  );
}

function ComposerBody() {
  const search = useSearchParams();
  const editId = search.get("edit");
  const data = useMemory();
  const existing = data.announcements.find((item) => item.id === editId);
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState(existing?.title ?? "");
  const [message, setMessage] = useState(existing?.message ?? "");
  const [audience, setAudience] = useState(existing?.audience ?? "");
  const [inApp, setInApp] = useState(existing ? existing.channels.includes("In-app") : true);
  const [email, setEmail] = useState(existing ? existing.channels.includes("Email") : false);
  const [when, setWhen] = useState<"now" | "later">(existing?.status === "Scheduled" ? "later" : "now");
  const [date, setDate] = useState(existing?.sends.split(",")[0] ?? "");
  const [time, setTime] = useState(existing?.sends.split(",")[1]?.trim() ?? "");
  const [review, setReview] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const channels = [inApp ? "In-app" : "", email ? "Email" : ""].filter(Boolean).join(" · ");
  const people = RECIPIENTS[audience];
  const sends = when === "now" ? "As soon as confirmed" : [date, time].filter(Boolean).join(", ");
  function validate() {
    const next = [title.trim() ? "" : "title", message.trim() ? "" : "message", audience ? "" : "audience", channels ? "" : "channels", when === "later" && (!date.trim() || !time.trim()) ? "time" : ""].filter(Boolean);
    setErrors(next);
    return next.length === 0;
  }
  function save(status: AnnouncementStatus) {
    if (status !== "Draft" && !validate()) return;
    if (status === "Draft" && !title.trim()) { setErrors(["title"]); return; }
    const next: Announcement = {
      id: existing?.id ?? `AN-${Date.now()}`,
      title: title.trim(),
      author: "Shai Hulud",
      audience: audience || "Not chosen yet",
      recipients: people ? `${people.count} recipients` : "—",
      recipientNote: people?.note ?? "",
      channels: channels || "None",
      sends: status === "Draft" ? "28 Nov 2026, 10:42" : sends,
      edited: "28 Nov 2026, 10:42",
      status,
      message: message.trim(),
      timeline: [{ title: status === "Draft" ? "Draft saved" : "Scheduled", at: "28 Nov 2026, 10:42 WAT", detail: "Saved in this preview. Nobody was messaged." }, ...(existing?.timeline ?? [])],
    };
    memory.announcements = existing ? memory.announcements.map((item) => item.id === existing.id ? next : item) : [next, ...memory.announcements];
    publish();
    toast({ title: status === "Draft" ? "Draft saved" : "Announcement scheduled", body: "Saved in this preview. Nobody was messaged and no email was sent." });
    router.push(status === "Draft" ? "/communications/announcements" : `/communications/announcements/${next.id}`);
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">{existing ? "Edit announcement" : "New announcement"}</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Write a message and choose who gets it. Nothing is sent until you review and confirm.</p>
        </div>
        <div className="flex gap-2">
          <Button kind="secondary" onClick={() => save("Draft")}>Save draft</Button>
          <Button kind="primary" onClick={() => { if (validate()) setReview(true); }}>Review and send</Button>
        </div>
      </div>
      {errors.length > 0 ? <p className="rounded-xl bg-error-bg px-4 py-3 text-[13px] text-error">Fix the {errors.length} {errors.length === 1 ? "field" : "fields"} below before continuing.</p> : null}
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">Message</CardTitle>
            <div className="space-y-3 px-4 py-4">
              <div className="flex items-center justify-between text-[12px] text-secondary"><span>Title</span><span>{title.length} / 80</span></div>
              <input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} placeholder="A short headline" className={inputClass} />
              {errors.includes("title") ? <p className="text-[12px] text-error">Add a title.</p> : null}
              <div className="flex items-center justify-between text-[12px] text-secondary"><span>Message</span><span>{message.length} / 600</span></div>
              <textarea value={message} maxLength={600} onChange={(event) => setMessage(event.target.value)} placeholder="What do you want recipients to know?" className={`${inputClass} min-h-28 py-2`} />
              {errors.includes("message") ? <p className="text-[12px] text-error">Add a message.</p> : null}
              <p className="text-[12px] text-secondary">Plain text only. Keep it short. Recipients see the first lines in their notification list.</p>
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">Audience</CardTitle>
            <div className="px-4 py-4">
              <Field label="Who receives it">
                <select value={audience} onChange={(event) => setAudience(event.target.value)} className={inputClass}>
                  <option value="">Choose an audience</option>
                  {AUDIENCES.map((option) => <option key={option}>{option}</option>)}
                </select>
              </Field>
              {errors.includes("audience") ? <p className="text-[12px] text-error">Choose who receives it.</p> : null}
              <p className="mt-2 text-[12px] text-secondary">Employers see it in the employer portal. Employees see it in the app.</p>
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Channels</CardTitle>
            <div className="space-y-2 px-4 py-4">
              <Choice on={inApp} title="In-app" body="Employees see it in Notifications. Employers see it in their notification list." onClick={() => setInApp((value) => !value)} />
              <Choice on={email} title="Email" body="Sent to each person’s sign-in email address." onClick={() => setEmail((value) => !value)} />
              {errors.includes("channels") ? <p className="text-[12px] text-error">Choose at least one channel.</p> : null}
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon5.svg">Send time</CardTitle>
            <div className="space-y-2 px-4 py-4">
              <Choice radio on={when === "now"} title="Send now" body="Goes out as soon as you confirm." onClick={() => setWhen("now")} />
              <Choice radio on={when === "later"} title="Schedule" body="Pick a date and time in WAT." onClick={() => setWhen("later")} />
              {when === "later" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Date"><input value={date} onChange={(event) => setDate(event.target.value)} placeholder="4 Dec 2026" className={inputClass} /></Field>
                  <Field label="Time (WAT)"><input value={time} onChange={(event) => setTime(event.target.value)} placeholder="09:00" className={inputClass} /></Field>
                </div>
              ) : null}
              {errors.includes("time") ? <p className="text-[12px] text-error">Choose a date and time.</p> : null}
            </div>
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">What recipients see</CardTitle>
            <div className="px-4 py-4"><PreviewCard title={title} message={message} /></div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">Recipients</CardTitle>
            <div className="px-4 py-2 text-[13px]">
              <Fact label="Audience" value={audience || "Not chosen yet"} />
              <Fact label="Recipients" value={people?.count ?? "—"} />
              <Fact label="Channels" value={channels || "None"} />
              <Fact label="Sends" value={sends || "—"} />
            </div>
          </section>
        </div>
      </div>
      {review ? (
        <Dialog title={when === "now" ? "Send announcement" : "Schedule announcement"} onClose={() => setReview(false)}>
          <p className="font-medium">{title}</p>
          <div className="mt-3 text-[13px]">
            <Fact label="Audience" value={audience} />
            <Fact label="Recipients" value={people?.count ?? "—"} />
            <Fact label="Channels" value={channels} />
            <Fact label="Sends" value={sends} />
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[13px]">
            <li>It can’t be edited after it sends.</li>
            <li>You can edit or cancel it until the send time.</li>
            <li>Employees who turned off notifications still receive the email when email is selected.</li>
          </ul>
          <p className="mt-2 text-[12px] text-secondary">This preview only records the announcement. Nobody is messaged and no email is sent.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setReview(false)}>Back</Button>
            <Button kind="primary" onClick={() => save("Scheduled")}>{when === "now" ? "Save without sending" : "Schedule"}</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

export function AnnouncementComposer() {
  return <Suspense fallback={null}><ComposerBody /></Suspense>;
}

const CATEGORIES = ["Withdrawal updates", "Earnings & work records", "Workplace updates", "Security", "Support", "Employer notices"];

export function TemplatesPage() {
  const data = useMemory();
  const [tab, setTab] = useState<TemplateTab>("all");
  const [category, setCategory] = useState("All categories");
  const [channel, setChannel] = useState("All channels");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const inTab = data.templates.filter((item) => tab === "all" || item.status === "Needs review");
  const rows = inTab.filter((item) => (category === "All categories" || item.category === category) && (channel === "All channels" || item.channels.includes(channel)) && `${item.name} ${item.summary}`.toLowerCase().includes(query.trim().toLowerCase()));
  const paged = paginate(rows, page, 8);
  const from = rows.length === 0 ? 0 : (paged.page - 1) * 8 + 1;
  const to = Math.min(paged.page * 8, rows.length);
  const filtered = Boolean(query.trim()) || category !== "All categories" || channel !== "All channels";
  const empty = filtered ? { title: "No results", body: "Try another template, category or channel." } : { title: "Nothing needs review", body: "Templates with a missing link or an unknown variable will appear here." };
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[32px] font-semibold leading-9">Notification templates</h1>
        <p className="mt-1 max-w-[760px] text-[15px] leading-[19px] text-secondary">The wording of every message Wageet sends automatically, and where each one goes.</p>
      </div>
      <Tabs tabs={[{ id: "all", label: "All templates", count: data.templates.length }, { id: "review", label: "Needs review", count: data.templates.filter((item) => item.status === "Needs review").length }]} value={tab} onChange={(id) => { setTab(id); setPage(1); }} />
      <section className="min-w-0 overflow-hidden rounded-[18px] border border-border">
        <div className="flex flex-col gap-2 p-4 lg:flex-row lg:items-center">
          <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-border px-3 lg:w-[300px]">
            <Mark src="/icons/imgInternalIconSearch.svg" />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search templates" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
          <div className="hidden flex-1 lg:block" />
          <FilterMenu value={category} options={["All categories", ...CATEGORIES]} onChange={(value) => { setCategory(value); setPage(1); }} />
          <FilterMenu value={channel} options={["All channels", "Push", "In-app", "Email"]} onChange={(value) => { setChannel(value); setPage(1); }} />
        </div>
        {paged.total === 0 ? <EmptyState title={empty.title} body={empty.body} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[13px]">
              <thead className="bg-subtle text-[12px] text-secondary"><tr>{["Template", "Category", "Audience", "Channels", "Status", "Last edited (WAT)", ""].map((heading) => <th key={heading || "end"} className="px-4 py-3 font-medium">{heading}</th>)}</tr></thead>
              <tbody>
                {paged.slice.map((row) => (
                  <tr key={row.id} className="border-t border-divider">
                    <td className="px-4 py-3"><span className="block font-medium">{row.name}</span><span className="block text-[12px] text-secondary">{tab === "review" && row.review ? row.review : row.summary}</span></td>
                    <td className="px-4 py-3">{row.category}</td>
                    <td className="px-4 py-3">{row.audience}</td>
                    <td className="px-4 py-3">{row.channels}</td>
                    <td className="px-4 py-3"><Badge tone={templateTone(row.status)}>{row.status}</Badge></td>
                    <td className="px-4 py-3">{row.edited}</td>
                    <td className="px-4 py-3 text-right"><Link href={`/communications/templates/${row.id}`} aria-label="Open template" className="inline-flex size-8 items-center justify-center rounded-full hover:bg-subtle"><Mark src="/icons/imgOverviewChevronRight.svg" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {paged.total > 0 ? (
          <div className="flex flex-col gap-3 border-t border-divider px-4 py-3 text-[13px] text-secondary sm:flex-row sm:items-center sm:justify-between">
            <p>Showing {from}–{to} of {rows.length} templates</p>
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

function fillMessage(message: string, amount = "12,000") {
  return message.replaceAll("{{amount}}", amount).replaceAll("{{employer_name}}", "Acme Foods").replaceAll("{{organisation}}", "Acme Foods Ltd").replaceAll("{{reason}}", "the bank could not receive it").replaceAll("{{status}}", "active").replaceAll("{{request}}", "WGT-1051").replaceAll("{{name}}", "Tolu Adeyemi").replaceAll("{{reference}}", "WGT-009417").replaceAll("{{support_link}}", "help.wageet.example").replaceAll("{{connection_name}}", "Payroll API");
}

export function TemplateDetail() {
  const params = useParams<{ id: string }>();
  const data = useMemory();
  const store = useAdmin();
  const admin = store.session ? can(store.session.role, "template.edit") : false;
  const row = data.templates.find((item) => item.id === params.id);
  if (!row) return <EmptyState title="Template not in this preview" body="This template is not in the designed list." />;
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[32px] font-semibold leading-9">{row.name}</h1>
            <Badge tone={templateTone(row.status)}>{row.status}</Badge>
            <span className="text-[13px] text-secondary">{row.category}</span>
          </div>
          <p className="mt-1 text-[13px] text-secondary">Sent to {row.audience === "Employee" ? "employees" : row.audience === "Employer admin" ? "employer admins" : row.audience.toLowerCase()} · {row.channels} · Last edited {row.edited} by Shai Hulud</p>
        </div>
        {admin ? <Link href={`/communications/templates/${row.id}/edit`} className="inline-flex h-10 items-center rounded-full bg-brand px-4 text-[13px] font-medium text-white">Edit template</Link> : null}
      </div>
      {row.review ? <div className="rounded-[18px] border border-warning/20 bg-warning-bg px-4 py-3 text-[13px]"><p className="font-semibold">{row.review}</p>{row.reviewBody ? <p className="mt-1 text-secondary">{row.reviewBody}</p> : null}</div> : null}
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">Content</CardTitle>
            <div className="px-4 py-2 text-[13px]">
              <Fact label="Title" value={row.title} />
              <Fact label="Message" value={row.message} />
              <Fact label="Sender line" value={row.sender} />
              <Fact label="Channels" value={row.channels} />
              {admin ? null : <p className="my-3 rounded-xl bg-subtle px-3 py-3 text-[13px] text-secondary">Only super admins can edit templates.</p>}
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Preview</CardTitle>
            <div className="px-4 py-4">
              <div className="rounded-xl bg-subtle p-3 text-[13px]">
                <p className="text-[12px] text-secondary">Employee app · Notifications</p>
                <p className="mt-2 font-medium">{row.title}</p>
                <p>{row.preview}</p>
                <p className="text-[12px] text-secondary">{row.sender.replace("{{employer_name}}", "Acme Foods")} · 1 hr ago</p>
              </div>
              <p className="mt-2 text-[12px] text-secondary">{row.sample}</p>
            </div>
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon5.svg">When it sends</CardTitle>
            <div className="px-4 py-2 text-[13px]">
              <Fact label="Trigger" value={row.trigger} />
              <Fact label="Audience" value={row.audience} />
              <Fact label="Employee setting" value={row.setting} />
              <Fact label="Sent last 30 days" value={row.sent} />
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">Variables</CardTitle>
            <div className="px-4 py-3">
              <p className="text-[12px] text-secondary">Placeholders filled in when the message is sent.</p>
              <ul className="mt-2">
                {row.variables.length === 0 ? <li className="py-2 text-[13px] text-secondary">This template has no placeholders.</li> : row.variables.map((variable) => (
                  <li key={variable.name} className="flex items-center justify-between border-b border-divider py-2 text-[13px] last:border-0">
                    <span>{`{{${variable.name}}}`}</span>
                    <Badge tone={variable.required ? "warning" : "neutral"}>{variable.required ? "Required" : "Optional"}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Version history</CardTitle>
            <ul className="px-4 py-2">
              {row.history.map((entry) => (
                <li key={entry.version} className="border-b border-divider py-3 last:border-0">
                  <div className="flex items-start justify-between gap-3"><p className="text-[13px] font-medium">{entry.version}</p><p className="text-[12px] text-secondary">{entry.at}</p></div>
                  <p className="text-[12px] text-secondary">{entry.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

const CHANNELS = ["Push", "In-app", "Email"];

export function TemplateEditor() {
  const params = useParams<{ id: string }>();
  const data = useMemory();
  const store = useAdmin();
  const router = useRouter();
  const toast = useToast();
  const admin = store.session ? can(store.session.role, "template.edit") : false;
  const row = data.templates.find((item) => item.id === params.id);
  const [title, setTitle] = useState(row?.title ?? "");
  const [message, setMessage] = useState(row?.message ?? "");
  const [channels, setChannels] = useState<string[]>(() => (row?.channels ?? "").split(" · ").filter((item) => CHANNELS.includes(item)));
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  if (!row) return <EmptyState title="Template not in this preview" body="This template is not in the designed list." />;
  if (!admin) return <EmptyState title="Only a super admin can edit templates" body="You can still read the template." />;
  const missing = row.variables.filter((variable) => variable.required && !message.includes(`{{${variable.name}}}`));
  const amount = row.preview.match(/₦([\d,]+)/)?.[1] ?? "12,000";
  function toggle(channel: string) {
    setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]);
  }
  function save() {
    if (!title.trim() || !message.trim() || channels.length === 0 || missing.length) {
      setError(missing.length ? `Add {{${missing[0].name}}} so the message stays complete.` : "Add a title, a message and at least one channel.");
      return;
    }
    setError("");
    setConfirm(true);
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">Edit “{row.name}”</h1>
          <p className="mt-1 max-w-[640px] text-[15px] leading-[19px] text-secondary">Changes apply to new messages as soon as you save. Messages already sent are unchanged.</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/communications/templates/${row.id}`} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-medium">Cancel</Link>
          <Button kind="primary" onClick={save}>Save changes</Button>
        </div>
      </div>
      {error ? <p className="rounded-xl bg-error-bg px-4 py-3 text-[13px] text-error">{error}</p> : null}
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgLeadingIcon.svg">Content</CardTitle>
            <div className="space-y-3 px-4 py-4">
              <div className="flex items-center justify-between text-[12px] text-secondary"><span>Title</span><span>{title.length} / 60</span></div>
              <input value={title} maxLength={60} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
              <div className="flex items-center justify-between text-[12px] text-secondary"><span>Message</span><span>{message.length} / 160</span></div>
              <textarea value={message} maxLength={160} onChange={(event) => setMessage(event.target.value)} className={`${inputClass} min-h-28 py-2`} />
              <p className="text-[12px] text-secondary">{row.variables.some((variable) => variable.name === "amount") ? "Use {{amount}} so employees see what was sent. Keep it under 160 characters." : "Keep the message under 160 characters. Required placeholders have to stay in the message."}</p>
              {row.variables.length ? (
                <div>
                  <p className="text-[12px] text-secondary">Insert variable</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {row.variables.map((variable) => (
                      <button key={variable.name} type="button" onClick={() => setMessage((current) => current.includes(`{{${variable.name}}}`) ? current : `${current}${current.endsWith(" ") || current.length === 0 ? "" : " "}{{${variable.name}}}`)} className="inline-flex h-8 items-center rounded-full bg-info-bg px-3 text-[12px] text-info">{`{{${variable.name}}}`}</button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Channels</CardTitle>
            <div className="space-y-2 px-4 py-4">
              {CHANNELS.map((channel) => (
                <Choice key={channel} on={channels.includes(channel)} title={channel} body={channel === "Push" ? "Follows the employee’s push setting." : channel === "Email" ? "Sent to the sign-in email address." : "Always shown in Notifications."} onClick={() => toggle(channel)} />
              ))}
            </div>
          </section>
        </div>
        <div className="min-w-0 space-y-4">
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon4.svg">Preview</CardTitle>
            <div className="px-4 py-4">
              <div className="rounded-xl bg-subtle p-3 text-[13px]">
                <p className="text-[12px] text-secondary">Employee app · Notifications</p>
                <p className="mt-2 font-medium">{title || row.name}</p>
                <p>{fillMessage(message, amount)}</p>
                <p className="text-[12px] text-secondary">{row.sender.replace("{{employer_name}}", "Acme Foods")} · 1 hr ago</p>
              </div>
              <p className="mt-2 text-[12px] text-secondary">{row.sample}</p>
            </div>
          </section>
          <section className="overflow-hidden rounded-[18px] border border-border">
            <CardTitle icon="/icons/imgIcon2.svg">Variables</CardTitle>
            <div className="px-4 py-3">
              <p className="text-[12px] text-secondary">Placeholders filled in when the message is sent.</p>
              <ul className="mt-2">
                {row.variables.map((variable) => (
                  <li key={variable.name} className="flex items-center justify-between border-b border-divider py-2 text-[13px] last:border-0">
                    <span>{`{{${variable.name}}}`}</span>
                    <Badge tone={variable.required ? "warning" : "neutral"}>{variable.required ? "Required" : "Optional"}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
      {confirm ? (
        <Dialog title="Save template" onClose={() => setConfirm(false)}>
          <p className="text-[13px]">New messages would use this wording. Messages already sent stay as they were.</p>
          <p className="mt-2 text-[12px] text-secondary">This preview only updates the copy you see here. Live notifications are not changed.</p>
          <div className="mt-4 flex justify-end gap-2">
            <Button kind="quiet" onClick={() => setConfirm(false)}>Back</Button>
            <Button kind="primary" onClick={() => {
              const nextChannels = CHANNELS.filter((item) => channels.includes(item)).join(" · ");
              const stillNeedsReview = Boolean(row.reviewBody?.includes("{{support_link}}") && !message.includes("{{support_link}}"));
              memory.templates = memory.templates.map((item) => item.id === row.id ? { ...item, title: title.trim(), message: message.trim(), channels: nextChannels, preview: fillMessage(message.trim(), amount), status: stillNeedsReview ? "Needs review" : "Live", review: stillNeedsReview ? item.review : undefined, reviewBody: stillNeedsReview ? item.reviewBody : undefined, edited: "28 Nov 2026" } : item);
              publish();
              toast({ title: "Template saved", body: "The wording was updated in this preview. Live notifications were not changed." });
              router.push(`/communications/templates/${row.id}`);
            }}>Save template</Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}

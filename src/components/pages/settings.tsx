"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { isEmail } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import { Badge, Button, Field, inputClass, useToast } from "@/components/ui";

type Tab = "general" | "controls" | "thresholds" | "security" | "legal";
type PauseEvent = { title: string; at: string; detail: string };
type Settings = {
  name: string;
  email: string;
  phone: string;
  logo: string;
  maintenance: string;
  announcement: string;
  idle: number;
  attempts: number;
  lock: number;
  reset: number;
  terms: string;
  privacy: string;
  auditYears: number;
  archiveDays: number;
  exportHours: number;
  withdrawalsPaused: boolean;
  pauseMessage: string;
  pausedAt: string;
  routePaused: boolean;
  routeAt: string;
  routeReason: string;
  amber: number;
  red: number;
  closeDays: number;
  credentialDays: number;
  keyMonths: number;
  webhookFailures: number;
  stuckMinutes: number;
  sourceHours: number;
  reviewHours: number;
  unmatchedHours: number;
  securityLog: { label: string; detail: string }[];
  pauseLog: PauseEvent[];
};

const INITIAL: Settings = {
  name: "Wageet",
  email: "support@wageet.example",
  phone: "+234 700 000 0000",
  logo: "wageet-wordmark.svg",
  maintenance: "5 Dec 2026, 01:00–03:00 WAT",
  announcement: "Scheduled maintenance on 5 Dec",
  idle: 30,
  attempts: 3,
  lock: 15,
  reset: 60,
  terms: "2.1",
  privacy: "3.0",
  auditYears: 7,
  archiveDays: 30,
  exportHours: 24,
  withdrawalsPaused: false,
  pauseMessage: "We’re fixing a problem with payouts. Your earnings are safe. We’ll tell you when withdrawals are back.",
  pausedAt: "",
  routePaused: false,
  routeAt: "",
  routeReason: "",
  amber: 1,
  red: 4,
  closeDays: 7,
  credentialDays: 14,
  keyMonths: 11,
  webhookFailures: 3,
  stuckMinutes: 30,
  sourceHours: 2,
  reviewHours: 4,
  unmatchedHours: 24,
  securityLog: [
    { label: "Lock duration", detail: "10 → 15 minutes · 14 Oct 2026, Shai Hulud" },
    { label: "Automatic sign-out", detail: "60 → 30 minutes · 2 Sep 2026, Shai Hulud" },
    { label: "Two-step verification", detail: "Made required · 14 Jan 2026, Shai Hulud" },
  ],
  pauseLog: [
    { title: "Withdrawals resumed", at: "9 Oct 2026, 14:20 WAT", detail: "Shai Hulud · Super admin · Partner restored. Paused for 18 minutes." },
    { title: "Withdrawals paused", at: "9 Oct 2026, 14:02 WAT", detail: "Shai Hulud · Super admin · Partner outage." },
    { title: "Cedar Logistics source paused", at: "26 Nov 2026, 10:15 WAT", detail: "Shai Hulud · Super admin · Authentication failing." },
  ],
};

const STAMP = "28 Nov 2026, 10:42 WAT";
const AUDIT_NOTE = "Recorded in the audit log as Shai Hulud, with the date and time you confirm. This preview does not write to the live audit log.";

const memory: { settings: Settings; listeners: Set<() => void> } = {
  settings: structuredClone(INITIAL),
  listeners: new Set(),
};

function publish() {
  memory.listeners.forEach((listener) => listener());
}

function useSettings() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((value) => value + 1);
    memory.listeners.add(listener);
    return () => { memory.listeners.delete(listener); };
  }, []);
  const current = memory.settings;
  return {
    ...INITIAL,
    ...current,
    securityLog: current.securityLog ?? INITIAL.securityLog,
    pauseLog: (current.pauseLog ?? INITIAL.pauseLog).map((item) => ({ title: item.title, at: item.at ?? "", detail: item.detail ?? "" })),
  };
}

function patch(next: Partial<Settings>) {
  memory.settings = { ...memory.settings, ...next };
  publish();
}

function useRole() {
  const store = useAdmin();
  const role = store.session?.role ?? "compliance_reviewer";
  return { editable: can(role, "settings.edit"), canPause: can(role, "controls.pause"), canThresholds: can(role, "thresholds.edit") };
}

export function SettingsPage() {
  const settings = useSettings();
  const { editable, canPause, canThresholds } = useRole();
  const [tab, setTab] = useState<Tab>("general");
  const [dialog, setDialog] = useState<string | null>(null);
  const tabs: [Tab, string][] = [["general", "General"], ["controls", "Controls"], ["thresholds", "Thresholds"], ["security", "Security"], ["legal", "Legal and data"]];
  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <h1 className="text-[32px] font-semibold leading-9">Platform settings</h1>
        <p className="mt-1 max-w-[760px] text-[15px] leading-[19px] text-secondary">Details and rules that apply across Wageet: how it is presented, who can sign in, and what it keeps.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`inline-flex h-10 items-center rounded-lg px-3 text-[13px] ${tab === id ? "bg-selected font-medium" : "text-secondary"}`}>{label}</button>
        ))}
      </div>
      {!editable ? <p className="text-[13px] text-secondary">You can read these settings. Changing them needs a super admin.</p> : null}
      {tab === "general" ? <General settings={settings} editable={editable} onMaintenance={() => setDialog("maintenance")} /> : null}
      {tab === "controls" ? <Controls settings={settings} canPause={canPause} onDialog={setDialog} /> : null}
      {tab === "thresholds" ? <Thresholds settings={settings} editable={canThresholds} /> : null}
      {tab === "security" ? <Security settings={settings} editable={editable} /> : null}
      {tab === "legal" ? <Legal settings={settings} editable={editable} onRetention={() => setDialog("retention")} /> : null}
      {dialog === "maintenance" ? <MaintenanceDialog settings={settings} onClose={() => setDialog(null)} /> : null}
      {dialog === "retention" ? <RetentionDialog settings={settings} onClose={() => setDialog(null)} /> : null}
      {dialog === "pause" ? <PauseDialog settings={settings} onClose={() => setDialog(null)} /> : null}
      {dialog === "resume" ? <ResumeDialog settings={settings} onClose={() => setDialog(null)} /> : null}
      {dialog === "route" ? <RouteDialog settings={settings} onClose={() => setDialog(null)} /> : null}
      {dialog === "resume-route" ? <ResumeRouteDialog settings={settings} onClose={() => setDialog(null)} /> : null}
    </div>
  );
}

function General({ settings, editable, onMaintenance }: { settings: Settings; editable: boolean; onMaintenance: () => void }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Wageet profile" action={editable ? <Link href="/settings/profile" className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">Edit</Link> : null}>
        <Row label="Name" value={settings.name} />
        <Row label="Support email" value={settings.email} />
        <Row label="Support phone" value={settings.phone} />
        <Row label="Logo" value="Wageet wordmark · SVG" />
      </Card>
      <Card title="Region and format" action={<Badge>Built in</Badge>}>
        <Row label="Time zone" value="Africa/Lagos · WAT (UTC+01:00)" />
        <Row label="Currency" value="Nigerian naira (₦)" />
        <Row label="Date format" value="1 Dec 2026" />
        <Row label="Payroll cut-off" value="23:59 WAT" />
        <p className="mt-3 rounded-xl bg-subtle px-3 py-2 text-[12px] text-secondary">Every time in the portal is shown in WAT. These can’t be changed.</p>
      </Card>
      <Card title="Maintenance" action={null}>
        <Row label="Status" value={<Badge tone="ok">Off</Badge>} />
        <Row label="Next window" value={settings.maintenance} />
        <Row label="Announcement" value={<Link href="/communications/announcements/AN-01" className="font-medium text-active">{settings.announcement} →</Link>} />
        <Row label="During the window" value="Employers and employees see a maintenance banner" />
        {editable ? <div className="mt-3"><Button kind="quiet" onClick={onMaintenance}>Schedule maintenance</Button></div> : null}
      </Card>
    </div>
  );
}

function Security({ settings, editable }: { settings: Settings; editable: boolean }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Staff sign-in" action={null}>
        <Row label="Two-step verification" value={<Badge tone="ok">Required</Badge>} />
        <Row label="Sign-in email change" value="Approved from the current inbox" />
        <Row label="Password reset link" value="Valid for 60 minutes, single use" />
        <Row label="After a reset" value="Current sessions stay signed in until a new password is set" />
        <p className="mt-3 rounded-xl bg-subtle px-3 py-2 text-[12px] text-secondary">Two-step verification is always on for staff and can’t be turned off.</p>
      </Card>
      <div className="flex flex-col gap-4">
        <Card title="Sessions and lockout" action={editable ? <Link href="/settings/sessions" className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">Edit</Link> : null}>
          <Row label="Automatic sign-out" value={`After ${settings.idle} minutes of inactivity`} />
          <Row label="Failed attempts" value={`${settings.attempts} wrong passwords`} />
          <Row label="Lock duration" value={durationLabel(settings.lock)} />
          <Row label="Reset link validity" value={durationLabel(settings.reset)} />
        </Card>
        <Card title="Recent security changes" action={null}>
          {settings.securityLog.map((item) => <Row key={item.detail} label={item.label} value={item.detail} />)}
        </Card>
      </div>
    </div>
  );
}

function Controls({ settings, canPause, onDialog }: { settings: Settings; canPause: boolean; onDialog: (dialog: string) => void }) {
  return (
    <div className="flex flex-col gap-4">
      {settings.withdrawalsPaused ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-outline bg-error-bg px-4 py-3">
          <div>
            <p className="text-[15px] font-semibold">All withdrawals are paused</p>
            <p className="text-[13px] text-secondary">Paused by Shai Hulud on {settings.pausedAt || STAMP}</p>
          </div>
          {canPause ? <Button kind="primary" onClick={() => onDialog("resume")}>Resume withdrawals</Button> : null}
        </section>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <Card title="Withdrawals" action={null}>
            <p className="text-[13px] text-secondary">Stops every new withdrawal across all organisations. Withdrawals already in progress finish normally.</p>
            <Row label="Status" value={<Badge tone={settings.withdrawalsPaused ? "warning" : "ok"}>{settings.withdrawalsPaused ? "Paused" : "Running"}</Badge>} />
            <Row label="Organisations covered" value="128" />
            <Row label="Employees affected" value={settings.withdrawalsPaused ? "12,480" : "None"} />
            <Row label="In progress now" value="14 withdrawals" />
            <Row label="Last paused" value="9 Oct 2026 · 18 minutes · partner outage" />
            {canPause && !settings.withdrawalsPaused ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-info-bg px-3 py-3">
                <div>
                  <p className="text-[13px] font-medium">Pause all withdrawals</p>
                  <p className="text-[12px] text-secondary">Use this when money may be going to the wrong place or a partner is down.</p>
                </div>
                <Button kind="primary" onClick={() => onDialog("pause")}>Pause withdrawals</Button>
              </div>
            ) : null}
          </Card>
          <Card title="Payout routes" action={null}>
            <p className="text-[13px] text-secondary">How money reaches employees’ banks. Pausing one sends traffic to the next route.</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-divider py-3">
              <div>
                <p className="text-[13px] font-medium">Primary payout partner</p>
                <p className="text-[12px] text-muted">99.4% success · 1,204 payouts in 24 h</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={settings.routePaused ? "warning" : "ok"}>{settings.routePaused ? "Paused" : "Active"}</Badge>
                {canPause ? <Button kind="quiet" onClick={() => onDialog(settings.routePaused ? "resume-route" : "route")}>{settings.routePaused ? "Resume route" : "Pause route"}</Button> : null}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-divider py-3">
              <div>
                <p className="text-[13px] font-medium">Backup payout partner</p>
                <p className="text-[12px] text-muted">{settings.routePaused ? "Taking new payouts" : "Standby · no payouts in 24 h"}</p>
              </div>
              <Badge tone={settings.routePaused ? "ok" : "neutral"}>{settings.routePaused ? "Active" : "Standby"}</Badge>
            </div>
          </Card>
          {settings.routePaused ? (
            <Card title="Action record" action={null}>
              <Row label="Action" value="Paused the Primary payout partner" />
              <Row label="Who" value="Shai Hulud · Super admin" />
              <Row label="When" value={settings.routeAt || STAMP} />
              <Row label="Traffic" value="New payouts use the backup route" />
              <Row label="Reason" value={settings.routeReason || "Delays at the partner"} />
            </Card>
          ) : null}
        </div>
        <div className="flex flex-col gap-4">
          <Card title="Active pauses" action={null}>
            {settings.withdrawalsPaused ? <Row label="All withdrawals" value={`Paused ${settings.pausedAt || STAMP}`} /> : null}
            {settings.routePaused ? <Row label="Primary payout partner" value={`Paused ${settings.routeAt || STAMP}`} /> : null}
            <Row label="Earnings source" value={<Link href="/earnings/sources/SRC-002" className="font-medium text-active">Cedar Logistics →</Link>} />
            <p className="text-[12px] text-muted">Paused 26 Nov 2026</p>
          </Card>
          <Card title="What people see" action={null}>
            <p className="text-[13px] text-secondary">The banner employers and employees see while withdrawals are paused.</p>
            <div className={`mt-3 rounded-xl px-3 py-3 text-[13px] ${settings.withdrawalsPaused ? "bg-warning-bg text-warning" : "bg-subtle text-secondary"}`}>
              {settings.withdrawalsPaused ? <><p className="font-medium">Withdrawals are paused</p><p className="mt-1">{settings.pauseMessage}</p></> : <p>No pause banner is showing. Withdrawals are running.</p>}
            </div>
          </Card>
          <Card title="Pause history" action={null}>
            {settings.pauseLog.map((item) => (
              <div key={`${item.title}-${item.at}-${item.detail}`} className="flex items-start justify-between gap-3 border-t border-divider py-3">
                <div>
                  <p className="text-[13px] font-medium">{item.title}</p>
                  <p className="text-[12px] text-muted">{item.detail}</p>
                </div>
                {item.at ? <p className="shrink-0 text-right text-[12px] text-secondary">{item.at}</p> : null}
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Thresholds({ settings, editable }: { settings: Settings; editable: boolean }) {
  const edit = (hash: string) => editable ? <Link href={`/settings/thresholds#${hash}`} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">Edit</Link> : null;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-secondary">These numbers decide when a badge turns amber or red and when staff are prompted to act. Changing one changes it everywhere it is used.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Support" action={edit("support")}>
          <Threshold label="Waiting turns amber after" note="Used in Support queue · Waiting column" value={hourLabel(settings.amber)} />
          <Threshold label="Waiting turns red after" note="Used in Support queue · Waiting column" value={hourLabel(settings.red)} />
          <Threshold label="Offer closing a request after no reply for" note="Used in Support request page" value={`${settings.closeDays} days`} />
        </Card>
        <Card title="Payouts and earnings" action={edit("payouts")}>
          <Threshold label="A payout counts as stuck after" note="Used in Transactions · Reconciliation" value={`${settings.stuckMinutes} minutes`} />
          <Threshold label="A source is overdue after" note="Used in Earnings sources" value={`${settings.sourceHours} hours past its expected update`} />
          <Threshold label="An escalated review needs an answer within" note="Used in Reconciliation · Dashboard" value={hourLabel(settings.reviewHours)} />
        </Card>
        <Card title="Integrations" action={edit("integrations")}>
          <Threshold label="A credential is expiring soon" note="Used in Integrations · Credentials to review" value={`${settings.credentialDays} days before it expires`} />
          <Threshold label="An API key needs rotating after" note="Used in Integrations · Credentials to review" value={`${settings.keyMonths} months`} />
          <Threshold label="A webhook is failing after" note="Used in Integrations · Webhook issues" value={`${settings.webhookFailures} failed deliveries in a row`} />
        </Card>
        <Card title="Funding" action={edit("funding")}>
          <Threshold label="An unmatched transfer needs attention after" note="Used in Funding · Unmatched transfers" value={hourLabel(settings.unmatchedHours)} />
        </Card>
      </div>
    </div>
  );
}

function Legal({ settings, editable, onRetention }: { settings: Settings; editable: boolean; onRetention: () => void }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Legal documents" action={null}>
        <p className="text-[13px] text-secondary">Employees see these under Legal & About in the app. Employers accept them when they join.</p>
        <Row label="Terms of Use" value={`Version ${settings.terms} · effective 1 Oct 2026`} />
        <Row label="Terms accepted" value="98% of employees · 99% of employer admins" />
        <Row label="Privacy Policy" value={`Version ${settings.privacy} · effective 1 Oct 2026`} />
        <Row label="Privacy accepted" value="98% of employees · 99% of employer admins" />
        {editable ? <div className="mt-3"><Link href="/settings/legal" className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">Publish new version</Link></div> : null}
      </Card>
      <Card title="Data retention" action={editable ? <Button kind="quiet" onClick={onRetention}>Edit</Button> : null}>
        <Row label="Audit log" value={`Kept for ${settings.auditYears} years`} />
        <Row label="Archived staff" value={`Removed after ${settings.archiveDays} days`} />
        <Row label="Export download links" value={`Expire after ${settings.exportHours} hours`} />
        <Row label="Payroll deliveries" value="Kept for 7 years" />
        <p className="mt-3 rounded-xl bg-warning-bg px-3 py-2 text-[12px] text-warning">Retention periods are proposals until your legal team confirms them.</p>
      </Card>
    </div>
  );
}

export function ProfileEditor() {
  const settings = useSettings();
  const { editable } = useRole();
  const toast = useToast();
  const [name, setName] = useState(settings.name);
  const [email, setEmail] = useState(settings.email);
  const [phone, setPhone] = useState(settings.phone);
  const [logo, setLogo] = useState(settings.logo);
  const [error, setError] = useState("");
  if (!editable) return <ReadOnly title="Edit Wageet profile" />;
  const save = () => {
    if (!name.trim() || !isEmail(email)) { setError(isEmail(email) ? "Enter the Wageet name." : "Enter a complete email address, like help@wageet.example."); return; }
    patch({ name: name.trim(), email: email.trim(), phone: phone.trim(), logo });
    toast({ title: "Profile saved", body: "Saved in this preview. Emails, the employee app, and the employer portal were not updated." });
  };
  return (
    <Editor title="Edit Wageet profile" intro="Shown in emails, the employee app and the employer portal." banner={error ? "Fix 1 field before you save." : ""} action="Save changes" onAction={save}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="Profile" action={null}>
          <Field label="Name"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></Field>
          <Field label="Support email" error={error && !isEmail(email) ? error : ""}><input className={`${inputClass} ${error && !isEmail(email) ? "border-error" : ""}`} value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} /></Field>
          <p className="-mt-1 text-[12px] text-muted">Replies from employers and employees go here.</p>
          <Field label="Support phone"><input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
          <Field label="Logo">
            <div className="flex gap-2">
              <input className={inputClass} value={logo} readOnly />
              <label className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-border px-3 text-[13px] font-medium">
                Choose
                <input type="file" accept=".svg,.png,image/svg+xml,image/png" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (!/\.(svg|png)$/i.test(file.name)) { setError("Use an SVG or PNG at least 512 px wide."); return; } setLogo(file.name); setError(""); }} />
              </label>
            </div>
          </Field>
          <p className="text-[12px] text-muted">SVG or PNG, at least 512 px wide. The file stays on this device.</p>
        </Card>
        <Card title="Where it appears" action={null}>
          <Row label="Emails" value="Sender name and footer" />
          <Row label="Employee app" value="Help & Support contact" />
          <Row label="Employer portal" value="Help & Support contact" />
          <p className="mt-3 text-[12px] text-muted">Changes apply straight away in this preview.</p>
        </Card>
      </div>
    </Editor>
  );
}

const IDLE_OPTIONS = [{ value: 15, label: "15 minutes of inactivity" }, { value: 30, label: "30 minutes of inactivity" }, { value: 60, label: "60 minutes of inactivity" }];
const ATTEMPT_OPTIONS = [{ value: 3, label: "3 wrong passwords" }, { value: 5, label: "5 wrong passwords" }, { value: 10, label: "10 wrong passwords" }];
const LOCK_OPTIONS = [{ value: 10, label: "10 minutes" }, { value: 15, label: "15 minutes" }, { value: 30, label: "30 minutes" }, { value: 60, label: "1 hour" }];
const RESET_OPTIONS = [{ value: 30, label: "30 minutes" }, { value: 60, label: "60 minutes" }, { value: 1440, label: "24 hours" }];

export function SessionsEditor() {
  const settings = useSettings();
  const { editable } = useRole();
  const toast = useToast();
  const [idle, setIdle] = useState(settings.idle);
  const [attempts, setAttempts] = useState(settings.attempts);
  const [lock, setLock] = useState(settings.lock);
  const [reset, setReset] = useState(settings.reset);
  const [open, setOpen] = useState(false);
  if (!editable) return <ReadOnly title="Edit sessions and lockout" />;
  const changes = [
    idle !== settings.idle ? `Automatic sign-out goes from ${settings.idle} to ${idle} minutes.` : "",
    attempts !== settings.attempts ? `Failed attempts go from ${settings.attempts} to ${attempts} wrong passwords.` : "",
    lock !== settings.lock ? `Lock duration goes from ${durationLabel(settings.lock)} to ${durationLabel(lock)}.` : "",
    reset !== settings.reset ? `Reset link validity goes from ${durationLabel(settings.reset)} to ${durationLabel(reset)}.` : "",
  ].filter(Boolean);
  return (
    <Editor title="Edit sessions and lockout" intro="Applies to every staff account at their next sign-in." action="Save changes" onAction={() => setOpen(true)}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="Sessions and lockout" action={null}>
          <Choice label="Automatic sign-out" value={idle} options={IDLE_OPTIONS} onChange={setIdle} />
          <Choice label="Failed attempts before a lock" value={attempts} options={ATTEMPT_OPTIONS} onChange={setAttempts} />
          <Choice label="Lock duration" value={lock} options={LOCK_OPTIONS} hint={lock === settings.lock ? "" : `Currently ${durationLabel(settings.lock)}.`} onChange={setLock} />
          <Choice label="Reset link validity" value={reset} options={RESET_OPTIONS} hint={reset === settings.reset ? "" : `Currently ${durationLabel(settings.reset)}.`} onChange={setReset} />
        </Card>
        <Card title="Who this affects" action={null}>
          <Row label="Active staff" value="5" />
          <Row label="Signed in now" value="2" />
          <Row label="Two-step verification" value="Stays required" />
          <p className="mt-3 text-[12px] text-muted">Staff already signed in keep their session until it ends under the new rules.</p>
        </Card>
      </div>
      {open ? (
        <Dialog title="Save sessions and lockout" subtitle="Applies to all 5 active staff" onClose={() => setOpen(false)}>
          <Callout tone="warning" title="What changes">
            {(changes.length ? changes : ["Nothing else changes."]).map((line) => <li key={line}>{line}</li>)}
            <li>Two-step verification stays required.</li>
          </Callout>
          <ReasonForm placeholder="Repeated failed sign-ins last week" confirm="Save changes" onClose={() => setOpen(false)} onSave={(reason) => {
            patch({ idle, attempts, lock, reset, securityLog: [{ label: "Sessions and lockout", detail: `${changes.join(" ") || "Confirmed"} · ${STAMP}, Shai Hulud · ${reason}` }, ...settings.securityLog] });
            toast({ title: "Sessions and lockout saved", body: "Saved in this preview. Staff were not signed out." });
            setOpen(false);
          }} />
        </Dialog>
      ) : null}
    </Editor>
  );
}

export function LegalEditor() {
  const settings = useSettings();
  const { editable } = useRole();
  const toast = useToast();
  const [documentName, setDocumentName] = useState("Terms of Use");
  const [version, setVersion] = useState("2.2");
  const [effective, setEffective] = useState("15 Dec 2026");
  const [summary, setSummary] = useState("Clarified how withdrawals are paused during the payroll cut-off, and updated our contact details.");
  const [fileName, setFileName] = useState("terms-of-use-v2-2.pdf");
  const [ask, setAsk] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  if (!editable) return <ReadOnly title="Publish a new version" />;
  const current = documentName === "Terms of Use" ? settings.terms : settings.privacy;
  const review = () => {
    const next: string[] = [];
    if (!version.trim() || version.trim() === current) next.push("version");
    if (!summary.trim()) next.push("summary");
    if (!isAfterSnapshot(effective)) next.push("date");
    setErrors(next);
    if (!next.length) setOpen(true);
  };
  return (
    <Editor title="Publish a new version" intro="Choose the document, upload the new text, and say when it takes effect." banner={errors.length ? `Fix ${errors.length} field${errors.length === 1 ? "" : "s"} before you publish.` : ""} action="Review and publish" onAction={review}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="New version" action={null}>
          <Field label="Document">
            <select className={inputClass} value={documentName} onChange={(event) => { const name = event.target.value; setDocumentName(name); setFileName(`${name === "Terms of Use" ? "terms-of-use" : "privacy-policy"}-v${version.replace(".", "-")}.pdf`); }}><option>Terms of Use</option><option>Privacy Policy</option></select>
          </Field>
          <Field label="Version" error={errors.includes("version") ? `Version ${current} is already published. Use a new version.` : ""}><input className={`${inputClass} ${errors.includes("version") ? "border-error" : ""}`} value={version} onChange={(event) => setVersion(event.target.value)} /></Field>
          <Field label="Takes effect" error={errors.includes("date") ? "People see it from this date. It can’t be earlier than tomorrow." : ""}><input className={inputClass} value={effective} onChange={(event) => setEffective(event.target.value)} /></Field>
          {!errors.includes("date") ? <p className="-mt-1 text-[12px] text-muted">People see it from this date. It can’t be earlier than tomorrow.</p> : null}
          <Field label={`What changed · ${summary.length} / 400`} error={errors.includes("summary") ? "Summarise what is different so people know what they are accepting." : ""}>
            <textarea maxLength={400} className={`${inputClass} h-24 py-2 ${errors.includes("summary") ? "border-error" : ""}`} value={summary} onChange={(event) => setSummary(event.target.value)} />
          </Field>
          <Field label="Document file">
            <div className="flex gap-2">
              <input className={inputClass} value={fileName} readOnly />
              <label className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-border px-3 text-[13px] font-medium">
                Choose
                <input type="file" accept=".pdf,application/pdf" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) setFileName(file.name); }} />
              </label>
            </div>
          </Field>
          <p className="text-[12px] text-muted">The file stays on this device. It is not published to the apps.</p>
          <button type="button" onClick={() => setAsk((value) => !value)} className={`flex items-start gap-3 rounded-xl px-3 py-3 text-left ${ask ? "bg-success-bg" : "bg-subtle"}`}>
            <span className={`mt-0.5 inline-flex size-4 items-center justify-center rounded border ${ask ? "border-active bg-active text-white" : "border-border bg-white"}`}>{ask ? "✓" : ""}</span>
            <span>
              <span className="block text-[13px] font-medium">Ask everyone to accept again</span>
              <span className="block text-[12px] text-secondary">Employees and employer admins see it on their next sign-in and must accept to continue.</span>
            </span>
          </button>
        </Card>
        <Card title="Who is asked" action={null}>
          <Row label="Employees" value="12,480" />
          <Row label="Employer admins" value="412" />
          <Row label="Current version" value={current} />
          <Row label="New version" value={version || "—"} />
          <p className="mt-3 text-[12px] text-muted">Previous versions stay available in the document history.</p>
        </Card>
      </div>
      {open ? (
        <Dialog title={`Publish ${documentName} ${version}`} subtitle={`Takes effect ${effective}`} onClose={() => setOpen(false)}>
          <Callout tone="warning" title="Before you confirm">
            {ask ? <li>12,892 people are asked to accept again on their next sign-in.</li> : <li>Nobody is asked to accept again.</li>}
            <li>Version {current} stays available in the history.</li>
            <li>You can’t unpublish a version. Publish a corrected one instead.</li>
          </Callout>
          <ReasonForm placeholder="Clarifies the payroll cut-off wording" confirm="Publish version" onClose={() => setOpen(false)} onSave={() => {
            patch(documentName === "Terms of Use" ? { terms: version.trim() } : { privacy: version.trim() });
            toast({ title: "Version published", body: "Published in this preview. Nobody was asked to accept it." });
            setOpen(false);
          }} />
        </Dialog>
      ) : null}
    </Editor>
  );
}

const AMBER_OPTIONS = [{ value: 0.75, label: "45 minutes" }, { value: 1, label: "1 hour" }, { value: 2, label: "2 hours" }, { value: 4, label: "4 hours" }];
const RED_OPTIONS = [{ value: 0.75, label: "45 minutes" }, { value: 2, label: "2 hours" }, { value: 4, label: "4 hours" }, { value: 8, label: "8 hours" }];
const CLOSE_OPTIONS = [{ value: 3, label: "3 days" }, { value: 7, label: "7 days" }, { value: 14, label: "14 days" }];
const STUCK_OPTIONS = [{ value: 15, label: "15 minutes" }, { value: 30, label: "30 minutes" }, { value: 45, label: "45 minutes" }, { value: 60, label: "60 minutes" }];
const SOURCE_OPTIONS = [{ value: 1, label: "1 hour past its expected update" }, { value: 2, label: "2 hours past its expected update" }, { value: 4, label: "4 hours past its expected update" }];
const REVIEW_OPTIONS = [{ value: 2, label: "2 hours" }, { value: 4, label: "4 hours" }, { value: 8, label: "8 hours" }];
const UNMATCHED_OPTIONS = [{ value: 12, label: "12 hours" }, { value: 24, label: "24 hours" }, { value: 48, label: "48 hours" }];
const DAY_OPTIONS = [{ value: 7, label: "7 days" }, { value: 14, label: "14 days" }, { value: 30, label: "30 days" }];
const MONTH_OPTIONS = [{ value: 6, label: "6 months" }, { value: 11, label: "11 months" }, { value: 12, label: "12 months" }];
const FAIL_OPTIONS = [{ value: 3, label: "3 failed deliveries" }, { value: 5, label: "5 failed deliveries" }];
const WAIT_SAMPLES = [{ label: "45 minutes", minutes: 45 }, { label: "1 h 30 min", minutes: 90 }, { label: "2 h 40 min", minutes: 160 }, { label: "4 h 20 min", minutes: 260 }];

export function ThresholdEditor() {
  const settings = useSettings();
  const { canThresholds } = useRole();
  const toast = useToast();
  const [amber, setAmber] = useState(settings.amber);
  const [red, setRed] = useState(settings.red);
  const [closeDays, setCloseDays] = useState(settings.closeDays);
  const [stuck, setStuck] = useState(settings.stuckMinutes);
  const [source, setSource] = useState(settings.sourceHours);
  const [review, setReview] = useState(settings.reviewHours);
  const [credential, setCredential] = useState(settings.credentialDays);
  const [keyMonths, setKeyMonths] = useState(settings.keyMonths);
  const [webhook, setWebhook] = useState(settings.webhookFailures);
  const [unmatched, setUnmatched] = useState(settings.unmatchedHours);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  if (!canThresholds) return <ReadOnly title="Edit thresholds" />;
  const changes: { label: string; from: string; to: string }[] = [];
  if (amber !== settings.amber) changes.push({ label: "Waiting turns amber after", from: hourLabel(settings.amber), to: hourLabel(amber) });
  if (red !== settings.red) changes.push({ label: "Waiting turns red after", from: hourLabel(settings.red), to: hourLabel(red) });
  if (closeDays !== settings.closeDays) changes.push({ label: "Offer closing a request after", from: `${settings.closeDays} days`, to: `${closeDays} days` });
  if (stuck !== settings.stuckMinutes) changes.push({ label: "A payout counts as stuck after", from: `${settings.stuckMinutes} minutes`, to: `${stuck} minutes` });
  if (source !== settings.sourceHours) changes.push({ label: "A source is overdue after", from: `${settings.sourceHours} hours`, to: `${source} hours` });
  if (review !== settings.reviewHours) changes.push({ label: "An escalated review needs an answer within", from: hourLabel(settings.reviewHours), to: hourLabel(review) });
  if (credential !== settings.credentialDays) changes.push({ label: "A credential is expiring soon", from: `${settings.credentialDays} days`, to: `${credential} days` });
  if (keyMonths !== settings.keyMonths) changes.push({ label: "An API key needs rotating after", from: `${settings.keyMonths} months`, to: `${keyMonths} months` });
  if (webhook !== settings.webhookFailures) changes.push({ label: "A webhook is failing after", from: `${settings.webhookFailures} failed deliveries`, to: `${webhook} failed deliveries` });
  if (unmatched !== settings.unmatchedHours) changes.push({ label: "An unmatched transfer needs attention after", from: hourLabel(settings.unmatchedHours), to: hourLabel(unmatched) });
  const supportChanged = amber !== settings.amber || red !== settings.red || closeDays !== settings.closeDays;
  const payoutChanged = stuck !== settings.stuckMinutes || source !== settings.sourceHours || review !== settings.reviewHours;
  const reviewChanges = () => {
    if (red <= amber) { setError(`Red must come after amber (${hourLabel(amber)}).`); return; }
    if (!changes.length) { setError("Change a number before reviewing."); return; }
    setError("");
    setOpen(true);
  };
  return (
    <Editor title="Edit thresholds" intro="Changing a number changes it everywhere it is used. You’ll see what it affects before you save." banner={error ? "Fix 1 field before you review." : ""} action="Review changes" onAction={reviewChanges}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <Card title="Support" action={null}>
            <div id="support" className="flex flex-col gap-3">
              <Choice label="Waiting turns amber after" value={amber} options={AMBER_OPTIONS} hint={amber === settings.amber ? "" : `Currently ${hourLabel(settings.amber)}.`} onChange={setAmber} />
              <Choice label="Waiting turns red after" value={red} options={RED_OPTIONS} error={error.startsWith("Red") ? error : ""} onChange={setRed} />
              <Choice label="Offer closing a request after no reply for" value={closeDays} options={CLOSE_OPTIONS} onChange={setCloseDays} />
            </div>
          </Card>
          <Card title="Payouts and earnings" action={null}>
            <div id="payouts" className="flex flex-col gap-3">
              <Choice label="A payout counts as stuck after" value={stuck} options={STUCK_OPTIONS} hint={stuck === settings.stuckMinutes ? "" : `Currently ${settings.stuckMinutes} minutes.`} onChange={setStuck} />
              <Choice label="A source is overdue after" value={source} options={SOURCE_OPTIONS} onChange={setSource} />
              <Choice label="An escalated review needs an answer within" value={review} options={REVIEW_OPTIONS} onChange={setReview} />
            </div>
          </Card>
          <Card title="Integrations" action={null}>
            <div id="integrations" className="flex flex-col gap-3">
              <Choice label="A credential is expiring soon" value={credential} options={DAY_OPTIONS} onChange={setCredential} />
              <Choice label="An API key needs rotating after" value={keyMonths} options={MONTH_OPTIONS} onChange={setKeyMonths} />
              <Choice label="A webhook is failing after" value={webhook} options={FAIL_OPTIONS} onChange={setWebhook} />
            </div>
          </Card>
          <Card title="Funding" action={null}>
            <div id="funding"><Choice label="An unmatched transfer needs attention after" value={unmatched} options={UNMATCHED_OPTIONS} onChange={setUnmatched} /></div>
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card title="What staff will see" action={null}>
            <p className="text-[13px] text-secondary">The Support waiting column with these numbers.</p>
            {WAIT_SAMPLES.map((sample) => {
              const tone = sample.minutes < amber * 60 ? "neutral" : sample.minutes < red * 60 ? "warning" : "danger";
              const word = tone === "neutral" ? "Grey" : tone === "warning" ? "Amber" : "Red";
              return <div key={sample.label} className="flex items-center justify-between border-t border-divider py-3 text-[13px]"><span>{word}</span><Badge tone={tone}>{sample.label}</Badge></div>;
            })}
          </Card>
          <Card title="What it affects" action={null}>
            <Row label="Support queue" value={supportChanged ? "2 requests change colour" : "No change"} />
            <Row label="Transactions" value={payoutChanged ? "1 payout stops showing as stuck" : "No change"} />
            <Row label="Everything else" value={changes.some((item) => /credential|API key|webhook|unmatched/i.test(item.label)) ? "Those reviews use the new numbers" : "No change"} />
          </Card>
        </div>
      </div>
      {open ? (
        <Dialog title="Save thresholds" subtitle={`${changes.length} number${changes.length === 1 ? "" : "s"} change`} onClose={() => setOpen(false)}>
          <div className="rounded-xl border border-border">
            {changes.map((item) => <div key={item.label} className="flex items-center justify-between gap-3 border-t border-divider px-3 py-2 text-[13px] first:border-t-0"><span>{item.label}</span><span className="font-medium">{item.from} → {item.to}</span></div>)}
          </div>
          <Callout tone="warning" title="What it affects">
            {supportChanged ? <li>2 requests in the Support queue change colour.</li> : null}
            {payoutChanged ? <li>1 payout stops showing as stuck.</li> : null}
            <li>Colours update straight away for everyone in this preview.</li>
          </Callout>
          <ReasonForm placeholder="Too many amber requests on weekday mornings" confirm="Save thresholds" onClose={() => setOpen(false)} onSave={() => {
            patch({ amber, red, closeDays, stuckMinutes: stuck, sourceHours: source, reviewHours: review, credentialDays: credential, keyMonths, webhookFailures: webhook, unmatchedHours: unmatched });
            toast({ title: "Thresholds saved", body: "Saved in this preview. Queues elsewhere keep their current colours until you refresh." });
            setOpen(false);
          }} />
        </Dialog>
      ) : null}
    </Editor>
  );
}

function MaintenanceDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const toast = useToast();
  const [start, setStart] = useState("5 Dec 2026, 01:00");
  const [end, setEnd] = useState("5 Dec 2026, 03:00");
  const [banner, setBanner] = useState("Wageet is being upgraded. Withdrawals will be back by 03:00 WAT.");
  return (
    <Dialog title="Schedule maintenance" subtitle="Employers and employees see a banner and can’t withdraw during the window." onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Starts (WAT)"><input className={inputClass} value={start} onChange={(event) => setStart(event.target.value)} /></Field>
        <Field label="Ends (WAT)"><input className={inputClass} value={end} onChange={(event) => setEnd(event.target.value)} /></Field>
      </div>
      <Field label="Banner message *"><textarea className={`${inputClass} h-20 py-2`} value={banner} onChange={(event) => setBanner(event.target.value)} /></Field>
      <p className="text-[12px] text-muted">An announcement for this window is already scheduled.</p>
      <ReasonForm placeholder="Planned system upgrade" confirm="Schedule window" requireText={banner.trim().length > 0} onClose={onClose} onSave={() => {
        patch({ maintenance: `${start}–${end.replace(/^.*?, /, "")} WAT`, announcement: settings.announcement });
        toast({ title: "Maintenance scheduled", body: "Scheduled in this preview. Employers and employees were not notified." });
        onClose();
      }} />
    </Dialog>
  );
}

function RetentionDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const toast = useToast();
  const [years, setYears] = useState(`${settings.auditYears} years`);
  const [hours, setHours] = useState(`${settings.exportHours} hours`);
  const nextHours = Number(hours.replace(/[^0-9]/g, "")) || settings.exportHours;
  const changed = nextHours !== settings.exportHours;
  return (
    <Dialog title="Edit retention" subtitle="How long Wageet keeps records and links." onClose={onClose}>
      <Field label="Audit log *"><input className={inputClass} value={years} onChange={(event) => setYears(event.target.value)} /></Field>
      <Field label="Export download links *"><input className={inputClass} value={hours} onChange={(event) => setHours(event.target.value)} /></Field>
      {changed ? <p className="-mt-1 text-[12px] text-muted">Currently {settings.exportHours} hours.</p> : null}
      {changed ? <Callout tone="info" title="What changes"><li>New export links last {nextHours} hours.</li><li>Links already created keep their original expiry.</li></Callout> : null}
      <p className="text-[12px] text-warning">These periods stay proposals until a legal team confirms them.</p>
      <ReasonForm placeholder="Finance needs more time to download reports" confirm="Save retention" onClose={onClose} onSave={() => {
        patch({ auditYears: Number(years.replace(/[^0-9]/g, "")) || settings.auditYears, exportHours: nextHours });
        toast({ title: "Retention updated", body: "Updated in this preview. Nothing was deleted." });
        onClose();
      }} />
    </Dialog>
  );
}

function PauseDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const toast = useToast();
  const [message, setMessage] = useState(settings.pauseMessage);
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  return (
    <Dialog title="Pause all withdrawals" subtitle="Across all 128 organisations and about 12,480 employees" onClose={onClose}>
      <Callout tone="danger" title="What changes">
        <li>Every new withdrawal is blocked straight away.</li>
        <li>14 withdrawals already in progress finish normally.</li>
        <li>Employers and employees see the banner below.</li>
        <li>Earnings and balances are not affected.</li>
      </Callout>
      <Field label="Message people see *" error={!message.trim() ? error : ""}><textarea className={`${inputClass} h-20 py-2`} value={message} onChange={(event) => setMessage(event.target.value)} /></Field>
      <Field label="Reason *" error={error}><input className={inputClass} placeholder="Delays at the payout partner" value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
      <p className="text-[12px] text-muted">{AUDIT_NOTE}</p>
      <Field label="Type PAUSE to confirm *"><input className={inputClass} value={typed} onChange={(event) => setTyped(event.target.value)} /></Field>
      <p className="text-[12px] text-muted">This stops money moving for everyone, so it needs a typed confirmation.</p>
      <div className="flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button kind="primary" onClick={() => { if (!message.trim() || !reason.trim() || typed.trim().toUpperCase() !== "PAUSE") { setError("Add the message, a reason, and type PAUSE."); return; } patch({ withdrawalsPaused: true, pauseMessage: message.trim(), pausedAt: STAMP, pauseLog: [{ title: "Withdrawals paused", at: STAMP, detail: `Shai Hulud · Super admin · ${reason.trim()}` }, ...settings.pauseLog] }); toast({ title: "Withdrawals paused", body: "Recorded in this preview. Live withdrawals were not paused." }); onClose(); }}>Pause withdrawals</Button>
      </div>
    </Dialog>
  );
}

function ResumeDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const toast = useToast();
  return (
    <Dialog title="Resume withdrawals" subtitle={`Paused since ${settings.pausedAt || STAMP}`} onClose={onClose}>
      <Callout tone="success" title="What changes">
        <li>New withdrawals work again straight away.</li>
        <li>The banner is removed for employers and employees.</li>
        <li>Withdrawals people tried while paused are not processed automatically. They can try again.</li>
      </Callout>
      <ReasonForm placeholder="Partner restored" confirm="Resume withdrawals" onClose={onClose} onSave={(reason) => { patch({ withdrawalsPaused: false, pauseLog: [{ title: "Withdrawals resumed", at: STAMP, detail: `Shai Hulud · Super admin · ${reason}` }, ...settings.pauseLog] }); toast({ title: "Withdrawals resumed", body: "Recorded in this preview. Live withdrawals were not resumed." }); onClose(); }} />
    </Dialog>
  );
}

function RouteDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const toast = useToast();
  return (
    <Dialog title="Pause Primary payout partner" subtitle="New payouts move to the Backup payout partner" onClose={onClose}>
      <Callout tone="warning" title="What changes">
        <li>New payouts use the backup route from now.</li>
        <li>Payouts already sent to the primary partner finish there.</li>
        <li>The backup route has not handled live payouts in the last 24 hours.</li>
      </Callout>
      <ReasonForm placeholder="Delays at the partner" confirm="Pause route" onClose={onClose} onSave={(reason) => { patch({ routePaused: true, routeAt: STAMP, routeReason: reason, pauseLog: [{ title: "Payout route paused", at: STAMP, detail: `Shai Hulud · Super admin · ${reason}` }, ...settings.pauseLog] }); toast({ title: "Payout route paused", body: "Recorded in this preview. No payout partner was contacted." }); onClose(); }} />
    </Dialog>
  );
}

function ResumeRouteDialog({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const toast = useToast();
  return (
    <Dialog title="Resume Primary payout partner" subtitle="New payouts use the Primary payout partner again" onClose={onClose}>
      <Callout tone="success" title="What changes">
        <li>New payouts use the primary route from now.</li>
        <li>Payouts already on the backup route finish there.</li>
        <li>The primary route is active again in this preview.</li>
      </Callout>
      <ReasonForm placeholder="Partner confirmed it is fixed" confirm="Resume route" onClose={onClose} onSave={(reason) => { patch({ routePaused: false, routeReason: "", pauseLog: [{ title: "Payout route resumed", at: STAMP, detail: `Shai Hulud · Super admin · ${reason}` }, ...settings.pauseLog] }); toast({ title: "Payout route resumed", body: "Recorded in this preview. No payout partner was contacted." }); onClose(); }} />
    </Dialog>
  );
}

function Editor({ title, intro, banner, action, onAction, children }: { title: string; intro: string; banner?: string; action: string; onAction: () => void; children: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-4">
      {banner ? <p className="rounded-xl bg-error-bg px-3 py-2 text-[13px] font-medium text-error">{banner}</p> : null}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-semibold leading-9">{title}</h1>
          <p className="mt-1 max-w-[680px] text-[15px] leading-[19px] text-secondary">{intro}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/settings" className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">Cancel</Link>
          <Button kind="primary" onClick={onAction}>{action}</Button>
        </div>
      </div>
      {children}
    </div>
  );
}

function ReadOnly({ title }: { title: string }) {
  return (
    <div className="flex w-full flex-col gap-3">
      <h1 className="text-[32px] font-semibold leading-9">{title}</h1>
      <p className="text-[13px] text-secondary">You can read platform settings. Changing them needs a super admin.</p>
      <Link href="/settings" className="inline-flex h-10 w-fit items-center rounded-full border border-border px-4 text-[14px] font-medium">Back to settings</Link>
    </div>
  );
}

function Card({ title, action, children }: { title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-outline p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[20px] font-semibold">{title}</h2>
        {action}
      </div>
      <div className="mt-3 flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider py-3 text-[13px]"><span className="text-secondary">{label}</span><span className="text-right font-medium">{value}</span></div>;
}

function Threshold({ label, note, value }: { label: string; note: string; value: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-divider py-3">
      <div><p className="text-[13px] font-medium">{label}</p><p className="text-[12px] text-muted">{note}</p></div>
      <p className="text-[13px] font-medium">{value}</p>
    </div>
  );
}

function Choice({ label, value, options, hint, error, onChange }: { label: string; value: number; options: { value: number; label: string }[]; hint?: string; error?: string; onChange: (value: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);
  const current = options.find((option) => option.value === value)?.label ?? String(value);
  return (
    <div className="relative" ref={ref}>
      <p className="text-[13px] font-medium">{label}</p>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((item) => !item)} className={`mt-1.5 flex h-11 w-full items-center justify-between rounded-xl border bg-white px-3 text-[13px] ${error ? "border-error" : "border-border"}`}>
        {current}
        <Image src="/icons/imgIconsPackDown.svg" alt="" width={16} height={16} unoptimized />
      </button>
      {open ? (
        <div id={id} role="menu" className="absolute z-30 mt-1 w-full rounded-xl border border-border bg-white p-1 shadow-md">
          {options.map((option) => (
            <button key={option.label} type="button" role="menuitem" onClick={() => { onChange(option.value); setOpen(false); }} className={`flex min-h-9 w-full items-center justify-between rounded-lg px-2 text-left text-[13px] ${option.value === value ? "bg-selected font-medium text-active" : "hover:bg-subtle"}`}>
              {option.label}
              {option.value === value ? <span aria-hidden>✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
      {hint ? <p className="mt-1 text-[12px] text-muted">{hint}</p> : null}
      {error ? <p className="mt-1 text-[12px] text-error">{error}</p> : null}
    </div>
  );
}

function Dialog({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" className="max-h-[90vh] w-full max-w-[560px] overflow-auto rounded-[18px] border border-border bg-white p-5" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[20px] font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full bg-inset px-3 text-[13px] font-medium">Close</button>
        </div>
        {subtitle ? <p className="mt-1 text-[13px] text-secondary">{subtitle}</p> : null}
        <div className="mt-3 flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}

function Callout({ tone, title, children }: { tone: "warning" | "danger" | "success" | "info"; title: string; children: ReactNode }) {
  const styles = { warning: "bg-warning-bg", danger: "bg-error-bg", success: "bg-success-bg", info: "bg-info-bg" }[tone];
  return (
    <div className={`rounded-xl px-3 py-3 text-[13px] ${styles}`}>
      <p className="font-medium">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-4">{children}</ul>
    </div>
  );
}

function ReasonForm({ placeholder, confirm, onClose, onSave, requireText = true }: { placeholder: string; confirm: string; onClose: () => void; onSave: (reason: string) => void; requireText?: boolean }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  return (
    <>
      <Field label="Reason *" error={error}><input className={inputClass} placeholder={placeholder} value={reason} onChange={(event) => setReason(event.target.value)} /></Field>
      <p className="text-[12px] text-muted">{AUDIT_NOTE}</p>
      <div className="flex justify-end gap-2">
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        <Button kind="primary" onClick={() => { if (!reason.trim() || !requireText) { setError(requireText ? "Add a reason." : "Add the banner message and a reason."); return; } onSave(reason.trim()); }}>{confirm}</Button>
      </div>
    </>
  );
}

function durationLabel(minutes: number) {
  if (minutes === 60) return "1 hour";
  if (minutes === 1440) return "24 hours";
  return `${minutes} minutes`;
}

function hourLabel(hours: number) {
  if (hours === 0.75) return "45 minutes";
  if (hours === 1) return "1 hour";
  return `${hours} hours`;
}

function isAfterSnapshot(value: string) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const match = value.match(/(\d{1,2}) ([A-Za-z]{3}) (\d{4})/);
  if (!match) return false;
  const month = months.indexOf(match[2]);
  if (month < 0) return false;
  const date = new Date(Number(match[3]), month, Number(match[1]));
  return date.getTime() >= new Date(2026, 10, 29).getTime();
}

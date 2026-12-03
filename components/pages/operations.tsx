"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { downloadCsv, naira, paginate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import { Badge, Button, DataTable, EmptyState, Field, inputClass, Modal, PageIntro, Pagination, Panel, SearchField, SelectFilter, Tabs, useToast } from "@/components/ui";

function orgName(list: { id: string; name: string }[], id: string) {
  return list.find((item) => item.id === id)?.name ?? id;
}

export function EarningsRecordsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [tab, setTab] = useState("all");
  const [status, setStatus] = useState("All statuses");
  const [source, setSource] = useState("All sources");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const rows = store.batches.filter((batch) => {
    const name = orgName(store.organisations, batch.orgId);
    const tabOk = tab === "all" || (tab === "attention" && batch.status === "Needs attention") || (tab === "awaiting" && batch.status === "Awaiting confirmation");
    return tabOk && (status === "All statuses" || batch.status === status) && (source === "All sources" || batch.source === source) && `${batch.id} ${name}`.toLowerCase().includes(query.toLowerCase());
  });
  const paged = paginate(rows, page, 6);
  return (
    <Directory title="Earnings records" intro="Employer earnings batches submitted to Wageet." tabs={[{ id: "all", label: "All batches" }, { id: "attention", label: "Needs attention" }, { id: "awaiting", label: "Awaiting confirmation" }]} tab={tab} setTab={(value) => { setTab(value); setPage(1); }} onExport={() => { downloadCsv("earnings-records.csv", [["Batch", "Organisation", "Source", "Amount", "Status"], ...rows.map((batch) => [batch.id, batch.orgId, batch.source, batch.amount, batch.status])]); toast({ title: "Export ready", body: "Local preview download." }); }}>
      <Filters query={query} setQuery={setQuery} placeholder="Search batch or organisation">
        <SelectFilter label="Status" value={status} options={["All statuses", "Confirmed", "Needs attention", "Awaiting confirmation"]} onChange={setStatus} />
        <SelectFilter label="Source" value={source} options={["All sources", "Payroll sync", "Salary accrual", "Manual upload"]} onChange={setSource} />
      </Filters>
      {paged.total === 0 ? <EmptyState title={tab === "attention" ? "Nothing needs attention" : "No results"} body="No batches match these filters." /> : (
        <DataTable columns={["Batch", "Organisation", "Source", "Earning period", "Confirmed amount", "Status", "Submitted", ""]}>
          {paged.slice.map((batch) => (
            <tr key={batch.id} className="border-b border-divider text-[13px]">
              <td className="px-3 py-3 font-medium"><Link href={`/earnings/records/${batch.id}`}>{batch.id}</Link></td>
              <td className="px-3 py-3">{orgName(store.organisations, batch.orgId)}</td>
              <td className="px-3 py-3">{batch.source}</td>
              <td className="px-3 py-3">{batch.period}</td>
              <td className="px-3 py-3">{naira(batch.amount)}</td>
              <td className="px-3 py-3"><Badge tone={batch.status === "Confirmed" ? "ok" : batch.status === "Needs attention" ? "danger" : "warning"}>{batch.status}</Badge></td>
              <td className="px-3 py-3">{batch.submitted}</td>
              <td className="px-3 py-3"><Link href={`/earnings/records/${batch.id}`}>Open</Link></td>
            </tr>
          ))}
        </DataTable>
      )}
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
    </Directory>
  );
}

export function EarningsRecordDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const batch = store.batches.find((item) => item.id === id);
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"notify" | "return" | "rerun" | null>(null);
  if (!batch) return <EmptyState title="Batch not found" body="This earnings record is not in the preview." />;
  const org = orgName(store.organisations, batch.orgId);
  const role = store.session!.role;
  const run = () => {
    if (!note.trim()) return;
    const result = mode === "notify" ? store.notifyEmployer(batch.orgId, note) : store.updateBatch(batch.id, mode === "return" ? "Awaiting confirmation" : "Confirmed", note);
    toast({ title: result.ok ? "Recorded in preview" : "Not done", body: result.message, tone: result.ok ? "ok" : "error" });
    if (result.ok) setMode(null);
  };
  return (
    <div className="space-y-4">
      <PageIntro title={batch.id} intro={`${org} · ${batch.source}`} actions={<>
        {can(role, "earnings.notify") ? <Button kind="secondary" onClick={() => setMode("notify")}>Notify employer</Button> : null}
        {can(role, "earnings.return") ? <Button kind="quiet" onClick={() => setMode("return")}>Return batch</Button> : null}
        {can(role, "earnings.revalidate") ? <Button kind="primary" onClick={() => setMode("rerun")}>Re-run validation</Button> : null}
      </>} />
      <div className="grid gap-3 lg:grid-cols-3">
        <Panel><p className="text-[12px] text-secondary">Confirmed amount</p><p className="text-[24px] font-semibold">{naira(batch.amount)}</p></Panel>
        <Panel><p className="text-[12px] text-secondary">Status</p><p className="mt-1"><Badge tone={batch.status === "Confirmed" ? "ok" : "warning"}>{batch.status}</Badge></p></Panel>
        <Panel><p className="text-[12px] text-secondary">Submitted</p><p className="font-medium">{batch.submitted}</p></Panel>
      </div>
      <Panel>
        <h2 className="font-semibold">Validation results</h2>
        <p className="mt-2 text-[13px] text-secondary">{batch.issue ?? "Rows that can be matched are confirmed. Employees keep their last confirmed earnings until a new batch is accepted."}</p>
      </Panel>
      {mode ? <ReasonModal title={mode === "notify" ? "Notify employer" : mode === "return" ? "Return batch" : "Re-run validation"} note={note} setNote={setNote} onClose={() => setMode(null)} onConfirm={run} /> : null}
    </div>
  );
}

export function EarningsSourcesPage() {
  const store = useAdmin();
  const toast = useToast();
  const [health, setHealth] = useState("All health states");
  const [method, setMethod] = useState("All methods");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const rows = store.sources.filter((source) => (health === "All health states" || source.health === health) && (method === "All methods" || source.method === method) && orgName(store.organisations, source.orgId).toLowerCase().includes(query.toLowerCase()));
  const paged = paginate(rows, page, 6);
  return (
    <Directory title="Earnings sources" intro="How each organisation sends earnings into Wageet." onExport={() => { downloadCsv("earnings-sources.csv", [["Organisation", "Method", "Health", "Records"], ...rows.map((source) => [source.orgId, source.method, source.health, source.records])]); toast({ title: "Export ready", body: "Local preview download." }); }}>
      <Filters query={query} setQuery={setQuery} placeholder="Search organisation">
        <SelectFilter label="Health" value={health} options={["All health states", "Healthy", "Overdue", "Needs attention", "Paused"]} onChange={setHealth} />
        <SelectFilter label="Method" value={method} options={["All methods", "Payroll sync", "Salary accrual", "Manual upload"]} onChange={setMethod} />
      </Filters>
      {paged.total === 0 ? <EmptyState title="Nothing needs attention" body="No sources match these filters." /> : (
        <DataTable columns={["Organisation", "Method", "Expected update", "Last successful", "Health", "Records posted", ""]}>
          {paged.slice.map((source) => (
            <tr key={source.id} className="border-b border-divider text-[13px]">
              <td className="px-3 py-3 font-medium"><Link href={`/earnings/sources/${source.id}`}>{orgName(store.organisations, source.orgId)}</Link></td>
              <td className="px-3 py-3">{source.method}</td>
              <td className="px-3 py-3">{source.expected}</td>
              <td className="px-3 py-3">{source.lastSuccess}</td>
              <td className="px-3 py-3"><Badge tone={source.health === "Healthy" ? "ok" : source.health === "Paused" ? "neutral" : "danger"}>{source.health}</Badge></td>
              <td className="px-3 py-3">{source.records.toLocaleString()}</td>
              <td className="px-3 py-3"><Link href={`/earnings/sources/${source.id}`}>Open</Link></td>
            </tr>
          ))}
        </DataTable>
      )}
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
    </Directory>
  );
}

export function EarningsSourceDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const source = store.sources.find((item) => item.id === id);
  const [mode, setMode] = useState<"notify" | "resync" | "pause" | null>(null);
  const [note, setNote] = useState("");
  if (!source) return <EmptyState title="Source not found" body="This connection is not in the preview." />;
  const role = store.session!.role;
  return (
    <div className="space-y-4">
      <PageIntro title={orgName(store.organisations, source.orgId)} intro={`${source.method} · ${source.expected}`} actions={<>
        {can(role, "earnings.notify") ? <Button kind="secondary" onClick={() => setMode("notify")}>Notify employer</Button> : null}
        {can(role, "source.resync") ? <Button kind="quiet" onClick={() => setMode("resync")}>Re-sync now</Button> : null}
        {can(role, "source.pause") ? <Button kind="danger" onClick={() => setMode("pause")}>{source.health === "Paused" ? "Resume source" : "Pause source"}</Button> : null}
      </>} />
      <Panel><p>Last successful update {source.lastSuccess}. Health is {source.health}. {source.records.toLocaleString()} records posted.</p></Panel>
      {mode ? <ReasonModal title={mode === "notify" ? "Notify employer" : mode === "resync" ? "Re-sync now" : "Pause source"} note={note} setNote={setNote} onClose={() => setMode(null)} onConfirm={() => {
        const result = mode === "notify" ? store.notifyEmployer(source.orgId, note) : store.updateSource(source.id, mode === "pause" ? { health: source.health === "Paused" ? "Healthy" : "Paused" } : { health: "Healthy", lastSuccess: "3 Dec, now" }, note || mode);
        toast({ title: result.ok ? "Recorded in preview" : "Not done", body: result.message, tone: result.ok ? "ok" : "error" });
        if (result.ok) setMode(null);
      }} /> : null}
    </div>
  );
}

export function PayrollCyclesPage() {
  const store = useAdmin();
  const [status, setStatus] = useState("All cycle statuses");
  const [page, setPage] = useState(1);
  const rows = store.cycles.filter((cycle) => status === "All cycle statuses" || cycle.status === status);
  const paged = paginate(rows, page, 6);
  return (
    <Directory title="Payroll cycles" intro="Cut-offs, paydays and amounts still excluded from withdrawal.">
      <div className="p-3"><SelectFilter label="Cycle status" value={status} options={["All cycle statuses", "Open", "Closing", "Closed", "Needs attention"]} onChange={setStatus} /></div>
      <DataTable columns={["Organisation", "Earning period", "Payday", "Withdrawal cutoff", "Cycle status", "Pending excluded", "Variance"]}>
        {paged.slice.map((cycle) => (
          <tr key={cycle.id} className="border-b border-divider text-[13px]">
            <td className="px-3 py-3 font-medium">{orgName(store.organisations, cycle.orgId)}</td>
            <td className="px-3 py-3">{cycle.period}</td>
            <td className="px-3 py-3">{cycle.payday}</td>
            <td className="px-3 py-3">{cycle.cutoff}</td>
            <td className="px-3 py-3"><Badge tone={cycle.status === "Needs attention" ? "danger" : cycle.status === "Closed" ? "neutral" : "ok"}>{cycle.status}</Badge></td>
            <td className="px-3 py-3">{naira(cycle.pendingExcluded)}</td>
            <td className="px-3 py-3">{naira(cycle.variance)}</td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
    </Directory>
  );
}

export function BalancesPage() {
  const store = useAdmin();
  const [method, setMethod] = useState("All funding methods");
  const [pending, setPending] = useState("Any pending top-up");
  const [page, setPage] = useState(1);
  const rows = store.organisations.filter((org) => org.status !== "archived" && (method === "All funding methods" || org.fundingMethod === method) && (pending === "Any pending top-up" || (pending === "Has pending top-up" ? org.pendingTopUp !== "—" : org.pendingTopUp === "—")));
  const paged = paginate(rows, page, 6);
  return (
    <Directory title="Organisation balances" intro="Money employers have made available for employee withdrawals.">
      <div className="flex flex-wrap gap-2 p-3">
        <SelectFilter label="Funding method" value={method} options={["All funding methods", "Permanent account", "One-time transfer"]} onChange={setMethod} />
        <SelectFilter label="Pending top-up" value={pending} options={["Any pending top-up", "Has pending top-up", "No pending top-up"]} onChange={setPending} />
      </div>
      <DataTable columns={["Organisation", "Available balance", "Status", "Funding method", "Last deposit", "Pending top-up"]}>
        {paged.slice.map((org) => (
          <tr key={org.id} className="border-b border-divider text-[13px]">
            <td className="px-3 py-3 font-medium"><Link href={`/organisations/${org.id}`}>{org.name}</Link></td>
            <td className="px-3 py-3">{naira(org.balance)}</td>
            <td className="px-3 py-3"><Badge tone={org.fundingStatus === "Funded" ? "ok" : org.fundingStatus === "Low" ? "warning" : "neutral"}>{org.fundingStatus}</Badge></td>
            <td className="px-3 py-3">{org.fundingMethod}</td>
            <td className="px-3 py-3">{org.lastDeposit}</td>
            <td className="px-3 py-3">{org.pendingTopUp}</td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
    </Directory>
  );
}

export function AccountsPage() {
  const store = useAdmin();
  const [status, setStatus] = useState("All statuses");
  const [page, setPage] = useState(1);
  const rows = store.accounts.filter((account) => status === "All statuses" || account.status === status);
  const paged = paginate(rows, page, 6);
  return (
    <Directory title="Funding accounts" intro="Permanent accounts employers pay into.">
      <div className="p-3"><SelectFilter label="Status" value={status} options={["All statuses", "Active", "Pending", "Restricted"]} onChange={setStatus} /></div>
      {paged.total === 0 ? <EmptyState title="No accounts" body="No funding accounts match this status." /> : (
        <DataTable columns={["Organisation", "Account name", "Banks", "Status", "Last credit"]}>
          {paged.slice.map((account) => (
            <tr key={account.id} className="border-b border-divider text-[13px]">
              <td className="px-3 py-3 font-medium">{orgName(store.organisations, account.orgId)}</td>
              <td className="px-3 py-3">{account.accountName}</td>
              <td className="px-3 py-3">{account.banks}</td>
              <td className="px-3 py-3"><Badge tone={account.status === "Active" ? "ok" : "warning"}>{account.status}</Badge></td>
              <td className="px-3 py-3">{account.lastCredit}</td>
            </tr>
          ))}
        </DataTable>
      )}
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
    </Directory>
  );
}

export function TransactionsPage() {
  const store = useAdmin();
  const toast = useToast();
  const [type, setType] = useState("All types");
  const [cycle, setCycle] = useState("All pay cycles");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const rows = store.transactions.filter((item) => (type === "All types" || item.type === type) && (cycle === "All pay cycles" || item.cycle === cycle) && `${item.id} ${item.person}`.toLowerCase().includes(query.toLowerCase()));
  const paged = paginate(rows, page, 6);
  return (
    <Directory title="All transactions" intro="Withdrawals and funding credits across the platform." onExport={() => { downloadCsv("transactions.csv", [["Reference", "Person", "Amount", "Status"], ...rows.map((item) => [item.id, item.person, item.amount, item.status])]); toast({ title: "Export ready", body: "Local preview download." }); }}>
      <Filters query={query} setQuery={setQuery} placeholder="Search reference or person">
        <SelectFilter label="Type" value={type} options={["All types", "Withdrawal", "Funding"]} onChange={setType} />
        <SelectFilter label="Pay cycle" value={cycle} options={["All pay cycles", "Nov 2026"]} onChange={setCycle} />
      </Filters>
      <DataTable columns={["Reference", "Employee / organisation", "Requested (WAT)", "Amount", "Status", ""]}>
        {paged.slice.map((item) => (
          <tr key={item.id} className="border-b border-divider text-[13px]">
            <td className="px-3 py-3 font-medium"><Link href={`/transactions/${item.id}`}>{item.id}</Link><span className="block text-[12px] text-muted">{item.type}</span></td>
            <td className="px-3 py-3">{item.person}<span className="block text-[12px] text-muted">{orgName(store.organisations, item.orgId)}</span></td>
            <td className="px-3 py-3">{item.requested}</td>
            <td className="px-3 py-3">{naira(item.amount)}</td>
            <td className="px-3 py-3"><Badge tone={item.status === "Paid" || item.status === "Received" ? "ok" : item.status === "Failed" ? "danger" : "warning"}>{item.status}</Badge></td>
            <td className="px-3 py-3"><Link href={`/transactions/${item.id}`}>Open</Link></td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={paged.page} pages={paged.pages} total={paged.total} onPage={setPage} />
    </Directory>
  );
}

export function TransactionDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const item = store.transactions.find((entry) => entry.id === id);
  if (!item) return <EmptyState title="Transaction not found" body="This reference is not in the preview." />;
  return (
    <div className="space-y-4">
      <PageIntro title={item.id} intro={`${item.type} · ${item.person}`} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel><p className="text-[12px] text-secondary">Amount</p><p className="text-[28px] font-semibold">{naira(item.amount)}</p></Panel>
        <Panel><p className="text-[12px] text-secondary">Status</p><Badge tone={item.status === "Failed" ? "danger" : "ok"}>{item.status}</Badge></Panel>
        <Panel><p className="text-[12px] text-secondary">Organisation</p><p className="font-medium">{orgName(store.organisations, item.orgId)}</p></Panel>
      </div>
      <Panel><p className="text-[13px] text-secondary">Requested {item.requested} in the {item.cycle} cycle. This record is preview data and does not confirm a bank payout.</p></Panel>
    </div>
  );
}

export function ReconciliationPage() {
  const store = useAdmin();
  const toast = useToast();
  const [kind, setKind] = useState("All issue types");
  const [target, setTarget] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const rows = store.recon.filter((item) => item.status === "Open" && (kind === "All issue types" || item.kind === kind));
  return (
    <Directory title="Reconciliation" intro="Items that need a person before money movement can continue.">
      <div className="p-3"><SelectFilter label="Issue type" value={kind} options={["All issue types", "Review", "Unmatched", "Stuck payout"]} onChange={setKind} /></div>
      {rows.length === 0 ? <EmptyState title="Nothing needs action" body="Open reconciliation items will appear here." /> : (
        <DataTable columns={["Issue", "Reference", "Organisation", "Raised by", "Amount", "Opened", ""]}>
          {rows.map((item) => (
            <tr key={item.id} className="border-b border-divider text-[13px]">
              <td className="px-3 py-3 font-medium">{item.issue}</td>
              <td className="px-3 py-3">{item.reference}</td>
              <td className="px-3 py-3">{orgName(store.organisations, item.orgId)}</td>
              <td className="px-3 py-3">{item.raisedBy}</td>
              <td className="px-3 py-3">{naira(item.amount)}</td>
              <td className="px-3 py-3">{item.opened}</td>
              <td className="px-3 py-3">{can(store.session!.role, item.kind === "Unmatched" ? "funding.match" : "recon.resolve") ? <Button kind="quiet" className="h-9" onClick={() => setTarget(item.id)}>Resolve</Button> : null}</td>
            </tr>
          ))}
        </DataTable>
      )}
      {target ? <ReasonModal title="Resolve item" note={note} setNote={setNote} onClose={() => setTarget(null)} onConfirm={() => { const result = store.resolveRecon(target, note || "Resolved in preview"); toast({ title: result.ok ? "Marked resolved" : "Not resolved", body: result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setTarget(null); }} /> : null}
    </Directory>
  );
}

function Directory({ title, intro, children, tabs, tab, setTab, onExport }: { title: string; intro: string; children: React.ReactNode; tabs?: { id: string; label: string }[]; tab?: string; setTab?: (id: string) => void; onExport?: () => void }) {
  return (
    <div className="space-y-4">
      <PageIntro title={title} intro={intro} actions={onExport ? <Button kind="secondary" onClick={onExport}>Export</Button> : null} />
      {tabs && tab && setTab ? <Tabs tabs={tabs} value={tab} onChange={setTab} /> : null}
      <Panel className="p-0">{children}</Panel>
    </div>
  );
}

function Filters({ query, setQuery, placeholder, children }: { query: string; setQuery: (value: string) => void; placeholder: string; children?: React.ReactNode }) {
  return <div className="flex flex-col gap-2 p-3 lg:flex-row lg:items-center"><SearchField value={query} onChange={setQuery} placeholder={placeholder} />{children}</div>;
}

function ReasonModal({ title, note, setNote, onClose, onConfirm }: { title: string; note: string; setNote: (value: string) => void; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal title={title} description="This stays in the local preview. Wageet systems are not changed." onClose={onClose}>
      <Field label="Note" error={note.trim() ? undefined : "Add a note so the audit entry is useful."}><textarea className={`${inputClass} h-24 py-2`} value={note} onChange={(event) => setNote(event.target.value)} /></Field>
      <div className="mt-3 flex justify-end gap-2"><Button kind="quiet" onClick={onClose}>Cancel</Button><Button kind="primary" onClick={onConfirm}>Confirm</Button></div>
    </Modal>
  );
}

export function SupportPage() {
  const store = useAdmin();
  const [topic, setTopic] = useState("All topics");
  const [assignee, setAssignee] = useState("All assignees");
  const [query, setQuery] = useState("");
  const rows = store.tickets.filter((ticket) => ticket.status !== "Closed" && (topic === "All topics" || ticket.topic === topic) && (assignee === "All assignees" || ticket.assignee === assignee) && `${ticket.subject} ${ticket.requester} ${ticket.id}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <Directory title="Support" intro="Requests waiting for a Wageet reply.">
      <Filters query={query} setQuery={setQuery} placeholder="Search request or requester">
        <SelectFilter label="Topic" value={topic} options={["All topics", "Withdrawal", "Funding & payouts", "Team & connections", "Access"]} onChange={setTopic} />
        <SelectFilter label="Assignee" value={assignee} options={["All assignees", ...Array.from(new Set(store.tickets.map((ticket) => ticket.assignee)))]} onChange={setAssignee} />
      </Filters>
      {rows.length === 0 ? <EmptyState title="Nothing needs a reply" body="New requests will show up here." /> : (
        <DataTable columns={["Request", "Requester", "Topic", "Assigned to", "Priority", "Waiting"]}>
          {rows.map((ticket) => (
            <tr key={ticket.id} className="border-b border-divider text-[13px]">
              <td className="px-3 py-3 font-medium"><Link href={`/support/${ticket.id}`}>{ticket.subject}</Link><span className="block text-[12px] text-muted">{ticket.id}</span></td>
              <td className="px-3 py-3">{ticket.requester}<span className="block text-[12px] text-muted">{ticket.requesterRole}</span></td>
              <td className="px-3 py-3">{ticket.topic}</td>
              <td className="px-3 py-3">{ticket.assignee}</td>
              <td className="px-3 py-3"><Badge tone={ticket.priority === "High" ? "danger" : "neutral"}>{ticket.priority}</Badge></td>
              <td className="px-3 py-3">{ticket.waiting}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </Directory>
  );
}

export function SupportDetail() {
  const { id } = useParams<{ id: string }>();
  const store = useAdmin();
  const toast = useToast();
  const ticket = store.tickets.find((item) => item.id === id);
  const [reply, setReply] = useState("");
  const [assignee, setAssignee] = useState(ticket?.assignee ?? "Unassigned");
  if (!ticket) return <EmptyState title="Request not found" body="This support request is not in the preview." />;
  const role = store.session!.role;
  return (
    <div className="space-y-4">
      <PageIntro title={ticket.subject} intro={`${ticket.id} · ${ticket.requesterRole}`} />
      <Panel><p className="text-[14px]">{ticket.body}</p><p className="mt-2 text-[12px] text-muted">Waiting {ticket.waiting} · {ticket.topic}</p></Panel>
      {can(role, "support.assign") ? (
        <Panel>
          <Field label="Assign to">
            <select className={inputClass} value={assignee} onChange={(event) => setAssignee(event.target.value)}>
              {["Unassigned", "Tolu Adeyemi", "Chinwe Obi", "Amina Yusuf"].map((name) => <option key={name}>{name}</option>)}
            </select>
          </Field>
          <Button className="mt-3" kind="secondary" onClick={() => { const result = store.assignTicket(ticket.id, assignee); toast({ title: result.ok ? "Assignee updated" : "Not assigned", body: result.message, tone: result.ok ? "ok" : "error" }); }}>Save assignee</Button>
        </Panel>
      ) : null}
      {can(role, "support.reply") ? (
        <Panel>
          <Field label="Reply"><textarea className={`${inputClass} h-28 py-2`} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a reply" /></Field>
          <Button className="mt-3" kind="primary" onClick={() => { if (!reply.trim()) { toast({ title: "Write a reply first", tone: "error" }); return; } const result = store.replyTicket(ticket.id, reply); toast({ title: result.ok ? "Reply saved in preview" : "Not sent", body: result.message, tone: result.ok ? "ok" : "error" }); if (result.ok) setReply(""); }}>Send reply</Button>
        </Panel>
      ) : <p className="text-[13px] text-muted">Your role can view this request. Replies need support access.</p>}
    </div>
  );
}

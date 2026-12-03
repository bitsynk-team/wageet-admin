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

export { EarningsRecordsPage, EarningsRecordDetail, EarningsSourcesPage, EarningsSourceDetail, PayrollCyclesPage } from "./earnings";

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

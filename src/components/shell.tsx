"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Icon, Wordmark } from "./icon";
import { backHref, navigation, titleForPath } from "@/lib/navigation";
import { canView, ROLE_LABEL } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";
import type { NavItem } from "@/lib/navigation";

function itemActive(pathname: string, item: NavItem) {
  if (item.href) return pathname === item.href || pathname.startsWith(`${item.href}/`);
  return item.children?.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`)) ?? false;
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { session, signOut } = useAdmin();
  const router = useRouter();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  if (!session) return null;
  return (
    <div className="flex h-full w-[240px] flex-col bg-canvas">
      <div className="flex h-14 items-center justify-between border-b border-divider px-3">
        <Wordmark />
        <span className="text-[10px] tracking-[0.4px] text-muted">INTERNAL</span>
      </div>
      <div className="flex h-20 items-center gap-2 px-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-selected">
          <Icon name="policiesMark" tone="active" />
        </span>
        <span>
          <span className="block text-[14px] font-medium leading-5 text-green">Wageet admin</span>
          <span className="block text-[12px] leading-4 text-context">All organisations</span>
        </span>
      </div>
      <div className="mx-3 h-px bg-divider" />
      <nav className="flex-1 overflow-y-auto" aria-label="Primary">
        {navigation.map((group) => (
          <div key={group.label} className="border-b border-divider p-3">
            <p className="mb-2 px-2 text-[10px] tracking-[0.4px] text-group uppercase">{group.label}</p>
            <div className="flex flex-col gap-0.5">
              {group.items.filter((item) => canView(session.role, item.module)).map((item) => {
                const active = itemActive(pathname, item);
                const expanded = openGroups[item.label] ?? active;
                if (item.children) {
                  return (
                    <div key={item.label}>
                      <button type="button" onClick={() => setOpenGroups((current) => ({ ...current, [item.label]: !expanded }))} className={`flex h-8 w-full items-center gap-2 rounded-lg px-3 text-[12px] ${active ? "bg-white font-medium text-active shadow-[0_1px_1.5px_rgba(0,0,0,0.05)]" : "text-muted"}`}>
                        <Icon name={item.icon} tone={active ? "active" : "muted"} />
                        <span className="flex-1 text-left">{item.label}</span>
                        <Image src="/icons/imgIconsPackDown.svg" alt="" width={12} height={12} unoptimized className={expanded ? "rotate-180" : ""} />
                      </button>
                      {expanded ? (
                        <div className="mt-0.5 flex flex-col">
                          {item.children.map((child) => {
                            const childActive = pathname === child.href;
                            return (
                              <Link key={child.href} href={child.href} onClick={onNavigate} className={`flex h-8 items-center rounded-lg pl-12 pr-3 text-[12px] ${childActive ? "bg-white font-medium text-active shadow-[0_1px_1.5px_rgba(0,0,0,0.05)]" : "text-muted"}`}>
                                {child.label}
                              </Link>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                }
                return (
                  <Link key={item.label} href={item.href ?? "/dashboard"} onClick={onNavigate} className={`flex h-8 items-center gap-2 rounded-lg px-3 text-[12px] ${active ? "bg-white font-medium text-active shadow-[0_1px_1.5px_rgba(0,0,0,0.05)]" : "text-muted"}`}>
                    <Icon name={item.icon} tone={active ? "active" : "muted"} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-divider p-3">
        <button type="button" onClick={() => { signOut(); router.push("/sign-in"); }} className="flex h-12 w-full items-center gap-2 rounded-xl bg-white p-2 text-left">
          <span className="flex size-7 items-center justify-center rounded-full bg-selected text-[12px] font-medium text-green">{session.initials}</span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium">{session.name}</span>
            <span className="block truncate text-[11px] text-muted">{session.title}</span>
          </span>
        </button>
      </div>
    </div>
  );
}

function ServiceStatusModal({ onClose }: { onClose: () => void }) {
  const services = ["Payout delivery", "Bank verification", "Payroll sync", "Salary accrual", "Email & OTP"];
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/30 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="service-status-title" className="w-full max-w-[440px] rounded-[18px] bg-white p-5 shadow-lg" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="service-status-title" className="text-[20px] font-semibold leading-7">Service status</h2>
          <button type="button" onClick={onClose} className="inline-flex h-8 items-center rounded-full border border-border px-3 text-[13px] font-medium">Close</button>
        </div>
        <p className="mt-1 text-[13px] text-secondary">Availability across Wageet.</p>
        <ul className="mt-3">
          {services.map((name) => (
            <li key={name} className="flex items-center justify-between border-b border-divider py-3 text-[13px]">
              <span>{name}</span>
              <span className="inline-flex h-[23px] items-center rounded-xl bg-success-bg px-2 text-[11px] font-medium text-success">Operational</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12px] text-secondary">Last checked 10:42 WAT</p>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { session } = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const title = titleForPath(pathname);
  const header = useMemo(() => title, [title]);

  if (!session) {
    return <div className="min-h-screen bg-canvas">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      <aside className="hidden lg:block lg:h-screen lg:sticky lg:top-0"><SidebarBody /></aside>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/30" onClick={() => setMobileOpen(false)} />
          <div className="relative h-full w-[240px] bg-canvas shadow-xl"><SidebarBody onNavigate={() => setMobileOpen(false)} /></div>
        </div>
      ) : null}
      <div className="min-w-0 flex-1 p-2 sm:p-3">
        <div className="flex min-h-[calc(100vh-1rem)] flex-col overflow-hidden rounded-2xl border border-outline bg-white sm:min-h-[calc(100vh-1.5rem)]">
          <header className="flex h-16 items-center justify-between gap-3 border-b border-outline px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <button type="button" className="inline-flex size-9 items-center justify-center rounded-lg border border-border lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
                <span className="flex flex-col gap-1"><span className="block h-0.5 w-4 bg-ink" /><span className="block h-0.5 w-4 bg-ink" /><span className="block h-0.5 w-4 bg-ink" /></span>
              </button>
              {header === "Back" ? (
                <Link href={backHref(pathname)} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-[14px] font-medium">{pathname.startsWith("/employees/") ? "Back to employees" : "Back"}</Link>
              ) : (
                <p className="truncate text-[14px] font-medium">{header}</p>
              )}
              {pathname.startsWith("/employees/") ? <p className="truncate text-[14px] font-medium">Employees</p> : null}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setStatusOpen(true)} className="inline-flex h-8 max-w-[214px] items-center gap-2 rounded-full border border-border px-3 text-[12px]">
                <Image src="/icons/imgServiceIndicator.svg" alt="" width={6} height={6} unoptimized />
                <span className="hidden truncate sm:inline">Services operational</span>
                <Image src="/icons/imgOverviewChevronRight.svg" alt="" width={16} height={16} unoptimized />
              </button>
              <span className="inline-flex h-[23px] items-center rounded-xl bg-subtle px-2 text-[11px] font-medium text-secondary">Internal</span>
              {statusOpen ? <ServiceStatusModal onClose={() => setStatusOpen(false)} /> : null}
            </div>
          </header>
          <div className="flex-1 px-3 py-4 sm:px-4">{children}</div>
        </div>
      </div>
      <p className="sr-only">{ROLE_LABEL[session.role]}</p>
    </div>
  );
}

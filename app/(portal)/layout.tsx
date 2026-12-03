"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Shell } from "@/components/shell";
import { moduleForPath } from "@/lib/navigation";
import { canView } from "@/lib/permissions";
import { useAdmin } from "@/lib/store";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { session } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!session) router.replace("/sign-in");
  }, [session, router]);
  if (!session) return null;
  const allowed = canView(session.role, moduleForPath(pathname));
  return (
    <Shell>
      {allowed ? children : (
        <div className="max-w-lg py-10">
          <h1 className="text-[28px] font-semibold">This module is not in your role</h1>
          <p className="mt-2 text-[14px] text-secondary">Your Wageet role can open the modules shown in the sidebar. Access is still enforced by the backend when the API is connected.</p>
        </div>
      )}
    </Shell>
  );
}

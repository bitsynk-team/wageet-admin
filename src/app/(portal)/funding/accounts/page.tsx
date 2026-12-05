import { Suspense } from "react";
import { AccountsPage } from "@/components/pages/operations";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AccountsPage />
    </Suspense>
  );
}

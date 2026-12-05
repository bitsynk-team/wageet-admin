import { Suspense } from "react";
import { BalancesPage } from "@/components/pages/operations";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <BalancesPage />
    </Suspense>
  );
}

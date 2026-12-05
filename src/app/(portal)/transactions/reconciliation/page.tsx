import { Suspense } from "react";
import { ReconciliationPage } from "@/components/pages/operations";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ReconciliationPage />
    </Suspense>
  );
}

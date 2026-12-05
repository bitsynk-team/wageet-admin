import { Suspense } from "react";
import { EarningsSourcesPage } from "@/components/pages/operations";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <EarningsSourcesPage />
    </Suspense>
  );
}

import { Suspense } from "react";
import { PatientScreen } from "@/components/PatientScreen";

export default function NarratePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <PatientScreen params={params} />
    </Suspense>
  );
}

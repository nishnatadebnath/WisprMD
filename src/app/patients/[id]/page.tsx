import { Suspense } from "react";
import { PatientView } from "@/components/PatientView";

export default function PatientPage({ params }: PageProps<"/patients/[id]">) {
  return (
    <Suspense fallback={null}>
      <PatientView params={params} />
    </Suspense>
  );
}

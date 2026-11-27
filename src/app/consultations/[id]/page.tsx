import { Suspense } from "react";
import { ConsultationView } from "@/components/ConsultationView";

export default function ConsultationPage({ params }: PageProps<"/consultations/[id]">) {
  return (
    <Suspense fallback={null}>
      <ConsultationView params={params} />
    </Suspense>
  );
}

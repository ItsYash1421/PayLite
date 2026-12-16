import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentDetailScreen } from "@/features/payments/PaymentDetailScreen";
import { ScreenFallback } from "@/features/shell/ScreenFallback";

export const metadata: Metadata = { title: "Payment" };

async function PaymentDetail({ params }: { params: PageProps<"/payments/[id]">["params"] }) {
  const { id } = await params;
  return <PaymentDetailScreen paymentId={id} />;
}

export default function PaymentPage({ params }: PageProps<"/payments/[id]">) {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <PaymentDetail params={params} />
    </Suspense>
  );
}

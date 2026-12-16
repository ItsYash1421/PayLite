import type { Metadata } from "next";
import { Suspense } from "react";
import { MerchantReviewScreen } from "@/features/admin/MerchantReviewScreen";
import { ScreenFallback } from "@/features/shell/ScreenFallback";

export const metadata: Metadata = { title: "Review merchant" };

async function MerchantReview({ params }: { params: PageProps<"/admin/merchants/[id]">["params"] }) {
  const { id } = await params;
  return <MerchantReviewScreen id={id} />;
}

export default function AdminMerchantPage({ params }: PageProps<"/admin/merchants/[id]">) {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <MerchantReview params={params} />
    </Suspense>
  );
}

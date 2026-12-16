import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInvite } from "@/features/auth/components/AcceptInvite";
import { AuthLayout } from "@/features/auth/components/AuthLayout";

export const metadata: Metadata = { title: "Join your team" };

export default function InvitePage() {
  return (
    <AuthLayout title="You're invited" subtitle="Set up your GenzPay dashboard access." footer={null}>
      <Suspense>
        <AcceptInvite />
      </Suspense>
    </AuthLayout>
  );
}

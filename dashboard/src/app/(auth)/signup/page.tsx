import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/features/auth/components/AuthLayout";
import { SignupForm } from "@/features/auth/components/SignupForm";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <AuthLayout
      title="Start accepting payments"
      subtitle="Set up your business in under a minute."
      footer={
        <>
          Already on GenzPay?{" "}
          <Link href="/login" className="font-semibold text-accent-strong hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthLayout>
  );
}

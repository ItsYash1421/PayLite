"use client";

import { Download, QrCode } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, buttonClass, Card, CardHeader, CopyButton, EmptyState, ErrorState, Notice, Skeleton } from "@/components/ui";
import { useMerchantProfile } from "@/features/business/hooks";
import { QrCard } from "./components/QrCard";
import { downloadQrPoster } from "./poster";

const STEPS = [
  "Open the GenzPay wallet and tap Scan",
  "Scan this QR and enter the amount",
  "Money lands in your balance instantly",
];

type LiveQrProps = {
  name: string;
  handle: string;
  qrPayload: string;
  paymentAddress: string;
};

function LiveQr(profile: LiveQrProps) {
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    await downloadQrPoster(
      { payload: profile.qrPayload, merchantName: profile.name, paymentAddress: profile.paymentAddress },
      `genzpay-qr-${profile.handle}.png`,
    );
    setDownloading(false);
  }

  return (
    <div className="grid items-start gap-5 md:grid-cols-[22rem_minmax(0,1fr)]">
      <QrCard payload={profile.qrPayload} merchantName={profile.name} paymentAddress={profile.paymentAddress} />
      <div className="flex flex-col gap-5">
        <Card className="px-6">
          <CardHeader title="Share your QR" subtitle="Print it for your counter or send it to customers." />
          <div className="flex flex-wrap gap-2">
            <Button onClick={download} loading={downloading} icon={<Download className="size-4" />}>
              Download PNG
            </Button>
            <CopyButton value={profile.paymentAddress} label="Copy payment address" />
          </div>
        </Card>
        <Card className="px-6">
          <CardHeader title="How customers pay" className="mb-3" />
          <ol className="flex flex-col gap-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-3 text-[13px]">
                <span className="inline-flex size-5.5 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-fg-muted">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

export function QrScreen() {
  const profile = useMerchantProfile();

  if (profile.isPending) {
    return <Skeleton className="h-96" />;
  }
  if (profile.isError) {
    return (
      <Card>
        <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
      </Card>
    );
  }
  const { qrPayload, paymentAddress, handle, status } = profile.data;
  if (!qrPayload || !paymentAddress || !handle) {
    return (
      <Card>
        <EmptyState
          icon={<QrCode className="size-5" />}
          title="Your QR code arrives with approval"
          description="Once the GenzPay team approves your business, you get a permanent QR and payment address here."
          action={
            <Link href="/" className={buttonClass({ variant: "secondary", size: "sm" })}>
              Check activation
            </Link>
          }
        />
      </Card>
    );
  }
  return (
    <>
      {status === "SUSPENDED" && (
        <Notice tone="danger" title="This QR is paused" className="mb-5">
          Customers can&apos;t pay you until the account is reinstated.
        </Notice>
      )}
      <LiveQr name={profile.data.name} handle={handle} qrPayload={qrPayload} paymentAddress={paymentAddress} />
    </>
  );
}

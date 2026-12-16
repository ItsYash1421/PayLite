"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui";
import { qrColors } from "../qr-colors";

type QrCardProps = {
  payload: string;
  merchantName: string;
  paymentAddress: string;
};

export function QrCard({ payload, merchantName, paymentAddress }: QrCardProps) {
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    const colors = qrColors();
    let current = true;
    QRCode.toString(payload, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: colors.ink, light: colors.paper },
    }).then((markup) => current && setSvg(markup));
    return () => {
      current = false;
    };
  }, [payload]);

  return (
    <figure
      aria-label={`Payment QR code for ${merchantName}`}
      className="overflow-hidden rounded-card border border-line bg-qr-paper text-center"
    >
      <div className="bg-qr-band px-6 py-5">
        <p className="text-lg font-bold text-qr-band-text">GenzPay</p>
        <p className="mt-0.5 text-xs text-qr-band-muted">Scan and pay with any GenzPay wallet</p>
      </div>
      <div className="flex flex-col items-center gap-3 px-6 py-7">
        {svg ? (
          <div
            data-testid="merchant-qr"
            data-payload={payload}
            className="size-56 [&>svg]:size-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <Skeleton className="size-56" />
        )}
        <figcaption className="mt-2 text-[17px] font-semibold text-qr-ink">{merchantName}</figcaption>
        <span className="rounded-md bg-qr-chip px-2.5 py-1 text-[13px] font-medium text-qr-chip-text">
          {paymentAddress}
        </span>
      </div>
    </figure>
  );
}

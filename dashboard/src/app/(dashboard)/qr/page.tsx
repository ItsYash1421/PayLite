import type { Metadata } from "next";
import { QrScreen } from "@/features/qr/QrScreen";

export const metadata: Metadata = { title: "QR code" };

export default function QrPage() {
  return <QrScreen />;
}

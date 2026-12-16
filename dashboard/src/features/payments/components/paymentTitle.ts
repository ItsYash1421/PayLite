import type { Payment } from "../types";

export function paymentTitle(payment: Payment): string {
  return payment.description?.trim() || "Wallet payment";
}

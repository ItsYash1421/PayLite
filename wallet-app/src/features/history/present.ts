import { BadgeTone } from '../../components/ui';
import { formatPaise, formatSignedPaise, shortDayTime } from '../../lib/format';
import { Palette } from '../../theme';
import { PaymentEvent, PaymentResponse, PaymentStatus } from './types';

const STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  CREATED: { label: 'Pending', tone: 'neutral' },
  PENDING: { label: 'Pending', tone: 'neutral' },
  SUCCEEDED: { label: 'Successful', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  PARTIALLY_REFUNDED: { label: 'Partly refunded', tone: 'warning' },
  REFUNDED: { label: 'Refunded', tone: 'warning' },
};

export function statusBadge(status: PaymentStatus) {
  return STATUS[status];
}

export function isTopUp(payment: PaymentResponse): boolean {
  return payment.kind === 'WALLET_TOP_UP';
}

export function counterparty(payment: PaymentResponse): string {
  if (isTopUp(payment)) {
    return 'Added money';
  }
  return payment.merchantName ?? 'Merchant payment';
}

export function moneyMoved(payment: PaymentResponse): boolean {
  return payment.status === 'SUCCEEDED' || payment.status === 'PARTIALLY_REFUNDED' || payment.status === 'REFUNDED';
}

export function signedAmount(payment: PaymentResponse): { text: string; tone: keyof Palette } {
  if (!moneyMoved(payment)) {
    return { text: formatPaise(payment.amountPaise), tone: 'fgMuted' };
  }
  return isTopUp(payment)
    ? { text: formatSignedPaise(payment.amountPaise, 'in'), tone: 'success' }
    : { text: formatSignedPaise(payment.amountPaise, 'out'), tone: 'fg' };
}

export function rowSubtitle(payment: PaymentResponse, timeOnly: (iso: string) => string = shortDayTime): string {
  const parts = [timeOnly(payment.createdAt)];
  if (isTopUp(payment) && moneyMoved(payment)) {
    parts.push('Razorpay');
  }
  if (payment.status !== 'SUCCEEDED') {
    parts.push(statusBadge(payment.status).label);
  }
  return parts.join(' · ');
}

const EVENT_STATUS_TEXT: Partial<Record<PaymentStatus, string>> = {
  SUCCEEDED: 'Payment successful',
  FAILED: 'Payment failed',
  PENDING: 'Waiting for the bank',
  PARTIALLY_REFUNDED: 'Partly refunded by the merchant',
  REFUNDED: 'Refunded by the merchant',
};

export function eventTitle(event: PaymentEvent, payment: PaymentResponse): string {
  if (event.type === 'CREATED') {
    return isTopUp(payment) ? 'Add money started' : 'Payment started';
  }
  if (event.type === 'STATUS_CHANGED' && event.toStatus) {
    const text = EVENT_STATUS_TEXT[event.toStatus] ?? 'Status updated';
    return event.amountPaise && event.toStatus.includes('REFUNDED') ? `${text} · ${formatPaise(event.amountPaise)}` : text;
  }
  return event.detail ?? 'Update';
}

export function eventTone(event: PaymentEvent): keyof Palette {
  if (event.toStatus === 'FAILED') {
    return 'danger';
  }
  if (event.toStatus === 'SUCCEEDED') {
    return 'success';
  }
  if (event.toStatus === 'REFUNDED' || event.toStatus === 'PARTIALLY_REFUNDED') {
    return 'warning';
  }
  return 'fgMuted';
}

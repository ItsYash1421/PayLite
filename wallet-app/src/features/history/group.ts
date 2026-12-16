import { dayLabel } from '../../lib/format';
import { PaymentResponse } from './types';

export type HistoryFilter = 'all' | 'paid' | 'added';

export type DaySection = { title: string; data: PaymentResponse[] };

const MATCHES: Record<HistoryFilter, (payment: PaymentResponse) => boolean> = {
  all: () => true,
  paid: payment => payment.kind === 'MERCHANT_PAYMENT',
  added: payment => payment.kind === 'WALLET_TOP_UP',
};

export function groupByDay(payments: PaymentResponse[], filter: HistoryFilter, now: number = Date.now()): DaySection[] {
  const sections: DaySection[] = [];
  for (const payment of payments) {
    if (!MATCHES[filter](payment)) {
      continue;
    }
    const title = dayLabel(payment.createdAt, now);
    const last = sections[sections.length - 1];
    if (last && last.title === title) {
      last.data.push(payment);
    } else {
      sections.push({ title, data: [payment] });
    }
  }
  return sections;
}

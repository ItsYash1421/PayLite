import { groupByDay } from './group';
import { PaymentResponse } from './types';

function payment(id: string, kind: PaymentResponse['kind'], createdAt: string): PaymentResponse {
  return {
    id,
    kind,
    status: 'SUCCEEDED',
    amountPaise: 100,
    amountDisplay: '₹1.00',
    refundedPaise: 0,
    currency: 'INR',
    createdAt,
    updatedAt: createdAt,
  };
}

describe('groupByDay', () => {
  const now = Date.parse('2026-12-16T10:00:00Z');
  const payments = [
    payment('a', 'MERCHANT_PAYMENT', '2026-12-16T04:00:00Z'),
    payment('b', 'WALLET_TOP_UP', '2026-12-16T03:00:00Z'),
    payment('c', 'MERCHANT_PAYMENT', '2026-12-15T10:00:00Z'),
  ];

  it('groups newest first by India day', () => {
    expect(groupByDay(payments, 'all', now).map(section => [section.title, section.data.map(p => p.id)])).toEqual([
      ['Today', ['a', 'b']],
      ['Yesterday', ['c']],
    ]);
  });

  it('filters by kind and drops empty days', () => {
    expect(groupByDay(payments, 'added', now).map(section => section.title)).toEqual(['Today']);
    expect(groupByDay(payments, 'paid', now).flatMap(section => section.data.map(p => p.id))).toEqual(['a', 'c']);
  });
});

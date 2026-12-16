import { api } from '../../lib/api-client';
import { downloadFile, DownloadedFile } from '../../lib/download';
import { Page } from '../../lib/types';
import { DayRange } from '../../lib/calendar';
import { PaymentDetail, PaymentResponse } from './types';

export const HISTORY_PAGE_SIZE = 20;
export const RECENT_COUNT = 5;

export type StatementFormat = 'PDF' | 'CSV';

const STATEMENT_MIME: Record<StatementFormat, string> = { PDF: 'application/pdf', CSV: 'text/csv' };

export function listPayments(page: number, size: number, range?: DayRange): Promise<Page<PaymentResponse>> {
  const dates = range ? `&from=${range.from}&to=${range.to}` : '';
  return api.get(`/api/v1/payments?page=${page}&size=${size}${dates}`);
}

export function downloadStatement(range: DayRange, format: StatementFormat): Promise<DownloadedFile> {
  return downloadFile(
    `/api/v1/wallet/statement?from=${range.from}&to=${range.to}&format=${format}`,
    `genzpay-statement-${range.from}-to-${range.to}.${format.toLowerCase()}`,
    STATEMENT_MIME[format],
  );
}

export function getPayment(paymentId: string): Promise<PaymentDetail> {
  return api.get(`/api/v1/payments/${encodeURIComponent(paymentId)}`);
}

export function downloadReceipt(paymentId: string): Promise<DownloadedFile> {
  return downloadFile(
    `/api/v1/payments/${encodeURIComponent(paymentId)}/receipt`,
    `genzpay-receipt-${paymentId.slice(0, 8)}.pdf`,
    'application/pdf',
  );
}

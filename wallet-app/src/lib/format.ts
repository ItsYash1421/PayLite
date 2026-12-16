const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const IST_OFFSET_MINUTES = 330;
const DAY_MS = 86_400_000;
const RUPEE_INPUT = /^\d{1,9}(\.\d{0,2})?$/;

export function groupIndian(digits: string): string {
  if (digits.length <= 3) {
    return digits;
  }
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

export function splitPaise(paise: number): { whole: string; fraction: string; negative: boolean } {
  const negative = paise < 0;
  const absolute = Math.abs(paise);
  return {
    whole: groupIndian(String(Math.floor(absolute / 100))),
    fraction: String(absolute % 100).padStart(2, '0'),
    negative,
  };
}

export function formatPaise(paise: number): string {
  const { whole, fraction, negative } = splitPaise(paise);
  return `${negative ? '−' : ''}₹${whole}.${fraction}`;
}

export function formatSignedPaise(paise: number, direction: 'in' | 'out'): string {
  return `${direction === 'in' ? '+' : '−'}${formatPaise(Math.abs(paise))}`;
}

export function formatRupeesShort(paise: number): string {
  const { whole, fraction } = splitPaise(paise);
  return fraction === '00' ? `₹${whole}` : `₹${whole}.${fraction}`;
}

export function parseRupeesToPaise(input: string): number | null {
  const value = input.trim().replace(/,/g, '');
  if (!RUPEE_INPUT.test(value)) {
    return null;
  }
  const [whole, fraction = ''] = value.split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return paise > 0 ? paise : null;
}

export function sanitizeRupeeInput(input: string): string {
  const cleaned = input.replace(/[^\d.]/g, '');
  const [whole = '', ...rest] = cleaned.split('.');
  const trimmedWhole = whole.replace(/^0+(?=\d)/, '').slice(0, 7);
  if (rest.length === 0) {
    return trimmedWhole;
  }
  return `${trimmedWhole || '0'}.${rest.join('').slice(0, 2)}`;
}

function toIst(iso: string): Date {
  return new Date(new Date(iso).getTime() + IST_OFFSET_MINUTES * 60_000);
}

function istDayNumber(time: number): number {
  return Math.floor((time + IST_OFFSET_MINUTES * 60_000) / DAY_MS);
}

export function formatTime(iso: string): string {
  const date = toIst(iso);
  const hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, '0');
  const suffix = hours < 12 ? 'am' : 'pm';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
}

export function formatDate(iso: string): string {
  const date = toIst(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

export function dayLabel(iso: string, now: number = Date.now()): string {
  const difference = istDayNumber(now) - istDayNumber(new Date(iso).getTime());
  if (difference === 0) {
    return 'Today';
  }
  if (difference === 1) {
    return 'Yesterday';
  }
  const date = toIst(iso);
  return `${WEEKDAYS[date.getUTCDay()]}, ${formatDate(iso)}`;
}

export function shortDayTime(iso: string, now: number = Date.now()): string {
  const label = dayLabel(iso, now);
  return label.includes(',') ? `${formatDate(iso)}, ${formatTime(iso)}` : `${label}, ${formatTime(iso)}`;
}

export function greeting(now: Date = new Date()): string {
  const hour = toIst(now.toISOString()).getUTCHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

export function minutesUntil(iso: string, now: number = Date.now()): number {
  return Math.max(1, Math.ceil((new Date(iso).getTime() - now) / 60_000));
}

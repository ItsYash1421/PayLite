const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

const wholeNumber = new Intl.NumberFormat("en-IN");

export const DISPLAY_TIME_ZONE = "Asia/Kolkata";

export function formatPaise(paise: number): string {
  return rupees.format(paise / 100);
}

export function formatPaiseCompact(paise: number): string {
  return compactRupees.format(paise / 100);
}

export function splitPaise(paise: number): { whole: string; fraction: string; negative: boolean } {
  const negative = paise < 0;
  const absolute = Math.abs(paise);
  const whole = wholeNumber.format(Math.floor(absolute / 100));
  const fraction = String(absolute % 100).padStart(2, "0");
  return { whole, fraction, negative };
}

export function formatCount(value: number): string {
  return wholeNumber.format(value);
}

export function plural(count: number, one: string, many: string = `${one}s`): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}

export function formatPercent(ratio: number | null | undefined): string {
  if (ratio === null || ratio === undefined) {
    return "—";
  }
  return `${(ratio * 100).toFixed(ratio === 1 ? 0 : 1)}%`;
}

const RUPEE_INPUT = /^\d{1,9}(\.\d{0,2})?$/;

export function parseRupeesToPaise(input: string): number | null {
  const value = input.trim().replace(/,/g, "");
  if (!RUPEE_INPUT.test(value)) {
    return null;
  }
  const [whole, fraction = ""] = value.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return paise > 0 ? paise : null;
}

export function paiseToRupeeInput(paise: number): string {
  const { whole, fraction } = splitPaise(paise);
  return `${whole.replace(/,/g, "")}.${fraction}`;
}

const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: DISPLAY_TIME_ZONE,
});

const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

export function formatDayLabel(isoDate: string): string {
  return dayLabel.format(new Date(`${isoDate}T00:00:00Z`));
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function formatRelative(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 45) {
    return "just now";
  }
  if (abs < 3600) {
    return relative.format(Math.round(seconds / 60), "minute");
  }
  if (abs < 86400) {
    return relative.format(Math.round(seconds / 3600), "hour");
  }
  if (abs < 7 * 86400) {
    return relative.format(Math.round(seconds / 86400), "day");
  }
  return formatDateTime(iso);
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

const isoDay = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: DISPLAY_TIME_ZONE });

const fullDay = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function displayDay(daysAgo: number = 0, now: number = Date.now()): string {
  return isoDay.format(new Date(now - daysAgo * 86_400_000));
}

export function formatFullDay(isoDate: string): string {
  return fullDay.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const QR_PREFIX = 'genzpay://pay';
const ADDRESS_SUFFIX = '@genzpay';
const HANDLE = /^[a-z0-9]{3,40}$/;

export type PayTarget = { address: string; name: string | null };

function readParam(query: string, key: string): string | null {
  for (const pair of query.split('&')) {
    const [name, value = ''] = pair.split('=');
    if (name === key) {
      try {
        return decodeURIComponent(value.replace(/\+/g, ' '));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function normalizeAddress(input: string): string | null {
  const value = input.trim().toLowerCase();
  const handle = value.endsWith(ADDRESS_SUFFIX) ? value.slice(0, -ADDRESS_SUFFIX.length) : value;
  return HANDLE.test(handle) ? handle + ADDRESS_SUFFIX : null;
}

export function parsePayQr(payload: string): PayTarget | null {
  const value = payload.trim();
  if (!value.toLowerCase().startsWith(QR_PREFIX)) {
    return null;
  }
  const query = value.slice(value.indexOf('?') + 1);
  if (!value.includes('?') || !query) {
    return null;
  }
  const address = normalizeAddress(readParam(query, 'pa') ?? '');
  if (!address) {
    return null;
  }
  const name = readParam(query, 'pn');
  return { address, name: name && name.trim() ? name.trim() : null };
}

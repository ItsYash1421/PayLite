import { API_BASE_URL } from './config';

export function resolveImageUrl(url: string | undefined): string | undefined {
  if (!url) {
    return undefined;
  }
  return url.startsWith('/') ? API_BASE_URL + url : url;
}

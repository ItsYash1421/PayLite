import { API_BASE_URL } from './config';
import { resolveImageUrl } from './image-url';

describe('resolveImageUrl', () => {
  it('points server paths at the API', () => {
    expect(resolveImageUrl('/api/v1/banner-images/abc')).toBe(`${API_BASE_URL}/api/v1/banner-images/abc`);
  });

  it('keeps full links and empty values as they are', () => {
    expect(resolveImageUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg');
    expect(resolveImageUrl(undefined)).toBeUndefined();
    expect(resolveImageUrl('')).toBeUndefined();
  });
});

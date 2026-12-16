export type Page<T> = {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

export function isEmptyPage<T>(page: Page<T>): boolean {
  return page.items.length === 0;
}

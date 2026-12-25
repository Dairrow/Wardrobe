import type { Outfit } from '../types/models';
import type { PaginatedResponse } from '../types/api';

const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });
export const pageSize = 8;

export function catalogPage(
  records: Outfit[], search: string, composition: string, sort: string, requestedPage: number,
): PaginatedResponse<Outfit> {
  const query = search.trim().toLocaleLowerCase('ru');
  const matches = records.filter((outfit) =>
    outfit.name.toLocaleLowerCase('ru').includes(query)
    && (composition !== 'filled' || outfit.itemCount > 0)
    && (composition !== 'empty' || outfit.itemCount === 0),
  );
  matches.sort((a, b) => {
    switch (sort) {
      case 'name': return collator.compare(a.name, b.name) || a.id - b.id;
      case 'items': return b.itemCount - a.itemCount || b.id - a.id;
      case 'oldest': return Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id - b.id;
      default: return Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id;
    }
  });

  const last = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(Math.max(1, requestedPage), last);
  const offset = (page - 1) * pageSize;
  return { data: matches.slice(offset, offset + pageSize), total: matches.length, page, limit: pageSize };
}

export function visiblePages(current: number, last: number): number[] {
  return Array.from(new Set([1, current - 1, current, current + 1, last]))
    .filter((page) => page >= 1 && page <= last)
    .sort((a, b) => a - b);
}

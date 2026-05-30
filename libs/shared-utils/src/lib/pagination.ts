export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export function paginate<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): Paginated<T> {
  return {
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export function getPaginationOffset(page: number, limit: number): number {
  return (Math.max(1, page) - 1) * limit;
}

export function clampLimit(limit: number, max = 100): number {
  return Math.min(Math.max(1, limit), max);
}

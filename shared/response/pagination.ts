import { z } from "zod";

/**
 * Shared cursor-pagination query contract. Phase 1 doesn't expose any list
 * endpoints yet, but this lives in `shared` now since Students/Recruiters
 * (Phase 2/3) will reuse it verbatim for internship and applicant listings.
 */
export const paginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export function buildPaginatedResult<T>(items: T[], limit: number): PaginatedResult<T> {
  const hasMore = items.length > limit;
  const page = hasMore ? items.slice(0, limit) : items;
  const last = page[page.length - 1] as (T & { _id: unknown }) | undefined;

  return {
    items: page,
    hasMore,
    nextCursor: hasMore && last ? String(last._id) : null,
  };
}

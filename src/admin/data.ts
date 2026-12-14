import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type RequestOptions } from '../lib/api';

/** Admin data hooks. Keeps each page a short description of *what* it shows rather than *how*. */

// ── Data ─────────────────────────────────────────────────────────────────────

export interface Paged<T> {
  items: T[];
  total: number | null;
  page: number;
  hasMore: boolean;
}

type RawPage<T> = T[] | { items?: T[]; pagination?: { total?: number | null; page?: number; totalPages?: number | null; hasMore?: boolean; nextCursor?: string | null } };

/** Normalises the backend's list shapes (`T[]` or `{ items, pagination }`). */
export function toPaged<T>(raw: RawPage<T>, page: number, limit: number): Paged<T> {
  if (Array.isArray(raw)) return { items: raw, total: raw.length, page: 1, hasMore: false };
  const items = raw.items ?? [];
  const p = raw.pagination ?? {};
  const total = p.total ?? null;
  const hasMore = p.hasMore ?? (p.totalPages ? page < p.totalPages : total !== null ? page * limit < total : Boolean(p.nextCursor) || items.length === limit);
  return { items, total, page, hasMore };
}

/** GET a list with page/limit/search params; `select` adapts non-standard envelopes. */
export function useAdminList<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  select?: (raw: unknown) => RawPage<T>,
) {
  const [page, setPage] = useState(1);
  const limit = Number(params.limit ?? 20);
  const query = useQuery({
    queryKey: ['admin', path, params, page],
    queryFn: async () => {
      const raw = await api<unknown>(path, { query: { page, limit, ...params } });
      return toPaged<T>(select ? select(raw) : (raw as RawPage<T>), page, limit);
    },
    placeholderData: keepPreviousData,
  });
  return { ...query, page, setPage };
}

/** Mutation that refreshes every admin list (and the storefront catalog) on success. */
export function useAdminAction<TVars>(request: (vars: TVars) => [string, RequestOptions]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: TVars) => {
      const [path, opts] = request(vars);
      return api<unknown>(path, opts);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['admin'] });
      await qc.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

/** True when the backend refused because the action needs a fresh authenticator code. */
export const needsStepUp = (err: unknown) => err instanceof ApiError && err.code === 'STEP_UP_REQUIRED';


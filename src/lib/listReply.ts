/** A list reply from the API: a bare array, a page ({ items }), or keyed by resource (/returns/my → { returns }). */
export type ListReply<T, K extends string = never> = T[] | { items: T[] } | Partial<Record<K, T[]>>;

/** The rows of any list reply; never undefined, so a React Query function can return it as is. */
export function itemsOf<T, K extends string = never>(res: ListReply<T, K> | null | undefined, key?: K): T[] {
  if (Array.isArray(res)) return res;
  if (!res) return [];
  if ('items' in res && Array.isArray(res.items)) return res.items;
  const keyed = key ? (res as Partial<Record<K, T[]>>)[key] : undefined;
  return Array.isArray(keyed) ? keyed : [];
}

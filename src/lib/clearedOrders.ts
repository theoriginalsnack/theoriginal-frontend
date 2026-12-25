const KEY = 'to_bag_cleared_for';
const KEEP = 20;

/**
 * True the first time it is asked about a paid order, false after that. A guest's bag is emptied when the
 * status page first confirms payment; opening that page again (back button, reload, saved link) must not
 * empty the bag they have filled since.
 */
export function firstClearFor(merchantOrderId: string, storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage): boolean {
  if (!storage) return true;
  try {
    const parsed: unknown = JSON.parse(storage.getItem(KEY) ?? '[]');
    const seen = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    if (seen.includes(merchantOrderId)) return false;
    storage.setItem(KEY, JSON.stringify([...seen, merchantOrderId].slice(-KEEP)));
    return true;
  } catch {
    return true;
  }
}

export type Direction = "asc" | "desc";
type Key = string | number | bigint | null | undefined;

/** Orders two sort keys. Numbers and bigints compare by value, text by locale, and missing values last. */
export function compareKeys(a: Key, b: Key): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "string" && typeof b === "string") return a.localeCompare(b);
  const x = BigInt(a as bigint | number);
  const y = BigInt(b as bigint | number);
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * A sorted copy of `items` by `key`. Missing values stay last in either
 * direction, and ties keep their original order.
 */
export function sortBy<T>(items: readonly T[], key: (item: T) => Key, direction: Direction): T[] {
  return items
    .map((item, index) => ({ item, index, k: key(item) }))
    .sort((a, b) => {
      const missing = (a.k == null ? 1 : 0) - (b.k == null ? 1 : 0);
      if (missing !== 0) return missing;
      const c = compareKeys(a.k, b.k);
      return (direction === "asc" ? c : -c) || a.index - b.index;
    })
    .map((e) => e.item);
}

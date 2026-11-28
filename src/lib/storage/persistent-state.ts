export type StorageAdapter = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type StorageReadResult<T> =
  | { status: "missing"; value: T }
  | { status: "loaded"; value: T }
  | { status: "invalid"; value: T; reason: string };
export function readStoredValue<T>(storage: StorageAdapter, key: string, fallback: T, validate?: (value: unknown) => value is T): StorageReadResult<T> {
  let raw: string | null;
  try { raw = storage.getItem(key); } catch { return { status: "invalid", value: fallback, reason: "Storage is unavailable." }; }
  if (raw === null) return { status: "missing", value: fallback };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) { storage.removeItem(key); return { status: "invalid", value: fallback, reason: "Stored data failed validation." }; }
    return { status: "loaded", value: parsed as T };
  } catch {
    try { storage.removeItem(key); } catch { /* Storage can become unavailable between calls. */ }
    return { status: "invalid", value: fallback, reason: "Stored data is not valid JSON." };
  }
}
export function writeStoredValue<T>(storage: StorageAdapter, key: string, value: T): boolean {
  try { storage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}

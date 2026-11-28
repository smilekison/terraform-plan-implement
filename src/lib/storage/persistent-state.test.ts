import { describe, expect, it, vi } from "vitest";
import { readStoredValue, writeStoredValue, type StorageAdapter } from "./persistent-state";
function memoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const values = new Map(Object.entries(initial));
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: (key) => { values.delete(key); } };
}
describe("persistent state storage adapter", () => {
  it("returns fallback for a missing key", () => expect(readStoredValue(memoryStorage(), "missing", ["default"])).toEqual({ status: "missing", value: ["default"] }));
  it("loads valid JSON", () => expect(readStoredValue(memoryStorage({ state: '{"enabled":true}' }), "state", { enabled: false })).toEqual({ status: "loaded", value: { enabled: true } }));
  it("removes malformed JSON", () => { const storage = memoryStorage({ state: "not-json" }); expect(readStoredValue(storage, "state", 42).status).toBe("invalid"); expect(storage.getItem("state")).toBeNull(); });
  it("rejects values which fail a type guard", () => { const storage = memoryStorage({ count: '"seven"' }); const guard = (value: unknown): value is number => typeof value === "number"; expect(readStoredValue(storage, "count", 0, guard)).toMatchObject({ status: "invalid", value: 0 }); expect(storage.getItem("count")).toBeNull(); });
  it("does not throw when storage is unavailable", () => { const storage: StorageAdapter = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("quota"); }, removeItem: vi.fn() }; expect(readStoredValue(storage, "key", "safe").status).toBe("invalid"); expect(writeStoredValue(storage, "key", "value")).toBe(false); });
  it("serializes values as JSON", () => { const storage = memoryStorage(); expect(writeStoredValue(storage, "state", { value: 3 })).toBe(true); expect(storage.getItem("state")).toBe('{"value":3}'); });
});

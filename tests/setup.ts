import { beforeEach, vi } from "vitest";

process.env.TZ = "UTC";

const store = new Map<string, string>();

const storage: Storage = {
  get length() {
    return store.size;
  },
  clear() {
    store.clear();
  },
  getItem(key) {
    return store.has(key) ? store.get(key)! : null;
  },
  key(index) {
    return Array.from(store.keys())[index] ?? null;
  },
  removeItem(key) {
    store.delete(key);
  },
  setItem(key, value) {
    store.set(key, String(value));
  },
};

vi.stubGlobal("localStorage", storage);
vi.stubGlobal("location", {
  origin: "https://overlap.test",
  pathname: "/overlap/",
  href: "https://overlap.test/overlap/",
});

beforeEach(() => {
  store.clear();
});

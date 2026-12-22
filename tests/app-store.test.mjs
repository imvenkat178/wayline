// Web-app state store (ROADMAP G12.3): functional updates, per-account persistence of the page
// and search form, and IndexedDB storage.
import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { createAppStore, memoryStorage, indexedDbStorage } from "../src/state/appStore.ts";

const NOW = Date.parse("2026-09-15T12:00:00Z");
const PAGES = new Set(["assistant", "plan", "trips", "wallet"]);
const base = (storage) =>
  createAppStore({
    storage,
    initialPage: "assistant",
    initialSearchInput: { from: "la", to: "sj", departure: "2026-09-16T12:00:00.000Z", travelers: 1, bags: 0, mode: "sample", preferences: { priority: "balanced" } },
    isPage: (value) => PAGES.has(value),
    writeDelayMs: 1,
    now: () => NOW,
  });

test("setters accept values and updater functions like React state", () => {
  const { store } = base(memoryStorage());
  const s = store.getState();
  s.setJourneys([{ id: "j1" }]);
  s.setJourneys((previous) => [...previous, { id: "j2" }]);
  s.setActive((previous) => previous ?? { id: "j2" });
  s.setBoot({ user: { id: "u1" } });
  assert.deepEqual(store.getState().journeys.map((j) => j.id), ["j1", "j2"]);
  assert.equal(store.getState().active.id, "j2");
  assert.equal(store.getState().boot.user.id, "u1");
});

test("the same account gets its page and search form back, without saved preferences", async () => {
  const storage = memoryStorage();
  const first = base(storage);
  await first.restore("user-1");
  first.store.getState().setPage("trips");
  first.store.getState().setSearchInput((s) => ({ ...s, from: "place-sstat", to: "place-harsq", departure: "2026-09-20T09:00:00.000Z", preferences: { priority: "cheapest" } }));
  await first.flush();
  assert.equal(JSON.parse(await storage.getItem("app-state")).searchInput.preferences, undefined);

  const second = base(storage);
  assert.deepEqual(await second.restore("user-1"), { page: "trips" });
  const form = second.store.getState().searchInput;
  assert.equal(form.from, "place-sstat");
  assert.equal(form.departure, "2026-09-20T09:00:00.000Z");
  assert.deepEqual(form.preferences, { priority: "balanced" });
});

test("another account never sees saved state, and it is deleted", async () => {
  const storage = memoryStorage();
  const first = base(storage);
  await first.restore("user-1");
  first.store.getState().setSearchInput((s) => ({ ...s, from: "home-address" }));
  await first.flush();
  const other = base(storage);
  assert.deepEqual(await other.restore("user-2"), {});
  assert.equal(other.store.getState().searchInput.from, "la");
  assert.equal(await storage.getItem("app-state"), null);
});

test("a past departure and an unknown page are not restored", async () => {
  const storage = memoryStorage();
  await storage.setItem("app-state", JSON.stringify({ v: 1, ownerId: "u", page: "removed-page", searchInput: { from: "a", to: "b", departure: "2026-09-01T00:00:00.000Z", travelers: 2, bags: 0, mode: "provider" } }));
  const app = base(storage);
  assert.deepEqual(await app.restore("u"), {});
  assert.equal(app.store.getState().searchInput.departure, "2026-09-16T12:00:00.000Z");
  assert.equal(app.store.getState().searchInput.travelers, 2);
});

test("switching identity deletes the previous account's state before saving the next", async () => {
  const storage = memoryStorage();
  const app = base(storage);
  await app.restore("user-1");
  app.store.getState().setPage("wallet");
  await app.flush();
  await app.switchOwner("user-2");
  assert.equal(await storage.getItem("app-state"), null);
  app.store.getState().setPage("plan");
  await app.flush();
  assert.equal(JSON.parse(await storage.getItem("app-state")).ownerId, "user-2");
});

test("nothing is written before an account is known", async () => {
  const storage = memoryStorage();
  const app = base(storage);
  app.store.getState().setPage("plan");
  await app.flush();
  assert.equal(await storage.getItem("app-state"), null);
});

test("IndexedDB storage round-trips values", async () => {
  const storage = indexedDbStorage("wayline-app-state-test");
  await storage.setItem("k", "v");
  assert.equal(await storage.getItem("k"), "v");
  await storage.removeItem("k");
  assert.equal(await storage.getItem("k"), null);
});

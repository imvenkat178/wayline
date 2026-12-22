// Central web-app state (ROADMAP G12.3): one Zustand store replaces App.tsx's scattered useState
// calls, and the navigation page and trip search form survive reloads in IndexedDB.
//
// Only UI state is persisted, and only for the account that saved it: saved journeys, search
// results and preferences stay server-side (an unlocked offline pack is the only encrypted local
// copy of a journey, see src/offline.ts). Changing identity deletes the persisted state.
//
// This file has no runtime imports from other src/ modules so Node tests can load it directly.
import { createStore, type StoreApi } from "zustand/vanilla";
import { get as idbGet, set as idbSet, del as idbDel, createStore as createIdbStore } from "idb-keyval";
import type { Bootstrap, Journey, Page, SearchInput, SearchResult } from "../types";

export type Updater<T> = T | ((previous: T) => T);
function apply<T>(update: Updater<T>, previous: T): T {
  return typeof update === "function" ? (update as (value: T) => T)(previous) : update;
}

export interface AppState {
  boot: Bootstrap | null;
  page: Page;
  journeys: Journey[];
  active: Journey | null;
  result: SearchResult | null;
  searchInput: SearchInput;
  setBoot: (update: Updater<Bootstrap | null>) => void;
  setPage: (page: Page) => void;
  setJourneys: (update: Updater<Journey[]>) => void;
  setActive: (update: Updater<Journey | null>) => void;
  setResult: (update: Updater<SearchResult | null>) => void;
  setSearchInput: (update: Updater<SearchInput>) => void;
}

export interface KeyValueStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

export function memoryStorage(): KeyValueStorage {
  const values = new Map<string, string>();
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => {
      values.set(key, value);
    },
    removeItem: async (key) => {
      values.delete(key);
    },
  };
}

export function indexedDbStorage(databaseName = "wayline-app-state"): KeyValueStorage {
  if (typeof indexedDB === "undefined") return memoryStorage();
  const database = createIdbStore(databaseName, "state");
  return {
    getItem: async (key) => (await idbGet<string>(key, database)) ?? null,
    setItem: (key, value) => idbSet(key, value, database),
    removeItem: (key) => idbDel(key, database),
  };
}

interface PersistedState {
  v: 1;
  ownerId: string;
  page: Page;
  searchInput: Omit<SearchInput, "preferences">;
}

export interface AppStoreOptions {
  initialPage: Page;
  initialSearchInput: SearchInput;
  isPage: (value: unknown) => value is Page;
  storage?: KeyValueStorage;
  storageKey?: string;
  writeDelayMs?: number;
  now?: () => number;
}

export interface AppStore {
  store: StoreApi<AppState>;
  // Starts persisting for this account and returns what it saved last time, if anything.
  restore: (ownerId: string) => Promise<{ page?: Page }>;
  // Forgets the previous account's state and starts persisting for the next one (or none).
  switchOwner: (ownerId: string | null) => Promise<void>;
  flush: () => Promise<void>;
}

export function createAppStore({
  initialPage,
  initialSearchInput,
  isPage,
  storage = indexedDbStorage(),
  storageKey = "app-state",
  writeDelayMs = 250,
  now = Date.now,
}: AppStoreOptions): AppStore {
  const store = createStore<AppState>()((set) => ({
    boot: null,
    page: initialPage,
    journeys: [],
    active: null,
    result: null,
    searchInput: initialSearchInput,
    setBoot: (update) => set((s) => ({ boot: apply(update, s.boot) })),
    setPage: (page) => set({ page }),
    setJourneys: (update) => set((s) => ({ journeys: apply(update, s.journeys) })),
    setActive: (update) => set((s) => ({ active: apply(update, s.active) })),
    setResult: (update) => set((s) => ({ result: apply(update, s.result) })),
    setSearchInput: (update) => set((s) => ({ searchInput: apply(update, s.searchInput) })),
  }));

  let owner: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: Promise<void> = Promise.resolve();

  const write = () => {
    timer = null;
    if (!owner) return pending;
    const { page, searchInput } = store.getState();
    const { preferences: _omitted, ...form } = searchInput;
    void _omitted;
    const value: PersistedState = { v: 1, ownerId: owner, page, searchInput: form };
    pending = storage.setItem(storageKey, JSON.stringify(value)).catch(() => {});
    return pending;
  };
  store.subscribe((state, previous) => {
    if (!owner || (state.page === previous.page && state.searchInput === previous.searchInput)) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(write, writeDelayMs);
  });

  async function restore(ownerId: string) {
    owner = ownerId;
    const saved = await storage
      .getItem(storageKey)
      .then((raw) => (raw ? (JSON.parse(raw) as PersistedState) : null))
      .catch(() => null);
    if (!saved) return {};
    if (saved.v !== 1 || saved.ownerId !== ownerId) {
      await storage.removeItem(storageKey).catch(() => {});
      return {};
    }
    const form = saved.searchInput;
    store.getState().setSearchInput((current) => ({
      ...current,
      ...form,
      // A departure that has already passed would search the past; keep today's default instead.
      departure: Date.parse(form.departure) > now() ? form.departure : current.departure,
      preferences: current.preferences,
    }));
    return isPage(saved.page) ? { page: saved.page } : {};
  }

  async function switchOwner(ownerId: string | null) {
    if (timer) clearTimeout(timer);
    timer = null;
    owner = null;
    await pending;
    await storage.removeItem(storageKey).catch(() => {});
    owner = ownerId;
  }

  async function flush() {
    if (timer) {
      clearTimeout(timer);
      await write();
    }
    await pending;
  }

  return { store, restore, switchOwner, flush };
}

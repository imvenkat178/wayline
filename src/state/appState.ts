// The web app's single state store instance and its React hook (ROADMAP G12.3).
import { useStore } from "zustand";
import { createAppStore, type AppState } from "./appStore";
import { defaultPreferences } from "../context";
import { resolveHash } from "../routes";
import type { Page } from "../types";

const isPage = (value: unknown): value is Page => {
  if (typeof value !== "string") return false;
  const match = resolveHash(value);
  return match.recognized && !match.offline && match.page === value;
};

export const appState = createAppStore({
  initialPage: "assistant",
  initialSearchInput: {
    from: "la",
    to: "sj",
    departure: new Date(Date.now() + 24 * 3600000).toISOString(),
    travelers: 1,
    bags: 0,
    mode: "sample",
    preferences: defaultPreferences,
  },
  isPage,
});

export function useAppState<T>(selector: (state: AppState) => T): T {
  return useStore(appState.store, selector);
}

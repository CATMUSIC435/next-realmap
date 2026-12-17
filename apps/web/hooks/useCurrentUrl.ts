"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribeToHistory(onStoreChange: () => void) {
  window.addEventListener("popstate", onStoreChange);
  return () => window.removeEventListener("popstate", onStoreChange);
}

const getClientHref = () => window.location.href;

/**
 * Hydration-safe hook returning the current browser URL without calling `setState` in `useEffect`.
 */
export function useCurrentUrl(fallback = ""): string {
  const getServerSnapshot = useCallback(() => fallback, [fallback]);
  return useSyncExternalStore(subscribeToHistory, getClientHref, getServerSnapshot);
}

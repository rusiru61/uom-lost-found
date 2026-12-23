import { useCallback, useSyncExternalStore } from "react";

/** True while the window matches a CSS media query, like "(min-width: 1024px)". */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (notify) => {
      if (typeof window.matchMedia !== "function") return () => {};

      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    [query]
  );

  const getSnapshot = useCallback(
    () => typeof window.matchMedia === "function" && window.matchMedia(query).matches,
    [query]
  );

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
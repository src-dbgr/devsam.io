import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// false on the server and during hydration, true afterwards: for output that
// must match the static HTML first and may differ once the page runs.
export default function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}

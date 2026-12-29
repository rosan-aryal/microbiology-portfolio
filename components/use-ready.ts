import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False until the page's script runs, so a button that needs it is not shown before it works. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

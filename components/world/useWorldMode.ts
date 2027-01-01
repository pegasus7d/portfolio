import { useSyncExternalStore } from "react";
import { orders, watchWorld, worldMode } from "./orders";
import type { WorldMode } from "./orders";

const before = (): WorldMode => "waiting";
/** Is the 3D world there, or does this visitor get the plain page? */
export const useWorldMode = () => useSyncExternalStore(watchWorld, worldMode, before);

/** True while the resume lies over the page. What plays by itself waits, so the reader comes back to what they left. */
export const useReading = () =>
  useSyncExternalStore(
    watchWorld,
    () => orders.reading,
    () => false,
  );

const shut = { state: "shut", loaded: false } as const;
/** Is the resume shut, on its way or open? */
export const useResume = () =>
  useSyncExternalStore(
    watchWorld,
    () => orders.resume,
    () => shut,
  );

/** Has the chest with the resume been opened, from the chest itself or from the menu? Its lid stays ajar from then on. */
export const useFound = () =>
  useSyncExternalStore(
    watchWorld,
    () => orders.chest.found,
    () => false,
  );

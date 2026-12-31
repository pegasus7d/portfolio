import { useSyncExternalStore } from "react";
import { watchWorldMode, worldMode, type WorldMode } from "./orders";

const before = (): WorldMode => "waiting";
/** Is the 3D world there, or does this visitor get the plain page? */
export const useWorldMode = () => useSyncExternalStore(watchWorldMode, worldMode, before);

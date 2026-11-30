"use client";

import { useSyncExternalStore } from "react";
import { storage } from "./storage";

const subscribe = () => () => {};

/**
 * Token guardado en el navegador. `undefined` mientras se hidrata (servidor), `null` si no hay ninguno.
 * Se lee con useSyncExternalStore para que el HTML del servidor y el primer render del cliente coincidan.
 */
export function useStoredToken(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => storage.get<{ token: string }>(key)?.token ?? null,
    () => undefined,
  );
}

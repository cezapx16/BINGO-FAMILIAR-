import type { GameInfo } from "@/modules/games/types";

/** Estado + momento local (epoch ms) en que debería salir la próxima bola; 0 si no hay cuenta regresiva. */
export type Stamped<T> = T & { nextDrawAt: number };

/** Se calcula al recibir el dato, con la hora del servidor, para no depender del reloj del cliente. */
export function nextDrawAt(game: GameInfo): number {
  const running = game.status === "OPEN" || game.status === "PLAYING";
  return running && game.lastDrawAt && game.intervalMs
    ? Date.now() + (game.lastDrawAt + game.intervalMs - game.now)
    : 0;
}

export const stampGame = (game: GameInfo): Stamped<GameInfo> => ({ ...game, nextDrawAt: nextDrawAt(game) });

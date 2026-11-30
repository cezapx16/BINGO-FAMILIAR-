import type { GameInfo } from "../games/types";

export interface ServerToClientEvents {
  "room:update": (info: GameInfo) => void;
}

export interface ClientToServerEvents {
  /** Entra a la sala; con el token del anfitrión además se registra su presencia. */
  "room:join": (code: string, hostToken?: string) => void;
}

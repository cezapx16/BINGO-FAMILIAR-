import type { CardNumbers } from "../cards/generator";
import type { WinPattern } from "../draws/patterns";

export type GameStatus = "OPEN" | "PLAYING" | "WON" | "FINISHED";

export interface WinnerInfo {
  playerId: string;
  name: string;
  cardNumber: number;
  pattern: WinPattern;
  drawOrder: number;
}

/** Estado público de la sala: lo ven anfitrión y jugadores (sin datos personales). */
export interface GameInfo {
  code: string;
  mode: WinPattern;
  round: number;
  status: GameStatus;
  /** Números sorteados en la ronda, en el orden exacto en que salieron. */
  draws: number[];
  players: number;
  buyers: number;
  cardsSold: number;
  /** Premio = suma de lo pagado por todos los jugadores. */
  prize: number;
  /** Es definitivo cuando ya empezó el sorteo o todos compraron. */
  prizeFinal: boolean;
  prizePerWinner: number;
  winners: WinnerInfo[];
  /** Epoch ms de la última bola (0 si aún no hay) y cada cuánto sale la siguiente (0 = manual). */
  lastDrawAt: number;
  intervalMs: number;
  /** Hora del servidor, para calcular la cuenta regresiva sin depender del reloj del cliente. */
  now: number;
}

export interface PurchaseInfo {
  quantity: number;
  unitPrice: number;
  total: number;
  status: "PENDING" | "CONFIRMED";
  createdAt: number;
}

export interface PlayerState {
  game: GameInfo;
  player: {
    id: string;
    name: string;
    /** Cartillas compradas en la ronda actual. */
    cards: CardNumbers[];
    coins: number;
    purchase: PurchaseInfo | null;
    /** Cartillas ofrecidas en la tienda; null cuando ya compró. */
    offer: CardNumbers[] | null;
  };
}

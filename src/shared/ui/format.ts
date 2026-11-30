import type { WinPattern } from "@/modules/draws/patterns";
import type { WinnerInfo } from "@/modules/games/types";

export const LETTERS = "BINGO";
export const letterOf = (n: number) => LETTERS[Math.floor((n - 1) / 15)];

export const MODE_OPTIONS: { value: WinPattern; label: string }[] = [
  { value: "HORIZONTAL", label: "Gana: línea horizontal" },
  { value: "VERTICAL", label: "Gana: línea vertical" },
  { value: "DIAGONAL", label: "Gana: diagonal" },
  { value: "FULL_CARD", label: "Gana: cartón lleno" },
];

const MODE_TEXT: Record<WinPattern, string> = {
  HORIZONTAL: "línea horizontal",
  VERTICAL: "línea vertical",
  DIAGONAL: "diagonal",
  FULL_CARD: "cartón lleno",
};
export const modeText = (m: WinPattern) => MODE_TEXT[m];

/** Nombres de los ganadores sin repetir (un jugador puede ganar con varias cartillas). */
export const winnerNames = (winners: WinnerInfo[]) => [...new Set(winners.map((w) => w.name))].join(", ");
export const distinctWinners = (winners: WinnerInfo[]) => new Set(winners.map((w) => w.playerId)).size;

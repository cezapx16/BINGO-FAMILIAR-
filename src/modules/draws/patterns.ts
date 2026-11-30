import type { CardNumbers } from "../cards/generator";

export type WinPattern = "HORIZONTAL" | "VERTICAL" | "DIAGONAL" | "FULL_CARD";

export const WIN_PATTERNS: readonly WinPattern[] = ["HORIZONTAL", "VERTICAL", "DIAGONAL", "FULL_CARD"];

type Line = [col: number, row: number][];

const R5 = [0, 1, 2, 3, 4];
const HORIZONTAL: Line[] = R5.map((r) => R5.map((c) => [c, r]));
const VERTICAL: Line[] = R5.map((c) => R5.map((r) => [c, r]));
const DIAGONAL: Line[] = [R5.map((i) => [i, i]), R5.map((i) => [i, 4 - i])];

const LINES: Record<Exclude<WinPattern, "FULL_CARD">, Line[]> = { HORIZONTAL, VERTICAL, DIAGONAL };

/** ¿La cartilla completa el patrón con los números sorteados? La casilla libre (0) siempre cuenta. */
export function isWinner(card: CardNumbers, drawn: ReadonlySet<number> | readonly number[], pattern: WinPattern): boolean {
  const set = drawn instanceof Set ? drawn : new Set(drawn);
  const marked = (c: number, r: number) => card[c][r] === 0 || set.has(card[c][r]);
  if (pattern === "FULL_CARD") return card.every((col, c) => col.every((_, r) => marked(c, r)));
  return LINES[pattern].some((line) => line.every(([c, r]) => marked(c, r)));
}

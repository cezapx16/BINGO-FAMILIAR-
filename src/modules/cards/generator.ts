import { randomInt } from "node:crypto";

/** Cartilla 5x5 indexada como card[columna][fila]; 0 = casilla libre (centro). */
export type CardNumbers = number[][];

const RANGES = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
] as const; // B, I, N, G, O

/** Genera una cartilla con los rangos tradicionales, sin repetir números y con el centro libre. */
export function generateCard(): CardNumbers {
  const card = RANGES.map(([min, max]) => {
    const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const column: number[] = [];
    while (column.length < 5) column.push(pool.splice(randomInt(pool.length), 1)[0]);
    return column;
  });
  card[2][2] = 0;
  return card;
}

export const generateCards = (count: number): CardNumbers[] => Array.from({ length: count }, generateCard);

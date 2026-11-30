import { describe, expect, it } from "vitest";
import type { CardNumbers } from "../cards/generator";
import { isWinner } from "./patterns";

// card[col][fila]: columna c contiene c*15+1..c*15+5; centro libre
const card: CardNumbers = [0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => c * 15 + r + 1));
card[2][2] = 0;

describe("isWinner", () => {
  it("detecta línea horizontal (fila 0 = primer número de cada columna)", () => {
    expect(isWinner(card, [1, 16, 31, 46, 61], "HORIZONTAL")).toBe(true);
    expect(isWinner(card, [1, 16, 31, 46], "HORIZONTAL")).toBe(false);
  });
  it("detecta línea vertical", () => {
    expect(isWinner(card, [1, 2, 3, 4, 5], "VERTICAL")).toBe(true);
    expect(isWinner(card, [1, 2, 3, 4], "VERTICAL")).toBe(false);
  });
  it("detecta diagonales usando la casilla libre", () => {
    expect(isWinner(card, [1, 17, 49, 65], "DIAGONAL")).toBe(true); // [0,0],[1,1],[3,3],[4,4] + libre
    expect(isWinner(card, [1, 17, 49], "DIAGONAL")).toBe(false);
    expect(isWinner(card, [5, 19, 47, 61], "DIAGONAL")).toBe(true); // [0,4],[1,3],[3,1],[4,0] + libre
  });
  it("cartón lleno exige las 24 casillas", () => {
    const all = card.flat().filter((v) => v !== 0);
    expect(isWinner(card, all, "FULL_CARD")).toBe(true);
    expect(isWinner(card, all.slice(1), "FULL_CARD")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { generateCard } from "./generator";

describe("generateCard", () => {
  it("respeta rangos B-I-N-G-O, centro libre y no repite números", () => {
    for (let n = 0; n < 200; n++) {
      const card = generateCard();
      expect(card).toHaveLength(5);
      card.forEach((col, c) => {
        expect(col).toHaveLength(5);
        col.forEach((v, r) => {
          if (c === 2 && r === 2) return expect(v).toBe(0);
          expect(v).toBeGreaterThanOrEqual(c * 15 + 1);
          expect(v).toBeLessThanOrEqual(c * 15 + 15);
        });
      });
      const nums = card.flat().filter((v) => v !== 0);
      expect(new Set(nums).size).toBe(24);
    }
  });
});

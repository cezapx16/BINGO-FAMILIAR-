import { describe, expect, it } from "vitest";
import { isWinner } from "@/modules/draws/patterns";
import { drawNext } from "@/modules/draws/service";
import { getGameInfo } from "@/modules/games/service";
import { getPlayerState } from "@/modules/players/service";
import { buyCards } from "@/modules/purchases/service";
import { join, newRoom, rejects } from "../helpers/utils";

describe("CU7 · Detección de ganadores (regla 14)", () => {
  it("el servidor determina el ganador y la partida pasa a WON", async () => {
    const { code, host } = await newRoom("HORIZONTAL");
    const token = await join(code, "Ana");
    await buyCards(code, token, [0, 1, 2], 2);
    let info = await getGameInfo(code);
    while (info.status !== "WON") info = await drawNext(code, host, 0);

    expect(info.winners.length).toBeGreaterThan(0);
    expect(info.winners.every((w) => w.name === "Ana" && w.pattern === "HORIZONTAL")).toBe(true);
    // cada cartilla ganadora cumple realmente el patrón con las bolas salidas hasta ese sorteo
    const state = await getPlayerState(code, token);
    for (const w of info.winners) {
      const drawn = info.draws.slice(0, w.drawOrder);
      expect(isWinner(state.player.cards[w.cardNumber - 1], drawn, "HORIZONTAL")).toBe(true);
    }
    await rejects(drawNext(code, host, 0), 409);
  });

  it("reparte el premio entre los jugadores ganadores", async () => {
    const { code, host } = await newRoom();
    const tokens = [await join(code, "A"), await join(code, "B"), await join(code, "C")];
    for (const t of tokens) await buyCards(code, t, [0, 1], 3);
    let info = await getGameInfo(code);
    while (info.status !== "WON") info = await drawNext(code, host, 0);
    const winners = new Set(info.winners.map((w) => w.playerId)).size;
    expect(info.prize).toBe(18);
    expect(info.prizePerWinner).toBe(Math.floor(18 / winners));
  });
});

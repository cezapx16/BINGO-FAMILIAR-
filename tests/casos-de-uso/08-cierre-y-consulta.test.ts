import { describe, expect, it } from "vitest";
import { drawNext } from "@/modules/draws/service";
import { finishGame, resetGame } from "@/modules/games/service";
import { getPlayerState } from "@/modules/players/service";
import { buyCards } from "@/modules/purchases/service";
import { OFFER_SIZE, STARTING_COINS } from "@/shared/constants";
import { fake, join, newRoom, rejects } from "../helpers/utils";

describe("CU8 · Cierre y consulta del historial", () => {
  it("el anfitrión puede cerrar y consultar recaudación e historial completo", async () => {
    const { code, host } = await newRoom();
    const token = await join(code);
    await buyCards(code, token, [0], 5);
    await drawNext(code, host, 0);
    const closed = await finishGame(code, host);
    expect(closed.status).toBe("FINISHED");
    expect(closed.draws).toHaveLength(1);
    expect(closed.prize).toBe(5);
    await rejects(finishGame(code, "falso"), 403);
    await rejects(drawNext(code, host, 0), 409);
  });
});

describe("Nueva ronda (regla 13)", () => {
  it("las monedas vuelven a 20, hay nueva tienda y se puede comprar de nuevo", async () => {
    const { code, host } = await newRoom();
    const token = await join(code);
    await buyCards(code, token, [0, 1], 5);
    await drawNext(code, host, 0);
    await rejects(buyCards(code, token, [0], 1), 409);

    const info = await resetGame(code, host, "VERTICAL");
    expect(info).toMatchObject({ round: 2, status: "OPEN", draws: [], mode: "VERTICAL", cardsSold: 0, prize: 0 });
    const state = await getPlayerState(code, token);
    expect(state.player.coins).toBe(STARTING_COINS);
    expect(state.player.offer).toHaveLength(OFFER_SIZE);
    expect(state.player.purchase).toBeNull();

    const again = await buyCards(code, token, [3], 7);
    expect(again.player.coins).toBe(13);
    // el historial de la ronda 1 se conserva
    expect(fake.db.tables.draw.filter((d: any) => d.round === 1)).toHaveLength(1);
    expect(fake.db.tables.purchase).toHaveLength(2);
  });

  it("solo el anfitrión reinicia la partida", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    await rejects(resetGame(code, token, "HORIZONTAL"), 403);
  });
});

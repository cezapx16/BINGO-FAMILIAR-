import { describe, expect, it } from "vitest";
import { finishGame } from "@/modules/games/service";
import { getPlayerState, joinGame } from "@/modules/players/service";
import { buyCards } from "@/modules/purchases/service";
import { OFFER_SIZE, STARTING_COINS } from "@/shared/constants";
import { fake, join, newRoom, PHONE, rejects } from "../helpers/utils";

describe("CU3 · Ingreso de participantes (regla 9)", () => {
  it("el jugador recibe 20 monedas y una tienda de cartillas", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    const state = await getPlayerState(code, token);
    expect(state.player.coins).toBe(STARTING_COINS);
    expect(state.player.offer).toHaveLength(OFFER_SIZE);
    expect(state.player.cards).toEqual([]);
    expect(state.game.players).toBe(1);
  });

  it("valida nombre y teléfono", async () => {
    const { code } = await newRoom();
    await rejects(joinGame(code, "  ", PHONE), 400);
    await rejects(joinGame(code, "Ana", "abc"), 400);
  });

  it("no permite entrar a una sala inexistente o finalizada", async () => {
    await rejects(joinGame("ZZZZZZ", "Ana", PHONE), 404);
    const { code, host } = await newRoom();
    await finishGame(code, host);
    await rejects(joinGame(code, "Ana", PHONE), 409);
  });

  it("un token de otra sala no da acceso", async () => {
    const a = await newRoom();
    const b = await newRoom();
    const token = await join(a.code);
    await rejects(getPlayerState(b.code, token), 404);
  });
});

describe("CU4 · Registro de compras (reglas 2, 3, 10-12)", () => {
  it("compra varias cartillas: total = cantidad × precio y descuenta monedas", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    const before = (await getPlayerState(code, token)).player.offer!;
    const state = await buyCards(code, token, [2, 0, 5], 4);
    expect(state.player.purchase).toMatchObject({ quantity: 3, unitPrice: 4, total: 12, status: "CONFIRMED" });
    expect(state.player.coins).toBe(8);
    expect(state.player.offer).toBeNull();
    // respeta el orden elegido y los números no cambian (regla 3)
    expect(state.player.cards).toEqual([before[2], before[0], before[5]]);
    expect(state.game).toMatchObject({ cardsSold: 3, buyers: 1, prize: 12 });
  });

  it("rechaza precio no entero, < 1 o mayor a las monedas", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    for (const price of [0, -1, 1.5, "3", null, 21]) await rejects(buyCards(code, token, [0], price), 400);
  });

  it("rechaza cuando cantidad × precio supera las monedas", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    await rejects(buyCards(code, token, [0, 1, 2], 7), 400); // 21 > 20
    const ok = await buyCards(code, token, [0, 1, 2], 6); // 18
    expect(ok.player.coins).toBe(2);
  });

  it("rechaza selecciones inválidas (vacía, repetida, fuera de rango)", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    for (const sel of [[], [0, 0], [-1], [OFFER_SIZE], "x", [1.5]]) await rejects(buyCards(code, token, sel, 1), 400);
  });

  it("solo se compra una vez por ronda (regla 12)", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    await buyCards(code, token, [0], 1);
    await rejects(buyCards(code, token, [1], 1), 409);
  });

  it("las cartillas no compradas se descartan y cada cartilla pertenece a una sola compra (regla 2)", async () => {
    const { code } = await newRoom();
    const a = await join(code, "Ana");
    const b = await join(code, "Beto");
    await buyCards(code, a, [0, 1], 1);
    await buyCards(code, b, [0], 1);
    const cards = fake.db.tables.card;
    expect(cards.every((c: any) => c.purchaseId)).toBe(true);
    expect(cards).toHaveLength(3);
    for (const c of cards) expect(fake.db.tables.purchase.filter((p: any) => p.id === c.purchaseId)).toHaveLength(1);
  });

  it("un token inválido no puede comprar", async () => {
    const { code } = await newRoom();
    await rejects(buyCards(code, "falso", [0], 1), 404);
    await rejects(buyCards(code, undefined, [0], 1), 404);
  });
});

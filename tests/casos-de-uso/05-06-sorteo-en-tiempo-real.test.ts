import { describe, expect, it } from "vitest";
import { drawNext } from "@/modules/draws/service";
import { getGameInfo, setMode } from "@/modules/games/service";
import { buyCards } from "@/modules/purchases/service";
import { setIo } from "@/modules/realtime/bus";
import { fake, join, newRoom, rejects } from "../helpers/utils";

describe("CU5 · Inicio de la partida y sorteo (reglas 4-7)", () => {
  it("solo el anfitrión puede sortear (regla 6)", async () => {
    const { code } = await newRoom();
    const token = await join(code);
    await rejects(drawNext(code, token, 0), 403);
    await rejects(drawNext(code, undefined, 0), 403);
  });

  it("exige al menos 1 jugador", async () => {
    const { code, host } = await newRoom();
    await rejects(drawNext(code, host, 0), 409);
  });

  it("la primera bola cierra la venta (reglas 4 y 12)", async () => {
    const { code, host } = await newRoom();
    const late = await join(code, "Tarde");
    const early = await join(code, "Pronto");
    await buyCards(code, early, [0], 1);
    const info = await drawNext(code, host, 0);
    expect(info.status === "PLAYING" || info.status === "WON").toBe(true);
    expect(info.draws).toHaveLength(1);
    expect(info.prizeFinal).toBe(true);
    await rejects(buyCards(code, late, [0], 1), 409);
  });

  it("nunca repite números y conserva el orden (reglas 5 y 7)", async () => {
    const { code, host } = await newRoom("FULL_CARD");
    const token = await join(code);
    await buyCards(code, token, [0], 1);
    let info = await getGameInfo(code);
    for (let i = 1; i <= 75; i++) {
      if (info.status === "WON") break;
      info = await drawNext(code, host, 0);
      expect(info.draws).toHaveLength(i);
    }
    expect(new Set(info.draws).size).toBe(info.draws.length);
    expect(info.draws.every((n) => n >= 1 && n <= 75)).toBe(true);
    const rows = [...fake.db.tables.draw].sort((a: any, b: any) => a.order - b.order);
    expect(rows.map((r: any) => r.number)).toEqual(info.draws);
    expect(rows.map((r: any) => r.order)).toEqual(rows.map((_: any, i: number) => i + 1));
  });

  it("se agotan las 75 bolas sin ganador cuando nadie compró", async () => {
    const { code, host } = await newRoom();
    await join(code);
    let info = await getGameInfo(code);
    for (let i = 0; i < 75; i++) info = await drawNext(code, host, 0);
    expect([...info.draws].sort((a, b) => a - b)).toEqual(Array.from({ length: 75 }, (_, i) => i + 1));
    await rejects(drawNext(code, host, 0), 409);
  });

  it("el intervalo informado se limita al máximo permitido", async () => {
    const { code, host } = await newRoom();
    await join(code);
    expect((await drawNext(code, host, 5000)).intervalMs).toBe(5000);
    expect((await drawNext(code, host, 10_000_000)).intervalMs).toBe(60_000);
    expect((await drawNext(code, host, -3)).intervalMs).toBe(0);
  });

  it("el modo solo cambia antes de sacar bolas", async () => {
    const { code, host } = await newRoom();
    await join(code);
    expect((await setMode(code, host, "DIAGONAL")).mode).toBe("DIAGONAL");
    await rejects(setMode(code, host, "otro"), 400);
    await drawNext(code, host, 0);
    await rejects(setMode(code, host, "VERTICAL"), 409);
  });
});

describe("CU6 · Resultados en tiempo real", () => {
  it("cada bola se emite a todos los conectados a la sala con el historial en orden", async () => {
    const { code, host } = await newRoom();
    await join(code);
    const emitted: { draws: number[] }[] = [];
    setIo({ to: (room: string) => ({ emit: (_e: string, info: any) => room === code && emitted.push(info) }) } as any);

    let info = await getGameInfo(code);
    for (let i = 0; i < 5; i++) info = await drawNext(code, host, 0);

    const withDraws = emitted.filter((e) => e.draws.length > 0);
    expect(withDraws.map((e) => e.draws.length)).toEqual([1, 2, 3, 4, 5]);
    expect(withDraws.at(-1)!.draws).toEqual(info.draws);
  });
});

import { describe, expect, it } from "vitest";
import { asCardNumbers } from "@/modules/cards/service";
import { isWinner } from "@/modules/draws/patterns";
import { drawNext } from "@/modules/draws/service";
import { finishGame, getGameInfo } from "@/modules/games/service";
import { getPlayerState } from "@/modules/players/service";
import { buyCards } from "@/modules/purchases/service";
import { setIo } from "@/modules/realtime/bus";
import { fake, join, newRoom } from "./helpers/utils";

/** Escenario de docs/criterios de aceptacion.md, ejecutado de principio a fin en un solo test. */
describe("Criterios de aceptación · partida real", () => {
  it("20 participantes, 60 cartillas, sorteo en tiempo real, ganador e historial", async () => {
    // ── Preparación y participación ─────────────────────────────
    // Un anfitrión crea el evento y comparte su URL (código de sala).
    const { code, host } = await newRoom("HORIZONTAL");
    const emitted: { draws: number[] }[] = [];
    setIo({ to: (room: string) => ({ emit: (_e: string, info: any) => room === code && emitted.push(info) }) } as any);

    // Al menos 20 participantes ingresan.
    const tokens: string[] = [];
    for (let i = 1; i <= 20; i++) tokens.push(await join(code, `Jugador ${i}`));
    expect((await getGameInfo(code)).players).toBe(20);

    // Se registran 60 cartillas: 3 por participante a 5 monedas.
    for (const t of tokens) await buyCards(code, t, [0, 1, 2], 5);

    // El anfitrión consulta las compras y la recaudación.
    const afterSales = await getGameInfo(code);
    expect(afterSales).toMatchObject({ players: 20, buyers: 20, cardsSold: 60, prize: 300, prizeFinal: true });
    expect(fake.db.tables.card).toHaveLength(60);

    // ── Desarrollo del sorteo ───────────────────────────────────
    // El anfitrión inicia y dirige el sorteo.
    let info = afterSales;
    while (info.status !== "WON" && info.draws.length < 75) info = await drawNext(code, host, 0);

    // Todos los participantes reciben los números en tiempo real.
    const drawEmits = emitted.filter((e) => e.draws.length > 0);
    expect(drawEmits.map((e) => e.draws.length)).toEqual(info.draws.map((_, i) => i + 1));
    expect(drawEmits.at(-1)!.draws).toEqual(info.draws);

    // Las cartillas se marcan automáticamente: cada jugador ve los números sorteados
    // y solo quien tiene una cartilla completa figura como ganador.
    expect(info.status).toBe("WON");
    expect(info.winners.length).toBeGreaterThan(0);
    const winnerIds = new Set(info.winners.map((w) => w.playerId));
    let winningPlayers = 0;
    for (const t of tokens) {
      const s = await getPlayerState(code, t);
      expect(s.game.draws).toEqual(info.draws);
      const won = s.player.cards.some((c) => isWinner(asCardNumbers(c), info.draws, "HORIZONTAL"));
      expect(won).toBe(winnerIds.has(s.player.id));
      if (won) winningPlayers++;
    }
    expect(winningPlayers).toBe(winnerIds.size);

    // ── Cierre de la partida ────────────────────────────────────
    // El sistema identificó al ganador; el anfitrión consulta el orden completo de los números.
    const final = await finishGame(code, host);
    expect(final.status).toBe("FINISHED");
    expect(final.draws).toEqual(info.draws);
    expect(new Set(final.draws).size).toBe(final.draws.length);
    expect(final.winners).toEqual(info.winners);
    expect(final.prize).toBe(300);
  });
});

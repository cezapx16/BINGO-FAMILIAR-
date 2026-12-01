import { randomInt } from "node:crypto";
import { BINGO_MAX_NUMBER, MAX_DRAW_INTERVAL_MS } from "@/shared/constants";
import { withGameLock } from "@/shared/db";
import { conflict } from "@/shared/errors";
import { asCardNumbers } from "../cards/service";
import { publish, requireHost } from "../games/service";
import type { GameInfo } from "../games/types";
import { isWinner } from "./patterns";

/**
 * Sortea la siguiente bola en el servidor. El número se guarda (con su orden) antes de notificar a nadie.
 * Evalúa todas las cartillas vendidas de la sala; puede haber varios ganadores en el mismo sorteo.
 * `intervalMs` solo informa a los clientes cada cuánto saldrá la próxima bola en modo automático.
 */
export async function drawNext(code: string, hostToken: unknown, intervalMs: unknown): Promise<GameInfo> {
  await requireHost(code, hostToken);
  const interval = Math.min(Math.max(Number(intervalMs) || 0, 0), MAX_DRAW_INTERVAL_MS);

  await withGameLock(code.toUpperCase(), async (tx, game) => {
    if (game.status === "FINISHED") throw conflict("La partida ya finalizó. Inicia una nueva ronda.");
    if (game.status === "WON") throw conflict("Ya hay ganador. Inicia una nueva ronda.");

    // Dentro del bloqueo de la sala: el conteo es exacto y nadie puede entrar a mitad de la validación
    if ((await tx.player.count({ where: { gameId: game.id } })) < 1)
      throw conflict("Necesitas al menos 1 jugador en la sala para iniciar la partida.");

    const previous = await tx.draw.findMany({
      where: { gameId: game.id, round: game.round },
      select: { number: true },
    });
    if (previous.length >= BINGO_MAX_NUMBER) throw conflict("Ya salieron las 75 bolas.");

    const used = new Set(previous.map((d) => d.number));
    const remaining = Array.from({ length: BINGO_MAX_NUMBER }, (_, i) => i + 1).filter((n) => !used.has(n));
    const number = remaining[randomInt(remaining.length)];
    const order = previous.length + 1;
    await tx.draw.create({ data: { gameId: game.id, round: game.round, order, number } });
    used.add(number);

    const sold = await tx.card.findMany({ where: { gameId: game.id, round: game.round, purchaseId: { not: null } } });
    const winning = sold.filter((c) => isWinner(asCardNumbers(c.numbers), used, game.mode));
    if (winning.length)
      await tx.winner.createMany({
        data: winning.map((c) => ({
          gameId: game.id,
          round: game.round,
          cardId: c.id,
          playerId: c.playerId,
          pattern: game.mode,
          drawOrder: order,
        })),
      });

    await tx.game.update({
      where: { id: game.id },
      data: { status: winning.length ? "WON" : "PLAYING", lastDrawAt: new Date(), drawIntervalMs: interval },
    });
  });

  return publish(code);
}

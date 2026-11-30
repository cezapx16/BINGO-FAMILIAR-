import type { Game } from "@/generated/prisma/client";
import { prisma } from "@/shared/prisma";
import type { GameInfo } from "./types";

/** Arma el estado público de la sala a partir de la base de datos (fuente de verdad). */
export async function buildGameInfo(game: Game): Promise<GameInfo> {
  const { id: gameId, round } = game;
  const [draws, players, purchases, cardsSold, winners] = await Promise.all([
    prisma.draw.findMany({ where: { gameId, round }, orderBy: { order: "asc" }, select: { number: true } }),
    prisma.player.count({ where: { gameId } }),
    prisma.purchase.aggregate({ where: { gameId, round }, _sum: { total: true }, _count: true }),
    prisma.card.count({ where: { gameId, round, purchaseId: { not: null } } }),
    prisma.winner.findMany({
      where: { gameId, round },
      orderBy: [{ drawOrder: "asc" }, { createdAt: "asc" }],
      include: { player: { select: { name: true } }, card: { select: { seq: true } } },
    }),
  ]);

  const prize = purchases._sum.total ?? 0;
  const buyers = purchases._count;
  const winnerPlayers = new Set(winners.map((w) => w.playerId)).size;

  return {
    code: game.code,
    mode: game.mode,
    round,
    status: game.status,
    draws: draws.map((d) => d.number),
    players,
    buyers,
    cardsSold,
    prize,
    prizeFinal: draws.length > 0 || (players > 0 && buyers === players),
    prizePerWinner: winnerPlayers ? Math.floor(prize / winnerPlayers) : 0,
    winners: winners.map((w) => ({
      playerId: w.playerId,
      name: w.player.name,
      cardNumber: w.card.seq ?? 0,
      pattern: w.pattern,
      drawOrder: w.drawOrder,
    })),
    lastDrawAt: game.lastDrawAt?.getTime() ?? 0,
    intervalMs: game.drawIntervalMs,
    now: Date.now(),
  };
}

import type { Game, WinMode } from "@/generated/prisma/client";
import { STARTING_COINS } from "@/shared/constants";
import { withGameLock } from "@/shared/db";
import { badRequest, conflict, forbidden, notFound } from "@/shared/errors";
import { prisma } from "@/shared/prisma";
import { hashToken, newGameCode, newToken } from "@/shared/security";
import { createOffer } from "../cards/service";
import { WIN_PATTERNS } from "../draws/patterns";
import { broadcastGame } from "../realtime/bus";
import { buildGameInfo } from "./info";
import type { GameInfo } from "./types";

export const parseMode = (value: unknown): WinMode | null =>
  typeof value === "string" && (WIN_PATTERNS as readonly string[]).includes(value) ? (value as WinMode) : null;

export async function findGame(code: string): Promise<Game> {
  const game = await prisma.game.findUnique({ where: { code: code.toUpperCase() } });
  if (!game) throw notFound("No existe una sala con ese código.");
  return game;
}

/** Verifica que el token pertenezca al anfitrión de la sala. */
export async function requireHost(code: string, token: unknown): Promise<Game> {
  const game = await findGame(code);
  if (typeof token !== "string" || hashToken(token) !== game.hostTokenHash)
    throw forbidden("Solo el anfitrión puede hacer esto.");
  return game;
}

export async function isHostToken(code: string, token: string): Promise<boolean> {
  const game = await prisma.game.findUnique({ where: { code: code.toUpperCase() } });
  return !!game && hashToken(token) === game.hostTokenHash;
}

export async function getGameInfo(code: string): Promise<GameInfo> {
  return buildGameInfo(await findGame(code));
}

/** Crea la sala; no se pide ningún dato del anfitrión. Devuelve el token del anfitrión (solo se muestra aquí). */
export async function createGame(mode: unknown): Promise<GameInfo & { hostToken: string }> {
  const hostToken = newToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const game = await prisma.game.create({
        data: { code: newGameCode(), hostTokenHash: hashToken(hostToken), mode: parseMode(mode) ?? "HORIZONTAL" },
      });
      return { ...(await buildGameInfo(game)), hostToken };
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e; // código repetido: reintentar
    }
  }
  throw new Error("No se pudo generar un código de sala único.");
}

export async function setMode(code: string, hostToken: unknown, mode: unknown): Promise<GameInfo> {
  await requireHost(code, hostToken);
  const parsed = parseMode(mode);
  if (!parsed) throw badRequest("Modo no válido.");
  await withGameLock(code.toUpperCase(), async (tx, game) => {
    if (game.status === "FINISHED") throw conflict("La partida ya finalizó. Inicia una nueva ronda.");
    if (game.status !== "OPEN") throw conflict("Cambia el modo antes de sacar bolas o inicia nueva ronda.");
    await tx.game.update({ where: { id: game.id }, data: { mode: parsed } });
  });
  return publish(code);
}

export async function finishGame(code: string, hostToken: unknown): Promise<GameInfo> {
  await requireHost(code, hostToken);
  return closeGame(code);
}

/** Cierra la sala sin token: lo usa el servidor cuando el anfitrión se desconecta. */
export async function closeGame(code: string): Promise<GameInfo> {
  await prisma.game.updateMany({ where: { code: code.toUpperCase(), status: { not: "FINISHED" } }, data: { status: "FINISHED" } });
  return publish(code);
}

/** Nueva ronda: se borran las bolas visibles, las monedas vuelven a 20 y cada jugador recibe cartillas nuevas. */
export async function resetGame(code: string, hostToken: unknown, mode: unknown): Promise<GameInfo> {
  await requireHost(code, hostToken);
  await withGameLock(code.toUpperCase(), async (tx, game) => {
    const round = game.round + 1;
    await tx.game.update({
      where: { id: game.id },
      data: { round, status: "OPEN", lastDrawAt: null, drawIntervalMs: 0, mode: parseMode(mode) ?? game.mode },
    });
    await tx.player.updateMany({ where: { gameId: game.id }, data: { coins: STARTING_COINS } });
    // Las ofertas sin comprar de la ronda anterior se descartan; las cartillas compradas quedan como historial.
    await tx.card.deleteMany({ where: { gameId: game.id, purchaseId: null } });
    const players = await tx.player.findMany({ where: { gameId: game.id }, select: { id: true } });
    for (const p of players) await createOffer(tx, game.id, p.id, round);
  });
  return publish(code);
}

/** Notifica a los conectados y devuelve el estado actualizado de la sala. */
export async function publish(code: string): Promise<GameInfo> {
  await broadcastGame(code.toUpperCase());
  return getGameInfo(code);
}

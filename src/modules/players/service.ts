import { STARTING_COINS } from "@/shared/constants";
import { withGameLock } from "@/shared/db";
import { badRequest, conflict, notFound } from "@/shared/errors";
import { prisma } from "@/shared/prisma";
import { hashToken, newToken } from "@/shared/security";
import { asCardNumbers, createOffer } from "../cards/service";
import { buildGameInfo } from "../games/info";
import { findGame, publish } from "../games/service";
import type { PlayerState } from "../games/types";

const PHONE_RE = /^\+?[\d\s-]{7,15}$/;

/** El jugador entra a la sala, recibe 20 monedas y su tienda de cartillas. Devuelve su token (solo aquí). */
export async function joinGame(code: string, name: unknown, phone: unknown): Promise<{ token: string }> {
  const cleanName = String(name ?? "").trim().slice(0, 60);
  const cleanPhone = String(phone ?? "").trim();
  if (!cleanName) throw badRequest("Escribe tu nombre.");
  if (!PHONE_RE.test(cleanPhone)) throw badRequest("Número de contacto no válido.");

  const token = newToken();
  await withGameLock(code.toUpperCase(), async (tx, game) => {
    if (game.status === "FINISHED") throw conflict("La partida ya finalizó.");
    const player = await tx.player.create({
      data: { gameId: game.id, tokenHash: hashToken(token), name: cleanName, phone: cleanPhone, coins: STARTING_COINS },
    });
    await createOffer(tx, game.id, player.id, game.round);
  });
  await publish(code);
  return { token };
}

/** Estado completo del jugador: sala + sus cartillas, monedas, compra y tienda. Sirve también para reconectar. */
export async function getPlayerState(code: string, token: string): Promise<PlayerState> {
  const game = await findGame(code);
  const player = await prisma.player.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!player || player.gameId !== game.id) throw notFound("Jugador no encontrado.");

  const [cards, purchase, info] = await Promise.all([
    prisma.card.findMany({ where: { playerId: player.id, round: game.round }, orderBy: [{ seq: "asc" }, { slot: "asc" }] }),
    prisma.purchase.findUnique({ where: { playerId_round: { playerId: player.id, round: game.round } } }),
    buildGameInfo(game),
  ]);

  return {
    game: info,
    player: {
      id: player.id,
      name: player.name,
      cards: cards.filter((c) => c.purchaseId).map((c) => asCardNumbers(c.numbers)),
      coins: player.coins,
      purchase: purchase && {
        quantity: purchase.quantity,
        unitPrice: purchase.unitPrice,
        total: purchase.total,
        status: purchase.status,
        createdAt: purchase.createdAt.getTime(),
      },
      offer: purchase ? null : cards.map((c) => asCardNumbers(c.numbers)),
    },
  };
}

import { OFFER_SIZE } from "@/shared/constants";
import { withGameLock } from "@/shared/db";
import { badRequest, conflict, notFound } from "@/shared/errors";
import { hashToken } from "@/shared/security";
import { publish } from "../games/service";
import type { PlayerState } from "../games/types";
import { getPlayerState } from "../players/service";

/**
 * Compra de cartillas: el jugador elige de su oferta y fija el precio por cartilla.
 * Reglas: una sola compra por ronda, solo antes de la primera bola, total <= monedas.
 * Corre bajo el bloqueo de la sala, así no compite con el sorteo ni con otra compra.
 */
export async function buyCards(code: string, token: unknown, indices: unknown, price: unknown): Promise<PlayerState> {
  if (typeof token !== "string") throw notFound("Jugador no encontrado.");

  await withGameLock(code.toUpperCase(), async (tx, game) => {
    const player = await tx.player.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!player || player.gameId !== game.id) throw notFound("Jugador no encontrado.");
    if (game.status !== "OPEN") throw conflict("La venta está cerrada: ya empezó el sorteo.");
    const already = await tx.purchase.findUnique({
      where: { playerId_round: { playerId: player.id, round: game.round } },
    });
    if (already) throw conflict("Ya compraste tus cartillas en esta ronda.");

    if (!Number.isInteger(price) || (price as number) < 1 || (price as number) > player.coins)
      throw badRequest(`El precio debe ser un número entero entre 1 y ${player.coins}.`);
    const unitPrice = price as number;

    if (
      !Array.isArray(indices) ||
      !indices.length ||
      new Set(indices).size !== indices.length ||
      !indices.every((i) => Number.isInteger(i) && i >= 0 && i < OFFER_SIZE)
    )
      throw badRequest("Selecciona al menos una cartilla válida.");
    const slots = indices as number[];

    const total = slots.length * unitPrice;
    if (total > player.coins) throw badRequest(`No te alcanzan las monedas (total ${total}, tienes ${player.coins}).`);

    const offered = await tx.card.findMany({
      where: { playerId: player.id, round: game.round, purchaseId: null, slot: { in: slots } },
    });
    if (offered.length !== slots.length) throw badRequest("Selecciona al menos una cartilla válida.");

    const purchase = await tx.purchase.create({
      data: {
        gameId: game.id,
        playerId: player.id,
        round: game.round,
        quantity: slots.length,
        unitPrice,
        total,
        status: "CONFIRMED",
      },
    });
    // seq respeta el orden en que el jugador eligió las cartillas
    for (const [i, slot] of slots.entries()) {
      const card = offered.find((c) => c.slot === slot)!;
      await tx.card.update({ where: { id: card.id }, data: { purchaseId: purchase.id, seq: i + 1 } });
    }
    // Las que no compró ya no se pueden vender: se descartan
    await tx.card.deleteMany({ where: { playerId: player.id, round: game.round, purchaseId: null } });
    await tx.player.update({ where: { id: player.id }, data: { coins: { decrement: total } } });
  });

  await publish(code);
  return getPlayerState(code, token);
}

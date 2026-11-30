import type { Prisma } from "@/generated/prisma/client";
import { OFFER_SIZE } from "@/shared/constants";
import type { Tx } from "@/shared/db";
import { generateCards, type CardNumbers } from "./generator";

/** Crea las cartillas que verá un jugador en la tienda durante una ronda. */
export async function createOffer(tx: Tx, gameId: string, playerId: string, round: number): Promise<void> {
  const data = generateCards(OFFER_SIZE).map((numbers, slot) => ({
    gameId,
    playerId,
    round,
    slot,
    numbers: numbers as Prisma.InputJsonValue,
  }));
  await tx.card.createMany({ data });
}

export const asCardNumbers = (json: unknown) => json as CardNumbers;

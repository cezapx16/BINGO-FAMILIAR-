import type { Game, Prisma } from "@/generated/prisma/client";
import { prisma } from "./prisma";
import { notFound } from "./errors";

export type Tx = Prisma.TransactionClient;

/**
 * Ejecuta `fn` en una transacción que bloquea la fila de la sala (SELECT ... FOR UPDATE).
 * Serializa compras, sorteos y cierres de la misma sala: evita sobreventa y números repetidos
 * aunque lleguen peticiones simultáneas.
 */
export async function withGameLock<T>(code: string, fn: (tx: Tx, game: Game) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Game" WHERE code = ${code} FOR UPDATE`;
    if (!rows.length) throw notFound("No existe una sala con ese código.");
    const game = await tx.game.findUniqueOrThrow({ where: { id: rows[0].id } });
    return fn(tx, game);
  });
}

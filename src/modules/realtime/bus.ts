import type { Server } from "socket.io";
import { prisma } from "@/shared/prisma";
import { buildGameInfo } from "../games/info";
import type { ServerToClientEvents, ClientToServerEvents } from "./events";

type IoServer = Server<ClientToServerEvents, ServerToClientEvents>;

// El servidor custom (server.ts) y los route handlers viven en el mismo proceso: se comparte por globalThis.
const g = globalThis as unknown as { __bingoIo?: IoServer };

export const setIo = (io: IoServer) => {
  g.__bingoIo = io;
};

/** Avisa a todos los conectados a la sala que su estado cambió. Sin Socket.IO activo no hace nada. */
export async function broadcastGame(code: string): Promise<void> {
  const io = g.__bingoIo;
  if (!io) return;
  const game = await prisma.game.findUnique({ where: { code } });
  if (game) io.to(code).emit("room:update", await buildGameInfo(game));
}

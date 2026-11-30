import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { prisma } from "@/shared/prisma";
import { buildGameInfo } from "../games/info";
import { isHostToken } from "../games/service";
import { setIo } from "./bus";
import type { ClientToServerEvents, ServerToClientEvents } from "./events";
import { hostConnected, hostDisconnected } from "./presence";

/**
 * Tiempo real: cada sala es un room de Socket.IO. Al cambiar el estado se avisa a todos los conectados
 * (ver bus.ts); los datos personales (cartillas, monedas) cada cliente los pide por HTTP con su token.
 * Si el anfitrión cierra la ventana y no vuelve en unos instantes, la partida termina.
 */
export function attachRealtime(httpServer: HttpServer) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer);
  setIo(io);

  io.on("connection", (socket) => {
    let hostOf: string | null = null;

    socket.on("room:join", async (rawCode, hostToken) => {
      try {
        const code = String(rawCode ?? "").toUpperCase();
        const game = await prisma.game.findUnique({ where: { code } });
        if (!game) return;
        await socket.join(code);
        if (hostToken && !hostOf && (await isHostToken(code, hostToken))) {
          hostOf = code;
          hostConnected(code);
        }
        socket.emit("room:update", await buildGameInfo(game));
      } catch (e) {
        console.error(e);
      }
    });

    socket.on("disconnect", () => {
      if (hostOf) hostDisconnected(hostOf);
    });
  });

  return io;
}

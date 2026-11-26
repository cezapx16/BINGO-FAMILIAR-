import "dotenv/config";
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { prisma } from "./src/lib/prisma";
import {
  BINGO_MAX_NUMBER,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from "./src/lib/events";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);

const app = next({ dev, hostname: "0.0.0.0", port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => handle(req, res));
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer);

  io.on("connection", (socket) => {
    socket.on("game:join", async (code) => {
      const game = await prisma.game.findUnique({
        where: { code },
        include: { draws: { orderBy: { createdAt: "asc" } } },
      });
      if (!game) return socket.emit("game:error", "Partida no encontrada");
      await socket.join(code);
      socket.emit("game:state", { code, draws: game.draws.map((d) => d.number) });
    });

    socket.on("game:draw", async (code) => {
      const game = await prisma.game.findUnique({
        where: { code },
        include: { draws: true },
      });
      if (!game) return socket.emit("game:error", "Partida no encontrada");

      const drawn = new Set(game.draws.map((d) => d.number));
      const remaining = Array.from({ length: BINGO_MAX_NUMBER }, (_, i) => i + 1).filter(
        (n) => !drawn.has(n),
      );
      if (remaining.length === 0) return socket.emit("game:error", "No quedan numeros");

      const number = remaining[Math.floor(Math.random() * remaining.length)];
      await prisma.draw.create({ data: { gameId: game.id, number } });
      await prisma.game.update({ where: { id: game.id }, data: { status: "IN_PROGRESS" } });
      io.to(code).emit("game:drawn", { number });
    });
  });

  httpServer.listen(port, () => {
    console.log(`> Proyecto Bingo listo en http://localhost:${port}`);
  });
});
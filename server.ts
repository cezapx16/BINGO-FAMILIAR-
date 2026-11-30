import "dotenv/config";
import { createServer } from "node:http";
import next from "next";
import { attachRealtime } from "./src/modules/realtime/server";
import { startTunnel } from "./src/shared/tunnel";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);

const app = next({ dev, hostname: "0.0.0.0", port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => handle(req, res));
  attachRealtime(httpServer);

  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`> Bingo listo en http://localhost:${port}`);
    if (dev) void startTunnel(port);
  });
});

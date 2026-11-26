"use client";

import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "./events";

export type BingoSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function createSocket(): BingoSocket {
  return io(process.env.NEXT_PUBLIC_SOCKET_URL ?? undefined, {
    transports: ["websocket"],
  });
}
"use client";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import type { GameInfo } from "@/modules/games/types";
import type { ClientToServerEvents, ServerToClientEvents } from "@/modules/realtime/events";

const POLL_MS = 10_000;

/**
 * Tiempo real (Socket.IO): el servidor avisa en cuanto cambia la sala.
 * El sondeo cada 10 s queda de respaldo y también sirve al reconectar tras perder la red.
 */
export function useGameRoom(opts: {
  code: string;
  hostToken?: string;
  onUpdate: (info: GameInfo) => void;
  onPoll: () => void;
}) {
  const { code, hostToken } = opts;
  const handlers = useRef(opts);
  useEffect(() => {
    handlers.current = opts;
  });

  useEffect(() => {
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io();
    socket.on("connect", () => socket.emit("room:join", code, hostToken)); // también al reconectar
    socket.on("room:update", (info) => handlers.current.onUpdate(info));
    const timer = setInterval(() => handlers.current.onPoll(), POLL_MS);
    return () => {
      clearInterval(timer);
      socket.disconnect();
    };
  }, [code, hostToken]);
}

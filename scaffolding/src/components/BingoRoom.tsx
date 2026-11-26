"use client";

import { useEffect, useRef, useState } from "react";
import { BINGO_MAX_NUMBER } from "@/lib/events";
import { createSocket, type BingoSocket } from "@/lib/socket";

export default function BingoRoom({ code }: { code: string }) {
  const socketRef = useRef<BingoSocket | null>(null);
  const [draws, setDraws] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = createSocket();
    socketRef.current = socket;
    socket.on("connect", () => socket.emit("game:join", code));
    socket.on("game:state", (s) => setDraws(s.draws));
    socket.on("game:drawn", ({ number }) => setDraws((d) => [...d, number]));
    socket.on("game:error", setError);
    return () => {
      socket.disconnect();
    };
  }, [code]);

  const drawn = new Set(draws);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Partida {code}</h2>
        <button
          className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500"
          onClick={() => socketRef.current?.emit("game:draw", code)}
        >
          Sacar numero
        </button>
      </div>
      {error && <p className="text-red-600">{error}</p>}
      <div className="grid grid-cols-10 gap-1">
        {Array.from({ length: BINGO_MAX_NUMBER }, (_, i) => i + 1).map((n) => (
          <span
            key={n}
            className={`rounded p-2 text-center text-sm ${
              drawn.has(n) ? "bg-indigo-600 text-white" : "bg-zinc-200 text-zinc-700"
            }`}
          >
            {n}
          </span>
        ))}
      </div>
    </section>
  );
}
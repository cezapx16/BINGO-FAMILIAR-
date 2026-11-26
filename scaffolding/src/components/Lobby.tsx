"use client";

import { useState } from "react";
import BingoRoom from "./BingoRoom";

export default function Lobby() {
  const [code, setCode] = useState<string | null>(null);

  async function createGame() {
    const res = await fetch("/api/games", { method: "POST" });
    const game = await res.json();
    setCode(game.code);
  }

  if (code) return <BingoRoom code={code} />;

  return (
    <button
      className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500"
      onClick={createGame}
    >
      Crear partida
    </button>
  );
}
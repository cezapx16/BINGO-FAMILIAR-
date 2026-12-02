"use client";

import { useEffect, useState } from "react";
import { distinctWinners, winnerNames } from "@/shared/ui/format";
import type { GameInfo } from "../types";

export type WinKind = "host" | "won" | "lost";

/** Pantalla de resultado a pantalla completa; regresa al inicio sola a los 10 s. */
export default function WinOverlay({ kind, game, onClose }: { kind: WinKind; game: GameInfo; onClose: () => void }) {
  const [left, setLeft] = useState(10);
  useEffect(() => {
    const timer = setInterval(() => setLeft((n) => n - 1), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (left < 0) onClose();
  }, [left, onClose]);

  useEffect(() => {
    if (kind === "won") {
      try {
        navigator.vibrate?.([300, 100, 300, 100, 600]);
      } catch {}
    }
  }, [kind]);

  const names = winnerNames(game.winners);
  const host = kind === "host";
  const won = kind === "won";
  const title = host ? (distinctWinners(game.winners) > 1 ? "¡GANADORES!" : "¡GANADOR!") : won ? "¡GANASTE!" : "No ganaste";
  const prize = host
    ? game.prize
      ? `Premio total: ${game.prize} 🪙`
      : ""
    : won && game.prizePerWinner
      ? `GANASTE ${game.prizePerWinner} MONEDAS 🪙`
      : "";
  const sub = won ? "¡Felicitaciones!" : (host ? "🏆 " : "Ganó: ") + names;

  return (
    <div
      className="overlay open"
      style={{ background: "radial-gradient(circle at 20% 10%,var(--p2),var(--p1) 60%)", zIndex: 20 }}
    >
      <div className="ganaste">
        <div className="g1">{host || won ? "🏆" : "😔"}</div>
        <div className="g2">{title}</div>
        <div className="g3">{prize}</div>
        <div className="g4">{sub}</div>
        {!host && game.prize > 0 && <div className="g3">Premio total: {game.prize} 🪙</div>}
        <button className="btn" onClick={onClose}>
          Ir al inicio
        </button>
        <div className="g3" style={{ fontSize: "1rem", fontWeight: 600, color: "var(--p4)" }}>
          Volviendo al inicio en {Math.max(left, 0)}s
        </div>
      </div>
    </div>
  );
}

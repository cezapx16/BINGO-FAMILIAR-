"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/shared/ui/api";
import BigBall from "@/shared/ui/BigBall";
import Chips from "@/shared/ui/Chips";
import Countdown from "@/shared/ui/Countdown";
import { LETTERS, MODE_OPTIONS, modeText, winnerNames } from "@/shared/ui/format";
import { stampGame, type Stamped } from "@/shared/ui/stamp";
import { hostKey } from "@/shared/ui/storage";
import { useGameRoom } from "@/shared/ui/useGameRoom";
import { useStoredToken } from "@/shared/ui/useStored";
import type { WinPattern } from "../../draws/patterns";
import type { GameInfo } from "../types";
import LoadingView from "@/shared/ui/Spinner";
import WinOverlay from "./WinOverlay";

const AUTO_INTERVAL_MS = 5000;

/** Tablero 1-75 con las bolas que ya salieron; la última se resalta. */
function Board({ draws }: { draws: number[] }) {
  const last = draws[draws.length - 1];
  const out = new Set(draws);
  return (
    <div className="panelbox board">
      {[0, 1, 2, 3, 4].map((r) => (
        <div className="brow" key={r}>
          <b>{LETTERS[r]}</b>
          {Array.from({ length: 15 }, (_, i) => {
            const n = r * 15 + i + 1;
            return (
              <span key={n} className={n === last ? "last" : out.has(n) ? "d" : ""}>
                {n}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function HostRoom({ code, initial }: { code: string; initial: GameInfo | null }) {
  const router = useRouter();
  const [game, setGame] = useState<Stamped<GameInfo> | null>(() => (initial ? stampGame(initial) : null));
  const [baseUrl, setBaseUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [autoOn, setAutoOn] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [copied, setCopied] = useState(false);
  // Si ya había ganador al abrir la sala no se vuelve a mostrar la pantalla de victoria
  const celebratedRound = useRef(initial?.winners.length ? initial.round : 0);

  // Token del anfitrión guardado al crear la sala; sin él no se puede dirigir la partida
  const token = useStoredToken(hostKey(code));
  useEffect(() => {
    if (token === null) router.replace("/");
  }, [token, router]);

  const apply = useCallback((info: GameInfo) => {
    if (info.winners.length && celebratedRound.current !== info.round) {
      celebratedRound.current = info.round;
      setShowWin(true);
    }
    if (info.winners.length || info.status === "FINISHED") setAutoOn(false);
    if (info.status === "FINISHED") setAutoMode(false);
    setGame(stampGame(info));
  }, []);

  const refresh = useCallback(() => {
    api<GameInfo>(`/api/games/${code}`).then(apply).catch(() => {});
  }, [code, apply]);

  // Carga inicial: la sala ya viene del servidor; solo se pide aquí si esa carga falló
  useEffect(() => {
    if (!token) return;
    api<{ publicUrl: string }>("/api/config")
      .then((c) => setBaseUrl(c.publicUrl || location.origin))
      .catch(() => setBaseUrl(location.origin));
    if (initial) return;
    api<GameInfo>(`/api/games/${code}`)
      .then((info) => {
        if (info.winners.length) celebratedRound.current = info.round;
        apply(info);
      })
      .catch((e: Error) => setMsg(e.message));
  }, [token, code, apply, initial]);

  useGameRoom({ code, hostToken: token ?? undefined, onUpdate: apply, onPoll: refresh });

  // Al cerrar la ventana el anfitrión avisa de inmediato; si solo refresca, la nueva página reconecta y cancela el cierre.
  useEffect(() => {
    if (!token) return;
    const leave = () => {
      try {
        navigator.sendBeacon(`/api/games/${code}/leave`, new Blob([JSON.stringify({ hostToken: token })], { type: "application/json" }));
      } catch {}
    };
    addEventListener("pagehide", leave);
    return () => removeEventListener("pagehide", leave);
  }, [code, token]);

  const draw = useCallback(
    async (auto: boolean) => {
      try {
        apply(await api<GameInfo>(`/api/games/${code}/draw`, { hostToken: token, intervalMs: auto ? AUTO_INTERVAL_MS : 0 }));
        setMsg("");
      } catch (e) {
        setMsg((e as Error).message);
        setAutoOn(false);
      }
    },
    [code, token, apply],
  );

  // Modo automático: una bola cada 5 s mientras no se pause
  useEffect(() => {
    if (!autoOn) return;
    const first = setTimeout(() => void draw(true), 0);
    const timer = setInterval(() => void draw(true), AUTO_INTERVAL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [autoOn, draw]);

  const stopAuto = () => {
    setAutoOn(false);
    setAutoMode(false);
  };
  const goHome = useCallback(() => {
    router.push("/");
  }, [router]);

  async function finish() {
    if (!confirm("¿Finalizar la partida? El bingo se termina para todos los jugadores.")) return;
    stopAuto();
    try {
      await api(`/api/games/${code}/finish`, { hostToken: token });
      goHome();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function changeMode(mode: WinPattern) {
    try {
      apply(await api<GameInfo>(`/api/games/${code}/mode`, { hostToken: token, mode }));
      setMsg("");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function newRound() {
    if (!confirm("¿Iniciar una nueva ronda? Se borran las bolas y los jugadores recibirán cartillas nuevas.")) return;
    stopAuto();
    try {
      apply(await api<GameInfo>(`/api/games/${code}/reset`, { hostToken: token, mode: game?.mode }));
      setMsg("");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (!token || !game) {
    if (!msg) return <LoadingView text="Cargando sala…" />;
    return <div className="view"><div className="panelbox"><p>{msg}</p></div></div>;
  }

  const url = `${baseUrl}/p/${code}`;
  const draws = game.draws;
  const last = draws[draws.length - 1] ?? 0;
  const hasWinner = game.winners.length > 0;
  const finished = game.status === "FINISHED";
  const noPlayers = game.players < 1;
  const cannotDraw = hasWinner || finished || draws.length >= 75 || noPlayers;

  return (
    <div className="view">
      {showWin && hasWinner && (
        <WinOverlay
          kind="host"
          game={game}
          onClose={() => {
            stopAuto();
            goHome();
          }}
        />
      )}

      <div className="panelbox">
        <h2>
          Sala <span>{code}</span> — eres el anfitrión
        </h2>
        <p style={{ marginBottom: 10 }}>Comparte este enlace con los jugadores:</p>
        <div className="linkrow">
          <input value={baseUrl ? url : ""} readOnly />
          <button className="btn primary" onClick={() => copyLink(url)}>
            {copied ? "¡Copiado!" : "Copiar enlace"}
          </button>
        </div>
        <a
          className="btn ghost"
          target="_blank"
          rel="noopener"
          href={"https://wa.me/?text=" + encodeURIComponent(`¡Únete a mi bingo! ${url}`)}
          style={{ display: "inline-block", marginTop: 10, textDecoration: "none", fontSize: ".9rem", padding: "8px 16px" }}
        >
          Compartir por WhatsApp
        </a>
      </div>

      <div className="panelbox">
        <div
          className="hpremio"
          aria-live="polite"
          style={{ fontWeight: 700, marginBottom: 10, textAlign: "center" }}
        >
          👥 {game.players} {game.players === 1 ? "jugador ingresado" : "jugadores ingresados"}
          {noPlayers && !finished && (
            <small style={{ display: "block", fontWeight: 400 }}>
              Se necesita al menos 1 jugador para iniciar la partida. Comparte el enlace.
            </small>
          )}
        </div>
        <div className="hpremio">
          {game.buyers ? (
            <>
              🏆 Premio total: {game.prize} 🪙
              <small>
                {game.buyers} de {game.players} jugador(es) ya compraron · {game.cardsSold} cartilla(s) vendidas
              </small>
            </>
          ) : (
            <small>Aún nadie ha comprado cartillas ({game.players} jugador(es) en la sala)</small>
          )}
        </div>
        <div className="controls">
          <button className="btn big" disabled={cannotDraw} onClick={() => void draw(false)}>
            🎲 Sacar bola
          </button>
          {!autoMode && (
            <button
              className="btn ghost"
              disabled={cannotDraw}
              onClick={() => {
                setAutoMode(true);
                setAutoOn(true);
              }}
            >
              ▶ Automático
            </button>
          )}
          <select
            className="fld"
            value={game.mode}
            disabled={draws.length > 0 || finished}
            onChange={(e) => changeMode(e.target.value as WinPattern)}
          >
            {MODE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button className="btn ghost" onClick={newRound}>
            Nueva ronda
          </button>
        </div>
        {autoMode && (
          <div className="controls" style={{ marginTop: 12 }}>
            <button className="btn ghost" disabled={!autoOn} onClick={() => setAutoOn(false)}>
              ⏸ Pausar
            </button>
            <button className="btn ghost" disabled={autoOn} onClick={() => setAutoOn(true)}>
              ▶ Reanudar
            </button>
            <button className="btn ghost" onClick={finish}>
              ⏹ Finalizar partida
            </button>
          </div>
        )}
        <div className="msg err" style={{ textAlign: "center" }}>
          {msg}
        </div>
      </div>

      <div className="panelbox stage">
        <BigBall last={last} />
        <Countdown nextDrawAt={autoOn ? game.nextDrawAt : 0} />
        <div>
          {`Ronda ${game.round} · ${draws.length}/75 bolas · ${game.players} jugador(es) · ${game.cardsSold} cartilla(s) vendidas · Gana: ${modeText(game.mode)}`}
        </div>
        <Chips draws={draws} />
        {(hasWinner || finished) && (
          <div className="win">
            {hasWinner ? `🏆 ¡BINGO! Ganó: ${winnerNames(game.winners)}` : "🏁 Partida finalizada. El bingo ha terminado."}
          </div>
        )}
      </div>

      <Board draws={draws} />
    </div>
  );
}

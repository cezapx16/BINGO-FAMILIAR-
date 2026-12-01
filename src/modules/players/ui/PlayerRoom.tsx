"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/shared/ui/api";
import BigBall from "@/shared/ui/BigBall";
import Chips from "@/shared/ui/Chips";
import Countdown from "@/shared/ui/Countdown";
import { modeText, winnerNames } from "@/shared/ui/format";
import PrizeSummary from "@/shared/ui/PrizeSummary";
import { nextDrawAt } from "@/shared/ui/stamp";
import { marksKey, playerKey, storage } from "@/shared/ui/storage";
import { useGameRoom } from "@/shared/ui/useGameRoom";
import { useStoredToken } from "@/shared/ui/useStored";
import PlayerCards, { cellKey } from "../../cards/ui/PlayerCards";
import WinOverlay from "../../games/ui/WinOverlay";
import type { GameInfo, PlayerState } from "../../games/types";
import Shop from "../../purchases/ui/Shop";
import LoadingView from "@/shared/ui/Spinner";
import JoinForm from "./JoinForm";

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "join" }
  | { kind: "play"; token: string }
  | { kind: "end" };

const MARKING_TIMEOUT_MS = 30_000;

/** Entrada de /p/CODE: decide si el visitante debe unirse, seguir jugando o ya no hay partida. */
export default function PlayerRoom({ code, initial }: { code: string; initial: GameInfo | null }) {
  const router = useRouter();
  const home = useCallback(() => router.push("/"), [router]);
  // La sala llega ya resuelta desde el servidor; solo se consulta aquí si esa carga falló
  const [info, setInfo] = useState<GameInfo | null>(initial);
  const [error, setError] = useState("");
  const [ended, setEnded] = useState(false);
  const [lost, setLost] = useState(false);
  const [joined, setJoined] = useState<string | null>(null);
  const stored = useStoredToken(playerKey(code));

  useEffect(() => {
    if (initial) return;
    let alive = true;
    api<GameInfo>(`/api/games/${code}`)
      .then((i) => alive && setInfo(i))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [code, initial]);

  const finished = ended || info?.status === "FINISHED";
  useEffect(() => {
    if (finished) storage.del(playerKey(code));
  }, [finished, code]);

  const token = joined ?? (lost ? null : stored);
  const view: View = error
    ? { kind: "error", message: error }
    : finished
      ? { kind: "end" }
      : !info || token === undefined
        ? { kind: "loading" }
        : token
          ? { kind: "play", token }
          : { kind: "join" };

  switch (view.kind) {
    case "loading":
      return <LoadingView text="Cargando sala…" />;
    case "error":
      return <Notice title="Sala no disponible" text={view.message} action={{ label: "Ir al inicio", onClick: home }} />;
    case "end":
      return (
        <Notice
          title="🏁 Partida finalizada"
          text="El anfitrión terminó el bingo. ¡Gracias por jugar!"
          action={{ label: "Ir al inicio", onClick: home }}
        />
      );
    case "join":
      return (
        <JoinScreen
          code={code}
          onClose={home}
          onEnd={() => setEnded(true)}
          onJoined={(t) => {
            storage.set(playerKey(code), { token: t });
            setJoined(t);
          }}
        />
      );
    case "play":
      return (
        <PlaySession
          code={code}
          token={view.token}
          onHome={home}
          onEnd={() => {
            storage.del(playerKey(code));
            try {
              navigator.vibrate?.([200, 100, 200]);
            } catch {}
            setEnded(true);
          }}
          onLost={() => {
            storage.del(playerKey(code));
            setJoined(null);
            setLost(true);
          }}
        />
      );
  }
}

function Notice({ title, text, action }: { title?: string; text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="view">
      <div className="panelbox" style={{ maxWidth: 440, margin: "40px auto", width: "100%", textAlign: "center" }}>
        {title && <h2>{title}</h2>}
        <p>{text}</p>
        {action && (
          <button className="btn primary" style={{ width: "100%" }} onClick={action.onClick}>
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}

/** Formulario de ingreso; mientras tanto vigila que el anfitrión no cierre la sala. */
function JoinScreen({
  code,
  onJoined,
  onClose,
  onEnd,
}: {
  code: string;
  onJoined: (token: string) => void;
  onClose: () => void;
  onEnd: () => void;
}) {
  const check = useCallback((info: GameInfo) => info.status === "FINISHED" && onEnd(), [onEnd]);
  useGameRoom({
    code,
    onUpdate: check,
    onPoll: () => {
      api<GameInfo>(`/api/games/${code}`).then(check).catch(() => {});
    },
  });
  return <JoinForm code={code} onJoined={onJoined} onClose={onClose} />;
}

type Session = { data: PlayerState; nextDrawAt: number };

function PlaySession({
  code,
  token,
  onHome,
  onEnd,
  onLost,
}: {
  code: string;
  token: string;
  onHome: () => void;
  onEnd: () => void;
  onLost: () => void;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [marks, setMarks] = useState<{ round: number; set: Set<string> }>({ round: 0, set: new Set() });
  const [celebration, setCelebration] = useState<"won" | "lost" | null>(null);
  const [timedOutRound, setTimedOutRound] = useState(0);
  const [celebratedRound, setCelebratedRound] = useState(0);
  const marksRound = useRef(0);
  const waited = useRef(false);

  const apply = useCallback(
    (data: PlayerState) => {
      if (data.game.status === "FINISHED") return onEnd();
      // Las marcas manuales se guardan por ronda; al cambiar de ronda se cargan las de la nueva
      if (marksRound.current !== data.game.round) {
        marksRound.current = data.game.round;
        const saved = storage.get<string[]>(marksKey(code, data.game.round, token)) ?? [];
        setMarks({ round: data.game.round, set: new Set(saved) });
      }
      setSession({ data, nextDrawAt: nextDrawAt(data.game) });
    },
    [code, token, onEnd],
  );

  const refresh = useCallback(async () => {
    try {
      apply(await api<PlayerState>(`/api/games/${code}/player/${token}`));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) onLost();
    }
  }, [code, token, apply, onLost]);

  useEffect(() => {
    const first = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(first);
  }, [refresh]);
  useGameRoom({ code, onUpdate: () => void refresh(), onPoll: () => void refresh() });

  const state = session?.data;
  const game = state?.game;
  const player = state?.player;
  const round = game?.round ?? 0;
  const mine = game && player ? game.winners.filter((w) => w.playerId === player.id) : [];
  const hasWinners = !!game?.winners.length;
  const drawn = game?.draws ?? [];
  const winning = mine.map((w) => w.cardNumber);

  // Antes de mostrar GANASTE, el jugador marca a mano las casillas salidas de su cartilla ganadora (máx. 30 s)
  const pending =
    player && mine.length
      ? winning.reduce((count, n) => {
          const card = player.cards[n - 1];
          if (!card) return count;
          for (let r = 0; r < 5; r++)
            for (let c = 0; c < 5; c++)
              if (drawn.includes(card[c][r]) && !marks.set.has(cellKey(n - 1, r, c))) count++;
          return count;
        }, 0)
      : 0;
  const awaitingMarks = pending > 0 && timedOutRound !== round && celebratedRound !== round;

  useEffect(() => {
    if (!awaitingMarks) return;
    waited.current = true;
    const timer = setTimeout(() => setTimedOutRound(round), MARKING_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [awaitingMarks, round]);

  // Pantalla de resultado: una vez por ronda
  const hasMine = mine.length > 0;
  useEffect(() => {
    if (!hasWinners || awaitingMarks || celebratedRound === round) return;
    const timer = setTimeout(
      () => {
        setCelebratedRound(round);
        setCelebration(hasMine ? "won" : "lost");
      },
      waited.current ? 600 : 0,
    );
    return () => clearTimeout(timer);
  }, [hasWinners, hasMine, awaitingMarks, celebratedRound, round]);

  function toggleMark(key: string) {
    const set = new Set(marks.set);
    if (!set.delete(key)) set.add(key);
    storage.set(marksKey(code, round, token), [...set]);
    setMarks({ round, set });
  }

  async function buy(indices: number[], price: number) {
    apply(await api<PlayerState>(`/api/games/${code}/buy`, { token, indices, price }));
  }

  if (!session || !game || !player) return <LoadingView text="Cargando tu partida…" />;

  const purchase = player.purchase;
  const last = drawn[drawn.length - 1] ?? 0;

  return (
    <div className="view">
      {celebration && <WinOverlay kind={celebration} game={game} onClose={onHome} />}

      <div className="panelbox stage">
        <h2>
          Sala <span>{code}</span> · <span>{player.name}</span>
        </h2>
        <BigBall last={last} />
        <Countdown nextDrawAt={session.nextDrawAt} idleText="⏳ Esperando la próxima bola…" />
        <div>{`Ronda ${game.round} · ${drawn.length}/75 bolas · ${game.players} jugador(es) · Gana: ${modeText(game.mode)}`}</div>
        <Chips draws={drawn} />
        {hasWinners && (
          <div className="win">
            {hasMine
              ? pending > 0
                ? "🏆 ¡Tienes BINGO! Marca las casillas que salieron"
                : "🏆 ¡BINGO! ¡GANASTE!"
              : `😔 No ganaste esta vez. Ganó: ${winnerNames(game.winners)}`}
          </div>
        )}
      </div>

      {player.offer && <Shop key={game.round} offer={player.offer} coins={player.coins} game={game} onBuy={buy} />}

      {purchase && (
        <div className="panelbox" style={{ textAlign: "center" }}>
          Compraste {purchase.quantity} cartilla(s){purchase.total ? ` por ${purchase.total} 🪙` : ""} · Te quedan{" "}
          {player.coins} 🪙
          <PrizeSummary game={game} />
        </div>
      )}

      {purchase && (
        <>
          <PlayerCards cards={player.cards} drawn={drawn} marks={marks.set} winning={winning} onToggle={toggleMark} />
          <p className="tip">
            Toca un número para marcarlo. Los que ya salieron tienen borde dorado. El sistema detecta automáticamente
            al ganador.
          </p>
        </>
      )}
    </div>
  );
}

import type { GameInfo } from "@/modules/games/types";

/** Premio total visible para los jugadores apenas uno haya comprado. */
export default function PrizeSummary({ game }: { game: GameInfo }) {
  if (!game.buyers) return null;
  return (
    <>
      <div className="premio">
        🏆 Premio total: <b>{game.prize} 🪙</b>
      </div>
      <div className="tip">
        {game.buyers} de {game.players} jugador(es) ya compraron ·{" "}
        {game.prizeFinal ? "¡premio final!" : "el premio puede subir"}
      </div>
    </>
  );
}

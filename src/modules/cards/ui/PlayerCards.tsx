"use client";

import { LETTERS } from "@/shared/ui/format";
import type { CardNumbers } from "../generator";

/** Clave de una casilla marcada a mano: tarjeta-fila-columna. */
export const cellKey = (card: number, row: number, col: number) => `${card}-${row}-${col}`;

/**
 * Cartillas del jugador. Los números que ya salieron tienen borde dorado; el jugador los marca a mano
 * (la marca se guarda en su navegador). El ganador lo decide siempre el servidor.
 */
export default function PlayerCards({
  cards,
  drawn,
  marks,
  winning,
  onToggle,
}: {
  cards: CardNumbers[];
  drawn: number[];
  marks: Set<string>;
  /** Números (1..n) de las cartillas ganadoras de este jugador. */
  winning: number[];
  onToggle: (key: string) => void;
}) {
  const out = new Set(drawn);
  return (
    <div className="cards">
      {cards.map((card, i) => (
        <div className={`pc${winning.includes(i + 1) ? " ganadora" : ""}`} key={i}>
          <h4>Cartilla {i + 1}</h4>
          <div className="pgrid">
            {[...LETTERS].map((l) => (
              <div className="h" key={l}>
                {l}
              </div>
            ))}
            {[0, 1, 2, 3, 4].flatMap((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const v = card[c][r];
                if (v === 0)
                  return (
                    <button key={`${r}-${c}`} className="free m" disabled>
                      LIBRE
                    </button>
                  );
                const k = cellKey(i, r, c);
                const cls = [marks.has(k) ? "m" : "", out.has(v) ? "salio" : ""].filter(Boolean).join(" ");
                return (
                  <button key={k} className={cls} onClick={() => onToggle(k)}>
                    {v}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import { useState } from "react";
import PrizeSummary from "@/shared/ui/PrizeSummary";
import { LETTERS } from "@/shared/ui/format";
import type { CardNumbers } from "../../cards/generator";
import type { GameInfo } from "../../games/types";

/** Tienda: el jugador fija el precio por cartilla y toca las cartillas que quiere comprar. */
export default function Shop({
  offer,
  coins,
  game,
  onBuy,
}: {
  offer: CardNumbers[];
  coins: number;
  game: GameInfo;
  onBuy: (indices: number[], price: number) => Promise<void>;
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [priceText, setPriceText] = useState("1");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const closed = game.status !== "OPEN";
  const count = selected.size;
  const price = parseInt(priceText, 10);
  const priceOk = Number.isInteger(price) && price >= 1;
  const total = priceOk ? count * price : 0;
  const canBuy = priceOk && count > 0 && total <= coins && !closed && !busy;

  let summary: string;
  if (!priceOk) summary = "Escribe un precio entero de 1 o más.";
  else if (!count) summary = "Selecciona al menos una cartilla.";
  else
    summary =
      `${count} cartilla(s) × ${price} = ${total} monedas · ` +
      (total > coins ? `No te alcanzan (tienes ${coins})` : `Te quedan ${coins - total}`);

  function toggle(i: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(i)) next.add(i);
      return next;
    });
  }

  async function buy() {
    if (
      !confirm(
        `Vas a comprar ${count} cartilla(s) a ${price} monedas cada una.\nTotal a pagar: ${total} monedas (te quedarán ${coins - total}).\n¿Confirmar compra?`,
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      // El orden de selección define el número de cada cartilla
      await onBuy([...selected], price);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="panelbox">
      <h2>Compra tus cartillas</h2>
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <span className="coins">🪙 <span>{coins}</span></span>
      </div>
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <PrizeSummary game={game} />
      </div>
      <p className="tip" style={{ marginBottom: 10 }}>
        Pon el precio que pagas por cada cartilla y toca las que quieres comprar.
      </p>
      <div className="shopbar" style={{ marginBottom: 14 }}>
        <label htmlFor="price" style={{ fontWeight: 600 }}>
          Precio por cartilla (monedas)
        </label>
        <input
          id="price"
          className="fld"
          type="number"
          min={1}
          max={coins}
          step={1}
          inputMode="numeric"
          value={priceText}
          onChange={(e) => setPriceText(e.target.value)}
        />
      </div>
      <div className="cards shop">
        {offer.map((card, i) => (
          <div key={i} className={`pc${selected.has(i) ? " sel" : ""}`} onClick={() => toggle(i)}>
            <h4>Cartilla {i + 1}</h4>
            <div className="pgrid">
              {[...LETTERS].map((l) => (
                <div className="h" key={l}>
                  {l}
                </div>
              ))}
              {[0, 1, 2, 3, 4].flatMap((r) =>
                [0, 1, 2, 3, 4].map((c) =>
                  card[c][r] === 0 ? (
                    <div className="c free" key={`${r}-${c}`}>
                      LIBRE
                    </div>
                  ) : (
                    <div className="c" key={`${r}-${c}`}>
                      {card[c][r]}
                    </div>
                  ),
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="shopbar" style={{ marginTop: 14 }}>
        <div className={`sum${priceOk && total > coins ? " err" : ""}`}>{summary}</div>
        <button className="btn primary" disabled={!canBuy} onClick={buy}>
          Confirmar compra
        </button>
        <div className="msg err">{closed ? "La venta está cerrada. Espera la próxima ronda." : error}</div>
      </div>
    </div>
  );
}

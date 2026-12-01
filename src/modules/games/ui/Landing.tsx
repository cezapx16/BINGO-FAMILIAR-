"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { api } from "@/shared/ui/api";
import { MODE_OPTIONS } from "@/shared/ui/format";
import { hostKey, storage } from "@/shared/ui/storage";
import type { WinPattern } from "../../draws/patterns";
import type { GameInfo } from "../types";

const noopSubscribe = () => () => {};

/** Números al azar por columna B-I-N-G-O (solo decorativos). */
function randomColumns(): number[][] {
  return [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]].map(([a, b]) => {
    const n: number[] = [];
    while (n.length < 5) {
      const v = a + Math.floor(Math.random() * (b - a + 1));
      if (!n.includes(v)) n.push(v);
    }
    return n;
  });
}
let demoColumns: number[][] | null = null;
const getDemoColumns = () => (demoColumns ??= randomColumns());

/** Cartilla decorativa de la portada; se genera solo en el cliente para que el HTML del servidor coincida. */
function DemoCard() {
  const cols = useSyncExternalStore(noopSubscribe, getDemoColumns, () => null);
  const [on, setOn] = useState<Set<string>>(new Set());

  const toggle = (k: string) =>
    setOn((prev) => {
      const next = new Set(prev);
      if (!next.delete(k)) next.add(k);
      return next;
    });

  return (
    <div className="card">
      <h3>BINGO</h3>
      <div className="grid">
        {cols &&
          [0, 1, 2, 3, 4].flatMap((r) =>
            [0, 1, 2, 3, 4].map((c) => {
              const k = `${r}-${c}`;
              if (r === 2 && c === 2)
                return (
                  <div key={k} className="cell free on">
                    LIBRE
                  </div>
                );
              return (
                <div key={k} className={`cell${on.has(k) ? " on" : ""}`} onClick={() => toggle(k)}>
                  {cols[c][r]}
                </div>
              );
            }),
          )}
      </div>
      <div className="hint">Toca los números para marcarlos</div>
    </div>
  );
}

export default function Landing() {
  const router = useRouter();
  const [mode, setMode] = useState<WinPattern>("HORIZONTAL");
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [joinError, setJoinError] = useState("");

  async function createRoom() {
    setCreating(true);
    setCreateError("");
    try {
      const game = await api<GameInfo & { hostToken: string }>("/api/games", { mode });
      storage.set(hostKey(game.code), { token: game.hostToken });
      router.push(`/host/${game.code}`);
    } catch (e) {
      setCreateError((e as Error).message);
      setCreating(false);
    }
  }

  async function joinRoom(e: React.SyntheticEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return setJoinError("Escribe el código de la sala.");
    try {
      await api<GameInfo>(`/api/games/${encodeURIComponent(c)}`);
      router.push(`/p/${c}`);
    } catch (err) {
      setJoinError((err as Error).message);
    }
  }

  return (
    <>
      <main>
        <section>
          <h1>
            ¡Gira el bombo y <em>gana</em> a lo grande!
          </h1>
          <p className="lead">Crea tu sala, comparte el enlace y juega bingo en tiempo real desde tu celular.</p>
        <section className="rooms">
          <div className="panelbox">
            <h2>Crear sala (anfitrión)</h2>
            <p>Tú sacas las bolas y compartes el enlace con los jugadores.</p>
            <div className="row">
              <select className="fld" value={mode} onChange={(e) => setMode(e.target.value as WinPattern)}>
                {MODE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button className={`btn primary${creating ? " busy" : ""}`} disabled={creating} onClick={createRoom}>
                {creating ? "Creando sala" : "Crear sala"}
              </button>
            </div>
            <div className="msg err">{createError}</div>
          </div>
          <div className="panelbox">
            <h2>Unirme a una sala</h2>
            <p>Escribe el código o abre el enlace que te compartieron.</p>
            <form className="row" onSubmit={joinRoom}>
              <input
                className="fld"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setJoinError("");
                }}
                placeholder="CÓDIGO (EJ. K7M2PX)"
                maxLength={6}
                autoComplete="off"
                style={{ textTransform: "uppercase" }}
              />
              <button className="btn primary" type="submit">
                Entrar
              </button>
            </form>
            <div className="msg err">{joinError}</div>
          </div>
        </section>
        </section>
        <section>
          <DemoCard />
        </section>
      </main>

      <section className="steps">
        <h2>Cómo funciona</h2>
        <div className="steps-grid">
          <div className="step"><b>1</b><h3>Crea la sala</h3><p>Un clic y listo: eliges cómo se gana.</p></div>
          <div className="step"><b>2</b><h3>Comparte la URL</h3><p>Cada sala tiene un enlace único.</p></div>
          <div className="step"><b>3</b><h3>Recibe tu cartilla</h3><p>Ingresa tus datos y marca tus números.</p></div>
          <div className="step"><b>4</b><h3>¡Juega y gana!</h3><p>Las bolas llegan en vivo y el sistema detecta al ganador.</p></div>
        </div>
      </section>
      <footer>© 2026 Bingo Party · Juega con responsabilidad</footer>
    </>
  );
}

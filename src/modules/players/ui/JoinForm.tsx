"use client";

import { useState } from "react";
import { api } from "@/shared/ui/api";

/** Datos mínimos del jugador (nombre y contacto). Al entrar recibe 20 monedas para comprar cartillas. */
export default function JoinForm({
  code,
  onJoined,
  onClose,
}: {
  code: string;
  onJoined: (token: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.SyntheticEvent) {
    e.preventDefault();
    try {
      const r = await api<{ token: string }>(`/api/games/${code}/join`, { name, phone });
      onJoined(r.token);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="overlay open">
      <form className="modal" onSubmit={submit} noValidate>
        <button type="button" className="close" aria-label="Cerrar" onClick={onClose}>
          &times;
        </button>
        <h2>
          Unirte a la sala <span>{code}</span>
        </h2>
        <div className="coinbadge">🪙 20 monedas para comprar tus cartillas</div>
        <label htmlFor="jName">Nombre completo</label>
        <input id="jName" autoComplete="name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        <label htmlFor="jPhone">Número de contacto</label>
        <input
          id="jPhone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <button className="btn primary" type="submit">
          Continuar a comprar cartillas
        </button>
        <div className="msg err">{error}</div>
      </form>
    </div>
  );
}

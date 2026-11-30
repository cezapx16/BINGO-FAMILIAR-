"use client";

import { useEffect, useState } from "react";

/** Segundos para que salga la próxima bola. `nextDrawAt` = 0 → no hay cuenta regresiva. */
export default function Countdown({ nextDrawAt, idleText = "" }: { nextDrawAt: number; idleText?: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 250);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const seconds = nextDrawAt && now ? Math.ceil((nextDrawAt - now) / 1000) : 1;
  const ready = !!nextDrawAt && seconds <= 0;
  const text = !nextDrawAt ? idleText : seconds > 0 ? `⏱ Próxima bola en ${seconds} s` : "🎲 ¡Saliendo la bola!";
  return <div className={`countdown${ready ? " ya" : ""}`}>{text}</div>;
}

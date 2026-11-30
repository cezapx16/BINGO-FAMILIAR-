"use client";

import { useEffect, useRef } from "react";
import { letterOf } from "./format";
import { playBallSound } from "./sound";

/** Bola grande con la última sorteada. Suena y anima cuando cambia (la primera pintada no suena). */
export default function BigBall({ last }: { last: number }) {
  const prev = useRef<number | null>(null);
  useEffect(() => {
    if (prev.current !== null && last && last !== prev.current) playBallSound();
    prev.current = last;
  }, [last]);

  return (
    <div className="bigball pop" key={last}>
      {last ? (
        <div>
          <div className="l">{letterOf(last)}</div>
          <div className="n">{last}</div>
        </div>
      ) : (
        <div>
          <div className="n">?</div>
        </div>
      )}
    </div>
  );
}

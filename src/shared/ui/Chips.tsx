import { letterOf } from "./format";

/** Últimas 10 bolas, la más reciente primero. */
export default function Chips({ draws }: { draws: number[] }) {
  return (
    <div className="chips">
      {draws
        .slice()
        .reverse()
        .slice(0, 10)
        .map((n) => (
          <span key={n}>
            {letterOf(n)}
            {n}
          </span>
        ))}
    </div>
  );
}

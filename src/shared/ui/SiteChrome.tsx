import Link from "next/link";

/** Bolas decorativas flotantes + encabezado con el logo y el botón de inicio. */
export default function SiteChrome() {
  return (
    <>
      <div className="ball" style={{ width: 70, height: 70, top: "14%", left: "46%", fontSize: "1.4rem" }}>
        B7
      </div>
      <div
        className="ball"
        style={{ width: 50, height: 50, top: "60%", left: "4%", fontSize: "1rem", animationDelay: "-2s" }}
      >
        N32
      </div>
      <div
        className="ball"
        style={{ width: 60, height: 60, top: "80%", right: "6%", fontSize: "1.2rem", animationDelay: "-4s" }}
      >
        O68
      </div>
      <header>
        <Link href="/" className="logo" style={{ color: "inherit", textDecoration: "none" }}>
          BINGO<span>★</span>PARTY
        </Link>
        <nav>
          <Link href="/" className="btn primary" style={{ textDecoration: "none" }}>
            Inicio
          </Link>
        </nav>
      </header>
    </>
  );
}

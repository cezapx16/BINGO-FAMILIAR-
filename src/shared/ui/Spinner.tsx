/** Indicador de carga de pantalla completa para salas y rutas que aún se están resolviendo. */
export default function LoadingView({ text = "Cargando sala…" }: { text?: string }) {
  return (
    <div className="view">
      <div className="panelbox" style={{ maxWidth: 440, margin: "40px auto", width: "100%", textAlign: "center" }}>
        <div className="loading" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true" />
          <p>{text}</p>
        </div>
      </div>
    </div>
  );
}

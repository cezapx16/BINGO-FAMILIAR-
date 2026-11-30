// Los navegadores (sobre todo en celular) bloquean el audio hasta un toque del usuario:
// se crea/reanuda el AudioContext en el primer gesto y luego se reutiliza.
let ctx: AudioContext | null = null;

function unlockAudio() {
  try {
    const AC =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state !== "running") void ctx.resume();
  } catch {}
}

if (typeof document !== "undefined")
  for (const ev of ["pointerdown", "touchstart", "touchend", "click", "keydown"])
    document.addEventListener(ev, unlockAudio, { passive: true });

/** Sonido suave al salir una bola. */
export function playBallSound() {
  try {
    unlockAudio();
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.setValueAtTime(1600, t + 0.08);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  } catch {}
}

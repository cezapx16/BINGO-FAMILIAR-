import { closeGame } from "../games/service";

interface HostPresence {
  connections: number;
  timer: ReturnType<typeof setTimeout> | null;
}

// Compartido por globalThis: lo usan el servidor de sockets y el route handler /leave.
const g = globalThis as unknown as { __bingoHosts?: Map<string, HostPresence> };
const hosts = (g.__bingoHosts ??= new Map<string, HostPresence>());

const presence = (code: string): HostPresence => {
  let p = hosts.get(code);
  if (!p) hosts.set(code, (p = { connections: 0, timer: null }));
  return p;
};

/** Margen para que un refresco de página (desconecta y reconecta) no termine la partida. */
const GRACE_MS = 500;

export function hostConnected(code: string) {
  const p = presence(code);
  p.connections++;
  if (p.timer) clearTimeout(p.timer);
  p.timer = null;
}

export function hostDisconnected(code: string, all = false) {
  const p = presence(code);
  p.connections = all ? 0 : Math.max(0, p.connections - 1);
  if (p.timer) clearTimeout(p.timer);
  p.timer = setTimeout(() => {
    p.timer = null;
    if (p.connections === 0) closeGame(code).catch(console.error);
  }, GRACE_MS);
}

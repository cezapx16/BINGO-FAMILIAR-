import { requireHost } from "@/modules/games/service";
import { hostDisconnected } from "@/modules/realtime/presence";
import { handle, readJson } from "@/shared/http";

/** El navegador del anfitrión avisa al cerrarse (sendBeacon), sin esperar a que caiga el socket. */
export const POST = handle<{ code: string }>(async (req, { code }) => {
  await requireHost(code, (await readJson(req)).hostToken);
  hostDisconnected(code.toUpperCase(), true);
  return {};
});

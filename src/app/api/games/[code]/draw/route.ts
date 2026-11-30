import { drawNext } from "@/modules/draws/service";
import { handle, readJson } from "@/shared/http";

export const POST = handle<{ code: string }>(async (req, { code }) => {
  const body = await readJson(req);
  return drawNext(code, body.hostToken, body.intervalMs);
});

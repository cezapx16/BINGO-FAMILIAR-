import { setMode } from "@/modules/games/service";
import { handle, readJson } from "@/shared/http";

export const POST = handle<{ code: string }>(async (req, { code }) => {
  const body = await readJson(req);
  return setMode(code, body.hostToken, body.mode);
});

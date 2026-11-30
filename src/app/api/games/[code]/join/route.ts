import { joinGame } from "@/modules/players/service";
import { handle, readJson } from "@/shared/http";

export const POST = handle<{ code: string }>(async (req, { code }) => {
  const body = await readJson(req);
  return joinGame(code, body.name, body.phone);
}, 201);

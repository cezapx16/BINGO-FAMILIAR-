import { finishGame } from "@/modules/games/service";
import { handle, readJson } from "@/shared/http";

export const POST = handle<{ code: string }>(async (req, { code }) => finishGame(code, (await readJson(req)).hostToken));

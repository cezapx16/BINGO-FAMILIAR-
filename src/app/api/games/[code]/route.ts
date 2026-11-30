import { getGameInfo } from "@/modules/games/service";
import { handle } from "@/shared/http";

export const GET = handle<{ code: string }>((_req, { code }) => getGameInfo(code));

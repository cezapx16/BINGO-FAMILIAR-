import { getPlayerState } from "@/modules/players/service";
import { handle } from "@/shared/http";

export const GET = handle<{ code: string; token: string }>((_req, { code, token }) => getPlayerState(code, token));

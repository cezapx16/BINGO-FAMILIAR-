import { createGame } from "@/modules/games/service";
import { handle, readJson } from "@/shared/http";

/** Crear sala. Devuelve el estado público y el token del anfitrión (solo se entrega una vez). */
export const POST = handle(async (req) => createGame((await readJson(req)).mode), 201);

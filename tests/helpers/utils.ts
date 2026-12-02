import { expect } from "vitest";
import { fake } from "./state";
export { fake };
import { AppError } from "@/shared/errors";
import { createGame } from "@/modules/games/service";
import { joinGame } from "@/modules/players/service";


export const PHONE = "+57 300 123 4567";

/** Espera que la promesa falle con un error de negocio con ese código HTTP. */
export async function rejects(p: Promise<unknown>, status: number) {
  const err = await p.then(
    () => null,
    (e) => e,
  );
  expect(err).toBeInstanceOf(AppError);
  expect((err as AppError).status).toBe(status);
}

export async function newRoom(mode: string = "HORIZONTAL") {
  const game = await createGame(mode);
  return { code: game.code, host: game.hostToken };
}

export async function join(code: string, name = "Ana") {
  return (await joinGame(code, name, PHONE)).token;
}

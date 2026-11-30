import { createHash, randomBytes, randomInt } from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Código de sala de 6 caracteres sin letras ambiguas (0/O, 1/I). */
export const newGameCode = () =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

/** Token secreto (anfitrión o jugador). En la base de datos solo se guarda su hash. */
export const newToken = () => randomBytes(16).toString("hex");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

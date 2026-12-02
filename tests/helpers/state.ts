import type { createFakePrisma } from "./fakePrisma";

/** Base de datos en memoria de la prueba en curso (la reinicia `setup.ts` antes de cada test). */
export const fake = { db: null as unknown as ReturnType<typeof createFakePrisma> };

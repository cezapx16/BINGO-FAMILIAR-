import { describe, expect, it } from "vitest";
import { createGame } from "@/modules/games/service";
import { hashToken } from "@/shared/security";
import { fake } from "../helpers/utils";

describe("CU1-2 · Creación del evento y generación de la URL única", () => {
  it("crea la sala con un código de 6 caracteres y estado OPEN", async () => {
    const g = await createGame("HORIZONTAL");
    expect(g.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(g.status).toBe("OPEN");
    expect(g.round).toBe(1);
    expect(g.draws).toEqual([]);
  });

  it("cada evento tiene un código distinto (regla 1)", async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 30; i++) codes.add((await createGame("HORIZONTAL")).code);
    expect(codes.size).toBe(30);
  });

  it("solo guarda el hash del token del anfitrión", async () => {
    const g = await createGame("VERTICAL");
    const row = fake.db.tables.game[0];
    expect(row.hostTokenHash).toBe(hashToken(g.hostToken));
    expect(JSON.stringify(row)).not.toContain(g.hostToken);
    expect(g.mode).toBe("VERTICAL");
  });

  it("un modo inválido usa HORIZONTAL por defecto", async () => {
    expect((await createGame("nada")).mode).toBe("HORIZONTAL");
  });
});

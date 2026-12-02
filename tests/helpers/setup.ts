import { beforeEach, vi } from "vitest";
import { createFakePrisma } from "./fakePrisma";
import { fake } from "./state";

// Todos los servicios usan esta base en memoria en lugar de PostgreSQL.
vi.mock("@/shared/prisma", async () => {
  const { fake } = await import("./state");
  return {
    get prisma() {
      return fake.db;
    },
  };
});

beforeEach(() => {
  fake.db = createFakePrisma();
  (globalThis as { __bingoIo?: unknown }).__bingoIo = undefined;
});

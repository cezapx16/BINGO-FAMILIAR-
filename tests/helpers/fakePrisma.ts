/**
 * Base de datos en memoria que imita la parte de Prisma que usan los servicios.
 * Permite probar los casos de uso completos sin PostgreSQL.
 */
type Row = Record<string, any>;
type Where = Record<string, any>;

let counter = 0;
const nextId = () => `id${++counter}`;

const matches = (row: Row, where: Where = {}): boolean =>
  Object.entries(where).every(([key, cond]) => {
    if (cond && typeof cond === "object" && !(cond instanceof Date)) {
      if ("in" in cond) return cond.in.includes(row[key]);
      if ("not" in cond) return row[key] !== cond.not;
      // clave compuesta, p. ej. playerId_round
      return Object.entries(cond).every(([k, v]) => row[k] === v);
    }
    return row[key] === cond;
  });

const sorted = (rows: Row[], orderBy?: Row | Row[]) => {
  const order = ([] as Row[]).concat(orderBy ?? []);
  return [...rows].sort((a, b) => {
    for (const o of order)
      for (const [k, dir] of Object.entries(o)) {
        if (a[k] === b[k]) continue;
        return (a[k] > b[k] ? 1 : -1) * (dir === "desc" ? -1 : 1);
      }
    return 0;
  });
};

export function createFakePrisma() {
  const tables: Record<string, Row[]> = { game: [], player: [], purchase: [], card: [], draw: [], winner: [] };

  const table = (name: string, defaults: () => Row = () => ({})) => {
    const rows = tables[name];
    const find = (where?: Where) => rows.find((r) => matches(r, where));
    return {
      create: async ({ data }: { data: Row }) => {
        const row = { id: nextId(), createdAt: new Date(), ...defaults(), ...data };
        rows.push(row);
        return row;
      },
      createMany: async ({ data }: { data: Row[] }) => {
        for (const d of data) rows.push({ id: nextId(), createdAt: new Date(), ...defaults(), ...d });
        return { count: data.length };
      },
      findUnique: async ({ where }: { where: Where }) => find(where) ?? null,
      findUniqueOrThrow: async ({ where }: { where: Where }) => {
        const row = find(where);
        if (!row) throw new Error("not found");
        return row;
      },
      findMany: async ({ where, orderBy }: { where?: Where; orderBy?: Row | Row[]; [k: string]: any } = {}) =>
        sorted(rows.filter((r) => matches(r, where)), orderBy),
      count: async ({ where }: { where?: Where } = {}) => rows.filter((r) => matches(r, where)).length,
      update: async ({ where, data }: { where: Where; data: Row }) => {
        const row = find(where);
        if (!row) throw new Error("not found");
        apply(row, data);
        return row;
      },
      updateMany: async ({ where, data }: { where?: Where; data: Row }) => {
        const hit = rows.filter((r) => matches(r, where));
        hit.forEach((r) => apply(r, data));
        return { count: hit.length };
      },
      deleteMany: async ({ where }: { where?: Where } = {}) => {
        const keep = rows.filter((r) => !matches(r, where));
        const count = rows.length - keep.length;
        rows.splice(0, rows.length, ...keep);
        return { count };
      },
    };
  };

  const apply = (row: Row, data: Row) => {
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === "object" && !(v instanceof Date) && "decrement" in v) row[k] -= v.decrement;
      else row[k] = v;
    }
  };

  const game = table("game", () => ({ mode: "HORIZONTAL", status: "OPEN", round: 1, lastDrawAt: null, drawIntervalMs: 0 }));
  const gameCreate = game.create;
  game.create = async (args) => {
    if (tables.game.some((g) => g.code === args.data.code)) throw Object.assign(new Error("unique"), { code: "P2002" });
    return gameCreate(args);
  };

  const purchase = {
    ...table("purchase"),
    aggregate: async ({ where }: { where?: Where }) => {
      const rows = tables.purchase.filter((r) => matches(r, where));
      return { _sum: { total: rows.length ? rows.reduce((s, r) => s + r.total, 0) : null }, _count: rows.length };
    },
  };
  const winner = {
    ...table("winner"),
    findMany: async ({ where, orderBy }: { where?: Where; orderBy?: Row[] }) =>
      sorted(tables.winner.filter((r) => matches(r, where)), orderBy).map((w) => ({
        ...w,
        player: { name: tables.player.find((p) => p.id === w.playerId)!.name },
        card: { seq: tables.card.find((c) => c.id === w.cardId)!.seq ?? null },
      })),
  };
  const draw = {
    ...table("draw"),
    create: async (args: { data: Row }) => {
      const dup = tables.draw.some(
        (d) => d.gameId === args.data.gameId && d.round === args.data.round && d.number === args.data.number,
      );
      if (dup) throw Object.assign(new Error("unique"), { code: "P2002" });
      return table("draw").create(args);
    },
  };

  const db: Record<string, any> = {
    game,
    player: table("player"),
    purchase,
    card: table("card", () => ({ purchaseId: null, seq: null })),
    draw,
    winner,
    $queryRaw: async (_s: TemplateStringsArray, code: string) =>
      tables.game.filter((g) => g.code === code).map((g) => ({ id: g.id })),
    $transaction: async (fn: (tx: unknown) => unknown) => fn(db),
  };
  return Object.assign(db, { tables });
}

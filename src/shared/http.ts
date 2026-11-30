import { AppError } from "./errors";

/** Cuerpo JSON de la petición; si falta o es inválido devuelve un objeto vacío. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Envuelve un route handler: serializa el resultado y traduce AppError a su código HTTP. */
export function handle<P = Record<string, never>>(
  fn: (req: Request, params: P) => Promise<unknown>,
  status = 200,
) {
  return async (req: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    try {
      return Response.json(await fn(req, await ctx.params), { status });
    } catch (e) {
      if (e instanceof AppError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Error del servidor." }, { status: 500 });
    }
  };
}

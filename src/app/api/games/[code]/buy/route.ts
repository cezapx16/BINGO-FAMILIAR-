import { buyCards } from "@/modules/purchases/service";
import { handle, readJson } from "@/shared/http";

export const POST = handle<{ code: string }>(async (req, { code }) => {
  const body = await readJson(req);
  return buyCards(code, body.token, body.indices, body.price);
});

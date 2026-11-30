import { publicUrl } from "@/shared/tunnel";

/** URL pública base para armar el enlace que se comparte (túnel, PUBLIC_URL o dominio de Railway). */
export function GET() {
  return Response.json({ publicUrl: publicUrl() });
}

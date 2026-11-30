/**
 * Túnel público automático (Cloudflare) para jugar en local desde cualquier red.
 * Solo se usa en desarrollo y se omite si ya hay PUBLIC_URL (hosting) o TUNNEL=off.
 */
export async function startTunnel(port: number): Promise<void> {
  if (process.env.PUBLIC_URL || process.env.TUNNEL === "off") return;
  try {
    const cf = await import("cloudflared");
    const { existsSync } = await import("node:fs");
    if (!existsSync(cf.bin)) await cf.install(cf.bin);
    const tunnel = cf.Tunnel.quick(`http://localhost:${port}`);
    tunnel.once("url", (url: string) => {
      process.env.PUBLIC_URL = url;
      console.log(`\n>>> URL PÚBLICA (válida en cualquier red): ${url}\n>>> Abre esa dirección para crear partidas y compartir el enlace.\n`);
    });
    tunnel.on("error", (e: unknown) => console.log("Túnel:", e instanceof Error ? e.message : e));
    tunnel.on("exit", (code: number | null) => console.log(`Túnel cerrado (código ${code})`));
    process.on("exit", () => tunnel.stop());
  } catch (e) {
    console.log("Túnel no disponible:", e instanceof Error ? e.message : e);
  }
}

/** URL pública para compartir: PUBLIC_URL (o túnel) > dominio de Railway > vacío (el cliente usa su origen). */
export function publicUrl(): string {
  const railway = process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "";
  return (process.env.PUBLIC_URL || railway).replace(/\/+$/, "");
}

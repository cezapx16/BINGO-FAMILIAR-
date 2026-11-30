import { prisma } from "@/shared/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "db-unavailable" }, { status: 503 });
  }
}

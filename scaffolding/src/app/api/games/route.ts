import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const games = await prisma.game.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
  return Response.json(games);
}

export async function POST() {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const game = await prisma.game.create({ data: { code } });
  return Response.json(game, { status: 201 });
}
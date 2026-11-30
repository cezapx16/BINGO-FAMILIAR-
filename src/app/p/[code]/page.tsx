import PlayerRoom from "@/modules/players/ui/PlayerRoom";

/** Enlace público de la sala que se comparte con los jugadores. */
export default async function PlayerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PlayerRoom code={code.toUpperCase()} />;
}

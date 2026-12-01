import { getGameInfo } from "@/modules/games/service";
import PlayerRoom from "@/modules/players/ui/PlayerRoom";

/** Enlace público de la sala que se comparte con los jugadores. */
export default async function PlayerPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const upper = code.toUpperCase();
  // Se resuelve en el servidor para que la sala aparezca sin un viaje extra desde el navegador
  const initial = await getGameInfo(upper).catch(() => null);
  return <PlayerRoom code={upper} initial={initial} />;
}

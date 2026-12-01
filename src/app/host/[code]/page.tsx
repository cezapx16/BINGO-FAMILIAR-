import { getGameInfo } from "@/modules/games/service";
import HostRoom from "@/modules/games/ui/HostRoom";

/** Panel del anfitrión; el token de anfitrión vive solo en el navegador de quien creó la sala. */
export default async function HostPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const upper = code.toUpperCase();
  // Se resuelve en el servidor para que la sala aparezca sin un viaje extra desde el navegador
  const initial = await getGameInfo(upper).catch(() => null);
  return <HostRoom code={upper} initial={initial} />;
}

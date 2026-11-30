import HostRoom from "@/modules/games/ui/HostRoom";

/** Panel del anfitrión; el token de anfitrión vive solo en el navegador de quien creó la sala. */
export default async function HostPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <HostRoom code={code.toUpperCase()} />;
}

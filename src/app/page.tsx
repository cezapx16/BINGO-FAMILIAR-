import { redirect } from "next/navigation";
import Landing from "@/modules/games/ui/Landing";

/** Portada. Se mantiene el enlace antiguo `/?sala=CODIGO`, que ahora vive en /p/CODIGO. */
export default async function Home({ searchParams }: { searchParams: Promise<{ sala?: string }> }) {
  const { sala } = await searchParams;
  const code = sala?.trim().toUpperCase();
  if (code && /^[A-Z0-9]{6}$/.test(code)) redirect(`/p/${code}`);
  return <Landing />;
}

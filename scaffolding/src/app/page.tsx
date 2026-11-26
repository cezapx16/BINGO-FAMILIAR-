import Lobby from "@/components/Lobby";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <h1 className="text-3xl font-bold">Proyecto Bingo</h1>
      <Lobby />
    </main>
  );
}
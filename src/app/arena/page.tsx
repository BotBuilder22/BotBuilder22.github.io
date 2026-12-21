import { ArenaClient } from "@/components/arena/ArenaClient";

export default function ArenaPage() {
  return <ArenaClient initialMapId="classic_large" enemyCount={7} />;
}

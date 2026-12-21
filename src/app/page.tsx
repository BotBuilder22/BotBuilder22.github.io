import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">BotArena</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Baue Bots im Whiteboard oder direkt als JSON, kämpfe auf großen Weltkarten inklusive See-Angriffen mit Schiffen und spiele Ranked komplett lokal im Browser (ohne Firebase).
        </p>
        <p className="mt-3 max-w-2xl rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          💾 <strong>Browser-Speicherung aktiv:</strong> Deine Bots, dein Ranked-Profil (Elo, Siege &amp; Historie) und deine Sound-Einstellungen werden automatisch im Browser gespeichert (localStorage) – einfach diese Seite aufrufen und weiterspielen, kein Login nötig.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/arena" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            ▶ Direkt spielen – Große Arena starten
          </Link>
          <Link href="/builder" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            Bot-Builder öffnen
          </Link>
          <Link href="/ranked" className="rounded-lg border border-amber-500 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100">
            Ranked Modus
          </Link>
        </div>
      </section>
    </main>
  );
}

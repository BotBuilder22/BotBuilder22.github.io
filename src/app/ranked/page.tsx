"use client";

import React, { useState } from "react";
import { ArenaClient } from "@/components/arena/ArenaClient";
import { computeRankTier, loadRankedProfile, saveRankedProfile } from "@/lib/storage";
import { RankedProfile } from "@/lib/game/types";

export default function RankedPage() {
  const [profile, setProfile] = useState<RankedProfile>(() => loadRankedProfile());
  const [matchSeed, setMatchSeed] = useState<number>(() => Math.floor(Math.random() * 1000000));
  const [lastInfo, setLastInfo] = useState<string>(
    "Ranked-Riesenmap aktiv: Map, Spawn und Gegner sind zufällig gesperrt. Speicherung nur im Browser (localStorage)."
  );

  const handleMatchFinished = (placement: number, totalBots: number, seed: number) => {
    const isWin = placement === 1;
    const isLoss = placement > Math.ceil(totalBots / 2);
    const delta = isWin ? 35 : placement <= 3 ? 18 : !isLoss ? 6 : -16;
    const nextRating = Math.max(100, profile.rating + delta);
    const updated: RankedProfile = {
      ...profile,
      rating: nextRating,
      wins: profile.wins + (isWin ? 1 : 0),
      draws: profile.draws + (!isWin && !isLoss ? 1 : 0),
      losses: profile.losses + (isLoss ? 1 : 0),
      matchesPlayed: profile.matchesPlayed + 1,
      rankTier: computeRankTier(nextRating),
      history: [
        {
          id: `${Date.now()}`,
          date: new Date().toLocaleDateString("de-DE"),
          mapId: "ranked_mega",
          seed,
          placement,
          totalBots,
          delta,
        },
        ...profile.history.slice(0, 19),
      ],
    };
    setProfile(updated);
    saveRankedProfile(updated);
    setLastInfo(
      `Ranked beendet: Platz #${placement}/${totalBots} (${delta >= 0 ? "+" : ""}${delta} Elo) · S:${updated.wins} U:${updated.draws} N:${updated.losses}.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="mx-auto mt-6 flex max-w-6xl flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Ranked Modus (100% Browser-Speicher)</h1>
          <p className="text-xs text-slate-600">{lastInfo}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[11px] uppercase text-slate-500">Rang & Elo</div>
            <div className="text-lg font-bold text-blue-600">
              {profile.rankTier} · {profile.rating}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMatchSeed(Math.floor(Math.random() * 1000000))}
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Nächstes Ranked-Match
          </button>
        </div>
      </div>

      <ArenaClient
        key={matchSeed}
        initialMapId="ranked_mega"
        lockedRanked={true}
        enemyCount={11}
        matchSeed={matchSeed}
        onMatchFinished={handleMatchFinished}
      />
    </div>
  );
}

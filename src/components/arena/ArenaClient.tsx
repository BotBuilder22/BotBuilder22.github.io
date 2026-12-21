"use client";

import React, { useEffect, useRef, useState } from "react";
import { createArenaState, stepArena } from "@/lib/game/engine";
import { MAP_LABELS } from "@/lib/game/map";
import { renderArenaToCanvas } from "@/lib/game/render";
import { ArenaState, BotBlueprint, MapId, SoundSettings } from "@/lib/game/types";
import { soundEngine } from "@/lib/sound";
import {
  createEmptyBot,
  DEFAULT_SOUND_SETTINGS,
  loadBots,
  loadSoundSettings,
  saveSoundSettings,
} from "@/lib/storage";

interface ArenaClientProps {
  initialMapId?: MapId;
  lockedRanked?: boolean;
  enemyCount?: number;
  matchSeed?: number;
  onMatchFinished?: (placement: number, totalBots: number, seed: number) => void;
}

const SELECTABLE_MAPS: MapId[] = [
  "classic_large",
  "world",
  "europe",
  "africa",
  "americas",
  "asia_pacific",
];

export function ArenaClient({
  initialMapId = "classic_large",
  lockedRanked = false,
  enemyCount = 7,
  matchSeed,
  onMatchFinished,
}: ArenaClientProps) {
  const [bots] = useState<BotBlueprint[]>(() => loadBots());
  const [selectedBotId, setSelectedBotId] = useState<string>(() => bots[0]?.id ?? "");
  const [mapId, setMapId] = useState<MapId>(initialMapId);
  const [seed, setSeed] = useState<number>(() => matchSeed ?? Math.floor(Math.random() * 100000));
  const [running, setRunning] = useState<boolean>(true);
  const [sound, setSound] = useState<SoundSettings>(() => loadSoundSettings());
  const [summary, setSummary] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ArenaState | null>(null);
  const reportedRef = useRef<boolean>(false);
  const comboRef = useRef<number>(0);
  const soundRef = useRef<SoundSettings>(sound);
  const onFinishedRef = useRef(onMatchFinished);

  useEffect(() => {
    soundRef.current = sound;
    saveSoundSettings(sound);
  }, [sound]);

  useEffect(() => {
    onFinishedRef.current = onMatchFinished;
  }, [onMatchFinished]);

  const buildEnemies = (count: number, currentSeed: number): BotBlueprint[] => {
    const out: BotBlueprint[] = [];
    for (let i = 0; i < count; i++) {
      const base = bots[i % Math.max(1, bots.length)] ?? createEmptyBot(`Bot ${i + 1}`);
      out.push({
        ...base,
        id: `enemy_${currentSeed}_${i}`,
        name: `${base.name} #${i + 1}`,
      });
    }
    return out;
  };

  useEffect(() => {
    const playerBot = bots.find((b) => b.id === selectedBotId) ?? bots[0] ?? createEmptyBot("Du");
    const enemies = buildEnemies(enemyCount, seed);
    stateRef.current = createArenaState({
      mapId,
      seed,
      playerBot,
      enemyBots: enemies,
      lockedSettings: lockedRanked,
    });
    reportedRef.current = false;
    setSummary(null);
    setRunning(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapId, seed, selectedBotId, lockedRanked, enemyCount]);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const st = stateRef.current;
      if (st) {
        if (running && !st.finished) {
          stepArena(st);
          const ev = st.lastSoundEvent;
          const snd = soundRef.current;
          if (ev.shipsLaunched > 0) soundEngine.playShipLaunch(snd);
          if (ev.captures > 0) {
            comboRef.current += Math.min(ev.captures, 5);
            soundEngine.playPop("capture", snd, comboRef.current);
          } else {
            comboRef.current = Math.max(0, comboRef.current - 1);
          }
          if (ev.losses > 0) {
            soundEngine.playPop("loss", snd, 0);
          }
        }
        if (canvasRef.current) {
          renderArenaToCanvas(canvasRef.current, st);
        }
        if (st.finished && !reportedRef.current) {
          reportedRef.current = true;
          const sorted = [...st.players].sort((a, b) => b.territoryCount - a.territoryCount);
          const placement = Math.max(1, sorted.findIndex((p) => p.isHuman) + 1);
          setSummary(`Match beendet · Dein Platz: #${placement} von ${st.players.length}`);
          onFinishedRef.current?.(placement, st.players.length, st.seed);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          {!lockedRanked ? (
            <>
              <select
                value={mapId}
                onChange={(e) => {
                  setMapId(e.target.value as MapId);
                  setSeed(Math.floor(Math.random() * 100000));
                }}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {SELECTABLE_MAPS.map((id) => (
                  <option key={id} value={id}>
                    {MAP_LABELS[id]}
                  </option>
                ))}
              </select>

              <select
                value={selectedBotId}
                onChange={(e) => setSelectedBotId(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {bots.map((b) => (
                  <option key={b.id} value={b.id}>
                    Dein Bot: {b.name}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
              Ranked gesperrt · Map, Spawn & Gegner zufällig (Seed #{seed})
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              setRunning((r) => !r);
            }}
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {running ? "Pause" : "Fortsetzen"}
          </button>

          {!lockedRanked && (
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                setSeed(Math.floor(Math.random() * 100000));
              }}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Neu starten
            </button>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={sound.enabled}
            onChange={(e) => {
              soundEngine.unlock();
              setSound((s) => ({ ...s, enabled: e.target.checked }));
            }}
          />
          Pop-Sounds
        </label>
      </div>

      {summary && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
          {summary}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-2">
        <canvas ref={canvasRef} className="h-auto w-full rounded-lg bg-sky-100" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Schiffe fahren über Wasser zu Küsten & Inseln (inkl. Küsten-Bombardement).</span>
        <button
          type="button"
          onClick={() => setSound(DEFAULT_SOUND_SETTINGS)}
          className="underline hover:text-slate-800"
        >
          Sound-Standard
        </button>
      </div>
    </div>
  );
}

import { BlockKind, BotBlueprint } from "./types";

export interface BlockDefinition {
  kind: BlockKind;
  label: string;
  category: "core" | "land" | "naval" | "logic" | "economy";
  description: string;
  defaultParams: Record<string, number | string | boolean>;
}

export const BLOCK_CATALOG: Record<BlockKind, BlockDefinition> = {
  start: {
    kind: "start",
    label: "Start / Hauptschleife",
    category: "core",
    description: "Einstiegspunkt für den Bot-Tick.",
    defaultParams: {},
  },
  expand_land: {
    kind: "expand_land",
    label: "Land expandieren",
    category: "land",
    description: "Beansprucht freie Landpixel an der eigenen Grenze.",
    defaultParams: { intensity: 1.0 },
  },
  expand_coast: {
    kind: "expand_coast",
    label: "Küste sichern",
    category: "land",
    description: "Bevorzugt Küstenlinien und Hafenplätze.",
    defaultParams: { weight: 1.2 },
  },
  attack_weakest: {
    kind: "attack_weakest",
    label: "Schwächsten Nachbarn angreifen",
    category: "land",
    description: "Greift angrenzende Gegner mit geringster Truppenstärke an.",
    defaultParams: {},
  },
  attack_strongest: {
    kind: "attack_strongest",
    label: "Führenden stoppen",
    category: "land",
    description: "Fokussiert Angriffe auf den größten Gegner.",
    defaultParams: {},
  },
  defend_border: {
    kind: "defend_border",
    label: "Grenze verteidigen",
    category: "land",
    description: "Verstärkt bedrohte Grenzpixel und verlangsamt Verluste.",
    defaultParams: { threshold: 0.35 },
  },
  blitz_push: {
    kind: "blitz_push",
    label: "Blitz-Vorstoß",
    category: "land",
    description: "Kurzzeitiger Schub auf benachbarte Feindpixel.",
    defaultParams: { burst: 1.6 },
  },
  naval_scout: {
    kind: "naval_scout",
    label: "Aufklärer-Schiff",
    category: "naval",
    description: "Schnelles Schiff für Aufklärung & Küsten-Sicht.",
    defaultParams: {},
  },
  naval_bombard: {
    kind: "naval_bombard",
    label: "Bombardierer-Schiff",
    category: "naval",
    description: "Schwächt feindliche Küstenpixel aus der Distanz.",
    defaultParams: {},
  },
  naval_raid: {
    kind: "naval_raid",
    label: "Invasionsschiff (Raid)",
    category: "naval",
    description: "Schickt Truppen über Wasser zu gegnerischen Küsten.",
    defaultParams: { fleetSize: 24 },
  },
  naval_colonize: {
    kind: "naval_colonize",
    label: "Insel / Kontinent besiedeln",
    category: "naval",
    description: "Setzt Landungsschiffe auf entfernte, unbesetzte Landmassen.",
    defaultParams: { minDistance: 16 },
  },
  economy_boost: {
    kind: "economy_boost",
    label: "Wirtschafts-Fokus",
    category: "economy",
    description: "Erhöht passives Truppenwachstum pro Tick.",
    defaultParams: { growthBonus: 0.25 },
  },
  fortify_hq: {
    kind: "fortify_hq",
    label: "Kernland befestigen",
    category: "economy",
    description: "Schützt das Zentrum des eigenen Territoriums.",
    defaultParams: {},
  },
  alliance_hold: {
    kind: "alliance_hold",
    label: "Waffenruhe halten",
    category: "logic",
    description: "Greift Nachbarn nur an, wenn Übermacht besteht.",
    defaultParams: {},
  },
  retreat_regroup: {
    kind: "retreat_regroup",
    label: "Rückzug & Sammeln",
    category: "logic",
    description: "Stoppt riskante Angriffe bei niedrigen Reserven.",
    defaultParams: { threshold: 0.25 },
  },
  priority_target_player: {
    kind: "priority_target_player",
    label: "Spieler markieren",
    category: "logic",
    description: "Nutzt den menschlichen Spieler als Referenz-Ziel.",
    defaultParams: {},
  },
  memory_mark_target: {
    kind: "memory_mark_target",
    label: "Merker: Angreifer merken",
    category: "logic",
    description: "Speichert den letzten Angreifer für gezielte Gegenstöße.",
    defaultParams: {},
  },
  condition_troops_gt: {
    kind: "condition_troops_gt",
    label: "Wenn Truppen > X%",
    category: "logic",
    description: "Wenn erfüllt -> Aktion; sonst -> Else-Zweig.",
    defaultParams: { percent: 65 },
  },
  condition_troops_lt: {
    kind: "condition_troops_lt",
    label: "Wenn Truppen < X%",
    category: "logic",
    description: "Wenn erfüllt -> Aktion; sonst -> Else-Zweig.",
    defaultParams: { percent: 35 },
  },
  condition_enemy_near: {
    kind: "condition_enemy_near",
    label: "Wenn Gegner nah",
    category: "logic",
    description: "Prüft direkten Grenzkontakt zu Gegnern.",
    defaultParams: {},
  },
  condition_under_attack: {
    kind: "condition_under_attack",
    label: "Wenn ich angegriffen werde",
    category: "logic",
    description: "Prüft, ob im letzten Tick eigene Pixel verloren gingen.",
    defaultParams: {},
  },
  condition_water_path: {
    kind: "condition_water_path",
    label: "Wenn Seeweg frei",
    category: "logic",
    description: "Prüft, ob ein Küstenzugang vorhanden ist.",
    defaultParams: {},
  },
  condition_has_coast: {
    kind: "condition_has_coast",
    label: "Wenn ich Küste besitze",
    category: "logic",
    description: "Erfüllt, sobald mindestens ein eigener Küstenpixel existiert.",
    defaultParams: {},
  },
  condition_ships_ready: {
    kind: "condition_ships_ready",
    label: "Wenn Schiffe bereit",
    category: "logic",
    description: "Prüft, ob der Schiffs-Cooldown abgelaufen ist.",
    defaultParams: {},
  },
  condition_territory_gt: {
    kind: "condition_territory_gt",
    label: "Wenn Land > X Pixel",
    category: "logic",
    description: "Mid-/Lategame-Bedingung für große Reiche.",
    defaultParams: { pixels: 120 },
  },
  condition_territory_lt: {
    kind: "condition_territory_lt",
    label: "Wenn Land < X Pixel",
    category: "logic",
    description: "Frühphase- oder Notfall-Bedingung.",
    defaultParams: { pixels: 40 },
  },
  condition_enemy_weak: {
    kind: "condition_enemy_weak",
    label: "Wenn Gegner schwächer ist",
    category: "logic",
    description: "Vergleicht eigene Truppen mit dem Gegner-Schnitt.",
    defaultParams: {},
  },
  condition_tick_gt: {
    kind: "condition_tick_gt",
    label: "Wenn Zeit > X Ticks",
    category: "logic",
    description: "Schaltet Taktiken erst ab Tick X frei.",
    defaultParams: { ticks: 200 },
  },
};

export const ALL_BLOCK_KINDS = Object.keys(BLOCK_CATALOG) as BlockKind[];

export const ARCHETYPE_PRESETS: Array<{ title: string; challenge: string; bot: BotBlueprint }> = [
  {
    title: "Pirat (See-Raid & Bombardement)",
    challenge: "Gewinne auf einer Insel-Map mit Fokus auf Schiffe.",
    bot: {
      id: "preset_pirate",
      name: "Piraten-Flotte",
      color: "#0284c7",
      blocks: [
        { id: "p1", kind: "start", x: 40, y: 60 },
        { id: "p2", kind: "condition_has_coast", x: 220, y: 60, thenBlockId: "p3", elseBlockId: "p5" },
        { id: "p3", kind: "naval_bombard", x: 400, y: 40 },
        { id: "p4", kind: "naval_raid", x: 580, y: 40 },
        { id: "p5", kind: "expand_coast", x: 400, y: 170 },
      ],
      edges: [],
      updatedAt: 1,
    },
  },
  {
    title: "Turtle (Verteidigung & Ökonomie)",
    challenge: "Überlebe bis Tick 500 ohne Blitz-Vorstoß.",
    bot: {
      id: "preset_turtle",
      name: "Schildkröten-Wall",
      color: "#059669",
      blocks: [
        { id: "t1", kind: "start", x: 40, y: 60 },
        { id: "t2", kind: "condition_under_attack", x: 220, y: 60, thenBlockId: "t3", elseBlockId: "t4" },
        { id: "t3", kind: "defend_border", x: 400, y: 40 },
        { id: "t4", kind: "economy_boost", x: 400, y: 170 },
      ],
      edges: [],
      updatedAt: 1,
    },
  },
  {
    title: "Blitz-Rush (Aggressiver Konter)",
    challenge: "Eliminiere den ersten Gegner früh.",
    bot: {
      id: "preset_rush",
      name: "Blitz-Konter",
      color: "#dc2626",
      blocks: [
        { id: "r1", kind: "start", x: 40, y: 60 },
        { id: "r2", kind: "condition_enemy_near", x: 220, y: 60, thenBlockId: "r3", elseBlockId: "r4" },
        { id: "r3", kind: "blitz_push", x: 400, y: 40 },
        { id: "r4", kind: "expand_land", x: 400, y: 170 },
      ],
      edges: [],
      updatedAt: 1,
    },
  },
];

export function encodeBlueprintCode(bot: BotBlueprint): string {
  const payload = JSON.stringify({
    v: 1,
    n: bot.name,
    c: bot.color,
    b: bot.blocks.map((blk) => ({
      id: blk.id,
      k: blk.kind,
      p: blk.params ?? {},
      t: blk.thenBlockId,
      e: blk.elseBlockId,
    })),
  });
  const bytes = new TextEncoder().encode(payload);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = typeof btoa === "function" ? btoa(bin) : "";
  return `BOT2:${b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

export function decodeBlueprintCode(code: string): Partial<BotBlueprint> | null {
  try {
    const trimmed = code.trim();
    if (!trimmed.startsWith("BOT2:")) return null;
    let b64 = trimmed.slice(5).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    const bin = typeof atob === "function" ? atob(b64) : "";
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed.b)) return null;
    return {
      name: typeof parsed.n === "string" ? parsed.n : "Importierter Bot",
      color: typeof parsed.c === "string" ? parsed.c : "#2563eb",
      blocks: parsed.b.map((item: Record<string, unknown>, idx: number) => ({
        id: typeof item.id === "string" ? item.id : `blk_${idx}`,
        kind: item.k as BlockKind,
        x: 40 + (idx % 3) * 220,
        y: 40 + Math.floor(idx / 3) * 120,
        params: (item.p as Record<string, number | string | boolean>) ?? {},
        thenBlockId: typeof item.t === "string" ? item.t : undefined,
        elseBlockId: typeof item.e === "string" ? item.e : undefined,
      })),
      edges: [],
    };
  } catch {
    return null;
  }
}

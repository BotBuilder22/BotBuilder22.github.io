import { BotBlueprint, RankedProfile, SoundSettings } from "./game/types";
import { validateAndNormalizeBot } from "./game/validate";

const BOTS_KEY = "botarena_bots_v2";
const RANKED_KEY = "botarena_ranked_v1";
const SOUND_KEY = "botarena_sound_v1";

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: true,
  volume: 0.7,
  popOnCapture: true,
  popOnLoss: true,
  navalHorn: true,
};

export const DEFAULT_RANKED_PROFILE: RankedProfile = {
  rating: 1000,
  wins: 0,
  draws: 0,
  losses: 0,
  matchesPlayed: 0,
  rankTier: "Gold",
  history: [],
};

export function computeRankTier(rating: number): RankedProfile["rankTier"] {
  if (rating >= 1800) return "Master";
  if (rating >= 1550) return "Diamond";
  if (rating >= 1350) return "Platinum";
  if (rating >= 1150) return "Gold";
  if (rating >= 950) return "Silver";
  return "Bronze";
}

export function createEmptyBot(name = "Neuer Bot", color = "#2563eb"): BotBlueprint {
  return {
    id: `bot_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    color,
    blocks: [],
    edges: [],
    updatedAt: Date.now(),
  };
}

export function createStarterBots(): BotBlueprint[] {
  return [
    {
      id: "preset_seefahrer",
      name: "See-Stratege",
      color: "#2563eb",
      blocks: [
        { id: "b1", kind: "start", x: 60, y: 80 },
        { id: "b2", kind: "condition_has_coast", x: 240, y: 80 },
        { id: "b3", kind: "naval_bombard", x: 420, y: 80 },
        { id: "b4", kind: "naval_raid", x: 600, y: 80, params: { fleetSize: 20 } },
      ],
      edges: [
        { id: "e1", source: "b1", target: "b2" },
        { id: "e2", source: "b2", target: "b3" },
        { id: "e3", source: "b3", target: "b4" },
      ],
      updatedAt: Date.now(),
    },
    {
      id: "preset_blitz",
      name: "Blitz-Angreifer",
      color: "#dc2626",
      blocks: [
        { id: "b1", kind: "start", x: 60, y: 80 },
        { id: "b2", kind: "condition_enemy_near", x: 260, y: 80 },
        { id: "b3", kind: "blitz_push", x: 460, y: 80, params: { burst: 1.6 } },
      ],
      edges: [
        { id: "e1", source: "b1", target: "b2" },
        { id: "e2", source: "b2", target: "b3" },
      ],
      updatedAt: Date.now(),
    },
    {
      id: "preset_oeko",
      name: "Wirtschafts-Festung",
      color: "#059669",
      blocks: [
        { id: "b1", kind: "start", x: 60, y: 80 },
        { id: "b2", kind: "condition_under_attack", x: 260, y: 80 },
        { id: "b3", kind: "defend_border", x: 460, y: 80, params: { threshold: 0.4 } },
      ],
      edges: [
        { id: "e1", source: "b1", target: "b2" },
        { id: "e2", source: "b2", target: "b3" },
      ],
      updatedAt: Date.now(),
    },
  ];
}

export function loadBots(): BotBlueprint[] {
  if (typeof window === "undefined") return createStarterBots();
  try {
    const raw = localStorage.getItem(BOTS_KEY);
    if (!raw) {
      const defaults = createStarterBots();
      saveBots(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createStarterBots();
    return parsed.map((item, idx) => validateAndNormalizeBot(item, `bot_${idx}`).normalizedBot);
  } catch {
    return createStarterBots();
  }
}

export function saveBots(bots: BotBlueprint[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(BOTS_KEY, JSON.stringify(bots));
}

export function loadRankedProfile(): RankedProfile {
  if (typeof window === "undefined") return DEFAULT_RANKED_PROFILE;
  try {
    const raw = localStorage.getItem(RANKED_KEY);
    if (!raw) return DEFAULT_RANKED_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_RANKED_PROFILE,
      ...parsed,
      draws: typeof parsed?.draws === "number" ? parsed.draws : 0,
    };
  } catch {
    return DEFAULT_RANKED_PROFILE;
  }
}

export function saveRankedProfile(profile: RankedProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(RANKED_KEY, JSON.stringify(profile));
}

export function loadSoundSettings(): SoundSettings {
  if (typeof window === "undefined") return DEFAULT_SOUND_SETTINGS;
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (!raw) return DEFAULT_SOUND_SETTINGS;
    return { ...DEFAULT_SOUND_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SOUND_SETTINGS;
  }
}

export function saveSoundSettings(settings: SoundSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SOUND_KEY, JSON.stringify(settings));
}

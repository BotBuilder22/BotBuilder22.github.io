export type MapId =
  | "classic_large"
  | "world"
  | "europe"
  | "africa"
  | "americas"
  | "asia_pacific"
  | "ranked_mega";

export type TerrainType = 0 | 1 | 2; // 0 = water, 1 = land, 2 = coast/port

export type ShipRole = "scout" | "bombard" | "invasion";

export type EventType = "none" | "storm" | "gold_rush" | "coalition";

export type BlockKind =
  | "start"
  | "expand_land"
  | "expand_coast"
  | "attack_weakest"
  | "attack_strongest"
  | "defend_border"
  | "naval_raid"
  | "naval_colonize"
  | "naval_bombard"
  | "naval_scout"
  | "economy_boost"
  | "fortify_hq"
  | "alliance_hold"
  | "retreat_regroup"
  | "blitz_push"
  | "priority_target_player"
  | "memory_mark_target"
  | "condition_troops_gt"
  | "condition_troops_lt"
  | "condition_enemy_near"
  | "condition_water_path"
  | "condition_under_attack"
  | "condition_has_coast"
  | "condition_territory_gt"
  | "condition_territory_lt"
  | "condition_enemy_weak"
  | "condition_ships_ready"
  | "condition_tick_gt";

export interface BotBlock {
  id: string;
  kind: BlockKind;
  x: number;
  y: number;
  params?: Record<string, number | string | boolean>;
  thenBlockId?: string;
  elseBlockId?: string;
}

export interface BotEdge {
  id: string;
  source: string;
  target: string;
  label?: "if" | "else" | string;
}

export interface BotBlueprint {
  id: string;
  name: string;
  color: string;
  blocks: BotBlock[];
  edges: BotEdge[];
  updatedAt: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  normalizedBot: BotBlueprint;
}

export interface RankedMatchResult {
  id: string;
  date: string;
  mapId: MapId;
  seed: number;
  placement: number;
  totalBots: number;
  delta: number;
}

export interface RankedProfile {
  rating: number;
  wins: number;
  draws: number;
  losses: number;
  matchesPlayed: number;
  rankTier: "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond" | "Master";
  history: RankedMatchResult[];
}

export interface SoundSettings {
  enabled: boolean;
  volume: number;
  popOnCapture: boolean;
  popOnLoss: boolean;
  navalHorn: boolean;
}

export interface UiSettings {
  whiteMode: boolean;
  showRoutes: boolean;
  showDebug: boolean;
}

export interface NavalShip {
  id: string;
  ownerId: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  troops: number;
  role: ShipRole;
  mode: "raid" | "colonize" | "bombard" | "scout";
  ttl: number;
  path: Array<[number, number]>;
}

export interface BattleEffect {
  x: number;
  y: number;
  color: string;
  radius: number;
  ttl: number;
  kind: "bombard" | "capture" | "eliminate";
}

export interface ArenaPlayer {
  id: number;
  name: string;
  color: string;
  personality: "Balanced" | "Pirate" | "Turtle" | "Opportunist" | "Warlord";
  isHuman: boolean;
  troops: number;
  territoryCount: number;
  alive: boolean;
  blueprint: BotBlueprint;
  navalCooldown: number;
  blitzTicks: number;
  growthBonus: number;
  defenseBonus: number;
  aggression: number;
  navalBias: number;
  targetWeakest: boolean;
  targetStrongest: boolean;
  targetPlayer: boolean;
  retreatThreshold: number;
  troopGate: number;
  recentLosses: number;
  hasCoast: boolean;
  hasEnemyBorder: boolean;
  lastAttackerId: number | null;
  lastActiveBlockLabel: string;
  scoutVisionTicks: number;
}

export interface TickSoundEvent {
  captures: number;
  losses: number;
  shipsLaunched: number;
}

export interface ReplayFrame {
  tick: number;
  ownerSnapshot: Int16Array;
  eventText?: string;
}

export interface ArenaState {
  mapId: MapId;
  seed: number;
  width: number;
  height: number;
  terrain: Uint8Array;
  owner: Int16Array;
  troopMap: Float32Array;
  players: ArenaPlayer[];
  ships: NavalShip[];
  effects: BattleEffect[];
  ticker: string[];
  activeEvent: EventType;
  eventTicksLeft: number;
  tick: number;
  finished: boolean;
  winnerId: number | null;
  lockedSettings: boolean;
  lastSoundEvent: TickSoundEvent;
  replayFrames: ReplayFrame[];
}

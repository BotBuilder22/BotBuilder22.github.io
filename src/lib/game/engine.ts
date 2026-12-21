import { generateMap } from "./map";
import {
  ArenaPlayer,
  ArenaState,
  BotBlock,
  BotBlueprint,
  EventType,
  MapId,
  NavalShip,
  ShipRole,
} from "./types";

const PERSONALITIES: ArenaPlayer["personality"][] = [
  "Balanced",
  "Pirate",
  "Turtle",
  "Opportunist",
  "Warlord",
];

const BOT_COLORS = [
  "#dc2626",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#65a30d",
  "#4f46e5",
  "#0d9488",
  "#ea580c",
  "#9333ea",
  "#0284c7",
];

function evaluateCondition(
  kind: string,
  params: Record<string, number | string | boolean> | undefined,
  player: ArenaPlayer,
  state: ArenaState
): boolean {
  const totalCells = Math.max(1, state.width * state.height);
  const sharePct = (player.territoryCount / totalCells) * 100;

  switch (kind) {
    case "condition_troops_gt":
      return sharePct >= Number(params?.percent ?? 65) * 0.25;
    case "condition_troops_lt":
      return sharePct <= Number(params?.percent ?? 35) * 0.25;
    case "condition_enemy_near":
      return player.hasEnemyBorder;
    case "condition_under_attack":
      return player.recentLosses > 0;
    case "condition_has_coast":
    case "condition_water_path":
      return player.hasCoast;
    case "condition_ships_ready":
      return player.navalCooldown <= 0;
    case "condition_territory_gt":
      return player.territoryCount > Number(params?.pixels ?? 120);
    case "condition_territory_lt":
      return player.territoryCount < Number(params?.pixels ?? 40);
    case "condition_enemy_weak": {
      const enemies = state.players.filter((p) => p.alive && p.id !== player.id);
      if (enemies.length === 0) return true;
      const avg = enemies.reduce((a, b) => a + b.troops, 0) / enemies.length;
      return player.troops > avg;
    }
    case "condition_tick_gt":
      return state.tick > Number(params?.ticks ?? 200);
    default:
      return false;
  }
}

function applyActionBlock(blk: BotBlock, player: ArenaPlayer) {
  player.lastActiveBlockLabel = blk.kind;
  switch (blk.kind) {
    case "expand_land":
      player.aggression += Number(blk.params?.intensity ?? 1.0) * 0.2;
      break;
    case "expand_coast":
      player.navalBias += Number(blk.params?.weight ?? 1.2) * 0.25;
      break;
    case "attack_weakest":
      player.targetWeakest = true;
      player.aggression += 0.35;
      break;
    case "attack_strongest":
      player.targetStrongest = true;
      player.aggression += 0.3;
      break;
    case "defend_border":
      player.defenseBonus += Number(blk.params?.threshold ?? 0.35) * 0.5;
      break;
    case "blitz_push":
      player.blitzTicks = Math.max(player.blitzTicks, 35);
      player.aggression += Number(blk.params?.burst ?? 1.6) * 0.4;
      break;
    case "naval_scout":
      player.navalBias += 0.25;
      player.scoutVisionTicks = Math.max(player.scoutVisionTicks, 80);
      break;
    case "naval_bombard":
      player.navalBias += 0.45;
      player.aggression += 0.15;
      break;
    case "naval_raid":
      player.navalBias += 0.65;
      break;
    case "naval_colonize":
      player.navalBias += 0.55;
      break;
    case "economy_boost":
      player.growthBonus += Number(blk.params?.growthBonus ?? 0.25);
      break;
    case "fortify_hq":
      player.defenseBonus += 0.35;
      break;
    case "alliance_hold":
      player.aggression = Math.max(0.4, player.aggression - 0.35);
      break;
    case "retreat_regroup":
      player.retreatThreshold = Number(blk.params?.threshold ?? 0.25);
      break;
    case "priority_target_player":
      player.targetPlayer = true;
      break;
    case "memory_mark_target":
      if (player.lastAttackerId !== null) {
        player.aggression += 0.2;
      }
      break;
    default:
      break;
  }
}

function compileBlueprint(player: ArenaPlayer, state?: ArenaState) {
  player.growthBonus = 0;
  player.defenseBonus = 0;
  player.aggression = 1.0;
  player.navalBias = 0.25;
  player.targetWeakest = false;
  player.targetStrongest = false;
  player.targetPlayer = false;
  player.retreatThreshold = 0.2;
  player.troopGate = 0;
  player.lastActiveBlockLabel = "start";

  // Personality baseline
  if (player.personality === "Pirate") player.navalBias += 0.35;
  if (player.personality === "Turtle") player.defenseBonus += 0.2;
  if (player.personality === "Warlord") player.aggression += 0.2;

  const blocks = player.blueprint.blocks;
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const visited = new Set<string>();

  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    if (visited.has(blk.id)) continue;
    visited.add(blk.id);

    if (blk.kind.startsWith("condition_")) {
      const ok = state ? evaluateCondition(blk.kind, blk.params, player, state) : true;
      const targetId = ok ? blk.thenBlockId : blk.elseBlockId;
      if (targetId && byId.has(targetId)) {
        const branchBlock = byId.get(targetId)!;
        visited.add(branchBlock.id);
        applyActionBlock(branchBlock, player);
      } else if (ok && i + 1 < blocks.length) {
        const nextBlock = blocks[i + 1];
        visited.add(nextBlock.id);
        applyActionBlock(nextBlock, player);
      } else if (!ok && i + 1 < blocks.length) {
        // Skip immediately following block when no explicit else branch exists
        visited.add(blocks[i + 1].id);
      }
      continue;
    }

    applyActionBlock(blk, player);
  }
}

function buildWaterPath(
  terrain: Uint8Array,
  width: number,
  height: number,
  sx: number,
  sy: number,
  tx: number,
  ty: number
): Array<[number, number]> {
  const maxSteps = 28;
  const path: Array<[number, number]> = [];
  let cx = sx;
  let cy = sy;
  for (let step = 0; step < maxSteps; step++) {
    const dx = tx - cx;
    const dy = ty - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) break;
    const candidates: Array<[number, number]> = [
      [cx + Math.sign(dx) * 3, cy + Math.sign(dy) * 3],
      [cx + Math.sign(dx) * 3, cy],
      [cx, cy + Math.sign(dy) * 3],
      [cx - Math.sign(dy) * 3, cy + Math.sign(dx) * 3],
      [cx + Math.sign(dy) * 3, cy - Math.sign(dx) * 3],
    ];
    let best: [number, number] | null = null;
    let bestScore = Infinity;
    for (const [nx, ny] of candidates) {
      const ix = Math.max(1, Math.min(width - 2, Math.round(nx)));
      const iy = Math.max(1, Math.min(height - 2, Math.round(ny)));
      const idx = iy * width + ix;
      const isWater = terrain[idx] === 0;
      const d = Math.hypot(tx - ix, ty - iy) + (isWater ? 0 : 12);
      if (d < bestScore) {
        bestScore = d;
        best = [ix, iy];
      }
    }
    if (!best) break;
    path.push(best);
    cx = best[0];
    cy = best[1];
  }
  return path;
}

export function createArenaState(opts: {
  mapId: MapId;
  seed: number;
  playerBot: BotBlueprint;
  enemyBots: BotBlueprint[];
  lockedSettings?: boolean;
}): ArenaState {
  const map = generateMap(opts.mapId, opts.seed);
  const total = map.width * map.height;
  const owner = new Int16Array(total);
  owner.fill(-1);
  const troopMap = new Float32Array(total);

  const players: ArenaPlayer[] = [
    {
      id: 0,
      name: opts.playerBot.name || "Du",
      color: opts.playerBot.color || "#2563eb",
      personality: "Balanced",
      isHuman: true,
      troops: 120,
      territoryCount: 0,
      alive: true,
      blueprint: opts.playerBot,
      navalCooldown: 0,
      blitzTicks: 0,
      growthBonus: 0,
      defenseBonus: 0,
      aggression: 1,
      navalBias: 0.3,
      targetWeakest: false,
      targetStrongest: false,
      targetPlayer: false,
      retreatThreshold: 0.2,
      troopGate: 0,
      recentLosses: 0,
      hasCoast: false,
      hasEnemyBorder: false,
      lastAttackerId: null,
      lastActiveBlockLabel: "start",
      scoutVisionTicks: 0,
    },
  ];

  opts.enemyBots.forEach((bp, idx) => {
    players.push({
      id: idx + 1,
      name: bp.name || `Bot ${idx + 1}`,
      color: bp.color || BOT_COLORS[idx % BOT_COLORS.length],
      personality: PERSONALITIES[idx % PERSONALITIES.length],
      isHuman: false,
      troops: 120,
      territoryCount: 0,
      alive: true,
      blueprint: bp,
      navalCooldown: idx * 8,
      blitzTicks: 0,
      growthBonus: 0,
      defenseBonus: 0,
      aggression: 1,
      navalBias: 0.35,
      targetWeakest: idx % 2 === 0,
      targetStrongest: idx % 3 === 0,
      targetPlayer: false,
      retreatThreshold: 0.2,
      troopGate: 0,
      recentLosses: 0,
      hasCoast: false,
      hasEnemyBorder: false,
      lastAttackerId: null,
      lastActiveBlockLabel: "start",
      scoutVisionTicks: 0,
    });
  });

  players.forEach((p) => compileBlueprint(p));

  const landIndices: number[] = [];
  for (let i = 0; i < total; i++) {
    if (map.terrain[i] !== 0) landIndices.push(i);
  }

  players.forEach((p, idx) => {
    if (landIndices.length === 0) return;
    const pick =
      landIndices[
        Math.floor(((idx + 0.5) / players.length) * landIndices.length) %
          landIndices.length
      ];
    const sx = pick % map.width;
    const sy = Math.floor(pick / map.width);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = sx + dx;
        const ny = sy + dy;
        if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
        const nIdx = ny * map.width + nx;
        if (map.terrain[nIdx] !== 0) {
          owner[nIdx] = p.id;
          troopMap[nIdx] = 18;
          p.territoryCount++;
          if (map.terrain[nIdx] === 2) p.hasCoast = true;
        }
      }
    }
  });

  return {
    mapId: opts.mapId,
    seed: opts.seed,
    width: map.width,
    height: map.height,
    terrain: map.terrain,
    owner,
    troopMap,
    players,
    ships: [],
    effects: [],
    ticker: ["Match gestartet – Flotten & Strategien sind aktiv."],
    activeEvent: "none",
    eventTicksLeft: 0,
    tick: 0,
    finished: false,
    winnerId: null,
    lockedSettings: Boolean(opts.lockedSettings),
    lastSoundEvent: { captures: 0, losses: 0, shipsLaunched: 0 },
    replayFrames: [],
  };
}

function pushTicker(state: ArenaState, msg: string) {
  state.ticker = [msg, ...state.ticker.slice(0, 4)];
}

export function stepArena(state: ArenaState): ArenaState {
  if (state.finished) {
    state.lastSoundEvent = { captures: 0, losses: 0, shipsLaunched: 0 };
    return state;
  }

  state.tick++;
  const { width, height, terrain, owner, troopMap, players } = state;
  let humanCaptures = 0;
  let humanLosses = 0;
  let shipsLaunched = 0;

  // Dynamic events
  if (state.eventTicksLeft > 0) {
    state.eventTicksLeft--;
    if (state.eventTicksLeft === 0) state.activeEvent = "none";
  } else if (state.tick % 240 === 0) {
    const pool: EventType[] = ["storm", "gold_rush", "coalition"];
    state.activeEvent = pool[Math.floor(Math.random() * pool.length)];
    state.eventTicksLeft = 90;
    const label =
      state.activeEvent === "storm"
        ? "Event: Seesturm verlangsamt Schiffe!"
        : state.activeEvent === "gold_rush"
        ? "Event: Goldrausch an den Küsten!"
        : "Event: Koalition gegen den Führenden!";
    pushTicker(state, label);
  }

  const leaderId = [...players].sort((a, b) => b.territoryCount - a.territoryCount)[0]?.id ?? -1;

  for (const p of players) {
    p.territoryCount = 0;
    p.hasCoast = false;
    p.hasEnemyBorder = false;
    p.recentLosses = 0;
    if (p.navalCooldown > 0) p.navalCooldown--;
    if (p.blitzTicks > 0) p.blitzTicks--;
    if (p.scoutVisionTicks > 0) p.scoutVisionTicks--;
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const o = owner[i];
      if (o < 0 || !players[o]?.alive) continue;
      const p = players[o];
      p.territoryCount++;
      if (terrain[i] === 2) p.hasCoast = true;

      const n1 = owner[i - 1];
      const n2 = owner[i + 1];
      const n3 = owner[i - width];
      const n4 = owner[i + width];
      if (
        (n1 >= 0 && n1 !== o) ||
        (n2 >= 0 && n2 !== o) ||
        (n3 >= 0 && n3 !== o) ||
        (n4 >= 0 && n4 !== o)
      ) {
        p.hasEnemyBorder = true;
      }

      const goldMult = state.activeEvent === "gold_rush" && terrain[i] === 2 ? 1.65 : 1.0;
      const gain = (0.14 + p.growthBonus * 0.12) * (terrain[i] === 2 ? 1.2 : 1.0) * goldMult;
      troopMap[i] = Math.min(120, troopMap[i] + gain);
    }
  }

  if (state.tick % 10 === 0) {
    for (const p of players) {
      if (p.alive) compileBlueprint(p, state);
    }
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const o = owner[idx];
      if (o < 0) continue;
      const p = players[o];
      if (!p || !p.alive || troopMap[idx] < 10) continue;

      const coalitionBoost = state.activeEvent === "coalition" && o !== leaderId ? 1.25 : 1.0;
      const chance = 0.08 * p.aggression * coalitionBoost * (p.blitzTicks > 0 ? 1.6 : 1.0);
      if (Math.random() > chance) continue;

      const [dx, dy] = dirs[(state.tick + x + y) & 3];
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1) continue;
      const nIdx = ny * width + nx;
      if (terrain[nIdx] === 0) continue;

      const targetOwner = owner[nIdx];
      if (targetOwner === o) continue;

      const atk = troopMap[idx] * 0.45;
      const def =
        targetOwner < 0
          ? 4
          : troopMap[nIdx] * (1 + (players[targetOwner]?.defenseBonus ?? 0));

      if (atk > def) {
        const prevOwner = owner[nIdx];
        owner[nIdx] = o;
        troopMap[nIdx] = Math.max(4, atk - def);
        troopMap[idx] *= 0.65;
        if (prevOwner >= 0 && players[prevOwner]) {
          players[prevOwner].recentLosses++;
          players[prevOwner].lastAttackerId = o;
        }
        if (o === 0) humanCaptures++;
        if (prevOwner === 0) humanLosses++;
      } else {
        troopMap[idx] *= 0.7;
        if (targetOwner === 0) humanLosses++;
      }
    }
  }

  // Naval launch with distinct roles
  for (const p of players) {
    if (!p.alive || p.navalCooldown > 0 || p.troops < 36 || !p.hasCoast) continue;
    if (Math.random() > p.navalBias * 0.085) continue;

    let coastIdx = -1;
    for (let attempt = 0; attempt < 25; attempt++) {
      const rx = 1 + Math.floor(Math.random() * (width - 2));
      const ry = 1 + Math.floor(Math.random() * (height - 2));
      const i = ry * width + rx;
      if (owner[i] === p.id && terrain[i] === 2) {
        coastIdx = i;
        break;
      }
    }
    if (coastIdx < 0) continue;

    let targetIdx = -1;
    for (let attempt = 0; attempt < 40; attempt++) {
      const tx = 1 + Math.floor(Math.random() * (width - 2));
      const ty = 1 + Math.floor(Math.random() * (height - 2));
      const i = ty * width + tx;
      if (terrain[i] === 2 && owner[i] !== p.id) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx < 0) continue;

    const hasScout = p.blueprint.blocks.some((b) => b.kind === "naval_scout");
    const hasBombard = p.blueprint.blocks.some((b) => b.kind === "naval_bombard");
    let role: ShipRole = "invasion";
    let mode: NavalShip["mode"] = owner[targetIdx] < 0 ? "colonize" : "raid";
    if (hasScout && Math.random() < 0.25) {
      role = "scout";
      mode = "scout";
    } else if (hasBombard && owner[targetIdx] >= 0 && Math.random() < 0.45) {
      role = "bombard";
      mode = "bombard";
    }

    const sx = coastIdx % width;
    const sy = Math.floor(coastIdx / width);
    const tx = targetIdx % width;
    const ty = Math.floor(targetIdx / width);

    const ship: NavalShip = {
      id: `ship_${state.tick}_${p.id}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: p.id,
      x: sx,
      y: sy,
      targetX: tx,
      targetY: ty,
      troops: role === "scout" ? 8 : role === "bombard" ? 16 : 28,
      role,
      mode,
      ttl: 340,
      path: buildWaterPath(terrain, width, height, sx, sy, tx, ty),
    };
    state.ships.push(ship);
    p.navalCooldown = 42;
    if (p.isHuman) shipsLaunched++;
  }

  // Ship movement & roles
  const stormFactor = state.activeEvent === "storm" ? 0.65 : 1.0;
  const remainingShips: NavalShip[] = [];
  for (const s of state.ships) {
    s.ttl--;
    if (s.ttl <= 0) continue;

    const dx = s.targetX - s.x;
    const dy = s.targetY - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2.2) {
      const tx = Math.max(1, Math.min(width - 2, Math.floor(s.targetX)));
      const ty = Math.max(1, Math.min(height - 2, Math.floor(s.targetY)));
      const ti = ty * width + tx;
      const prev = owner[ti];
      const ownerPlayer = players[s.ownerId];

      if (s.role === "scout" && ownerPlayer) {
        ownerPlayer.scoutVisionTicks = Math.max(ownerPlayer.scoutVisionTicks, 120);
      } else if (prev !== s.ownerId) {
        if (s.role === "bombard" && prev >= 0) {
          troopMap[ti] = Math.max(2, troopMap[ti] * 0.35);
          state.effects.push({ x: tx, y: ty, color: "#f97316", radius: 3, ttl: 18, kind: "bombard" });
          if (prev === 0) humanLosses++;
        } else if (terrain[ti] !== 0 && (prev < 0 || troopMap[ti] < s.troops * 1.35)) {
          owner[ti] = s.ownerId;
          troopMap[ti] = Math.max(8, s.troops * 0.65);
          state.effects.push({
            x: tx,
            y: ty,
            color: ownerPlayer?.color ?? "#2563eb",
            radius: 2.5,
            ttl: 12,
            kind: "capture",
          });
          if (prev >= 0 && players[prev]) {
            players[prev].recentLosses++;
            players[prev].lastAttackerId = s.ownerId;
          }
          if (s.ownerId === 0) humanCaptures++;
          if (prev === 0) humanLosses++;
        }
      }
      continue;
    }

    const speed = (s.role === "scout" ? 2.1 : s.role === "invasion" ? 1.25 : 1.55) * stormFactor;
    const candX = Math.max(1, Math.min(width - 2, s.x + (dx / dist) * speed));
    const candY = Math.max(1, Math.min(height - 2, s.y + (dy / dist) * speed));
    const cIdx = Math.floor(candY) * width + Math.floor(candX);

    if (terrain[cIdx] === 0 || dist < 6) {
      s.x = candX;
      s.y = candY;
    } else {
      const perpX = -dy / dist;
      const perpY = dx / dist;
      const side = s.ttl % 2 === 0 ? 1 : -1;
      const altX = Math.max(1, Math.min(width - 2, s.x + perpX * side * speed));
      const altY = Math.max(1, Math.min(height - 2, s.y + perpY * side * speed));
      const aIdx = Math.floor(altY) * width + Math.floor(altX);
      s.x = terrain[aIdx] === 0 ? altX : candX;
      s.y = terrain[aIdx] === 0 ? altY : candY;
    }
    remainingShips.push(s);
  }
  state.ships = remainingShips;

  // Effects decay
  state.effects = state.effects
    .map((e) => ({ ...e, ttl: e.ttl - 1, radius: e.radius + 0.35 }))
    .filter((e) => e.ttl > 0);

  let aliveCount = 0;
  let lastAliveId: number | null = null;
  for (const p of players) {
    const wasAlive = p.alive;
    p.troops = Math.round(p.territoryCount * 2.5);
    p.alive = p.territoryCount > 0;
    if (wasAlive && !p.alive) {
      pushTicker(state, `${p.name} wurde eliminiert!`);
    }
    if (p.alive) {
      aliveCount++;
      lastAliveId = p.id;
    }
  }

  // Record replay frame every 40 ticks (capped at 45 frames)
  if (state.tick % 40 === 0 && state.replayFrames.length < 45) {
    state.replayFrames.push({
      tick: state.tick,
      ownerSnapshot: new Int16Array(owner),
      eventText: state.ticker[0],
    });
  }

  if (aliveCount <= 1 || state.tick >= 1800) {
    state.finished = true;
    let best = players[0];
    for (const p of players) {
      if (p.territoryCount > best.territoryCount) best = p;
    }
    state.winnerId = best ? best.id : lastAliveId;
  }

  state.lastSoundEvent = {
    captures: humanCaptures,
    losses: humanLosses,
    shipsLaunched,
  };

  return state;
}

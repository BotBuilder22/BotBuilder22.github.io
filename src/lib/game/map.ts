import { MapId, TerrainType } from "./types";

export interface GeneratedMap {
  id: MapId;
  label: string;
  width: number;
  height: number;
  terrain: Uint8Array;
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, y: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    val += smoothNoise(x * freq, y * freq, seed + i * 31) * amp;
    freq *= 2;
    amp *= 0.5;
  }
  return val;
}

function ellipseMask(nx: number, ny: number, cx: number, cy: number, rx: number, ry: number): number {
  const dx = (nx - cx) / rx;
  const dy = (ny - cy) / ry;
  return Math.max(0, 1 - (dx * dx + dy * dy));
}

export const MAP_LABELS: Record<MapId, string> = {
  classic_large: "Große Arena (Standard)",
  world: "Weltkarte",
  europe: "Europa",
  africa: "Afrika",
  americas: "Amerika",
  asia_pacific: "Asien & Pazifik",
  ranked_mega: "Ranked Riesen-Welt",
};

export function generateMap(mapId: MapId, seed = 42): GeneratedMap {
  const dims: Record<MapId, [number, number]> = {
    classic_large: [220, 140],
    world: [280, 150],
    europe: [230, 150],
    africa: [220, 160],
    americas: [220, 170],
    asia_pacific: [260, 150],
    ranked_mega: [320, 180],
  };

  const [width, height] = dims[mapId];
  const terrain = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const n = fbm(nx * 7.5, ny * 7.5, seed);
      let landScore = 0;

      if (mapId === "world" || mapId === "ranked_mega" || mapId === "classic_large") {
        const na = ellipseMask(nx, ny, 0.2, 0.34, 0.14, 0.19) * 0.72;
        const sa = ellipseMask(nx, ny, 0.28, 0.72, 0.1, 0.23) * 0.75;
        const eu = ellipseMask(nx, ny, 0.53, 0.3, 0.11, 0.14) * 0.65;
        const af = ellipseMask(nx, ny, 0.55, 0.63, 0.12, 0.24) * 0.78;
        const as = ellipseMask(nx, ny, 0.74, 0.38, 0.2, 0.22) * 0.74;
        const oc = ellipseMask(nx, ny, 0.84, 0.76, 0.1, 0.12) * 0.72;
        landScore = Math.max(na, sa, eu, af, as, oc) + (n - 0.48) * 0.65;
      } else if (mapId === "europe") {
        const main = ellipseMask(nx, ny, 0.52, 0.58, 0.36, 0.32) * 0.78;
        const uk = ellipseMask(nx, ny, 0.24, 0.44, 0.09, 0.16) * 0.75;
        const scan = ellipseMask(nx, ny, 0.58, 0.25, 0.16, 0.2) * 0.72;
        const iberia = ellipseMask(nx, ny, 0.24, 0.78, 0.12, 0.13) * 0.72;
        landScore = Math.max(main, uk, scan, iberia) + (n - 0.5) * 0.55;
      } else if (mapId === "africa") {
        const north = ellipseMask(nx, ny, 0.48, 0.34, 0.36, 0.22) * 0.82;
        const south = ellipseMask(nx, ny, 0.54, 0.68, 0.22, 0.28) * 0.82;
        const madagascar = ellipseMask(nx, ny, 0.84, 0.76, 0.06, 0.15) * 0.8;
        landScore = Math.max(north, south, madagascar) + (n - 0.5) * 0.45;
      } else if (mapId === "americas") {
        const north = ellipseMask(nx, ny, 0.42, 0.3, 0.3, 0.24) * 0.8;
        const central = ellipseMask(nx, ny, 0.54, 0.53, 0.12, 0.12) * 0.65;
        const south = ellipseMask(nx, ny, 0.63, 0.77, 0.18, 0.22) * 0.82;
        landScore = Math.max(north, central, south) + (n - 0.5) * 0.5;
      } else {
        const asia = ellipseMask(nx, ny, 0.45, 0.42, 0.34, 0.28) * 0.78;
        const japan = ellipseMask(nx, ny, 0.83, 0.42, 0.06, 0.16) * 0.76;
        const aus = ellipseMask(nx, ny, 0.74, 0.78, 0.18, 0.16) * 0.8;
        landScore = Math.max(asia, japan, aus) + (n - 0.5) * 0.55;
      }

      terrain[y * width + x] = landScore > 0.42 ? (1 as TerrainType) : (0 as TerrainType);
    }
  }

  // Mark coastal pixels as 2 for naval ship docking/attacks
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (terrain[idx] === 1) {
        const touchesWater =
          terrain[idx - 1] === 0 ||
          terrain[idx + 1] === 0 ||
          terrain[idx - width] === 0 ||
          terrain[idx + width] === 0;
        if (touchesWater) terrain[idx] = 2;
      }
    }
  }

  return { id: mapId, label: MAP_LABELS[mapId], width, height, terrain };
}

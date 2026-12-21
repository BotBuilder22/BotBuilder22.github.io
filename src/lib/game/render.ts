import { ArenaState, UiSettings } from "./types";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [37, 99, 235];
  return [
    parseInt(clean.slice(0, 2), 16) || 37,
    parseInt(clean.slice(2, 4), 16) || 99,
    parseInt(clean.slice(4, 6), 16) || 235,
  ];
}

export function renderArenaToCanvas(
  canvas: HTMLCanvasElement,
  state: ArenaState,
  ui?: UiSettings
) {
  const { width, height, terrain, owner, players, ships, effects } = state;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const whiteMode = ui?.whiteMode ?? true;
  const img = ctx.createImageData(width, height);
  const data = img.data;

  const rgbMap = new Map<number, [number, number, number]>();
  for (const p of players) {
    rgbMap.set(p.id, hexToRgb(p.color));
  }

  for (let i = 0; i < width * height; i++) {
    const o = owner[i];
    const pIdx = i * 4;
    if (o >= 0 && rgbMap.has(o)) {
      const [r, g, b] = rgbMap.get(o)!;
      data[pIdx] = r;
      data[pIdx + 1] = g;
      data[pIdx + 2] = b;
      data[pIdx + 3] = 255;
    } else if (terrain[i] === 0) {
      data[pIdx] = whiteMode ? 224 : 15;
      data[pIdx + 1] = whiteMode ? 242 : 23;
      data[pIdx + 2] = whiteMode ? 254 : 42;
      data[pIdx + 3] = 255;
    } else if (terrain[i] === 2) {
      data[pIdx] = whiteMode ? 245 : 100;
      data[pIdx + 1] = whiteMode ? 235 : 116;
      data[pIdx + 2] = whiteMode ? 200 : 139;
      data[pIdx + 3] = 255;
    } else {
      data[pIdx] = whiteMode ? 248 : 51;
      data[pIdx + 1] = whiteMode ? 250 : 65;
      data[pIdx + 2] = whiteMode ? 252 : 85;
      data[pIdx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Telegraph effects
  for (const ef of effects) {
    ctx.beginPath();
    ctx.arc(ef.x, ef.y, ef.radius, 0, Math.PI * 2);
    ctx.strokeStyle = ef.color;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Ship routes & hulls
  for (const s of ships) {
    if (ui?.showRoutes) {
      ctx.beginPath();
      ctx.setLineDash([2, 2]);
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.targetX, s.targetY);
      ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.role === "scout" ? 1.5 : 2.1, 0, Math.PI * 2);
    ctx.fillStyle = players[s.ownerId]?.color ?? "#0f172a";
    ctx.fill();
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = s.role === "bombard" ? "#f97316" : "#ffffff";
    ctx.stroke();
  }

  // Optional debug overlay
  if (ui?.showDebug) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.fillRect(4, 4, 155, 22);
    ctx.fillStyle = "#ffffff";
    ctx.font = "7px sans-serif";
    const human = players[0];
    ctx.fillText(
      `Tick ${state.tick} | Block: ${human?.lastActiveBlockLabel ?? "-"}`,
      8,
      17
    );
  }
}

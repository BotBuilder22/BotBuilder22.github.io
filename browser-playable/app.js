(() => {
  const canvas = document.getElementById("arena");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const N = W * H;

  const mapSelect = document.getElementById("mapSelect");
  const strategySelect = document.getElementById("strategySelect");
  const toggleBtn = document.getElementById("toggleBtn");
  const restartBtn = document.getElementById("restartBtn");
  const whiteModeBtn = document.getElementById("whiteModeBtn");
  const routesBtn = document.getElementById("routesBtn");
  const debugBtn = document.getElementById("debugBtn");
  const statusEl = document.getElementById("status");
  const lbEl = document.getElementById("leaderboard");
  const tickerEl = document.getElementById("ticker");
  const shareEl = document.getElementById("shareCode");

  let running = true;
  let whiteMode = true;
  let showRoutes = true;
  let showDebug = false;

  const COLORS = [
    [37, 99, 235],
    [220, 38, 38],
    [5, 150, 105],
    [217, 119, 6],
    [124, 58, 237],
    [8, 145, 178],
    [219, 39, 119],
    [101, 163, 13],
  ];

  let state = null;

  function encodeShareCode(strategy) {
    const obj = { v: 2, strategy, t: Date.now() % 100000 };
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "BOT2:" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function createGame() {
    const terrain = new Uint8Array(N);
    const owner = new Int16Array(N);
    owner.fill(-1);
    const troops = new Float32Array(N);
    const mode = mapSelect.value;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const nx = (x / W) * 2 - 1;
        const ny = (y / H) * 2 - 1;
        let hVal = 0;
        if (mode === "islands") {
          hVal = Math.sin(x * 0.11) * Math.cos(y * 0.11) + 0.35 * Math.cos(x * 0.23 + y * 0.17);
        } else if (mode === "continents") {
          hVal = 0.7 - Math.hypot(nx * 0.9, ny * 1.1) + 0.35 * Math.sin(x * 0.08 + y * 0.06);
        } else {
          hVal = 0.55 - (nx * nx * 0.6 + ny * ny * 0.8) + 0.25 * Math.cos(x * 0.14);
        }
        terrain[y * W + x] = hVal > 0.02 ? 1 : 0;
      }
    }

    // Mark coast
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (terrain[i] === 1) {
          if (terrain[i - 1] === 0 || terrain[i + 1] === 0 || terrain[i - W] === 0 || terrain[i + W] === 0) {
            terrain[i] = 2;
          }
        }
      }
    }

    const players = COLORS.map((rgb, id) => ({
      id,
      name: id === 0 ? "Du" : "Bot " + id,
      rgb,
      strategy: id === 0 ? strategySelect.value : ["pirate", "turtle", "blitz", "scout"][id % 4],
      territory: 0,
      alive: true,
      cooldown: id * 6,
      recentLoss: 0,
      lastBlock: "start",
    }));

    const land = [];
    for (let i = 0; i < N; i++) if (terrain[i] !== 0) land.push(i);

    players.forEach((p, idx) => {
      if (!land.length) return;
      const pick = land[Math.floor(((idx + 0.5) / players.length) * land.length) % land.length];
      const sx = pick % W;
      const sy = Math.floor(pick / W);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = sx + dx, ny = sy + dy;
          if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
          const idx2 = ny * W + nx;
          if (terrain[idx2] !== 0) {
            owner[idx2] = p.id;
            troops[idx2] = 20;
          }
        }
      }
    });

    state = {
      tick: 0,
      terrain,
      owner,
      troops,
      players,
      ships: [],
      effects: [],
      event: "none",
      eventTicks: 0,
      ticker: ["Match gestartet – klicke Neu starten oder wechsle Strategie."],
    };
    shareEl.value = encodeShareCode(strategySelect.value);
  }

  function step() {
    if (!state) return;
    state.tick++;
    const { terrain, owner, troops, players } = state;

    if (state.eventTicks > 0) {
      state.eventTicks--;
      if (state.eventTicks === 0) state.event = "none";
    } else if (state.tick % 260 === 0) {
      const evs = ["storm", "gold_rush", "coalition"];
      state.event = evs[Math.floor(Math.random() * evs.length)];
      state.eventTicks = 90;
      state.ticker.unshift("Event: " + state.event);
      state.ticker = state.ticker.slice(0, 5);
    }

    for (const p of players) {
      p.territory = 0;
      p.recentLoss = 0;
      if (p.cooldown > 0) p.cooldown--;
    }

    for (let i = 0; i < N; i++) {
      const o = owner[i];
      if (o >= 0) {
        players[o].territory++;
        const gold = state.event === "gold_rush" && terrain[i] === 2 ? 1.6 : 1.0;
        troops[i] = Math.min(120, troops[i] + 0.16 * gold);
      }
    }

    // Land expansion & combat
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const o = owner[i];
        if (o < 0 || troops[i] < 11) continue;
        const p = players[o];
        const agg = p.strategy === "blitz" ? 1.35 : p.strategy === "turtle" ? 0.8 : 1.0;
        if (Math.random() > 0.08 * agg) continue;
        const [dx, dy] = dirs[(state.tick + x + y) & 3];
        const ni = (y + dy) * W + (x + dx);
        if (terrain[ni] === 0 || owner[ni] === o) continue;
        const defBonus = p.strategy === "turtle" && p.recentLoss > 0 ? 1.35 : 1.0;
        const atk = troops[i] * 0.45;
        const def = owner[ni] < 0 ? 4 : troops[ni] * defBonus;
        if (atk > def) {
          const prev = owner[ni];
          owner[ni] = o;
          troops[ni] = Math.max(4, atk - def);
          troops[i] *= 0.65;
          if (prev >= 0) players[prev].recentLoss++;
          p.lastBlock = "expand/attack";
        }
      }
    }

    // Naval launches
    for (const p of players) {
      if (!p.alive || p.cooldown > 0 || p.territory < 15) continue;
      const bias = p.strategy === "pirate" || p.strategy === "scout" ? 0.14 : 0.05;
      if (Math.random() > bias) continue;
      let sx = -1, sy = -1, tx = -1, ty = -1;
      for (let k = 0; k < 25; k++) {
        const rx = 1 + Math.floor(Math.random() * (W - 2));
        const ry = 1 + Math.floor(Math.random() * (H - 2));
        const idx = ry * W + rx;
        if (owner[idx] === p.id && terrain[idx] === 2) { sx = rx; sy = ry; break; }
      }
      for (let k = 0; k < 35; k++) {
        const rx = 1 + Math.floor(Math.random() * (W - 2));
        const ry = 1 + Math.floor(Math.random() * (H - 2));
        const idx = ry * W + rx;
        if (terrain[idx] === 2 && owner[idx] !== p.id) { tx = rx; ty = ry; break; }
      }
      if (sx >= 0 && tx >= 0) {
        const role = p.strategy === "scout" ? "scout" : p.strategy === "pirate" && Math.random() < 0.5 ? "bombard" : "invasion";
        state.ships.push({ ownerId: p.id, x: sx, y: sy, tx, ty, role, ttl: 260 });
        p.cooldown = 45;
        p.lastBlock = "ship_" + role;
      }
    }

    // Ship update
    const storm = state.event === "storm" ? 0.65 : 1.0;
    state.ships = state.ships.filter((s) => {
      s.ttl--;
      if (s.ttl <= 0) return false;
      const dx = s.tx - s.x, dy = s.ty - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 2.2) {
        const ti = Math.floor(s.ty) * W + Math.floor(s.tx);
        const prev = owner[ti];
        if (prev !== s.ownerId) {
          if (s.role === "bombard" && prev >= 0) {
            troops[ti] = Math.max(2, troops[ti] * 0.35);
            state.effects.push({ x: s.tx, y: s.ty, r: 2, ttl: 14, color: "#f97316" });
          } else if (s.role !== "scout" && terrain[ti] !== 0) {
            owner[ti] = s.ownerId;
            troops[ti] = 16;
            state.effects.push({ x: s.tx, y: s.ty, r: 2, ttl: 10, color: "#0f172a" });
          }
        }
        return false;
      }
      const sp = (s.role === "scout" ? 2.0 : 1.35) * storm;
      s.x = Math.max(1, Math.min(W - 2, s.x + (dx / dist) * sp));
      s.y = Math.max(1, Math.min(H - 2, s.y + (dy / dist) * sp));
      return true;
    });

    state.effects = state.effects.map((e) => ({ ...e, r: e.r + 0.4, ttl: e.ttl - 1 })).filter((e) => e.ttl > 0);

    for (const p of players) {
      const was = p.alive;
      p.alive = p.territory > 0;
      if (was && !p.alive) {
        state.ticker.unshift(p.name + " wurde eliminiert!");
        state.ticker = state.ticker.slice(0, 5);
      }
    }
  }

  function render() {
    if (!state) return;
    const img = ctx.createImageData(W, H);
    const d = img.data;
    for (let i = 0; i < N; i++) {
      const o = state.owner[i];
      const p = i * 4;
      if (o >= 0) {
        const [r, g, b] = state.players[o].rgb;
        d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = 255;
      } else if (state.terrain[i] === 0) {
        d[p] = whiteMode ? 224 : 15; d[p + 1] = whiteMode ? 242 : 23; d[p + 2] = whiteMode ? 254 : 42; d[p + 3] = 255;
      } else if (state.terrain[i] === 2) {
        d[p] = whiteMode ? 245 : 100; d[p + 1] = whiteMode ? 235 : 116; d[p + 2] = whiteMode ? 200 : 139; d[p + 3] = 255;
      } else {
        d[p] = whiteMode ? 248 : 51; d[p + 1] = whiteMode ? 250 : 65; d[p + 2] = whiteMode ? 252 : 85; d[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    for (const e of state.effects) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    for (const s of state.ships) {
      if (showRoutes) {
        ctx.beginPath();
        ctx.setLineDash([2, 2]);
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.tx, s.ty);
        ctx.strokeStyle = "rgba(15,23,42,0.35)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.role === "scout" ? 1.5 : 2.1, 0, Math.PI * 2);
      const [r, g, b] = state.players[s.ownerId].rgb;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fill();
      ctx.strokeStyle = s.role === "bombard" ? "#f97316" : "#fff";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    if (showDebug) {
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      ctx.fillRect(4, 4, 140, 18);
      ctx.fillStyle = "#fff";
      ctx.font = "7px sans-serif";
      ctx.fillText("Tick " + state.tick + " | " + state.players[0].lastBlock, 8, 15);
    }

    const sorted = [...state.players].sort((a, b) => b.territory - a.territory);
    statusEl.textContent = `Tick: ${state.tick} · Event: ${state.event} · Schiffe: ${state.ships.length}`;
    lbEl.textContent = sorted.slice(0, 4).map((p, idx) => `#${idx + 1} ${p.name}: ${p.territory}`).join(" | ");
    tickerEl.innerHTML = state.ticker.map((t) => `<div>• ${t}</div>`).join("");
  }

  toggleBtn.onclick = () => { running = !running; toggleBtn.textContent = running ? "Pause" : "Start"; };
  restartBtn.onclick = createGame;
  mapSelect.onchange = createGame;
  strategySelect.onchange = () => { if (state) state.players[0].strategy = strategySelect.value; shareEl.value = encodeShareCode(strategySelect.value); };
  whiteModeBtn.onclick = () => { whiteMode = !whiteMode; document.body.classList.toggle("dark", !whiteMode); whiteModeBtn.textContent = "White-Mode: " + (whiteMode ? "AN" : "AUS"); };
  routesBtn.onclick = () => { showRoutes = !showRoutes; routesBtn.textContent = "Routen: " + (showRoutes ? "AN" : "AUS"); };
  debugBtn.onclick = () => { showDebug = !showDebug; debugBtn.textContent = "Debug: " + (showDebug ? "AN" : "AUS"); };

  createGame();
  function loop() {
    if (running) step();
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

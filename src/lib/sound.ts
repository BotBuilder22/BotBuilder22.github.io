import { SoundSettings } from "./game/types";

class ArenaSoundEngine {
  private ctx: AudioContext | null = null;
  private lastCaptureTime = 0;
  private lastLossTime = 0;

  public unlock() {
    if (typeof window === "undefined") return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public playPop(type: "capture" | "loss", settings: SoundSettings, combo = 0) {
    if (!settings.enabled || settings.volume <= 0) return;
    if (type === "capture" && !settings.popOnCapture) return;
    if (type === "loss" && !settings.popOnLoss) return;

    const nowMs = performance.now();
    if (type === "capture" && nowMs - this.lastCaptureTime < 42) return;
    if (type === "loss" && nowMs - this.lastLossTime < 55) return;
    if (type === "capture") this.lastCaptureTime = nowMs;
    if (type === "loss") this.lastLossTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const pitchBoost = Math.min(combo * 20, 260);
    if (type === "capture") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(360 + pitchBoost, now);
      osc.frequency.exponentialRampToValueAtTime(820 + pitchBoost, now + 0.06);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(250, now);
      osc.frequency.exponentialRampToValueAtTime(105, now + 0.08);
    }

    const peak = Math.min(0.28, 0.16 * settings.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playShipLaunch(settings: SoundSettings) {
    if (!settings.enabled || !settings.navalHorn || settings.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(138, now);
    osc.frequency.linearRampToValueAtTime(124, now + 0.28);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08 * settings.volume, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }
}

export const soundEngine = new ArenaSoundEngine();

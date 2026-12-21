import { ALL_BLOCK_KINDS, BLOCK_CATALOG } from "./blocks";
import { BlockKind, BotBlueprint, ValidationResult } from "./types";

const ALLOWED_KINDS = new Set<string>(ALL_BLOCK_KINDS);

export function validateAndNormalizeBot(input: unknown, fallbackId = "bot_custom"): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input || typeof input !== "object") {
    return {
      valid: false,
      errors: ["Bot-Daten müssen ein JSON-Objekt sein."],
      warnings: [],
      normalizedBot: {
        id: fallbackId,
        name: "Ungültiger Bot",
        color: "#2563eb",
        blocks: [],
        edges: [],
        updatedAt: Date.now(),
      },
    };
  }

  const raw = input as Record<string, unknown>;
  const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : fallbackId;
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 40) : "Unbenannter Bot";
  const color = typeof raw.color === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : "#2563eb";

  if (!Array.isArray(raw.blocks)) {
    errors.push("'blocks' muss ein Array sein.");
  }
  if (!Array.isArray(raw.edges)) {
    errors.push("'edges' muss ein Array sein.");
  }

  const seenIds = new Set<string>();
  const blocks: BotBlueprint["blocks"] = [];

  if (Array.isArray(raw.blocks)) {
    raw.blocks.forEach((item, idx) => {
      if (!item || typeof item !== "object") {
        errors.push(`Block #${idx + 1} ist kein Objekt.`);
        return;
      }
      const b = item as Record<string, unknown>;
      const kindStr = typeof b.kind === "string" ? b.kind : "";
      if (!ALLOWED_KINDS.has(kindStr)) {
        errors.push(`Unbekannter Block-Typ '${kindStr}' an Position ${idx + 1}.`);
        return;
      }
      const kind = kindStr as BlockKind;
      let blockId = typeof b.id === "string" && b.id.trim() ? b.id.trim() : `blk_${idx + 1}`;
      if (seenIds.has(blockId)) {
        warnings.push(`Doppelte Block-ID '${blockId}' wurde automatisch korrigiert.`);
        blockId = `${blockId}_${idx + 1}`;
      }
      seenIds.add(blockId);

      const x = typeof b.x === "number" && Number.isFinite(b.x) ? b.x : (idx % 4) * 220 + 60;
      const y = typeof b.y === "number" && Number.isFinite(b.y) ? b.y : Math.floor(idx / 4) * 140 + 60;

      const params: Record<string, number | string | boolean> = {
        ...BLOCK_CATALOG[kind].defaultParams,
      };
      if (b.params && typeof b.params === "object") {
        for (const [k, v] of Object.entries(b.params as Record<string, unknown>)) {
          if (typeof v === "number" || typeof v === "string" || typeof v === "boolean") {
            params[k] = v;
          }
        }
      }

      blocks.push({ id: blockId, kind, x, y, params });
    });
  }

  const edges: BotBlueprint["edges"] = [];
  const seenEdges = new Set<string>();
  if (Array.isArray(raw.edges)) {
    raw.edges.forEach((item, idx) => {
      if (!item || typeof item !== "object") return;
      const e = item as Record<string, unknown>;
      const source = typeof e.source === "string" ? e.source : "";
      const target = typeof e.target === "string" ? e.target : "";
      if (!seenIds.has(source) || !seenIds.has(target)) {
        warnings.push(`Verwaiste Kante #${idx + 1} (${source} -> ${target}) wurde entfernt.`);
        return;
      }
      if (source === target) {
        warnings.push(`Selbst-Kante an '${source}' wurde entfernt.`);
        return;
      }
      const edgeId = typeof e.id === "string" && e.id.trim() ? e.id.trim() : `edge_${source}_${target}`;
      if (seenEdges.has(edgeId)) return;
      seenEdges.add(edgeId);
      edges.push({
        id: edgeId,
        source,
        target,
        label: typeof e.label === "string" ? e.label : undefined,
      });
    });
  }

  const normalizedBot: BotBlueprint = {
    id,
    name,
    color,
    blocks,
    edges,
    updatedAt: Date.now(),
  };

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    normalizedBot,
  };
}

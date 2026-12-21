"use client";

import React, { useEffect, useState } from "react";
import { ALL_BLOCK_KINDS, BLOCK_CATALOG } from "@/lib/game/blocks";
import { BlockKind, BotBlueprint } from "@/lib/game/types";
import { createEmptyBot, loadBots, saveBots } from "@/lib/storage";
import { JsonCodeEditor } from "./JsonCodeEditor";

export function BuilderClient() {
  const [bots, setBots] = useState<BotBlueprint[]>(() => loadBots());
  const [activeId, setActiveId] = useState<string>(() => bots[0]?.id ?? "");
  const [mode, setMode] = useState<"whiteboard" | "json">("whiteboard");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  useEffect(() => {
    saveBots(bots);
  }, [bots]);

  const activeBot = bots.find((b) => b.id === activeId) ?? bots[0];

  const updateActiveBot = (updater: (b: BotBlueprint) => BotBlueprint) => {
    if (!activeBot) return;
    setBots((prev) => prev.map((b) => (b.id === activeBot.id ? updater(b) : b)));
  };

  const handleCreateEmptyBot = () => {
    const empty = createEmptyBot(`Bot ${bots.length + 1}`);
    setBots((prev) => [empty, ...prev]);
    setActiveId(empty.id);
    setSelectedBlockId(null);
  };

  const handleAddBlock = (kind: BlockKind) => {
    if (!activeBot) return;
    const idx = activeBot.blocks.length;
    const newBlock = {
      id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      kind,
      x: 40 + (idx % 3) * 230,
      y: 40 + Math.floor(idx / 3) * 125,
      params: { ...BLOCK_CATALOG[kind].defaultParams },
    };
    const prevBlock = activeBot.blocks[activeBot.blocks.length - 1];
    const newEdges = prevBlock
      ? [
          ...activeBot.edges,
          {
            id: `edge_${prevBlock.id}_${newBlock.id}`,
            source: prevBlock.id,
            target: newBlock.id,
          },
        ]
      : activeBot.edges;

    updateActiveBot((b) => ({
      ...b,
      blocks: [...b.blocks, newBlock],
      edges: newEdges,
      updatedAt: Date.now(),
    }));
  };

  const handleRemoveBlock = (blockId: string) => {
    updateActiveBot((b) => ({
      ...b,
      blocks: b.blocks.filter((blk) => blk.id !== blockId),
      edges: b.edges.filter((e) => e.source !== blockId && e.target !== blockId),
      updatedAt: Date.now(),
    }));
    if (selectedBlockId === blockId) setSelectedBlockId(null);
  };

  const handleClearBlocks = () => {
    updateActiveBot((b) => ({
      ...b,
      blocks: [],
      edges: [],
      updatedAt: Date.now(),
    }));
    setSelectedBlockId(null);
  };

  if (!activeBot) return null;

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCreateEmptyBot}
            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            + Neuer leerer Bot
          </button>

          <select
            value={activeBot.id}
            onChange={(e) => setActiveId(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {bots.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.blocks.length} Blöcke)
              </option>
            ))}
          </select>

          <input
            type="text"
            value={activeBot.name}
            onChange={(e) =>
              updateActiveBot((b) => ({ ...b, name: e.target.value, updatedAt: Date.now() }))
            }
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Bot-Name"
          />

          <input
            type="color"
            value={activeBot.color}
            onChange={(e) =>
              updateActiveBot((b) => ({ ...b, color: e.target.value, updatedAt: Date.now() }))
            }
            className="h-9 w-12 cursor-pointer rounded border border-slate-300"
            title="Bot-Farbe"
          />
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode("whiteboard")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === "whiteboard" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            Whiteboard
          </button>
          <button
            type="button"
            onClick={() => setMode("json")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              mode === "json" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            JSON-Code
          </button>
        </div>
      </div>

      {mode === "whiteboard" ? (
        <div className="grid gap-5 lg:grid-cols-[290px_1fr]">
          <aside className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <div className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Blöcke ({ALL_BLOCK_KINDS.length})
            </div>
            <div className="max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
              {ALL_BLOCK_KINDS.map((kind) => {
                const def = BLOCK_CATALOG[kind];
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => handleAddBlock(kind)}
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-left hover:border-blue-400 hover:bg-blue-50/40"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>{def.label}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                        {def.category}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{def.description}</div>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-900">
                Whiteboard · {activeBot.blocks.length} Blöcke · {activeBot.edges.length} Verbindungen
              </div>
              {activeBot.blocks.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearBlocks}
                  className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Alle Blöcke entfernen
                </button>
              )}
            </div>

            {activeBot.blocks.length === 0 ? (
              <div className="flex h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center">
                <p className="text-sm font-semibold text-slate-700">Dieser Bot hat aktuell keine Blöcke.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Klicke links auf einen Block oder wechsle zu „JSON-Code“, um ein Programm einzufügen.
                </p>
              </div>
            ) : (
              <div className="grid min-h-[420px] grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 md:grid-cols-3">
                {activeBot.blocks.map((blk, i) => {
                  const def = BLOCK_CATALOG[blk.kind];
                  const selected = selectedBlockId === blk.id;
                  return (
                    <div
                      key={blk.id}
                      onClick={() => setSelectedBlockId(blk.id)}
                      className={`cursor-pointer rounded-xl border bg-white p-3 transition ${
                        selected ? "border-blue-600 ring-2 ring-blue-200" : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>#{i + 1} · {def.category}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveBlock(blk.id);
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          Löschen
                        </button>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">{def.label}</div>
                      <div className="mt-1 text-xs text-slate-500">{def.description}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <JsonCodeEditor
          bot={activeBot}
          onApplyJson={(nextBot) => {
            updateActiveBot(() => nextBot);
            setMode("whiteboard");
          }}
        />
      )}
    </div>
  );
}

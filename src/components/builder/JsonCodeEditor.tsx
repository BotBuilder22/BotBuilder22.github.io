"use client";

import React, { useEffect, useState } from "react";
import { BotBlueprint } from "@/lib/game/types";
import { validateAndNormalizeBot } from "@/lib/game/validate";

interface Props {
  bot: BotBlueprint;
  onApplyJson: (nextBot: BotBlueprint) => void;
}

export function JsonCodeEditor({ bot, onApplyJson }: Props) {
  const [text, setText] = useState(() => JSON.stringify(bot, null, 2));
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isDirty) {
      setText(JSON.stringify(bot, null, 2));
      setErrors([]);
      setWarnings([]);
    }
  }, [bot, isDirty]);

  const handleApply = () => {
    try {
      const parsed = JSON.parse(text);
      const res = validateAndNormalizeBot(parsed, bot.id);
      setErrors(res.errors);
      setWarnings(res.warnings);
      if (!res.valid) return;
      setIsDirty(false);
      setText(JSON.stringify(res.normalizedBot, null, 2));
      onApplyJson(res.normalizedBot);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "Ungültiges JSON"]);
      setWarnings([]);
    }
  };

  const handleResetToWhiteboard = () => {
    setIsDirty(false);
    setText(JSON.stringify(bot, null, 2));
    setErrors([]);
    setWarnings([]);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">JSON-Programm-Editor</h3>
          <p className="text-xs text-slate-500">
            Schreibe oder füge Bot-JSON ein, validiere es und übernehme es ins Whiteboard.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isDirty && (
            <button
              type="button"
              onClick={handleResetToWhiteboard}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Verwerfen
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? "Kopiert!" : "JSON kopieren"}
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            JSON übernehmen
          </button>
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setIsDirty(true);
        }}
        spellCheck={false}
        className="h-[440px] w-full rounded-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-emerald-300 focus:border-blue-500 focus:outline-none"
      />

      {errors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {errors.map((err, i) => (
            <div key={i}>• {err}</div>
          ))}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {warnings.map((w, i) => (
            <div key={i}>• {w}</div>
          ))}
        </div>
      )}
    </div>
  );
}

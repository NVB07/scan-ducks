"use client";

import { useState } from "react";
import { AlertCircle, Plus, Sparkles, X } from "lucide-react";
import { GEMINI_MODELS } from "@/lib/api/client";
import { SPECIES_OPTIONS } from "@/lib/constants/species";
import type { DetectionMode, ModelInfo } from "@/lib/types/detection";

interface DetectionConfigProps {
  models: ModelInfo[];
  modelId: string;
  mode: DetectionMode;
  selectedSpecies: string[];
  customPrompts: string[];
  hasServerKey: boolean;
  disabled?: boolean;
  onModelChange: (id: string) => void;
  onModeChange: (mode: DetectionMode) => void;
  onToggleSpecies: (prompt: string) => void;
  onAddCustomPrompt: (prompt: string) => void;
  onRemoveCustomPrompt: (prompt: string) => void;
}

export function DetectionConfig({
  models,
  modelId,
  mode,
  selectedSpecies,
  customPrompts,
  hasServerKey,
  disabled,
  onModelChange,
  onModeChange,
  onToggleSpecies,
  onAddCustomPrompt,
  onRemoveCustomPrompt,
}: DetectionConfigProps) {
  const [customInput, setCustomInput] = useState("");
  const modelList = models.length > 0 ? models : GEMINI_MODELS;
  const activeModel = modelList.find((m) => m.id === modelId) ?? modelList[0];

  const handleAddCustom = () => {
    const clean = customInput.trim().toLowerCase();
    if (!clean) return;
    onAddCustomPrompt(clean);
    setCustomInput("");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {!hasServerKey && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Chưa phát hiện <code>GEMINI_API_KEY</code> trong <code>.env.local</code>.
            Hãy thêm key rồi khởi động lại server.
          </span>
        </div>
      )}

      {/* Quick inline controls */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="model-select"
            className="text-xs font-semibold text-slate-700"
          >
            Mô hình AI
          </label>
          <select
            id="model-select"
            disabled={disabled}
            value={modelId}
            onChange={(e) => onModelChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 disabled:opacity-60"
          >
            {modelList.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500">{activeModel.description}</p>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">
            Chế độ đếm
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onModeChange("auto")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                mode === "auto"
                  ? "border-sky-500 bg-sky-50 text-sky-700 shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tự động
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onModeChange("custom")}
              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                mode === "custom"
                  ? "border-sky-500 bg-sky-50 text-sky-700 shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Chọn loài
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            {mode === "auto"
              ? "Tự động phát hiện tất cả loài động vật trong ảnh."
              : "Chỉ đếm các loài được chọn bên dưới."}
          </p>
        </div>
      </div>

      {/* Expand species chips only when user picks custom mode */}
      {mode === "custom" && (
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {SPECIES_OPTIONS.map((sp) => {
              const active = selectedSpecies.includes(sp.prompt);
              return (
                <button
                  key={sp.prompt}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleSpecies(sp.prompt)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-transparent text-white shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                  style={active ? { backgroundColor: sp.color } : undefined}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: active ? "#ffffff" : sp.color }}
                  />
                  {sp.labelVi}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              disabled={disabled}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddCustom();
                }
              }}
              placeholder="Thêm loài khác (vd: turkey, rabbit)..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-sky-500"
            />
            <button
              type="button"
              disabled={disabled || !customInput.trim()}
              onClick={handleAddCustom}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Thêm
            </button>
          </div>

          {customPrompts.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {customPrompts.map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                >
                  {p}
                  <button
                    type="button"
                    onClick={() => onRemoveCustomPrompt(p)}
                    className="text-slate-500 hover:text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

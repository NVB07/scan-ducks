"use client";

import { AlertTriangle, Clock, Cpu, Layers, ShieldAlert } from "lucide-react";
import type { AnalyzeResponse, SpeciesCount } from "@/lib/types/detection";

interface StatsSummaryProps {
  totalCount: number;
  avgConfidence: number;
  speciesCounts: SpeciesCount[];
  response: AnalyzeResponse;
}

export function StatsSummary({
  totalCount,
  avgConfidence,
  speciesCounts,
  response,
}: StatsSummaryProps) {
  return (
    <div className="space-y-4">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-4 shadow-sm dark:border-sky-900/60 dark:from-sky-950/50 dark:to-slate-900">
          <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
            Tổng số lượng phát hiện
          </p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {totalCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {speciesCounts.length} nhóm loài
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Độ tin cậy TB (Model)
          </p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {totalCount > 0 ? `${Math.round(avgConfidence * 100)}%` : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Không phải độ chính xác đếm thực tế
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            Thời gian xử lý
          </div>
          <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {(response.timing_ms.total / 1000).toFixed(2)}s
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            AI: {Math.round(response.timing_ms.inference)} ms
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Cpu className="h-3.5 w-3.5" />
            Model &amp; chế độ
          </div>
          <p className="mt-1.5 truncate text-sm font-bold text-slate-900 dark:text-white">
            {response.model.name}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono uppercase dark:bg-slate-800">
              {response.model.device}
            </span>
            {response.model.tiled && (
              <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400">
                <Layers className="h-3 w-3" />
                {response.model.tile_count} vùng
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Per-species breakdown */}
      {speciesCounts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {speciesCounts.map((sp) => (
            <div
              key={sp.label}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: sp.color }}
              />
              <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {sp.displayName}
              </span>
              <span
                className="rounded-md px-2 py-0.5 text-xs font-bold text-white"
                style={{ backgroundColor: sp.color }}
              >
                {sp.count}
              </span>
              <span className="text-xs text-slate-400">
                TB {Math.round(sp.avgConfidence * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Transparency warnings */}
      {response.warnings.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {response.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Honest disclaimer */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>
          Lưu ý: Điểm tin cậy (confidence) phản ánh mức độ khớp của từng vùng phát hiện,{" "}
          <strong>không đồng nghĩa</strong> với độ chính xác tuyệt đối của tổng số lượng đếm.
          Hãy zoom kiểm tra kỹ các vùng bị che khuất hoặc đàn đông.
        </span>
      </div>
    </div>
  );
}

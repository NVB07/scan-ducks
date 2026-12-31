"use client";

import { useState } from "react";
import { ListChecks } from "lucide-react";
import { getSpeciesColor, getSpeciesLabelVi } from "@/lib/constants/species";
import type { DetectionItem, SpeciesCount } from "@/lib/types/detection";

interface DetectionListProps {
  detections: DetectionItem[];
  speciesCounts: SpeciesCount[];
  highlightedId: number | null;
  onSelectDetection: (id: number | null) => void;
  fillHeight?: boolean;
}

export function DetectionList({
  detections,
  speciesCounts,
  highlightedId,
  onSelectDetection,
  fillHeight = false,
}: DetectionListProps) {
  const [filterLabel, setFilterLabel] = useState<string>("all");

  const visible =
    filterLabel === "all"
      ? detections
      : detections.filter((d) => d.label.toLowerCase() === filterLabel);

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${
        fillHeight ? "h-full min-h-0" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ListChecks className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Danh sách cá thể ({visible.length})
          </h3>
        </div>

        {speciesCounts.length > 1 && (
          <select
            value={filterLabel}
            onChange={(e) => setFilterLabel(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">Tất cả loài</option>
            {speciesCounts.map((sp) => (
              <option key={sp.label} value={sp.label}>
                {sp.displayName} ({sp.count})
              </option>
            ))}
          </select>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Không phát hiện cá thể động vật nào ở ngưỡng độ nhạy hiện tại.
        </div>
      ) : (
        <div className={fillHeight ? "min-h-0 flex-1 overflow-y-auto" : "max-h-[460px] overflow-y-auto"}>
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/90 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2 font-medium">ID</th>
                <th className="px-3 py-2 font-medium">Loài</th>
                <th className="px-3 py-2 font-medium">Tin cậy</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">
                  Vị trí (x, y, w, h)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visible.map((det) => {
                const color = getSpeciesColor(det.label);
                const selected = highlightedId === det.id;
                return (
                  <tr
                    key={det.id}
                    onClick={() => onSelectDetection(selected ? null : det.id)}
                    className={`cursor-pointer transition ${
                      selected
                        ? "bg-sky-50 dark:bg-sky-950/50"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <td className="px-3 py-2 font-mono font-semibold text-slate-700 dark:text-slate-200">
                      #{det.id}
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {getSpeciesLabelVi(det.label, det.display_name)}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td className="hidden px-3 py-2 font-mono text-[11px] text-slate-500 sm:table-cell dark:text-slate-400">
                      {Math.round(det.box.x)}, {Math.round(det.box.y)},{" "}
                      {Math.round(det.box.width)}×{Math.round(det.box.height)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

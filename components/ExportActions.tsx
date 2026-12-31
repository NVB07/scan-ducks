"use client";

import { useState } from "react";
import { Download, FileJson, Loader2, RefreshCw } from "lucide-react";
import { renderAnnotatedPngBlob } from "@/lib/image/renderer";
import type {
  AnalyzeResponse,
  DetectionItem,
  SpeciesCount,
} from "@/lib/types/detection";

interface ExportActionsProps {
  imageUrl: string;
  fileName: string;
  response: AnalyzeResponse;
  detections: DetectionItem[];
  speciesCounts: SpeciesCount[];
  confidenceThreshold: number;
  iouThreshold: number;
  showLabels: boolean;
  showIds: boolean;
  showConfidence: boolean;
  onReanalyze: () => void;
  analyzing: boolean;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportActions({
  imageUrl,
  fileName,
  response,
  detections,
  speciesCounts,
  confidenceThreshold,
  iouThreshold,
  showLabels,
  showIds,
  showConfidence,
  onReanalyze,
  analyzing,
}: ExportActionsProps) {
  const [exportingPng, setExportingPng] = useState(false);

  const baseName = fileName.replace(/\.[^.]+$/, "") || "animal-count";

  const handleDownloadPng = async () => {
    setExportingPng(true);
    try {
      const blob = await renderAnnotatedPngBlob(imageUrl, detections, {
        showLabels,
        showIds,
        showConfidence,
      });
      triggerDownload(blob, `${baseName}-annotated.png`);
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      file_name: fileName,
      image: response.image,
      model: response.model,
      timing_ms: response.timing_ms,
      thresholds: {
        confidence: confidenceThreshold,
        iou_nms: iouThreshold,
      },
      summary: {
        total_count: detections.length,
        by_species: speciesCounts.map((s) => ({
          label: s.label,
          display_name: s.displayName,
          count: s.count,
          avg_confidence: Number(s.avgConfidence.toFixed(4)),
        })),
      },
      detections,
      warnings: response.warnings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    triggerDownload(blob, `${baseName}-result.json`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleDownloadPng}
        disabled={exportingPng}
        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
      >
        {exportingPng ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        Tải ảnh đã đánh dấu (PNG)
      </button>

      <button
        type="button"
        onClick={handleDownloadJson}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        <FileJson className="h-3.5 w-3.5" />
        Tải JSON
      </button>

      <button
        type="button"
        onClick={onReanalyze}
        disabled={analyzing}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`} />
        Phân tích lại
      </button>
    </div>
  );
}

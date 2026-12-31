"use client";

import { useEffect } from "react";
import { RefreshCw, X } from "lucide-react";
import { AnnotatedCanvasViewer } from "@/components/AnnotatedCanvasViewer";
import { DetectionList } from "@/components/DetectionList";
import type {
  AnalyzeResponse,
  DetectionItem,
  SpeciesCount,
} from "@/lib/types/detection";

interface ResultsModalProps {
  open: boolean;
  onClose: () => void;
  imageUrl: string;
  fileName: string;
  response: AnalyzeResponse;
  detections: DetectionItem[];
  speciesCounts: SpeciesCount[];
  avgConfidence: number;
  highlightedId: number | null;
  showLabels: boolean;
  showIds: boolean;
  showConfidence: boolean;
  analyzing: boolean;
  onToggleLabels: () => void;
  onToggleIds: () => void;
  onToggleConfidence: () => void;
  onSelectDetection: (id: number | null) => void;
  onReanalyze: () => void;
}

export function ResultsModal({
  open,
  onClose,
  imageUrl,
  fileName,
  response,
  detections,
  speciesCounts,
  avgConfidence,
  highlightedId,
  showLabels,
  showIds,
  showConfidence,
  analyzing,
  onToggleLabels,
  onToggleIds,
  onToggleConfidence,
  onSelectDetection,
  onReanalyze,
}: ResultsModalProps) {
  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kết quả nhận diện chi tiết"
      className="fixed inset-0 z-50 flex flex-col bg-slate-100 dark:bg-slate-950"
    >
      {/* Top Modal Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-6">
        <div className="inline-flex items-baseline gap-1.5 rounded-xl bg-sky-600 px-3.5 py-1.5 text-white shadow-sm">
          <span className="text-xl font-extrabold leading-none">
            {detections.length}
          </span>
          <span className="text-xs font-medium opacity-90">cá thể</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReanalyze}
            disabled={analyzing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`}
            />
            Phân tích lại
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ kết quả"
            title="Đóng (Esc)"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Species breakdown bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2 sm:px-6">
        {speciesCounts.length === 0 ? (
          <span className="text-xs text-slate-500">
            Không phát hiện động vật trong ảnh.
          </span>
        ) : (
          speciesCounts.map((sp) => (
            <div
              key={sp.label}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs shadow-sm"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: sp.color }}
              />
              <span className="font-medium text-slate-800">
                {sp.displayName}
              </span>
              <span
                className="rounded px-1.5 py-0.5 text-[11px] font-bold text-white"
                style={{ backgroundColor: sp.color }}
              >
                {sp.count}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Full-screen Split Workspace */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3 lg:flex-row sm:p-4">
        <div className="min-h-[320px] min-w-0 flex-1">
          <AnnotatedCanvasViewer
            imageUrl={imageUrl}
            detections={detections}
            highlightedId={highlightedId}
            showLabels={showLabels}
            showIds={showIds}
            showConfidence={showConfidence}
            onToggleLabels={onToggleLabels}
            onToggleIds={onToggleIds}
            onToggleConfidence={onToggleConfidence}
            onSelectDetection={onSelectDetection}
            fillHeight
          />
        </div>

        <aside className="h-[260px] shrink-0 lg:h-full lg:w-[360px] xl:w-[400px]">
          <DetectionList
            detections={detections}
            speciesCounts={speciesCounts}
            highlightedId={highlightedId}
            onSelectDetection={onSelectDetection}
            fillHeight
          />
        </aside>
      </div>
    </div>
  );
}

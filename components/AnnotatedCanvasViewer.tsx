"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import { drawDetectionsOnCanvas } from "@/lib/image/renderer";
import type { DetectionItem } from "@/lib/types/detection";

interface AnnotatedCanvasViewerProps {
  imageUrl: string;
  detections: DetectionItem[];
  highlightedId: number | null;
  showLabels: boolean;
  showIds: boolean;
  showConfidence: boolean;
  onToggleLabels: () => void;
  onToggleIds: () => void;
  onToggleConfidence: () => void;
  onSelectDetection: (id: number | null) => void;
  fillHeight?: boolean;
}

export function AnnotatedCanvasViewer({
  imageUrl,
  detections,
  highlightedId,
  showLabels,
  showIds,
  showConfidence,
  onToggleLabels,
  onToggleIds,
  onToggleConfidence,
  onSelectDetection,
  fillHeight = false,
}: AnnotatedCanvasViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [viewMode, setViewMode] = useState<"annotated" | "original">("annotated");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0, origX: 0, origY: 0 });
  const [imageReady, setImageReady] = useState(false);

  // Load image element whenever URL changes
  useEffect(() => {
    setImageReady(false);
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImageReady(true);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    img.src = imageUrl;
    return () => {
      img.onload = null;
    };
  }, [imageUrl]);

  // Redraw canvas whenever detections / options / viewMode change
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !imageReady) return;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (viewMode === "original") {
      ctx.clearRect(0, 0, img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight);
    } else {
      drawDetectionsOnCanvas(ctx, img, detections, {
        showLabels,
        showIds,
        showConfidence,
        highlightedId,
      });
    }
  }, [
    imageReady,
    detections,
    viewMode,
    showLabels,
    showIds,
    showConfidence,
    highlightedId,
  ]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.15 : 0.15;
    setZoom((z) => {
      const next = Math.min(Math.max(Number((z + delta).toFixed(2)), 0.5), 5);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    setIsPanning(true);
    panStart.current = {
      x: e.clientX,
      y: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    setPan({
      x: panStart.current.origX + (e.clientX - panStart.current.x),
      y: panStart.current.origY + (e.clientY - panStart.current.y),
    });
  };

  const handlePointerUp = () => setIsPanning(false);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (viewMode === "original" || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;

    // Pick smallest matching box containing click point
    const hits = detections.filter(
      (d) =>
        cx >= d.box.x &&
        cx <= d.box.x + d.box.width &&
        cy >= d.box.y &&
        cy <= d.box.y + d.box.height,
    );
    if (hits.length === 0) {
      onSelectDetection(null);
      return;
    }
    hits.sort((a, b) => a.box.width * a.box.height - b.box.width * b.box.height);
    onSelectDetection(hits[0].id);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${
        fillHeight ? "flex h-full min-h-0 flex-col" : ""
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5 dark:border-slate-800">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewMode("annotated")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "annotated"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            Đã đánh dấu
          </button>
          <button
            type="button"
            onClick={() => setViewMode("original")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "original"
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            Ảnh gốc
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {viewMode === "annotated" && (
            <>
              <button
                type="button"
                onClick={onToggleIds}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  showIds
                    ? "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                    : "border-slate-200 text-slate-500 dark:border-slate-700"
                }`}
              >
                {showIds ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                ID
              </button>
              <button
                type="button"
                onClick={onToggleLabels}
                className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  showLabels
                    ? "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                    : "border-slate-200 text-slate-500 dark:border-slate-700"
                }`}
              >
                Tên loài
              </button>
              <button
                type="button"
                onClick={onToggleConfidence}
                className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  showConfidence
                    ? "border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                    : "border-slate-200 text-slate-500 dark:border-slate-700"
                }`}
              >
                % Tin cậy
              </button>
            </>
          )}

          <div className="ml-1 flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 px-1 py-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => {
                  const next = Math.max(0.5, Number((z - 0.25).toFixed(2)));
                  if (next <= 1) setPan({ x: 0, y: 0 });
                  return next;
                })
              }
              title="Thu nhỏ"
              className="rounded p-1 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-10 text-center font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(5, Number((z + 0.25).toFixed(2))))}
              title="Phóng to"
              className="rounded p-1 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              title="Đặt lại góc nhìn"
              className="rounded p-1 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`canvas-checker relative flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-950 ${
          fillHeight ? "min-h-[300px] flex-1" : "h-[420px] sm:h-[540px]"
        } ${
          zoom > 1 ? (isPanning ? "cursor-grabbing" : "cursor-grab") : "cursor-crosshair"
        }`}
      >
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
            transition: isPanning ? "none" : "transform 120ms ease-out",
          }}
          className="flex h-full w-full items-center justify-center"
        >
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className={
              fillHeight
                ? "max-h-full max-w-full object-contain"
                : "max-h-[420px] max-w-full object-contain sm:max-h-[540px]"
            }
          />
        </div>

        <div className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/70 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
          <Maximize2 className="h-3 w-3" />
          Cuộn để zoom · Click box để chọn cá thể
        </div>
      </div>
    </div>
  );
}

import { getSpeciesColor, getSpeciesLabelVi } from "@/lib/constants/species";
import type { DetectionItem } from "@/lib/types/detection";

export interface RenderOptions {
  showLabels: boolean;
  showIds: boolean;
  showConfidence: boolean;
  highlightedId: number | null;
  lineScale?: number;
}

export function drawDetectionsOnCanvas(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  detections: DetectionItem[],
  options: RenderOptions,
): void {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  const baseUnit = Math.max(width, height) / 1000;
  const strokeWidth = Math.max(1.5, Math.round(2.4 * baseUnit * (options.lineScale ?? 1)));
  const fontSize = Math.max(9, Math.round(13 * baseUnit * (options.lineScale ?? 1)));
  const padX = Math.max(3, Math.round(fontSize * 0.35));
  const padY = Math.max(2, Math.round(fontSize * 0.2));

  ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = "top";

  // Draw non-highlighted boxes first, highlighted box last on top
  const ordered = options.highlightedId
    ? [
        ...detections.filter((d) => d.id !== options.highlightedId),
        ...detections.filter((d) => d.id === options.highlightedId),
      ]
    : detections;

  // Track placed label rectangles to avoid overlapping pills hiding text
  const placedLabels: Array<{ x: number; y: number; w: number; h: number }> = [];
  const rectsOverlap = (
    a: { x: number; y: number; w: number; h: number },
    b: { x: number; y: number; w: number; h: number },
  ) =>
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;

  // Pass 1: draw all bounding boxes cleanly
  for (const det of ordered) {
    const color = getSpeciesColor(det.label);
    const isHighlighted = options.highlightedId === det.id;
    const isDimmed = options.highlightedId !== null && !isHighlighted;
    const { x, y, width: bw, height: bh } = det.box;

    ctx.save();
    ctx.globalAlpha = isDimmed ? 0.35 : 1;

    if (isHighlighted) {
      ctx.fillStyle = `${color}33`;
      ctx.fillRect(x, y, bw, bh);
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = isHighlighted ? strokeWidth * 1.9 : strokeWidth;
    ctx.strokeRect(x, y, bw, bh);
    ctx.restore();
  }

  // Pass 2: draw compact non-overlapping label pills
  for (const det of ordered) {
    const color = getSpeciesColor(det.label);
    const isHighlighted = options.highlightedId === det.id;
    const isDimmed = options.highlightedId !== null && !isHighlighted;
    const { x, y, height: bh } = det.box;

    const parts: string[] = [];
    if (options.showIds) parts.push(`#${det.id}`);
    if (options.showLabels) {
      const name = getSpeciesLabelVi(det.label, det.display_name);
      // Keep pill compact on dense/small images
      parts.push(name.startsWith("Chim / Gia cầm") ? "Gia cầm" : name);
    }
    if (options.showConfidence) parts.push(`${Math.round(det.confidence * 100)}%`);
    if (parts.length === 0) continue;

    const text = parts.join(" ");
    const metrics = ctx.measureText(text);
    const pillW = metrics.width + padX * 2;
    const pillH = fontSize + padY * 2;

    const basePillX = Math.max(0, Math.min(x, width - pillW));
    const candidates = [
      y - pillH,
      y,
      y + bh,
      y - pillH * 2 - 2,
      y + bh + pillH + 2,
    ].map((cy) => Math.max(0, Math.min(cy, height - pillH)));

    let chosen = { x: basePillX, y: candidates[0], w: pillW, h: pillH };
    if (!isHighlighted) {
      for (const cy of candidates) {
        const rect = { x: basePillX, y: cy, w: pillW, h: pillH };
        if (!placedLabels.some((prev) => rectsOverlap(rect, prev))) {
          chosen = rect;
          break;
        }
      }
    }
    placedLabels.push(chosen);

    ctx.save();
    ctx.globalAlpha = isDimmed ? 0.35 : 0.92;
    ctx.fillStyle = color;
    ctx.fillRect(chosen.x, chosen.y, chosen.w, chosen.h);
    ctx.globalAlpha = isDimmed ? 0.45 : 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, chosen.x + padX, chosen.y + padY);
    ctx.restore();
  }
}

export async function renderAnnotatedPngBlob(
  imageUrl: string,
  detections: DetectionItem[],
  options: Omit<RenderOptions, "highlightedId">,
): Promise<Blob> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Không thể tải ảnh để xuất PNG."));
    img.src = imageUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Không thể khởi tạo Canvas 2D.");

  drawDetectionsOnCanvas(ctx, img, detections, {
    ...options,
    highlightedId: null,
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Không thể xuất tệp PNG."));
      },
      "image/png",
    );
  });
}

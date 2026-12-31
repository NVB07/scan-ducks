import { getSpeciesColor, getSpeciesLabelVi } from "@/lib/constants/species";
import type { DetectionItem, SpeciesCount } from "@/lib/types/detection";

function computeIoU(a: DetectionItem, b: DetectionItem): number {
  const ax1 = a.box.x;
  const ay1 = a.box.y;
  const ax2 = ax1 + a.box.width;
  const ay2 = ay1 + a.box.height;

  const bx1 = b.box.x;
  const by1 = b.box.y;
  const bx2 = bx1 + b.box.width;
  const by2 = by1 + b.box.height;

  const ix1 = Math.max(ax1, bx1);
  const iy1 = Math.max(ay1, by1);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);

  const inter = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
  if (inter <= 0) return 0;
  const union = a.box.width * a.box.height + b.box.width * b.box.height - inter;
  return union > 0 ? inter / union : 0;
}

function computeIoS(a: DetectionItem, b: DetectionItem): number {
  const ax1 = a.box.x;
  const ay1 = a.box.y;
  const ax2 = ax1 + a.box.width;
  const ay2 = ay1 + a.box.height;

  const bx1 = b.box.x;
  const by1 = b.box.y;
  const bx2 = bx1 + b.box.width;
  const by2 = by1 + b.box.height;

  const ix1 = Math.max(ax1, bx1);
  const iy1 = Math.max(ay1, by1);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);

  const inter = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
  if (inter <= 0) return 0;
  const smaller = Math.min(a.box.width * a.box.height, b.box.width * b.box.height);
  return smaller > 0 ? inter / smaller : 0;
}

/**
 * Filter raw detections returned by the backend with live client-side
 * confidence, IoU NMS, and IoS containment deduplication.
 */
export function filterAndDeduplicateDetections(
  raw: DetectionItem[],
  confidenceThreshold: number,
  iouThreshold: number,
  iosThreshold: number = 0.85,
): DetectionItem[] {
  const sorted = raw
    .filter((d) => d.confidence >= confidenceThreshold)
    .sort((a, b) => b.confidence - a.confidence);

  const kept: DetectionItem[] = [];
  for (const candidate of sorted) {
    let duplicate = false;
    for (const existing of kept) {
      const iou = computeIoU(candidate, existing);
      if (candidate.label === existing.label) {
        if (iou >= iouThreshold || computeIoS(candidate, existing) >= iosThreshold) {
          duplicate = true;
          break;
        }
      } else if (iou >= Math.max(iouThreshold, 0.72)) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) kept.push(candidate);
  }

  return kept.map((det, idx) => ({ ...det, id: idx + 1 }));
}

export function summarizeBySpecies(detections: DetectionItem[]): SpeciesCount[] {
  const map = new Map<
    string,
    { label: string; displayName: string; count: number; confSum: number }
  >();

  for (const det of detections) {
    const key = det.label.toLowerCase();
    const current = map.get(key);
    if (current) {
      current.count += 1;
      current.confSum += det.confidence;
    } else {
      map.set(key, {
        label: key,
        displayName: getSpeciesLabelVi(key, det.display_name),
        count: 1,
        confSum: det.confidence,
      });
    }
  }

  return Array.from(map.values())
    .map((item) => ({
      label: item.label,
      displayName: item.displayName,
      count: item.count,
      avgConfidence: item.count > 0 ? item.confSum / item.count : 0,
      color: getSpeciesColor(item.label),
    }))
    .sort((a, b) => b.count - a.count);
}

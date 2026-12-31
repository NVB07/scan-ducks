import type { SpeciesOption } from "@/lib/types/detection";

export const MAX_UPLOAD_MB = 20;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
export const ACCEPTED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const ACCEPTED_EXTENSIONS = ".jpg,.jpeg,.png,.webp";

export const SPECIES_OPTIONS: SpeciesOption[] = [
  {
    prompt: "duck",
    labelVi: "Vịt",
    color: "#0ea5e9",
    group: "poultry",
    defaultSelected: true,
  },
  {
    prompt: "chicken",
    labelVi: "Gà",
    color: "#f59e0b",
    group: "poultry",
    defaultSelected: true,
  },
  {
    prompt: "muscovy duck",
    labelVi: "Ngan",
    color: "#14b8a6",
    group: "poultry",
    defaultSelected: true,
    note: "Dễ nhầm với vịt/ngỗng ở góc chụp từ trên cao",
  },
  {
    prompt: "goose",
    labelVi: "Ngỗng",
    color: "#8b5cf6",
    group: "poultry",
    defaultSelected: true,
  },
  {
    prompt: "bird",
    labelVi: "Chim / Gia cầm khác",
    color: "#6366f1",
    group: "poultry",
  },
  {
    prompt: "dog",
    labelVi: "Chó",
    color: "#ec4899",
    group: "other",
  },
  {
    prompt: "cat",
    labelVi: "Mèo",
    color: "#f97316",
    group: "other",
  },
  {
    prompt: "cow",
    labelVi: "Bò",
    color: "#84cc16",
    group: "livestock",
  },
  {
    prompt: "pig",
    labelVi: "Lợn",
    color: "#fb7185",
    group: "livestock",
  },
  {
    prompt: "sheep",
    labelVi: "Cừu",
    color: "#22d3ee",
    group: "livestock",
  },
  {
    prompt: "horse",
    labelVi: "Ngựa",
    color: "#a855f7",
    group: "livestock",
  },
];

const FALLBACK_PALETTE = [
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
  "#ef4444",
];

const colorCache = new Map<string, string>(
  SPECIES_OPTIONS.map((s) => [s.prompt.toLowerCase(), s.color]),
);

export function getSpeciesColor(label: string): string {
  const key = label.trim().toLowerCase();
  const existing = colorCache.get(key);
  if (existing) return existing;

  // Deterministic hash into palette for custom prompts
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const color = FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
  colorCache.set(key, color);
  return color;
}

export function getSpeciesLabelVi(label: string, fallback?: string): string {
  const key = label.trim().toLowerCase();
  const found = SPECIES_OPTIONS.find((s) => s.prompt === key);
  if (found) return found.labelVi;
  return fallback || label;
}

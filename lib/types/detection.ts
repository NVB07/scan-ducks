export type DetectionMode = "auto" | "custom";
export type TiledMode = "auto" | "on" | "off";

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectionItem {
  id: number;
  label: string;
  display_name: string;
  confidence: number;
  box: BoundingBox;
  source: "full" | "tile";
}

export interface ImageInfo {
  width: number;
  height: number;
  format: string;
  file_size_bytes: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  architecture: string;
  supports_open_vocabulary: boolean;
  supports_poultry_subspecies: boolean;
  recommended_for: string;
  limitations: string;
  loaded: boolean;
  device: string | null;
}

export interface UsedModelSummary {
  id: string;
  name: string;
  device: string;
  tiled: boolean;
  tile_count: number;
}

export interface TimingBreakdown {
  preprocess: number;
  inference: number;
  postprocess: number;
  total: number;
}

export interface AnalyzeResponse {
  image: ImageInfo;
  model: UsedModelSummary;
  timing_ms: TimingBreakdown;
  detections: DetectionItem[];
  applied_labels: string[];
  warnings: string[];
}

export interface HealthResponse {
  status: "ok" | "degraded";
  device: string;
  cuda_available: boolean;
  gpu_name: string | null;
  default_model_id: string;
  loaded_models: string[];
  max_upload_mb: number;
}

export interface SpeciesOption {
  prompt: string; // English label sent to backend model
  labelVi: string; // Vietnamese label shown to user
  color: string; // Distinct hex color for bounding box & badge
  group: "poultry" | "livestock" | "other";
  defaultSelected?: boolean;
  note?: string;
}

export interface SpeciesCount {
  label: string;
  displayName: string;
  count: number;
  avgConfidence: number;
  color: string;
}

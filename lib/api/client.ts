import type {
  AnalyzeResponse,
  DetectionMode,
  HealthResponse,
  ModelInfo,
} from "@/lib/types/detection";

export const GEMINI_MODELS: ModelInfo[] = [
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash (Khuyến nghị)",
    description:
      "Nhanh, rẻ, nhận diện đa loài và đếm rất tốt cá thể đứng sát hoặc bị che khuất.",
    architecture: "Gemini Multimodal Vision",
    supports_open_vocabulary: true,
    supports_poultry_subspecies: true,
    recommended_for: "Mặc định — cân bằng tốt nhất giữa tốc độ, chi phí và độ chính xác.",
    limitations: "Cần Gemini API key; điểm tin cậy (%) do mô hình tự ước lượng.",
    loaded: true,
    device: "cloud",
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro (Chính xác cao)",
    description:
      "Suy luận không gian sâu hơn cho đàn rất đông, ảnh mờ hoặc góc chụp khó.",
    architecture: "Gemini Multimodal Vision Pro",
    supports_open_vocabulary: true,
    supports_poultry_subspecies: true,
    recommended_for: "Ảnh khó có nhiều cá thể chồng lấn nặng.",
    limitations: "Chậm hơn và tốn quota/chi phí hơn bản Flash.",
    loaded: true,
    device: "cloud",
  },
];

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") return data.detail;
  } catch {
    // Fallback below
  }
  return `Lỗi máy chủ (HTTP ${response.status}).`;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const res = await fetch("/api/health", {
    method: "GET",
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res));
  const data = await res.json();
  return {
    status: data.status === "ok" ? "ok" : "degraded",
    device: "Gemini API",
    cuda_available: false,
    gpu_name: data.has_server_key ? "API Key đã cấu hình (.env.local)" : null,
    default_model_id: data.default_model_id || "gemini-2.5-flash",
    loaded_models: [data.default_model_id || "gemini-2.5-flash"],
    max_upload_mb: data.max_upload_mb || 20,
  };
}

export async function fetchModels(): Promise<ModelInfo[]> {
  return GEMINI_MODELS;
}

export interface AnalyzeParams {
  file: File;
  imageWidth: number;
  imageHeight: number;
  modelId: string;
  mode: DetectionMode;
  species: string[];
  apiKey?: string;
  signal?: AbortSignal;
}

export async function analyzeImageApi(
  params: AnalyzeParams,
): Promise<AnalyzeResponse> {
  const form = new FormData();
  form.append("file", params.file);
  form.append("image_width", String(params.imageWidth));
  form.append("image_height", String(params.imageHeight));
  form.append("model_id", params.modelId);
  form.append("mode", params.mode);
  if (params.mode === "custom" && params.species.length > 0) {
    form.append("species", JSON.stringify(params.species));
  }

  const headers: Record<string, string> = {};
  if (params.apiKey?.trim()) {
    headers["x-gemini-api-key"] = params.apiKey.trim();
  }

  let res: Response;
  try {
    res = await fetch("/api/analyze", {
      method: "POST",
      headers,
      body: form,
      signal: params.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Đã hủy yêu cầu phân tích.");
    }
    throw new Error("Không thể gửi yêu cầu phân tích lên API Gemini.");
  }

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

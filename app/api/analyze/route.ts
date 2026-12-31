import { NextResponse } from "next/server";

export const maxDuration = 60;

const MAX_UPLOAD_MB = 20;
const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const ALLOWED_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
]);

interface GeminiDetectionRaw {
  label?: string;
  display_name?: string;
  confidence?: number;
  box_2d?: number[];
}

function buildCountingPrompt(mode: string, speciesList: string[]): string {
  const targetInstruction =
    mode === "custom" && speciesList.length > 0
      ? `Only detect and count individuals belonging to these target species/labels: ${speciesList.join(", ")}. Ignore all other animals or objects.`
      : `Detect and count all individual animals in the image (e.g. duck, chicken, muscovy duck, goose, bird, dog, cat, cow, pig, sheep, horse, etc.).`;

  return [
    "You are an expert computer vision animal-counting assistant.",
    targetInstruction,
    "Rules for maximum counting accuracy:",
    "1. Scan systematically from left to right and top to bottom.",
    "2. Count EVERY individual animal, including young/baby animals (e.g. ducklings, chicks), partially occluded animals, and animals standing tightly together or directly behind one another.",
    "3. When two animals overlap (for example two heads/bodies side-by-side or front-to-back), create TWO separate bounding boxes — never merge two overlapping individuals into one box.",
    "4. Never double-count the same individual animal.",
    "5. If no matching animals are present in the image, return an empty array [].",
    "6. For each individual, return:",
    "   - label: short lowercase English species name (use 'duck' for both adult ducks and ducklings, 'chicken' for chickens/chicks, 'muscovy duck' for ngan/Muscovy duck, 'goose' for geese).",
    "   - display_name: accurate Vietnamese species name (e.g. 'Vịt', 'Gà', 'Ngan', 'Ngỗng', 'Chim', 'Chó', 'Mèo', 'Bò', 'Lợn').",
    "   - confidence: your estimated certainty between 0.0 and 1.0.",
    "   - box_2d: tight bounding box [ymin, xmin, ymax, xmax] normalized to integers from 0 to 1000.",
  ].join("\n");
}

function sanitizeNormalizedBox(box: number[] | undefined) {
  if (!Array.isArray(box) || box.length !== 4) return null;
  const [rawY1, rawX1, rawY2, rawX2] = box.map((n) => Number(n));
  if ([rawY1, rawX1, rawY2, rawX2].some((n) => Number.isNaN(n))) return null;

  const y1 = Math.max(0, Math.min(1000, Math.min(rawY1, rawY2)));
  const y2 = Math.max(0, Math.min(1000, Math.max(rawY1, rawY2)));
  const x1 = Math.max(0, Math.min(1000, Math.min(rawX1, rawX2)));
  const x2 = Math.max(0, Math.min(1000, Math.max(rawX1, rawX2)));

  if (x2 - x1 < 2 || y2 - y1 < 2) return null;
  return { x1, y1, x2, y2 };
}

export async function POST(req: Request) {
  const t0 = performance.now();

  try {
    const headerKey = req.headers.get("x-gemini-api-key")?.trim();
    const envKey = process.env.GEMINI_API_KEY?.trim();
    const apiKey = headerKey || envKey;

    if (!apiKey) {
      return NextResponse.json(
        {
          detail:
            "Chưa có Gemini API key. Hãy thêm GEMINI_API_KEY vào file .env.local hoặc nhập trực tiếp API key ở phần Cấu hình.",
        },
        { status: 400 },
      );
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { detail: "Thiếu tệp ảnh tải lên." },
        { status: 400 },
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { detail: "Tệp ảnh rỗng." },
        { status: 400 },
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { detail: `Dung lượng ảnh vượt quá giới hạn (${MAX_UPLOAD_MB} MB).` },
        { status: 413 },
      );
    }

    const mimeType = (file.type || "image/jpeg").toLowerCase();
    if (!ALLOWED_MIME.has(mimeType)) {
      return NextResponse.json(
        { detail: "Định dạng ảnh không hỗ trợ. Chỉ chấp nhận JPG, JPEG, PNG, WEBP." },
        { status: 400 },
      );
    }

    const requestedModel = String(form.get("model_id") || "gemini-2.5-flash").trim();
    const modelId = ALLOWED_MODELS.has(requestedModel)
      ? requestedModel
      : "gemini-2.5-flash";

    const mode = String(form.get("mode") || "auto") === "custom" ? "custom" : "auto";
    let speciesList: string[] = [];
    const rawSpecies = form.get("species");
    if (typeof rawSpecies === "string" && rawSpecies.trim()) {
      try {
        const parsed = JSON.parse(rawSpecies);
        if (Array.isArray(parsed)) {
          speciesList = parsed
            .map((item) => String(item).trim().toLowerCase())
            .filter(Boolean);
        }
      } catch {
        speciesList = rawSpecies
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
      }
    }

    const imgWidth = Number(form.get("image_width") || 0);
    const imgHeight = Number(form.get("image_height") || 0);
    if (imgWidth <= 0 || imgHeight <= 0) {
      return NextResponse.json(
        { detail: "Thiếu kích thước ảnh hợp lệ (image_width / image_height)." },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");
    const tPreprocess = performance.now();

    const prompt = buildCountingPrompt(mode, speciesList);
    const normalizedMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiResp = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: normalizedMime,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: "ARRAY",
            description: "List of every individual detected animal.",
            items: {
              type: "OBJECT",
              properties: {
                label: {
                  type: "STRING",
                  description: "Short lowercase English species label.",
                },
                display_name: {
                  type: "STRING",
                  description: "Vietnamese species label.",
                },
                confidence: {
                  type: "NUMBER",
                  description: "Estimated confidence between 0 and 1.",
                },
                box_2d: {
                  type: "ARRAY",
                  description: "[ymin, xmin, ymax, xmax] normalized 0-1000.",
                  items: { type: "INTEGER" },
                },
              },
              required: ["label", "display_name", "box_2d"],
            },
          },
        },
      }),
    });

    const tInfer = performance.now();

    if (!geminiResp.ok) {
      let msg = `Gemini API trả lỗi (HTTP ${geminiResp.status}).`;
      try {
        const errJson = await geminiResp.json();
        if (errJson?.error?.message) {
          msg = `Gemini API lỗi: ${errJson.error.message}`;
        }
      } catch {
        // Ignore parse error
      }
      return NextResponse.json({ detail: msg }, { status: geminiResp.status });
    }

    const geminiJson = await geminiResp.json();
    const rawText: string | undefined =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(
        { detail: "Gemini không trả về kết quả hợp lệ cho ảnh này." },
        { status: 502 },
      );
    }

    let parsedItems: GeminiDetectionRaw[] = [];
    try {
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed)) {
        parsedItems = parsed;
      }
    } catch {
      return NextResponse.json(
        { detail: "Không thể đọc dữ liệu JSON trả về từ Gemini." },
        { status: 502 },
      );
    }

    const detections = parsedItems
      .map((item) => {
        const box = sanitizeNormalizedBox(item.box_2d);
        if (!box) return null;
        const x = (box.x1 / 1000) * imgWidth;
        const y = (box.y1 / 1000) * imgHeight;
        const width = ((box.x2 - box.x1) / 1000) * imgWidth;
        const height = ((box.y2 - box.y1) / 1000) * imgHeight;
        const confRaw = Number(item.confidence);
        const confidence =
          Number.isFinite(confRaw) && confRaw >= 0 && confRaw <= 1
            ? confRaw
            : 0.9;
        const label = String(item.label || "animal").trim().toLowerCase();
        const displayName = String(item.display_name || label).trim();
        return {
          label,
          display_name: displayName,
          confidence: Number(confidence.toFixed(4)),
          box: {
            x: Number(x.toFixed(1)),
            y: Number(y.toFixed(1)),
            width: Number(width.toFixed(1)),
            height: Number(height.toFixed(1)),
          },
          source: "full" as const,
        };
      })
      .filter((d): d is NonNullable<typeof d> => d !== null)
      .map((d, idx) => ({ id: idx + 1, ...d }));

    const tPost = performance.now();
    const appliedLabels = Array.from(new Set(detections.map((d) => d.label)));

    const warnings: string[] = [
      "Điểm tin cậy (%) do Gemini tự ước lượng, không phải xác suất thống kê đã hiệu chỉnh; hãy zoom kiểm tra các góc bị che khuất.",
    ];

    return NextResponse.json({
      image: {
        width: imgWidth,
        height: imgHeight,
        format: normalizedMime.replace("image/", ""),
        file_size_bytes: file.size,
      },
      model: {
        id: modelId,
        name:
          modelId === "gemini-2.5-pro"
            ? "Gemini 2.5 Pro"
            : modelId === "gemini-2.0-flash"
              ? "Gemini 2.0 Flash"
              : "Gemini 2.5 Flash",
        device: "Gemini Cloud API",
        tiled: false,
        tile_count: 1,
      },
      timing_ms: {
        preprocess: Number((tPreprocess - t0).toFixed(1)),
        inference: Number((tInfer - tPreprocess).toFixed(1)),
        postprocess: Number((tPost - tInfer).toFixed(1)),
        total: Number((tPost - t0).toFixed(1)),
      },
      detections,
      applied_labels: appliedLabels,
      warnings,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Lỗi không xác định khi gọi Gemini API.";
    return NextResponse.json({ detail: message }, { status: 500 });
  }
}

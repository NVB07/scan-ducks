import {
  ACCEPTED_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_MB,
} from "@/lib/constants/species";

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

export function validateImageFile(file: File): ValidationResult {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const validExt = ["jpg", "jpeg", "png", "webp"].includes(ext);
  const validMime =
    file.type === "" ||
    (ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase());

  if (!validMime || !validExt) {
    return {
      ok: false,
      error: "Định dạng không được hỗ trợ. Vui lòng chọn ảnh JPG, JPEG, PNG hoặc WEBP.",
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      error: "Tệp ảnh rỗng hoặc bị lỗi.",
    };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `Ảnh có dung lượng ${sizeMb} MB, vượt quá giới hạn tối đa ${MAX_UPLOAD_MB} MB.`,
    };
  }

  return { ok: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

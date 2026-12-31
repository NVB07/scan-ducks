"use client";

import { useCallback, useRef, useState } from "react";
import { ImagePlus, Replace, Trash2, AlertCircle } from "lucide-react";
import { ACCEPTED_EXTENSIONS, MAX_UPLOAD_MB } from "@/lib/constants/species";
import { formatFileSize, validateImageFile } from "@/lib/image/validation";

interface UploadDropzoneProps {
  file: File | null;
  previewUrl: string | null;
  dimensions: { width: number; height: number } | null;
  error: string | null;
  disabled?: boolean;
  onSelectFile: (file: File) => void;
  onClearFile: () => void;
  onValidationError: (message: string) => void;
}

export function UploadDropzone({
  file,
  previewUrl,
  dimensions,
  error,
  disabled,
  onSelectFile,
  onClearFile,
  onValidationError,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const chosen = files[0];
      const check = validateImageFile(chosen);
      if (!check.ok) {
        onValidationError(check.error || "Tệp ảnh không hợp lệ.");
        return;
      }
      onSelectFile(chosen);
    },
    [onSelectFile, onValidationError],
  );

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  };

  const openPicker = () => {
    if (disabled) return;
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.click();
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {!previewUrl || !file ? (
        <div
          role="button"
          tabIndex={0}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragging(false);
          }}
          onDrop={onDrop}
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
            dragging
              ? "border-sky-500 bg-sky-50/80 dark:bg-sky-950/30"
              : "border-slate-300 bg-white hover:border-sky-400 hover:bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-sky-500/70 dark:hover:bg-slate-900"
          }`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 transition group-hover:scale-105 group-hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-400">
            <ImagePlus className="h-7 w-7" />
          </div>
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Kéo thả ảnh vào đây hoặc{" "}
            <span className="text-sky-600 underline decoration-sky-300 underline-offset-2 dark:text-sky-400">
              chọn từ thiết bị
            </span>
          </p>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Hỗ trợ JPG, JPEG, PNG, WEBP · Dung lượng tối đa{" "}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {MAX_UPLOAD_MB} MB
            </span>
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="canvas-checker relative flex max-h-80 min-h-48 items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Ảnh xem trước"
              className="max-h-80 w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                {file.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatFileSize(file.size)}
                {dimensions ? ` · ${dimensions.width} × ${dimensions.height} px` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={openPicker}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Replace className="h-3.5 w-3.5" />
                Đổi ảnh
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={onClearFile}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

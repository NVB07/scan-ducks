"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Loader2, Maximize2, ScanSearch } from "lucide-react";
import { Header } from "@/components/Header";
import { ResultsModal } from "@/components/ResultsModal";
import { UploadDropzone } from "@/components/UploadDropzone";
import { analyzeImageApi } from "@/lib/api/client";
import { summarizeBySpecies } from "@/lib/postprocess/nms";
import type { AnalyzeResponse } from "@/lib/types/detection";

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [response, setResponse] = useState<AnalyzeResponse | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [resultsModalOpen, setResultsModalOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showIds, setShowIds] = useState(true);
  const [showConfidence, setShowConfidence] = useState(true);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (nextFile: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const url = URL.createObjectURL(nextFile);
    setFile(nextFile);
    setPreviewUrl(url);
    setUploadError(null);
    setAnalysisError(null);
    setResponse(null);
    setResultsModalOpen(false);
    setHighlightedId(null);
    setDimensions(null);

    const img = new Image();
    img.onload = () => {
      setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = url;
  };

  const handleClearFile = () => {
    if (abortRef.current) abortRef.current.abort();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setDimensions(null);
    setUploadError(null);
    setAnalysisError(null);
    setResponse(null);
    setResultsModalOpen(false);
    setHighlightedId(null);
  };

  const handleAnalyze = async () => {
    if (!file || !dimensions) return;
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAnalyzing(true);
    setAnalysisError(null);
    setHighlightedId(null);

    try {
      const result = await analyzeImageApi({
        file,
        imageWidth: dimensions.width,
        imageHeight: dimensions.height,
        modelId: "gemini-2.5-flash",
        mode: "auto",
        species: [],
        signal: controller.signal,
      });
      setResponse(result);
      setResultsModalOpen(true);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi phân tích ảnh.",
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const detections = useMemo(() => response?.detections ?? [], [response]);

  const speciesCounts = useMemo(
    () => summarizeBySpecies(detections),
    [detections],
  );

  const avgConfidence = useMemo(() => {
    if (detections.length === 0) return 0;
    const sum = detections.reduce((acc, d) => acc + d.confidence, 0);
    return sum / detections.length;
  }, [detections]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-5 px-4 py-10 sm:px-6">
        <UploadDropzone
          file={file}
          previewUrl={previewUrl}
          dimensions={dimensions}
          error={uploadError}
          disabled={analyzing}
          onSelectFile={handleSelectFile}
          onClearFile={handleClearFile}
          onValidationError={(msg) => setUploadError(msg)}
        />

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={!file || !dimensions || analyzing}
            onClick={handleAnalyze}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-600 px-6 py-4 text-base font-bold text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Đang đếm...
              </>
            ) : (
              <>
                <ScanSearch className="h-5 w-5" />
                Đếm ngay
              </>
            )}
          </button>

          {response && !analyzing && (
            <button
              type="button"
              onClick={() => setResultsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-4 text-base font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
            >
              <Maximize2 className="h-5 w-5 text-sky-600" />
              Mở kết quả ({detections.length})
            </button>
          )}
        </div>

        {analysisError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{analysisError}</span>
          </div>
        )}
      </main>

      {response && previewUrl && file && (
        <ResultsModal
          open={resultsModalOpen}
          onClose={() => setResultsModalOpen(false)}
          imageUrl={previewUrl}
          fileName={file.name}
          response={response}
          detections={detections}
          speciesCounts={speciesCounts}
          avgConfidence={avgConfidence}
          highlightedId={highlightedId}
          showLabels={showLabels}
          showIds={showIds}
          showConfidence={showConfidence}
          analyzing={analyzing}
          onToggleLabels={() => setShowLabels((v) => !v)}
          onToggleIds={() => setShowIds((v) => !v)}
          onToggleConfidence={() => setShowConfidence((v) => !v)}
          onSelectDetection={setHighlightedId}
          onReanalyze={handleAnalyze}
        />
      )}
    </div>
  );
}

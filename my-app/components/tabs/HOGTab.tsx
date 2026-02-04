// Componente para la pestaña de HOG
"use client";

import HyperParametersForm from "./HyperParametersForm";
import IncrementalUploader from "./IncrementalUploader";
import { HyperParameters } from "@/lib/types";

interface HOGTabProps {
  hyperParameters: HyperParameters | null;
  onHyperParametersChange: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
  jobId?: string | null;
  hasCompletedClustering?: boolean;
}

export default function HOGTab({
  hyperParameters,
  onHyperParametersChange,
  disabled = false,
  totalImages = 0,
  hasData = false,
  jobId = null,
  hasCompletedClustering = false,
}: HOGTabProps) {
  return (
    <div className="w-full space-y-6">
      <HyperParametersForm
        initialValues={hyperParameters}
        onSubmit={onHyperParametersChange}
        disabled={disabled}
        totalImages={totalImages}
        hasData={hasData}
      />

      {/* Clustering Incremental */}
      <IncrementalUploader
        jobId={jobId}
        isEnabled={hasCompletedClustering}
        extractor="hog"
      />
    </div>
  );
}

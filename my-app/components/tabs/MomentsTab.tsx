// Componente funcional para Momentos con hiperparámetros
"use client";

import HyperParametersForm from "./HyperParametersForm";
import IncrementalUploader from "./IncrementalUploader";
import { HyperParameters } from "@/lib/types";

interface MomentsTabProps {
  hyperParameters: HyperParameters | null;
  onHyperParametersChange: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
  jobId?: string | null;
  hasCompletedClustering?: boolean;
}

export default function MomentsTab({
  hyperParameters,
  onHyperParametersChange,
  disabled = false,
  totalImages = 0,
  hasData = false,
  jobId = null,
  hasCompletedClustering = false,
}: MomentsTabProps) {
  return (
    <div className="w-full space-y-6">
      {/* Formulario de Hiperparámetros */}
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
        extractor="moments"
      />
    </div>
  );
}

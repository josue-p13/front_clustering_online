// Componente para la pestaña de Embeddings
"use client";

import HyperParametersForm from "./HyperParametersForm";
import { HyperParameters } from "@/lib/types";

interface EmbeddingsTabProps {
  hyperParameters: HyperParameters | null;
  onHyperParametersChange: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
}

export default function EmbeddingsTab({
  hyperParameters,
  onHyperParametersChange,
  disabled = false,
  totalImages = 0,
  hasData = false,
}: EmbeddingsTabProps) {
  return (
    <div className="w-full">
      <HyperParametersForm
        initialValues={hyperParameters}
        onSubmit={onHyperParametersChange}
        disabled={disabled}
        totalImages={totalImages}
        hasData={hasData}
      />
    </div>
  );
}

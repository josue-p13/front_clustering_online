// Componente funcional para Momentos con hiperparámetros
"use client";

import HyperParametersForm from "./HyperParametersForm";
import { HyperParameters } from "@/lib/types";

interface MomentsTabProps {
  hyperParameters: HyperParameters | null;
  onHyperParametersChange: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
}

export default function MomentsTab({
  hyperParameters,
  onHyperParametersChange,
  disabled = false,
  totalImages = 0,
  hasData = false,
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
    </div>
  );
}

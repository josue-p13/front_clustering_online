// Componente para la pestaña de HOG
"use client";

import HyperParametersForm from "./HyperParametersForm";
import { HyperParameters } from "@/lib/types";

interface HOGTabProps {
  hyperParameters: HyperParameters | null;
  onHyperParametersChange: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
}

export default function HOGTab({
  hyperParameters,
  onHyperParametersChange,
  disabled = false,
  totalImages = 0,
  hasData = false,
}: HOGTabProps) {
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

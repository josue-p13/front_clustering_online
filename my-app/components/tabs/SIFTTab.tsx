// Componente para la pestaña de SIFT
"use client";

import HyperParametersForm from "./HyperParametersForm";
import { HyperParameters } from "@/lib/types";

interface SIFTTabProps {
  hyperParameters: HyperParameters | null;
  onHyperParametersChange: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
}

export default function SIFTTab({
  hyperParameters,
  onHyperParametersChange,
  disabled = false,
  totalImages = 0,
  hasData = false,
}: SIFTTabProps) {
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

// Componente para la pestaña de Momentos (BLOQUEADA)
"use client";

import Card from "@/components/ui/Card";
import { Lock, AlertCircle } from "lucide-react";

interface MomentsTabProps {
  disabled?: boolean;
}

export default function MomentsTab({ disabled = false }: MomentsTabProps) {
  return (
    <div className="w-full">
      <Card
        title="Momentos Hu/Zernike"
        subtitle="Esta funcionalidad está deshabilitada"
      >
        <div className="flex flex-col items-center justify-center py-12 space-y-4">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
            <Lock className="w-8 h-8 text-gray-400" />
          </div>

          <div className="text-center space-y-2">
            <h3 className="text-lg font-semibold text-gray-900">
              Pestaña Bloqueada
            </h3>
            <p className="text-sm text-gray-600 max-w-md">
              La extracción de características usando Momentos Hu/Zernike no
              está disponible en esta versión.
            </p>
          </div>

          <div className="flex items-start gap-2 p-4 bg-orange-50 border border-orange-200 rounded-lg text-orange-700 max-w-lg mt-4">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium mb-1">Características disponibles:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>
                  <strong>SIFT</strong> - Scale-Invariant Feature Transform
                </li>
                <li>
                  <strong>HOG</strong> - Histogram of Oriented Gradients
                </li>
                <li>
                  <strong>Embeddings</strong> - Deep Learning Features
                </li>
              </ul>
            </div>
          </div>

          <p className="text-xs text-gray-500 mt-4">
            Por favor utiliza una de las pestañas de extracción de
            características disponibles.
          </p>
        </div>
      </Card>
    </div>
  );
}

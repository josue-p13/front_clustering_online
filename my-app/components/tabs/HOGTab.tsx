// Componente para la pestaña de HOG
"use client";

import Card from "@/components/ui/Card";
import { AlertCircle } from "lucide-react";

export default function HOGTab() {
  return (
    <div className="space-y-6">
      <Card
        title="HOG - Histogram of Oriented Gradients"
        subtitle="Extracción de características usando HOG"
      >
        <div className="flex items-center justify-center py-12">
          <div className="text-center max-w-md">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
              <AlertCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Extracción HOG Configurada
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              El algoritmo HOG extraerá histogramas de gradientes orientados
              de tus imágenes en el backend.
            </p>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-left">
              <h4 className="text-sm font-semibold text-green-900 mb-2">
                Características de HOG:
              </h4>
              <ul className="text-xs text-green-700 space-y-1">
                <li>• Calcula gradientes de intensidad en celdas</li>
                <li>• Crea histogramas de orientaciones</li>
                <li>• Robusto a cambios de iluminación</li>
                <li>• Excelente para detección de objetos y formas</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

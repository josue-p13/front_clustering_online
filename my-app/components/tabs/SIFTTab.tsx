// Componente para la pestaña de SIFT
"use client";

import Card from "@/components/ui/Card";
import { AlertCircle } from "lucide-react";

export default function SIFTTab() {
  return (
    <div className="space-y-6">
      <Card
        title="SIFT - Scale-Invariant Feature Transform"
        subtitle="Extracción de características usando SIFT"
      >
        <div className="flex items-center justify-center py-12">
          <div className="text-center max-w-md">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-purple-100 mb-4">
              <AlertCircle className="h-8 w-8 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Extracción SIFT Configurada
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              El algoritmo SIFT extraerá características invariantes a escala y rotación
              de tus imágenes en el backend.
            </p>
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-left">
              <h4 className="text-sm font-semibold text-purple-900 mb-2">
                Características de SIFT:
              </h4>
              <ul className="text-xs text-purple-700 space-y-1">
                <li>• Detecta keypoints y descriptores locales</li>
                <li>• Invariante a escala, rotación e iluminación</li>
                <li>• Útil para detección y reconocimiento de objetos</li>
                <li>• Genera vectores de características de 128 dimensiones</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

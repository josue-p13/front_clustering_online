// Componente para la pestaña de Embeddings
"use client";

import Card from "@/components/ui/Card";
import { AlertCircle } from "lucide-react";

export default function EmbeddingsTab() {
  return (
    <div className="space-y-6">
      <Card
        title="Embeddings - Deep Learning"
        subtitle="Extracción de características usando redes neuronales"
      >
        <div className="flex items-center justify-center py-12">
          <div className="text-center max-w-md">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-100 mb-4">
              <AlertCircle className="h-8 w-8 text-indigo-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Embeddings Configurados
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Se utilizarán embeddings de deep learning (ej. ResNet, VGG, ViT)
              para extraer características de alto nivel de tus imágenes.
            </p>
            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 text-left">
              <h4 className="text-sm font-semibold text-indigo-900 mb-2">
                Características de Embeddings:
              </h4>
              <ul className="text-xs text-indigo-700 space-y-1">
                <li>• Representaciones aprendidas automáticamente</li>
                <li>• Capturas semánticas de alto nivel</li>
                <li>• Transfer learning de modelos pre-entrenados</li>
                <li>• Vectores densos de características robustas</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

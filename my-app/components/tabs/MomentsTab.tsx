// Componente para la pestaña de Momentos
"use client";

import Card from "@/components/ui/Card";
import { Construction } from "lucide-react";

export default function MomentsTab() {
  return (
    <div className="space-y-6">
      <Card
        title="Momentos - Hu & Zernike"
        subtitle="Extracción de características usando momentos invariantes"
      >
        <div className="flex items-center justify-center py-12">
          <div className="text-center max-w-md">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 mb-4">
              <Construction className="h-8 w-8 text-orange-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              En Construcción
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Esta pestaña estará disponible próximamente. Aquí podrás configurar
              la extracción de momentos Hu y Zernike.
            </p>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-left">
              <h4 className="text-sm font-semibold text-orange-900 mb-2">
                Características planeadas:
              </h4>
              <ul className="text-xs text-orange-700 space-y-1">
                <li>• <strong>Momentos Hu:</strong> Invariantes a traslación, escala y rotación</li>
                <li>• <strong>Momentos Zernike:</strong> Descriptores de forma ortogonales</li>
                <li>• Útiles para reconocimiento de formas</li>
                <li>• Representación compacta de imágenes</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

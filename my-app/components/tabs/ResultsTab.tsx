// Componente para la pestaña de resultados
"use client";

import { useState } from "react";
import { Download, Trash2, Eye, Calendar, FileText } from "lucide-react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { SavedResult, TabType } from "@/lib/types";
import { formatTimestamp, downloadJSON, formatNumber } from "@/lib/utils";

interface ResultsTabProps {
  savedResults: SavedResult[];
  onDeleteResult: (id: string) => void;
  onViewResult: (result: SavedResult) => void;
}

const TAB_LABELS: Record<TabType, string> = {
  data: "Carga de Datos",
  moments: "Momentos",
  sift: "SIFT",
  hog: "HOG",
  embeddings: "Embeddings",
  results: "Resultados",
};

export default function ResultsTab({
  savedResults,
  onDeleteResult,
  onViewResult,
}: ResultsTabProps) {
  const [selectedResult, setSelectedResult] = useState<string | null>(null);

  const handleDownload = (result: SavedResult) => {
    downloadJSON(result, `clustering-${result.id}.json`);
  };

  const handleView = (result: SavedResult) => {
    setSelectedResult(result.id);
    onViewResult(result);
  };

  const getResultSummary = (result: SavedResult) => {
    if (result.results.length === 0) return null;

    const lastResult = result.results[result.results.length - 1];
    return {
      iterations: result.results.length,
      clusters: lastResult.centroids.length,
      finalDunn: lastResult.metrics.dunn,
      finalSilhouette: lastResult.metrics.silhouette,
    };
  };

  if (savedResults.length === 0) {
    return (
      <div className="space-y-6">
        <Card
          title="Resultados Guardados"
          subtitle="Historial de procesos de clustering"
        >
          <div className="flex flex-col items-center justify-center py-12">
            <FileText className="h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No hay resultados guardados
            </h3>
            <p className="text-sm text-gray-600 text-center max-w-md">
              Los resultados de tus procesos de clustering aparecerán aquí.
              Completa un proceso de clustering en cualquiera de las pestañas
              para ver resultados.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card
        title="Resultados Guardados"
        subtitle={`${savedResults.length} resultado${savedResults.length !== 1 ? "s" : ""} guardado${savedResults.length !== 1 ? "s" : ""}`}
        className="force-dark"
      >
        <div className="space-y-4">
          {savedResults.map((result) => {
            const summary = getResultSummary(result);
            const isSelected = selectedResult === result.id;

            return (
              <div
                key={result.id}
                className={`
                  border rounded-lg p-4 transition-all
                  ${isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300 bg-white"}
                `}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="text-lg font-semibold text-gray-900">
                        {result.name}
                      </h4>
                      <Badge variant="info" size="sm">
                        {TAB_LABELS[result.tabType]}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                      <Calendar className="h-4 w-4" />
                      <span>{formatTimestamp(result.timestamp)}</span>
                    </div>

                    {summary && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-600 mb-1">
                            Iteraciones
                          </p>
                          <p className="text-lg font-semibold text-gray-900">
                            {summary.iterations}
                          </p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs text-gray-600 mb-1">Clusters</p>
                          <p className="text-lg font-semibold text-gray-900">
                            {summary.clusters}
                          </p>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-3">
                          <p className="text-xs text-blue-900 mb-1">
                            Dunn Final
                          </p>
                          <p className="text-lg font-semibold text-blue-900">
                            {formatNumber(summary.finalDunn)}
                          </p>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-3">
                          <p className="text-xs text-purple-900 mb-1">
                            Silueta Final
                          </p>
                          <p className="text-lg font-semibold text-purple-900">
                            {formatNumber(summary.finalSilhouette)}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs font-medium text-gray-700 mb-2">
                        Hiperparámetros:
                      </p>
                      <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                        <span>k={result.hyperParameters.n_clusters}</span>
                        <span>•</span>
                        <span>lr={result.hyperParameters.learning_rate}</span>
                        <span>•</span>
                        <span>p={result.hyperParameters.p}</span>
                        {result.hyperParameters.random_state !== undefined && (
                          <>
                            <span>•</span>
                            <span>
                              seed={result.hyperParameters.random_state}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 ml-4">
                    <Button
                      variant={isSelected ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => handleView(result)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Ver
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownload(result)}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Descargar
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onDeleteResult(result.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Eliminar
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// Componente para mostrar métricas en tiempo real
"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { ClusteringResult } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

interface MetricsDisplayProps {
  results: ClusteringResult[];
  currentIteration: number;
}

export default function MetricsDisplay({
  results,
  currentIteration,
}: MetricsDisplayProps) {
  const currentMetrics = useMemo(() => {
    const current = results.find((r) => r.iteration === currentIteration);
    return current?.metrics;
  }, [results, currentIteration]);

  const chartData = useMemo(() => {
    return results
      .sort((a, b) => a.iteration - b.iteration)
      .map((result) => ({
        iteration: result.iteration,
        dunn: result.metrics.dunn,
        silhouette: result.metrics.silhouette,
      }));
  }, [results]);

  const statistics = useMemo(() => {
    if (results.length === 0) return null;

    const dunnValues = results.map((r) => r.metrics.dunn);
    const silhouetteValues = results.map((r) => r.metrics.silhouette);

    return {
      dunn: {
        max: Math.max(...dunnValues),
        min: Math.min(...dunnValues),
        avg: dunnValues.reduce((a, b) => a + b, 0) / dunnValues.length,
      },
      silhouette: {
        max: Math.max(...silhouetteValues),
        min: Math.min(...silhouetteValues),
        avg: silhouetteValues.reduce((a, b) => a + b, 0) / silhouetteValues.length,
      },
    };
  }, [results]);

  if (!currentMetrics) {
    return (
      <Card title="Métricas de Clustering">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">
            Esperando métricas...
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Métricas actuales */}
      <Card title="Métricas Actuales" subtitle={`Iteración ${currentIteration}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Índice de Dunn */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 border border-blue-200">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-blue-900">Índice de Dunn</h4>
              <Badge variant="info" size="sm">
                {currentMetrics.dunn > 0.5 ? "Excelente" : currentMetrics.dunn > 0.3 ? "Bueno" : "Regular"}
              </Badge>
            </div>
            <p className="text-3xl font-bold text-blue-900 mb-2">
              {formatNumber(currentMetrics.dunn)}
            </p>
            <p className="text-xs text-blue-700">
              Mayor valor = Mejor separación entre clusters
            </p>
            {statistics && (
              <div className="mt-3 pt-3 border-t border-blue-200 text-xs text-blue-700">
                <div className="flex justify-between">
                  <span>Máx: {formatNumber(statistics.dunn.max)}</span>
                  <span>Prom: {formatNumber(statistics.dunn.avg)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Coeficiente de Silueta */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6 border border-purple-200">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-purple-900">Coeficiente de Silueta</h4>
              <Badge variant="info" size="sm">
                {currentMetrics.silhouette > 0.7 ? "Excelente" : currentMetrics.silhouette > 0.5 ? "Bueno" : "Regular"}
              </Badge>
            </div>
            <p className="text-3xl font-bold text-purple-900 mb-2">
              {formatNumber(currentMetrics.silhouette)}
            </p>
            <p className="text-xs text-purple-700">
              Rango: -1 a 1 (1 = Óptimo)
            </p>
            {statistics && (
              <div className="mt-3 pt-3 border-t border-purple-200 text-xs text-purple-700">
                <div className="flex justify-between">
                  <span>Máx: {formatNumber(statistics.silhouette.max)}</span>
                  <span>Prom: {formatNumber(statistics.silhouette.avg)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Gráfica de evolución de métricas */}
      {results.length > 1 && (
        <Card
          title="Evolución de Métricas"
          subtitle="Cambios en las métricas a través de las iteraciones"
        >
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{
                  top: 5,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  dataKey="iteration"
                  stroke="#6B7280"
                  label={{ value: "Iteración", position: "insideBottom", offset: -5 }}
                />
                <YAxis
                  stroke="#6B7280"
                  label={{ value: "Valor", angle: -90, position: "insideLeft" }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
                          <p className="font-semibold text-gray-900 mb-2">
                            Iteración {payload[0].payload.iteration}
                          </p>
                          {payload.map((entry, index) => (
                            <p key={index} className="text-sm" style={{ color: entry.color }}>
                              {entry.name}: {formatNumber(entry.value as number)}
                            </p>
                          ))}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="dunn"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  name="Índice de Dunn"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="silhouette"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  name="Coef. Silueta"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}

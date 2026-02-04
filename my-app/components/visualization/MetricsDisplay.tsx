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

  if (!currentMetrics) {
    return (
      <Card title="Métricas de Clustering">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">Esperando métricas...</p>
        </div>
      </Card>
    );
  }

  // Clases comunes para asegurar consistencia de color manteniendo tamaño
  const titleClass = "text-sm font-medium text-gray-900 mb-1";
  const numberClass = "text-2xl font-bold text-gray-900 mb-1";

  return (
    <div className="space-y-6">
      {/* Métricas actuales */}
      <Card
        title="Métricas Actuales"
        subtitle={`Iteración ${currentIteration}`}
        className="force-dark"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Índice de Dunn */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
            <h4 className={titleClass}>Índice de Dunn</h4>
            <p className={numberClass}>{formatNumber(currentMetrics.dunn)}</p>
            <p className="text-[10px] text-blue-900">Mayor es mejor</p>
          </div>

          {/* Coeficiente de Silueta */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
            <h4 className={titleClass}>Silueta</h4>
            <p className={numberClass}>
              {formatNumber(currentMetrics.silhouette)}
            </p>
            <p className="text-[10px] text-purple-900">-1 a 1 (1 es mejor)</p>
          </div>
        </div>
      </Card>

      {/* Gráfica de evolución de métricas */}
      {results.length > 1 && (
        <Card
          title="Evolución de Métricas"
          subtitle="Cambios en las métricas a través de las iteraciones"
        >
          <div style={{ width: "100%", height: "320px" }}>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart
                data={chartData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  dataKey="iteration"
                  stroke="#6B7280"
                  label={{
                    value: "Iteración",
                    position: "insideBottom",
                    offset: -5,
                  }}
                />
                <YAxis
                  stroke="#6B7280"
                  label={{ value: "Valor", angle: -90, position: "insideLeft" }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200 text-xs">
                          <p className="font-semibold text-gray-900 mb-2">
                            Iteración {payload[0].payload.iteration}
                          </p>
                          {payload.map((entry, index) => (
                            <p
                              key={index}
                              className="mb-1"
                              style={{ color: entry.color }}
                            >
                              {entry.name}:{" "}
                              {formatNumber(entry.value as number)}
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
                  name="Dunn"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="silhouette"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  name="Silueta"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </div>
  );
}

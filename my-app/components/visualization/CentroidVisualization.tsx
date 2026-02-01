// Componente para visualizar los centroides en tiempo real
"use client";

import { useMemo } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";
import Card from "@/components/ui/Card";
import { ClusteringResult } from "@/lib/types";

interface CentroidVisualizationProps {
  results: ClusteringResult[];
  currentIteration: number;
}

const COLORS = [
  "#3B82F6", // blue
  "#EF4444", // red
  "#10B981", // green
  "#F59E0B", // yellow
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#14B8A6", // teal
  "#F97316", // orange
  "#6366F1", // indigo
  "#84CC16", // lime
];

export default function CentroidVisualization({
  results,
  currentIteration,
}: CentroidVisualizationProps) {
  const currentResult = useMemo(() => {
    return results.find((r) => r.iteration === currentIteration);
  }, [results, currentIteration]);

  const data = useMemo(() => {
    if (!currentResult) return [];
    
    return currentResult.centroids.map((centroid, index) => ({
      x: centroid.x,
      y: centroid.y,
      cluster: index,
      name: `Cluster ${index + 1}`,
    }));
  }, [currentResult]);

  if (!currentResult || data.length === 0) {
    return (
      <Card title="Visualización de Centroides">
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">
            Esperando datos de clustering...
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card
      title={`Visualización de Centroides - Iteración ${currentIteration}`}
      subtitle={`Mostrando ${data.length} centroides`}
    >
      <div className="h-96">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart
            margin={{
              top: 20,
              right: 20,
              bottom: 20,
              left: 20,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              type="number"
              dataKey="x"
              name="X"
              stroke="#6B7280"
              label={{ value: "Característica X", position: "insideBottom", offset: -10 }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="Y"
              stroke="#6B7280"
              label={{ value: "Característica Y", angle: -90, position: "insideLeft" }}
            />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
                      <p className="font-semibold text-gray-900">{data.name}</p>
                      <p className="text-sm text-gray-600">X: {data.x.toFixed(4)}</p>
                      <p className="text-sm text-gray-600">Y: {data.y.toFixed(4)}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend />
            <Scatter name="Centroides" data={data} fill="#8884d8">
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

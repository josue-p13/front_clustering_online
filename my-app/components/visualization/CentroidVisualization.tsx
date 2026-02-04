// Componente para visualizar los centroides en tiempo real
"use client";

import { useMemo, useState, useRef, useEffect } from "react";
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
  ReferenceArea,
} from "recharts";
import Card from "@/components/ui/Card";
import { ClusteringResult } from "@/lib/types";
import { ZoomIn, ZoomOut, RotateCcw, Move } from "lucide-react";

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
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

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

  // Calculate generic bounds based on data
  const bounds = useMemo(() => {
    if (data.length === 0) return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
    const xs = data.map((d) => d.x);
    const ys = data.map((d) => d.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    // Add padding
    const padX = (maxX - minX) * 0.1 || 0.1;
    const padY = (maxY - minY) * 0.1 || 0.1;

    return {
      minX: minX - padX,
      maxX: maxX + padX,
      minY: minY - padY,
      maxY: maxY + padY,
    };
  }, [data]);

  // Calculate current domains based on zoom and pan
  const domains = useMemo(() => {
    const width = bounds.maxX - bounds.minX;
    const height = bounds.maxY - bounds.minY;

    const visibleWidth = width / zoomLevel;
    const visibleHeight = height / zoomLevel;

    // Center point
    const centerX = (bounds.minX + bounds.maxX) / 2 + panOffset.x * width;
    const centerY = (bounds.minY + bounds.maxY) / 2 + panOffset.y * height;

    return {
      x: [centerX - visibleWidth / 2, centerX + visibleWidth / 2],
      y: [centerY - visibleHeight / 2, centerY + visibleHeight / 2],
    };
  }, [bounds, zoomLevel, panOffset]);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev * 1.2, 10));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev / 1.2, 0.5));

  const handlePan = (direction: "up" | "down" | "left" | "right") => {
    const step = 0.1 / zoomLevel;
    setPanOffset((prev) => {
      switch (direction) {
        case "up":
          return { ...prev, y: prev.y + step };
        case "down":
          return { ...prev, y: prev.y - step };
        case "left":
          return { ...prev, x: prev.x - step };
        case "right":
          return { ...prev, x: prev.x + step };
        default:
          return prev;
      }
    });
  };

  const handleReset = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // Keyboard navigation for pan
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!containerRef.current?.contains(document.activeElement)) return;

      switch (e.key) {
        case "ArrowUp":
          handlePan("up");
          break;
        case "ArrowDown":
          handlePan("down");
          break;
        case "ArrowLeft":
          handlePan("left");
          break;
        case "ArrowRight":
          handlePan("right");
          break;
        case "+":
          handleZoomIn();
          break;
        case "-":
          handleZoomOut();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [zoomLevel]);

  if (!currentResult || data.length === 0) {
    return (
      <Card title="Visualización de Centroides">
        <div className="flex items-center justify-center h-[600px]">
          <p className="text-gray-500">Esperando datos de clustering...</p>
        </div>
      </Card>
    );
  }

  const ChartContent = (
    <div className="relative w-full h-full flex flex-col">
      <div className="absolute bottom-4 left-4 z-10 flex gap-2 bg-white/80 p-1 rounded-lg shadow-sm border border-gray-200 backdrop-blur-sm">
        <button
          onClick={handleZoomIn}
          className="p-1.5 hover:bg-gray-100 rounded text-gray-700"
          title="Zoom In (+)"
        >
          <ZoomIn size={18} />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-1.5 hover:bg-gray-100 rounded text-gray-700"
          title="Zoom Out (-)"
        >
          <ZoomOut size={18} />
        </button>
        <button
          onClick={handleReset}
          className="p-1.5 hover:bg-gray-100 rounded text-gray-700"
          title="Reset"
        >
          <RotateCcw size={18} />
        </button>
        <div className="w-px bg-gray-300 mx-1" />
        <div className="grid grid-cols-3 gap-0.5 w-[54px]">
          <div />
          <button
            onClick={() => handlePan("up")}
            className="p-0.5 hover:bg-gray-100 rounded flex justify-center"
          >
            <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[6px] border-b-gray-600"></div>
          </button>
          <div />
          <button
            onClick={() => handlePan("left")}
            className="p-0.5 hover:bg-gray-100 rounded flex items-center justify-center"
          >
            <div className="w-0 h-0 border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent border-r-[6px] border-r-gray-600"></div>
          </button>
          <div className="flex items-center justify-center">
            <Move size={12} className="text-gray-400" />
          </div>
          <button
            onClick={() => handlePan("right")}
            className="p-0.5 hover:bg-gray-100 rounded flex items-center justify-center"
          >
            <div className="w-0 h-0 border-t-[4px] border-t-transparent border-b-[4px] border-b-transparent border-l-[6px] border-l-gray-600"></div>
          </button>
          <div />
          <button
            onClick={() => handlePan("down")}
            className="p-0.5 hover:bg-gray-100 rounded flex justify-center"
          >
            <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-t-gray-600"></div>
          </button>
          <div />
        </div>
      </div>

      <div style={{ width: "100%", height: "100%", minHeight: "600px" }}>
        <ResponsiveContainer width="100%" height={600}>
          <ScatterChart
            margin={{
              top: 30,
              right: 30,
              bottom: 60,
              left: 60,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              type="number"
              dataKey="x"
              name="X"
              stroke="#6B7280"
              domain={domains.x}
              allowDataOverflow
              tickFormatter={(value) => value.toFixed(8)}
              label={{
                value: "Componente 1",
                position: "insideBottom",
                offset: -5,
                style: { fontSize: "14px", fill: "#374151" },
              }}
            />
            <YAxis
              type="number"
              dataKey="y"
              name="Y"
              stroke="#6B7280"
              domain={domains.y}
              allowDataOverflow
              tickFormatter={(value) => value.toFixed(8)}
              label={{
                value: "Componente 2",
                angle: -90,
                position: "insideLeft",
                offset: 10,
                style: { fontSize: "14px", fill: "#374151" },
              }}
            />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
                      <p className="font-semibold text-gray-900">{data.name}</p>
                      <p className="text-sm text-gray-600">
                        X: {data.x.toFixed(8)}
                      </p>
                      <p className="text-sm text-gray-600">
                        Y: {data.y.toFixed(8)}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend
              verticalAlign="top"
              height={36}
              wrapperStyle={{ paddingBottom: "20px" }}
            />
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
    </div>
  );

  return (
    <Card
      title={`Visualización de Centroides - Iteración ${currentIteration}`}
      subtitle={`Mostrando ${data.length} centroides`}
    >
      <div className="relative" style={{ height: "600px" }} ref={containerRef}>
        {ChartContent}
      </div>
    </Card>
  );
}

"use client";

import { useEffect, useRef } from "react";
import Card from "@/components/ui/Card";
import { BarChart3 } from "lucide-react";

interface ClusterHistogramProps {
  clusterCounts: Record<number, number>;
  totalImages: number;
  nClusters: number;
  isProcessing?: boolean;
}

export default function ClusterHistogram({
  clusterCounts,
  totalImages,
  nClusters,
  isProcessing = false,
}: ClusterHistogramProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Configuración del canvas
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 40, right: 30, bottom: 60, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Limpiar canvas
    ctx.clearRect(0, 0, width, height);

    // Fondo del gráfico
    ctx.fillStyle = "#f9fafb";
    ctx.fillRect(
      padding.left,
      padding.top,
      chartWidth,
      chartHeight
    );

    // Obtener valores
    const maxCount = Math.max(...Object.values(clusterCounts), 1);
    const barWidth = chartWidth / nClusters;
    const barGap = barWidth * 0.2;
    const actualBarWidth = barWidth - barGap;

    // Colores vibrantes para cada cluster
    const colors = [
      "#3b82f6", // blue-500
      "#10b981", // emerald-500
      "#f59e0b", // amber-500
      "#ef4444", // red-500
      "#8b5cf6", // violet-500
      "#ec4899", // pink-500
      "#06b6d4", // cyan-500
      "#f97316", // orange-500
      "#14b8a6", // teal-500
      "#6366f1", // indigo-500
    ];

    // Dibujar grid horizontal
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (chartHeight / 5) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + chartWidth, y);
      ctx.stroke();

      // Labels del eje Y
      const value = Math.round(maxCount * (1 - i / 5));
      ctx.fillStyle = "#6b7280";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(value.toString(), padding.left - 10, y);
    }

    // Dibujar barras
    for (let i = 0; i < nClusters; i++) {
      const count = clusterCounts[i] || 0;
      const barHeight = (count / maxCount) * chartHeight;
      const x = padding.left + i * barWidth + barGap / 2;
      const y = padding.top + chartHeight - barHeight;

      // Sombra de la barra
      ctx.shadowColor = "rgba(0, 0, 0, 0.1)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      // Barra principal con gradiente
      const gradient = ctx.createLinearGradient(x, y, x, y + barHeight);
      const baseColor = colors[i % colors.length];
      gradient.addColorStop(0, baseColor);
      gradient.addColorStop(1, baseColor + "cc"); // Más transparente abajo

      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, actualBarWidth, barHeight);

      // Reset sombra
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Borde de la barra
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, actualBarWidth, barHeight);

      // Etiqueta del cluster (eje X)
      ctx.fillStyle = "#374151";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(
        `C${i + 1}`,
        x + actualBarWidth / 2,
        padding.top + chartHeight + 10
      );

      // Contador encima de la barra
      if (count > 0) {
        ctx.fillStyle = "#1f2937";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(
          count.toString(),
          x + actualBarWidth / 2,
          y - 5
        );
      }

      // Porcentaje debajo del label
      if (totalImages > 0) {
        const percentage = ((count / totalImages) * 100).toFixed(1);
        ctx.fillStyle = "#6b7280";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(
          `${percentage}%`,
          x + actualBarWidth / 2,
          padding.top + chartHeight + 28
        );
      }
    }

    // Título del eje Y
    ctx.save();
    ctx.translate(15, padding.top + chartHeight / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#374151";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Cantidad de Imágenes", 0, 0);
    ctx.restore();

    // Título del eje X
    ctx.fillStyle = "#374151";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(
      "Clusters",
      padding.left + chartWidth / 2,
      height - 15
    );

    // Indicador de procesamiento
    if (isProcessing) {
      ctx.fillStyle = "rgba(59, 130, 246, 0.1)";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#3b82f6";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Procesando...", width / 2, height / 2);
    }
  }, [clusterCounts, totalImages, nClusters, isProcessing]);

  // Calcular estadísticas
  const assignedImages = Object.values(clusterCounts).reduce(
    (sum, count) => sum + count,
    0
  );
  const progress = totalImages > 0 ? (assignedImages / totalImages) * 100 : 0;

  return (
    <Card
      title="Distribución por Clusters"
      subtitle="Histograma en tiempo real de imágenes asignadas"
    >
      <div className="space-y-4">
        {/* Estadísticas superiores */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-semibold text-blue-900">
                Total Clusters
              </span>
            </div>
            <p className="text-2xl font-bold text-blue-600">{nClusters}</p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-900">
                Asignadas
              </span>
            </div>
            <p className="text-2xl font-bold text-emerald-600">
              {assignedImages} / {totalImages}
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-semibold text-amber-900">
                Progreso
              </span>
            </div>
            <p className="text-2xl font-bold text-amber-600">
              {progress.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Barra de progreso */}
        {isProcessing && progress < 100 && (
          <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-500 to-emerald-500 h-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Canvas del histograma */}
        <div className="relative bg-white rounded-lg border border-gray-200 p-4">
          <canvas
            ref={canvasRef}
            className="w-full"
            style={{ height: "400px" }}
          />
        </div>

        {/* Leyenda de colores */}
        <div className="flex flex-wrap gap-3 justify-center">
          {Array.from({ length: nClusters }).map((_, i) => {
            const colors = [
              "bg-blue-500",
              "bg-emerald-500",
              "bg-amber-500",
              "bg-red-500",
              "bg-violet-500",
              "bg-pink-500",
              "bg-cyan-500",
              "bg-orange-500",
              "bg-teal-500",
              "bg-indigo-500",
            ];
            const count = clusterCounts[i] || 0;
            return (
              <div
                key={i}
                className="flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-full border border-gray-200"
              >
                <div className={`w-3 h-3 rounded-full ${colors[i % colors.length]}`} />
                <span className="text-xs font-medium text-gray-700">
                  Cluster {i + 1}: <strong>{count}</strong>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

"use client";

import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import { Images, ChevronDown, ChevronUp, Grid3x3 } from "lucide-react";
import Image from "next/image";

interface ImageAssignment {
  imageKey: string;
  cluster: number;
  confidence?: number;
  imageUrl?: string;
}

interface ClusterGalleryProps {
  imageAssignments: ImageAssignment[];
  nClusters: number;
  imageUrls: string[];
  isProcessing?: boolean;
}

export default function ClusterGallery({
  imageAssignments,
  nClusters,
  imageUrls,
  isProcessing = false,
}: ClusterGalleryProps) {
  const [expandedClusters, setExpandedClusters] = useState<Set<number>>(
    new Set(Array.from({ length: nClusters }, (_, i) => i))
  );
  const [imageUrlMap, setImageUrlMap] = useState<Record<string, string>>({});

  // Crear mapa de imageKey -> URL
  useEffect(() => {
    const map: Record<string, string> = {};
    imageAssignments.forEach((assignment) => {
      // Buscar la URL correspondiente
      const matchingUrl = imageUrls.find((url) => {
        const key = extractKeyFromUrl(url);
        return key === assignment.imageKey;
      });
      if (matchingUrl) {
        map[assignment.imageKey] = matchingUrl;
      }
    });
    setImageUrlMap(map);
  }, [imageAssignments, imageUrls]);

  const extractKeyFromUrl = (url: string): string => {
    try {
      const urlObj = new URL(url);
      const pathname = decodeURIComponent(urlObj.pathname);
      let key = pathname.substring(1);
      if (key.startsWith("imagenes-proyecto/")) {
        key = key.replace("imagenes-proyecto/", "");
      }
      return key;
    } catch {
      return url;
    }
  };

  const toggleCluster = (clusterIndex: number) => {
    const newExpanded = new Set(expandedClusters);
    if (newExpanded.has(clusterIndex)) {
      newExpanded.delete(clusterIndex);
    } else {
      newExpanded.add(clusterIndex);
    }
    setExpandedClusters(newExpanded);
  };

  const expandAll = () => {
    setExpandedClusters(new Set(Array.from({ length: nClusters }, (_, i) => i)));
  };

  const collapseAll = () => {
    setExpandedClusters(new Set());
  };

  // Agrupar imágenes por cluster
  const clusterGroups: Record<number, ImageAssignment[]> = {};
  for (let i = 0; i < nClusters; i++) {
    clusterGroups[i] = [];
  }
  imageAssignments.forEach((assignment) => {
    if (clusterGroups[assignment.cluster]) {
      clusterGroups[assignment.cluster].push(assignment);
    }
  });

  // Colores para cada cluster (mismos que el histograma)
  const clusterColors = [
    { bg: "bg-blue-100", border: "border-blue-500", text: "text-blue-700", badge: "bg-blue-500" },
    { bg: "bg-emerald-100", border: "border-emerald-500", text: "text-emerald-700", badge: "bg-emerald-500" },
    { bg: "bg-amber-100", border: "border-amber-500", text: "text-amber-700", badge: "bg-amber-500" },
    { bg: "bg-red-100", border: "border-red-500", text: "text-red-700", badge: "bg-red-500" },
    { bg: "bg-violet-100", border: "border-violet-500", text: "text-violet-700", badge: "bg-violet-500" },
    { bg: "bg-pink-100", border: "border-pink-500", text: "text-pink-700", badge: "bg-pink-500" },
    { bg: "bg-cyan-100", border: "border-cyan-500", text: "text-cyan-700", badge: "bg-cyan-500" },
    { bg: "bg-orange-100", border: "border-orange-500", text: "text-orange-700", badge: "bg-orange-500" },
    { bg: "bg-teal-100", border: "border-teal-500", text: "text-teal-700", badge: "bg-teal-500" },
    { bg: "bg-indigo-100", border: "border-indigo-500", text: "text-indigo-700", badge: "bg-indigo-500" },
  ];

  return (
    <Card
      title="Galería de Clusters"
      subtitle="Imágenes agrupadas por cluster en tiempo real"
    >
      <div className="space-y-4">
        {/* Controles superiores */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Images className="w-4 h-4" />
            <span>
              <strong>{imageAssignments.length}</strong> imágenes asignadas de <strong>{imageUrls.length}</strong> totales
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={expandAll}
              className="px-3 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              Expandir Todo
            </button>
            <button
              onClick={collapseAll}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Colapsar Todo
            </button>
          </div>
        </div>

        {/* Indicador de procesamiento */}
        {isProcessing && (
          <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="w-5 h-5 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-medium text-blue-700">
              Recibiendo asignaciones en tiempo real...
            </span>
          </div>
        )}

        {/* Clusters */}
        <div className="space-y-3">
          {Array.from({ length: nClusters }).map((_, clusterIndex) => {
            const images = clusterGroups[clusterIndex] || [];
            const isExpanded = expandedClusters.has(clusterIndex);
            const colors = clusterColors[clusterIndex % clusterColors.length];

            return (
              <div
                key={clusterIndex}
                className={`border-2 ${colors.border} rounded-xl overflow-hidden transition-all duration-300 ${
                  isExpanded ? "shadow-lg" : "shadow"
                }`}
              >
                {/* Header del cluster */}
                <button
                  onClick={() => toggleCluster(clusterIndex)}
                  className={`w-full ${colors.bg} hover:opacity-90 transition-opacity px-4 py-3 flex items-center justify-between`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`${colors.badge} text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm`}>
                      {clusterIndex + 1}
                    </div>
                    <div className="text-left">
                      <h3 className={`font-bold ${colors.text} text-sm`}>
                        Cluster {clusterIndex + 1}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {images.length} {images.length === 1 ? "imagen" : "imágenes"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {images.length > 0 && (
                      <span className={`${colors.badge} text-white px-3 py-1 rounded-full text-xs font-bold`}>
                        {images.length}
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronUp className={`w-5 h-5 ${colors.text}`} />
                    ) : (
                      <ChevronDown className={`w-5 h-5 ${colors.text}`} />
                    )}
                  </div>
                </button>

                {/* Contenido del cluster */}
                {isExpanded && (
                  <div className="bg-white p-4">
                    {images.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                        {images.map((assignment, idx) => {
                          const imageUrl = imageUrlMap[assignment.imageKey];
                          return (
                            <div
                              key={`${assignment.imageKey}-${idx}`}
                              className="group relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 hover:border-blue-400 transition-all duration-300 hover:shadow-xl hover:scale-105"
                            >
                              {imageUrl ? (
                                <>
                                  <Image
                                    src={imageUrl}
                                    alt={assignment.imageKey}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 16vw"
                                  />
                                  {/* Overlay con info */}
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                    <div className="absolute bottom-0 left-0 right-0 p-2">
                                      <p className="text-white text-xs font-medium truncate">
                                        {assignment.imageKey.split("/").pop()}
                                      </p>
                                      {assignment.confidence !== undefined && (
                                        <p className="text-white/80 text-xs">
                                          Conf: {(assignment.confidence * 100).toFixed(1)}%
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {/* Badge de cluster */}
                                  <div className={`absolute top-2 right-2 ${colors.badge} text-white px-2 py-1 rounded-md text-xs font-bold shadow-lg`}>
                                    C{clusterIndex + 1}
                                  </div>
                                </>
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                  <div className="text-center">
                                    <Grid3x3 className="w-8 h-8 text-gray-400 mx-auto mb-1" />
                                    <p className="text-xs text-gray-500 px-2 break-all">
                                      {assignment.imageKey.split("/").pop()}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-gray-400">
                        <Images className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No hay imágenes asignadas a este cluster</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Resumen inferior */}
        {imageAssignments.length > 0 && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-800 text-sm mb-3 flex items-center gap-2">
              <Grid3x3 className="w-4 h-4" />
              Resumen de Distribución
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {Array.from({ length: nClusters }).map((_, i) => {
                const count = clusterGroups[i]?.length || 0;
                const percentage = imageAssignments.length > 0
                  ? ((count / imageAssignments.length) * 100).toFixed(1)
                  : "0.0";
                const colors = clusterColors[i % clusterColors.length];

                return (
                  <div
                    key={i}
                    className={`${colors.bg} border ${colors.border} rounded-lg p-3 text-center`}
                  >
                    <div className={`${colors.badge} text-white w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs mx-auto mb-1`}>
                      {i + 1}
                    </div>
                    <p className={`text-lg font-bold ${colors.text}`}>{count}</p>
                    <p className="text-xs text-gray-600">{percentage}%</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

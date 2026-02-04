"use client";

import { useCallback, useMemo, useState } from "react";
import Card from "@/components/ui/Card";
import { Images, ChevronDown, ChevronUp, Grid3x3 } from "lucide-react";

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
    new Set(Array.from({ length: nClusters }, (_, i) => i)),
  );

  const extractKeyFromUrl = useCallback((url: string): string => {
    try {
      const urlObj = new URL(url);
      const pathname = decodeURIComponent(urlObj.pathname);
      let key = pathname.substring(1); // Remover el "/" inicial

      // Remover el nombre del bucket si está presente
      if (key.startsWith("imagenes-proyecto/")) {
        key = key.replace("imagenes-proyecto/", "");
      }

      return key;
    } catch (error) {
      console.error("❌ Error extracting key from URL:", url, error);
      return url;
    }
  }, []);

  // Función para reconstruir URL completa desde una clave
  const reconstructUrlFromKey = useCallback((key: string): string => {
    // Si ya es una URL completa, retornarla
    if (key.startsWith("http://") || key.startsWith("https://")) {
      return key;
    }

    // Reconstruir URL de DigitalOcean Spaces
    const bucket = "imagenes-proyecto";
    const endpoint = "https://nyc3.digitaloceanspaces.com";

    // Codificar cada parte del path correctamente
    // Los espacios deben ser %20, los paréntesis también deben codificarse
    const encodedKey = key
      .split("/")
      .map((part) => {
        // Usar encodeURIComponent que maneja espacios, paréntesis, etc.
        return encodeURIComponent(part);
      })
      .join("/");

    const url = `${endpoint}/${bucket}/${encodedKey}`;

    console.log(`🔧 Reconstruyendo URL: "${key}" -> "${url}"`);
    return url;
  }, []);

  // Crear mapa de imageKey -> URL usando useMemo
  const imageUrlMap = useMemo(() => {
    const map: Record<string, string> = {};

    console.log("🔍 Iniciando mapeo de imágenes...");
    console.log("📦 Total imageAssignments:", imageAssignments.length);
    console.log("🌐 Total imageUrls:", imageUrls.length);

    // Debug: Mostrar primeras 3 URLs y keys
    if (imageUrls.length > 0) {
      console.log("📋 Primeras URLs:", imageUrls.slice(0, 3));
    }
    if (imageAssignments.length > 0) {
      console.log(
        "📋 Primeras imageKeys:",
        imageAssignments.slice(0, 3).map((a) => a.imageKey),
      );
    }

    imageAssignments.forEach((assignment) => {
      // Buscar la URL correspondiente en las URLs existentes
      const matchingUrl = imageUrls.find((url) => {
        const key = extractKeyFromUrl(url);

        // Obtener nombres de archivo
        const assignmentFileName = assignment.imageKey.split("/").pop();
        const keyFileName = key.split("/").pop();

        // Normalizar claves para comparación
        const normalizedAssignment = assignment.imageKey.replace(/\\/g, "/");
        const normalizedKey = key.replace(/\\/g, "/");

        // Múltiples formas de comparar
        const match =
          normalizedKey === normalizedAssignment || // Coincidencia exacta
          key === assignment.imageKey || // Coincidencia directa
          keyFileName === assignmentFileName || // Solo nombre de archivo
          normalizedKey.endsWith(normalizedAssignment) || // Key termina con assignment
          normalizedAssignment.endsWith(normalizedKey); // Assignment termina con key

        return match;
      });

      if (matchingUrl) {
        map[assignment.imageKey] = matchingUrl;
        console.log(
          `✅ Mapeado encontrado: "${assignment.imageKey}" -> "${matchingUrl}"`,
        );
      } else {
        // Si no se encuentra, intentar reconstruir la URL desde la clave
        const reconstructedUrl = reconstructUrlFromKey(assignment.imageKey);
        map[assignment.imageKey] = reconstructedUrl;
        console.log(
          `🔧 URL reconstruida: "${assignment.imageKey}" -> "${reconstructedUrl}"`,
        );
      }
    });

    console.log(
      "🗺️ ImageUrlMap creado con",
      Object.keys(map).length,
      "entradas",
    );

    return map;
  }, [imageAssignments, imageUrls, extractKeyFromUrl, reconstructUrlFromKey]);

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
    setExpandedClusters(
      new Set(Array.from({ length: nClusters }, (_, i) => i)),
    );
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
    {
      bg: "bg-blue-100",
      border: "border-blue-500",
      text: "text-blue-700",
      badge: "bg-blue-500",
    },
    {
      bg: "bg-emerald-100",
      border: "border-emerald-500",
      text: "text-emerald-700",
      badge: "bg-emerald-500",
    },
    {
      bg: "bg-amber-100",
      border: "border-amber-500",
      text: "text-amber-700",
      badge: "bg-amber-500",
    },
    {
      bg: "bg-red-100",
      border: "border-red-500",
      text: "text-red-700",
      badge: "bg-red-500",
    },
    {
      bg: "bg-violet-100",
      border: "border-violet-500",
      text: "text-violet-700",
      badge: "bg-violet-500",
    },
    {
      bg: "bg-pink-100",
      border: "border-pink-500",
      text: "text-pink-700",
      badge: "bg-pink-500",
    },
    {
      bg: "bg-cyan-100",
      border: "border-cyan-500",
      text: "text-cyan-700",
      badge: "bg-cyan-500",
    },
    {
      bg: "bg-orange-100",
      border: "border-orange-500",
      text: "text-orange-700",
      badge: "bg-orange-500",
    },
    {
      bg: "bg-teal-100",
      border: "border-teal-500",
      text: "text-teal-700",
      badge: "bg-teal-500",
    },
    {
      bg: "bg-indigo-100",
      border: "border-indigo-500",
      text: "text-indigo-700",
      badge: "bg-indigo-500",
    },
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
              <strong>{imageAssignments.length}</strong> imágenes asignadas de{" "}
              <strong>{imageUrls.length}</strong> totales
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
                    <div
                      className={`${colors.badge} text-white w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm`}
                    >
                      {clusterIndex + 1}
                    </div>
                    <div className="text-left">
                      <h3 className={`font-bold ${colors.text} text-sm`}>
                        Cluster {clusterIndex + 1}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {images.length}{" "}
                        {images.length === 1 ? "imagen" : "imágenes"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {images.length > 0 && (
                      <span
                        className={`${colors.badge} text-white px-3 py-1 rounded-full text-xs font-bold`}
                      >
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
                          const fileName =
                            assignment.imageKey.split("/").pop() ||
                            assignment.imageKey;
                          return (
                            <div
                              key={`${assignment.imageKey}-${idx}`}
                              className="group relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 hover:border-blue-400 transition-all duration-300 hover:shadow-xl hover:scale-105"
                            >
                              {imageUrl ? (
                                <>
                                  <img
                                    src={imageUrl}
                                    alt={fileName}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                    crossOrigin="anonymous"
                                    onError={(e) => {
                                      console.error(
                                        `❌ Error cargando imagen: ${fileName}`,
                                        `URL: ${imageUrl}`,
                                      );
                                      const parent =
                                        e.currentTarget.parentElement;
                                      if (parent) {
                                        parent.innerHTML = `
                                          <div class="w-full h-full flex items-center justify-center bg-red-50">
                                            <div class="text-center p-2">
                                              <p class="text-xs text-red-600 font-bold">Error al cargar</p>
                                              <p class="text-xs text-gray-500 break-all mt-1" style="font-size: 9px;">${fileName}</p>
                                            </div>
                                          </div>
                                        `;
                                      }
                                    }}
                                  />
                                  {/* Nombre de archivo siempre visible con fondo negro */}
                                  <div className="absolute bottom-0 left-0 right-0 bg-black px-2 py-1.5">
                                    <p
                                      className="text-xs font-medium truncate"
                                      style={{ color: "#FFFFFF" }}
                                      title={fileName}
                                    >
                                      {fileName}
                                    </p>
                                    {assignment.confidence !== undefined && (
                                      <p
                                        className="text-xs"
                                        style={{ color: "#FFFFFF" }}
                                      >
                                        Conf:{" "}
                                        {(assignment.confidence * 100).toFixed(
                                          1,
                                        )}
                                        %
                                      </p>
                                    )}
                                  </div>
                                  {/* Badge de cluster */}
                                  <div
                                    className={`absolute top-2 right-2 ${colors.badge} text-white px-2 py-1 rounded-md text-xs font-bold shadow-lg`}
                                  >
                                    C{clusterIndex + 1}
                                  </div>
                                </>
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-orange-50 border-2 border-orange-200">
                                  <div className="text-center p-2">
                                    <Grid3x3 className="w-8 h-8 text-orange-400 mx-auto mb-1" />
                                    <p
                                      className="text-xs text-orange-700 font-bold break-all"
                                      title={assignment.imageKey}
                                    >
                                      {fileName}
                                    </p>
                                    <p className="text-xs text-red-500 mt-1 font-bold">
                                      ⚠️ URL no mapeada
                                    </p>
                                    <p
                                      className="text-xs text-gray-400 mt-1 break-all"
                                      style={{ fontSize: "9px" }}
                                      title={assignment.imageKey}
                                    >
                                      {assignment.imageKey}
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
                        <p className="text-sm">
                          No hay imágenes asignadas a este cluster
                        </p>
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
                const percentage =
                  imageAssignments.length > 0
                    ? ((count / imageAssignments.length) * 100).toFixed(1)
                    : "0.0";
                const colors = clusterColors[i % clusterColors.length];

                return (
                  <div
                    key={i}
                    className={`${colors.bg} border ${colors.border} rounded-lg p-3 text-center`}
                  >
                    <div
                      className={`${colors.badge} text-white w-6 h-6 rounded-md flex items-center justify-center font-bold text-xs mx-auto mb-1`}
                    >
                      {i + 1}
                    </div>
                    <p className={`text-lg font-bold ${colors.text}`}>
                      {count}
                    </p>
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

"use client";

import { useState, useEffect, useRef } from "react";
import {
  Upload,
  Settings,
  Image as ImageIcon,
  BarChart3,
  Layers,
  Sparkles,
  Play,
  StopCircle,
  Activity,
} from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import ThemeToggle from "@/components/ui/ThemeToggle";
import ImageUpload from "@/components/tabs/ImageUpload";
import SIFTTab from "@/components/tabs/SIFTTab";
import HOGTab from "@/components/tabs/HOGTab";
import EmbeddingsTab from "@/components/tabs/EmbeddingsTab";
import MomentsTab from "@/components/tabs/MomentsTab";
import ResultsTab from "@/components/tabs/ResultsTab";
import CentroidVisualization from "@/components/visualization/CentroidVisualization";
import Timeline from "@/components/visualization/Timeline";
import MetricsDisplay from "@/components/visualization/MetricsDisplay";
import ClusterHistogram from "@/components/visualization/ClusterHistogram";
import ClusterGallery from "@/components/visualization/ClusterGallery";
import {
  TabType,
  HyperParameters,
  UploadedImage,
  ClusteringResult,
  SavedResult,
  ProcessingStatus,
} from "@/lib/types";
import { uploadImagesInBatches } from "@/lib/s3-config";
import { ClusteringWebSocket } from "@/lib/websocket";
import {
  startClustering,
  subscribeToJobEvents,
  ImageLabelData,
} from "@/lib/api";
import { generateId } from "@/lib/utils";

export default function Home() {
  // Estado de pestañas
  const [activeTab, setActiveTab] = useState<TabType>("data");

  // Estado de imágenes
  const [uploadedImages, setUploadedImages] = useState<{
    imagesByClass: { [className: string]: File[] };
    rootFolder: string;
    urls: string[];
    classes: string[];
  } | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [datasetClasses, setDatasetClasses] = useState<string[]>([]);

  // Estado de hiperparámetros - INDEPENDIENTE POR PESTAÑA
  const [hyperParametersByTab, setHyperParametersByTab] = useState<
    Record<TabType, HyperParameters | null>
  >({
    data: null,
    moments: null,
    sift: null,
    hog: null,
    embeddings: null,
    results: null,
  });

  // Estado de procesamiento
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({
    isProcessing: false,
    currentIteration: 0,
    totalIterations: 10,
    progress: 0,
  });

  // Estado de resultados - Separado por pestaña
  const [resultsByTab, setResultsByTab] = useState<
    Record<TabType, ClusteringResult[]>
  >({
    data: [],
    moments: [],
    sift: [],
    hog: [],
    embeddings: [],
    results: [],
  });
  const [currentIteration, setCurrentIteration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [savedResults, setSavedResults] = useState<SavedResult[]>([]);

  // 🆕 Estado para asignaciones de imágenes a clusters en tiempo real
  const [imageAssignmentsByTab, setImageAssignmentsByTab] = useState<
    Record<TabType, ImageLabelData[]>
  >({
    data: [],
    moments: [],
    sift: [],
    hog: [],
    embeddings: [],
    results: [],
  });

  // 🆕 Estado para conteo de imágenes por cluster
  const [clusterCountsByTab, setClusterCountsByTab] = useState<
    Record<TabType, Record<number, number>>
  >({
    data: {},
    moments: {},
    sift: {},
    hog: {},
    embeddings: {},
    results: {},
  });

  // Resultados actuales basados en la pestaña activa
  const currentResults = resultsByTab[activeTab] || [];
  const currentImageAssignments = imageAssignmentsByTab[activeTab] || [];
  const currentClusterCounts = clusterCountsByTab[activeTab] || {};

  // Referencias
  const wsRef = useRef<ClusteringWebSocket | null>(null);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const sseCloseRef = useRef<(() => void) | null>(null);
  const activeTabRef = useRef<TabType>(activeTab);

  // Mantener activeTabRef sincronizado con activeTab
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  // Inicializar WebSocket
  useEffect(() => {
    wsRef.current = new ClusteringWebSocket();
    wsRef.current.connect();

    wsRef.current.onClusteringResult((result: ClusteringResult) => {
      console.log("📊 Nuevo resultado recibido:", result);

      setResultsByTab((prev) => {
        const currentTab = activeTabRef.current;
        const currentTabResults = prev[currentTab] || [];
        const exists = currentTabResults.some(
          (r) => r.iteration === result.iteration,
        );
        if (exists) return prev;

        const newResults = [...currentTabResults, result].sort(
          (a, b) => a.iteration - b.iteration,
        );

        // Actualizar iteración actual a la más reciente
        setCurrentIteration(result.iteration);

        return {
          ...prev,
          [currentTab]: newResults,
        };
      });

      setProcessingStatus((prev) => ({
        ...prev,
        currentIteration: result.iteration,
        progress: (result.iteration / prev.totalIterations) * 100,
      }));
    });

    wsRef.current.onProcessingComplete(() => {
      console.log("✅ Procesamiento completado");
      setProcessingStatus((prev) => ({
        ...prev,
        isProcessing: false,
        progress: 100,
      }));

      // Guardar resultados automáticamente
      if (currentResults.length > 0) {
        handleSaveResults();
      }
    });

    wsRef.current.onProcessingError((error: string) => {
      console.error("❌ Error en procesamiento:", error);
      alert(`Error: ${error}`);
      setProcessingStatus((prev) => ({
        ...prev,
        isProcessing: false,
      }));
    });

    return () => {
      wsRef.current?.disconnect();
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
      // Cerrar conexión SSE si existe
      if (sseCloseRef.current) {
        sseCloseRef.current();
      }
    };
  }, []);

  // Reproducción automática
  useEffect(() => {
    if (isPlaying && currentResults.length > 0) {
      playIntervalRef.current = setInterval(() => {
        setCurrentIteration((prev) => {
          const currentIndex = currentResults.findIndex(
            (r) => r.iteration === prev,
          );
          if (currentIndex < currentResults.length - 1) {
            return currentResults[currentIndex + 1].iteration;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, 1000); // Cambiar cada segundo

      return () => {
        if (playIntervalRef.current) {
          clearInterval(playIntervalRef.current);
        }
      };
    } else {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    }
  }, [isPlaying, currentResults]);

  // Handlers
  const handleImagesUploaded = (urls: string[], classes: string[]) => {
    setImageUrls(urls);
    setDatasetClasses(classes);
    alert(
      `✅ ${urls.length} imágenes subidas exitosamente (${classes.length} clases)`,
    );
  };

  const handleUploadToS3 = async () => {
    if (images.length === 0) return;

    setIsUploading(true);

    try {
      const urls = await uploadImagesInBatches(
        images.map((img) => img.file),
        (batchIndex, totalBatches) => {
          console.log(`Subiendo lote ${batchIndex} de ${totalBatches}`);
        },
        (imageIndex, progress) => {
          setImages((prev) =>
            prev.map((img, idx) =>
              idx === imageIndex
                ? { ...img, uploadProgress: progress.percentage }
                : img,
            ),
          );
        },
      );

      setImages((prev) =>
        prev.map((img, idx) => ({
          ...img,
          uploaded: true,
          uploadProgress: 100,
          s3Key: urls[idx],
        })),
      );

      setImageUrls(urls);
      alert("✅ Imágenes subidas exitosamente");
    } catch (error) {
      console.error("Error al subir imágenes:", error);
      alert("❌ Error al subir imágenes. Verifica tu configuración de S3.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleStartClustering = async () => {
    if (activeTab === "data" || activeTab === "results") {
      alert(
        "Por favor selecciona una pestaña de extracción de características válida (Momentos, SIFT, HOG, o Embeddings)",
      );
      return;
    }

    if (imageUrls.length === 0) {
      alert("Por favor sube imágenes antes de iniciar el clustering");
      return;
    }

    try {
      setProcessingStatus({
        isProcessing: true,
        currentIteration: 0,
        totalIterations: imageUrls.length,
        progress: 0,
      });
      // Limpiar solo los resultados de la pestaña activa
      setResultsByTab((prev) => ({
        ...prev,
        [activeTab]: [],
      }));
      setCurrentIteration(0);

      // 🆕 Limpiar asignaciones de imágenes y conteos de clusters
      setImageAssignmentsByTab((prev) => ({
        ...prev,
        [activeTab]: [],
      }));
      setClusterCountsByTab((prev) => ({
        ...prev,
        [activeTab]: {},
      }));

      const currentHyperParams = hyperParametersByTab[activeTab];

      if (!currentHyperParams) {
        alert(
          "⚠️ Debes configurar los hiperparámetros primero haciendo clic en 'Aplicar Configuración'",
        );
        setProcessingStatus({
          isProcessing: false,
          currentIteration: 0,
          totalIterations: 0,
          progress: 0,
        });
        return;
      }

      const response = await startClustering({
        hyperParameters: currentHyperParams,
        featureExtraction: activeTab,
        imageUrls: imageUrls.map((url) => {
          try {
            const urlObj = new URL(url);
            const pathname = decodeURIComponent(urlObj.pathname);
            let key = pathname.substring(1);
            // Si la key empieza con el nombre del bucket, removerlo
            if (key.startsWith("imagenes-proyecto/")) {
              key = key.replace("imagenes-proyecto/", "");
            }
            console.log("🔍 URL → Key:", url, "→", key);
            return key;
          } catch (error) {
            console.error("❌ Error parsing URL:", url, error);
            return url;
          }
        }),
      });

      console.log("🚀 Clustering iniciado:", response);

      // Array temporal para acumular resultados de épocas
      const epochResults: ClusteringResult[] = [];

      // Conectar a eventos SSE para recibir resultados en tiempo real
      const jobId = response.job_id;

      // Guardar el job ID para clustering incremental
      setActiveJobIds((prev) => ({
        ...prev,
        [activeTab]: jobId,
      }));

      const closeSSE = subscribeToJobEvents(
        jobId,
        // onEpoch: Recibir resultado de cada época
        (epochData) => {
          // Mostrar TODAS las épocas
          console.log(`📊 Datos recibidos:`, epochData);

          // 1. SOLUCIÓN NaN: Calcular iteración segura
          // Si viene undefined (final_metrics), asumimos que es el final (total de imágenes)
          // Forzamos conversión a número para evitar duplicados por tipos (string vs number)
          const safeIteration =
            epochData.iteration !== undefined && epochData.iteration !== null
              ? Number(epochData.iteration)
              : imageUrls.length;

          // Transformar centroides del backend al formato del frontend
          const centroidsData = Array.isArray(epochData.centroids)
            ? epochData.centroids
            : [];

          const centroids = centroidsData.map((centroid, idx) => {
            const c = Array.isArray(centroid) ? centroid : [0, 0];
            return {
              x: c[0] !== undefined ? c[0] : idx * 20,
              y: c[1] !== undefined ? c[1] : idx * 20,
            };
          });

          // 2. CAPTURA DE NUEVAS MÉTRICAS
          const result: ClusteringResult = {
            iteration: safeIteration,
            centroids,
            metrics: {
              dunn: epochData.metrics?.dunn || 0,
              silhouette: epochData.metrics?.silhouette || 0,
            },
            timestamp: Date.now(),
          };

          console.log(
            `📊 Resultado procesado para iteración ${safeIteration}:`,
            result,
          );

          // Evitar duplicados: Si ya existe un resultado para esta iteración, reemplazarlo
          // Esto previene el error "Encountered two children with the same key"
          const existingIndex = epochResults.findIndex(
            (r) => r.iteration === safeIteration,
          );

          if (existingIndex !== -1) {
            console.log(
              `♻️ Actualizando iteración existente: ${safeIteration}`,
            );
            epochResults[existingIndex] = result;
          } else {
            epochResults.push(result);
          }

          // Ordenar por iteración para evitar saltos en la línea de tiempo
          epochResults.sort((a, b) => a.iteration - b.iteration);

          // Actualizar resultados en tiempo real para la pestaña activa
          const currentTab = activeTabRef.current;
          setResultsByTab((prev) => ({
            ...prev,
            [currentTab]: [...epochResults],
          }));
          setCurrentIteration(safeIteration);

          // Actualizar progreso
          setProcessingStatus((prev) => ({
            ...prev,
            currentIteration: safeIteration,
            progress: Math.min(99, (safeIteration / imageUrls.length) * 100),
          }));
        },

        // onStatus: Cambio de estado del job
        (status) => {
          console.log("📊 Estado del job:", status);

          if (status === "done") {
            console.log("✅ Clustering terminado - Actualizando estado");

            // Cerrar conexión SSE
            if (closeSSE) {
              closeSSE();
              sseCloseRef.current = null;
            }

            // Actualizar estado de procesamiento PRIMERO - Resetear completamente
            setProcessingStatus({
              isProcessing: false,
              currentIteration: 0,
              totalIterations: 0,
              progress: 0,
            });

            // Asegurar que los resultados estén actualizados en la pestaña activa
            if (epochResults.length > 0) {
              const currentTab = activeTabRef.current;
              setResultsByTab((prev) => ({
                ...prev,
                [currentTab]: epochResults,
              }));
              // Empezar desde la primera iteración para poder reproducir
              setCurrentIteration(epochResults[0].iteration);

              alert(
                `✅ Clustering completado! ${epochResults.length} pasos procesados con ${currentHyperParams.n_clusters} clusters`,
              );
            } else {
              alert("✅ Clustering completado!");
            }
          } else if (status === "failed") {
            console.log("❌ Clustering falló - Actualizando estado");
            if (closeSSE) {
              closeSSE();
              sseCloseRef.current = null;
            }
            setProcessingStatus({
              isProcessing: false,
              currentIteration: 0,
              totalIterations: 0,
              progress: 0,
            });
            alert(`❌ Error en el clustering`);
          }
        },
        // onProgress: Progreso de extracción de características
        (progress) => {
          if (progress.phase === "feature_extraction") {
            console.log(
              `📊 Extracción: ${progress.done}/${progress.total} (${progress.pct}%)`,
            );
            setProcessingStatus((prev) => ({
              ...prev,
              progress: Math.min(50, progress.pct / 2), // 0-50% para extracción
            }));
          }
        },
        // 🆕 onImageLabel: Recibir asignación de imagen a cluster en tiempo real
        (labelData) => {
          console.log("🏷️ Label recibido:", labelData);

          const currentTab = activeTabRef.current;

          // Agregar nueva asignación
          setImageAssignmentsByTab((prev) => ({
            ...prev,
            [currentTab]: [...prev[currentTab], labelData],
          }));

          // Actualizar conteo de clusters
          setClusterCountsByTab((prev) => {
            const currentCounts = { ...prev[currentTab] };
            currentCounts[labelData.cluster] =
              (currentCounts[labelData.cluster] || 0) + 1;

            return {
              ...prev,
              [currentTab]: currentCounts,
            };
          });
        },
        // onError
        (error) => {
          console.error("❌ Error SSE:", error);
          setProcessingStatus((prev) => ({ ...prev, isProcessing: false }));
        },
      );

      // Guardar referencia para cleanup
      sseCloseRef.current = closeSSE;
    } catch (error: unknown) {
      console.error("Error al iniciar clustering:", error);
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      alert(`Error: ${errorMessage}`);
      setProcessingStatus((prev) => ({ ...prev, isProcessing: false }));
    }
  };

  const handleStopClustering = () => {
    console.log("⏸️ Deteniendo clustering manualmente");

    // Cerrar conexión SSE si existe
    if (sseCloseRef.current) {
      sseCloseRef.current();
      sseCloseRef.current = null;
    }

    // Resetear estado de procesamiento completamente
    setProcessingStatus({
      isProcessing: false,
      currentIteration: 0,
      totalIterations: 0,
      progress: 0,
    });

    alert("⏸️ Clustering detenido");
  };

  const handleSaveResults = () => {
    if (currentResults.length === 0) return;

    const currentHyperParams = hyperParametersByTab[activeTab];
    if (!currentHyperParams) {
      alert("⚠️ No hay hiperparámetros configurados para guardar");
      return;
    }

    const newResult: SavedResult = {
      id: generateId(),
      tabType: activeTab,
      hyperParameters: currentHyperParams,
      results: currentResults,
      timestamp: Date.now(),
      name: `Clustering ${activeTab.toUpperCase()} - ${new Date().toLocaleString("es-ES")}`,
    };

    setSavedResults((prev) => [newResult, ...prev]);
    alert("💾 Resultados guardados exitosamente");
  };

  // Estado para job IDs activos por pestaña (para clustering incremental)
  const [activeJobIds, setActiveJobIds] = useState<
    Record<string, string | null>
  >({
    moments: null,
    sift: null,
    hog: null,
    embeddings: null,
  });

  const handleDeleteResult = (id: string) => {
    if (confirm("¿Estás seguro de eliminar este resultado?")) {
      setSavedResults((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleViewResult = (result: SavedResult) => {
    // Cargar resultados en la pestaña correspondiente
    setResultsByTab((prev) => ({
      ...prev,
      [result.tabType]: result.results,
    }));
    setCurrentIteration(result.results[0]?.iteration || 0);
    setActiveTab(result.tabType);
  };

  const uploadedCount = images.filter((img) => img.uploaded).length;
  const hasData = imageUrls.length > 0;

  // Calcular el total de imágenes cargadas
  const totalImages = uploadedImages
    ? Object.values(uploadedImages.imagesByClass).reduce(
        (total, files) => total + files.length,
        0,
      )
    : 0;

  const canStartClustering =
    hasData &&
    !processingStatus.isProcessing &&
    activeTab !== "data" &&
    activeTab !== "results" &&
    hyperParametersByTab[activeTab] !== null;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Inverse Weighted K-Means Clustering
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Sistema de clustering con extracción de características
              </p>
            </div>
            <div className="flex items-center gap-3">
              {processingStatus.isProcessing && (
                <Badge variant="info" size="lg">
                  <Activity className="h-4 w-4 mr-2 animate-pulse" />
                  Procesando... {processingStatus.progress.toFixed(0)}%
                </Badge>
              )}
              {uploadedCount > 0 && (
                <Badge variant="success" size="lg">
                  {uploadedCount} imagen{uploadedCount !== 1 ? "es" : ""}{" "}
                  cargadas
                </Badge>
              )}
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <Tabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          tabs={[
            {
              id: "data",
              label: "Carga de Datos",
              icon: <Upload className="h-4 w-4" />,
              badge: uploadedCount,
            },
            {
              id: "moments",
              label: "Momentos",
              icon: <ImageIcon className="h-4 w-4" />,
            },
            {
              id: "sift",
              label: "SIFT",
              icon: <Layers className="h-4 w-4" />,
            },
            {
              id: "hog",
              label: "HOG",
              icon: <Sparkles className="h-4 w-4" />,
            },
            {
              id: "embeddings",
              label: "Embeddings",
              icon: <BarChart3 className="h-4 w-4" />,
            },
            {
              id: "results",
              label: "Resultados",
              icon: <Settings className="h-4 w-4" />,
              badge: savedResults.length,
            },
          ]}
        />

        {/* Tab Content */}

        <div className="mt-8 space-y-6">
          {activeTab === "data" && (
            <div className="w-full">
              <ImageUpload
                onUploadComplete={handleImagesUploaded}
                persistedState={uploadedImages}
                onStateChange={setUploadedImages}
              />
            </div>
          )}

          {activeTab === "moments" && (
            <MomentsTab
              hyperParameters={hyperParametersByTab.moments}
              onHyperParametersChange={(params) =>
                setHyperParametersByTab((prev) => ({
                  ...prev,
                  moments: params,
                }))
              }
              disabled={processingStatus.isProcessing}
              totalImages={totalImages}
              hasData={hasData}
              jobId={activeJobIds.moments}
              hasCompletedClustering={
                currentResults.length > 0 && !processingStatus.isProcessing
              }
            />
          )}

          {activeTab === "sift" && (
            <SIFTTab
              hyperParameters={hyperParametersByTab.sift}
              onHyperParametersChange={(params) =>
                setHyperParametersByTab((prev) => ({ ...prev, sift: params }))
              }
              disabled={processingStatus.isProcessing}
              totalImages={totalImages}
              hasData={hasData}
              jobId={activeJobIds.sift}
              hasCompletedClustering={
                currentResults.length > 0 && !processingStatus.isProcessing
              }
            />
          )}

          {activeTab === "hog" && (
            <HOGTab
              hyperParameters={hyperParametersByTab.hog}
              onHyperParametersChange={(params) =>
                setHyperParametersByTab((prev) => ({ ...prev, hog: params }))
              }
              disabled={processingStatus.isProcessing}
              totalImages={totalImages}
              hasData={hasData}
              jobId={activeJobIds.hog}
              hasCompletedClustering={
                currentResults.length > 0 && !processingStatus.isProcessing
              }
            />
          )}

          {activeTab === "embeddings" && (
            <EmbeddingsTab
              hyperParameters={hyperParametersByTab.embeddings}
              onHyperParametersChange={(params) =>
                setHyperParametersByTab((prev) => ({
                  ...prev,
                  embeddings: params,
                }))
              }
              disabled={processingStatus.isProcessing}
              totalImages={totalImages}
              hasData={hasData}
              jobId={activeJobIds.embeddings}
              hasCompletedClustering={
                currentResults.length > 0 && !processingStatus.isProcessing
              }
            />
          )}

          {activeTab === "results" && (
            <ResultsTab
              savedResults={savedResults}
              onDeleteResult={handleDeleteResult}
              onViewResult={handleViewResult}
            />
          )}

          {/* Control Panel */}
          {activeTab !== "data" && activeTab !== "results" && (
            <Card title="Panel de Control">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {activeTab === "moments" && "Momentos"}
                    {activeTab === "sift" &&
                      "SIFT - Scale-Invariant Feature Transform"}
                    {activeTab === "hog" &&
                      "HOG - Histogram of Oriented Gradients"}
                    {activeTab === "embeddings" && "Embeddings - Deep Learning"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {!hasData &&
                      "⚠️ Sube imágenes en la pestaña 'Carga de Datos' para comenzar"}
                    {hasData &&
                      !processingStatus.isProcessing &&
                      currentResults.length === 0 &&
                      "✅ Listo para iniciar clustering"}
                    {hasData &&
                      !processingStatus.isProcessing &&
                      currentResults.length > 0 &&
                      "✅ Clustering completado - Puedes ver resultados o iniciar uno nuevo"}
                    {processingStatus.isProcessing &&
                      `🔄 Procesamiento en curso... ${processingStatus.progress.toFixed(0)}%`}
                  </p>
                </div>
                <div className="flex gap-3">
                  {!processingStatus.isProcessing ? (
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleStartClustering}
                      disabled={!canStartClustering}
                    >
                      <Play className="h-5 w-5 mr-2" />
                      Iniciar Clustering
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      size="lg"
                      onClick={handleStopClustering}
                    >
                      <StopCircle className="h-5 w-5 mr-2" />
                      Detener
                    </Button>
                  )}
                  {currentResults.length > 0 && (
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={handleSaveResults}
                    >
                      💾 Guardar Resultados
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Visualizaciones - Solo cuando hay resultados */}
          {currentResults.length > 0 &&
            activeTab !== "data" &&
            activeTab !== "results" && (
              <>
                {/* Gráfico de Centroides - Grande arriba */}
                <div className="w-full">
                  <CentroidVisualization
                    results={currentResults}
                    currentIteration={currentIteration}
                  />
                </div>

                {/* Timeline - Justo debajo del gráfico */}
                <Timeline
                  results={currentResults}
                  currentIteration={currentIteration}
                  onIterationChange={setCurrentIteration}
                  isPlaying={isPlaying}
                  onPlayPause={() => setIsPlaying(!isPlaying)}
                />

                {/* Métricas - Abajo */}
                <div className="w-full">
                  <MetricsDisplay
                    results={currentResults}
                    currentIteration={currentIteration}
                  />
                </div>

                {/* 🆕 Histograma de Clusters en Tiempo Real */}
                <div className="w-full">
                  <ClusterHistogram
                    clusterCounts={currentClusterCounts}
                    totalImages={totalImages}
                    nClusters={hyperParametersByTab[activeTab]?.n_clusters || 3}
                    isProcessing={processingStatus.isProcessing}
                  />
                </div>

                {/* 🆕 Galería de Imágenes por Cluster */}
                <div className="w-full">
                  <ClusterGallery
                    imageAssignments={currentImageAssignments.map((ia) => ({
                      imageKey: ia.image_key,
                      cluster: ia.cluster,
                      confidence: ia.confidence,
                    }))}
                    nClusters={hyperParametersByTab[activeTab]?.n_clusters || 3}
                    imageUrls={imageUrls}
                    isProcessing={processingStatus.isProcessing}
                  />
                </div>
              </>
            )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-600">
            Inverse Weighted K-Means Clustering System © 2026
          </p>
        </div>
      </footer>
    </div>
  );
}

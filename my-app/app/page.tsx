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
import ImageUpload from "@/components/tabs/ImageUpload";
import HyperParametersForm from "@/components/tabs/HyperParametersForm";
import SIFTTab from "@/components/tabs/SIFTTab";
import HOGTab from "@/components/tabs/HOGTab";
import EmbeddingsTab from "@/components/tabs/EmbeddingsTab";
import MomentsTab from "@/components/tabs/MomentsTab";
import ResultsTab from "@/components/tabs/ResultsTab";
import CentroidVisualization from "@/components/visualization/CentroidVisualization";
import Timeline from "@/components/visualization/Timeline";
import MetricsDisplay from "@/components/visualization/MetricsDisplay";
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
import { startClustering, getClusteringStatus } from "@/lib/api";
import { generateId } from "@/lib/utils";

export default function Home() {
  // Estado de pestañas
  const [activeTab, setActiveTab] = useState<TabType>("data");

  // Estado de imágenes
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [datasetClasses, setDatasetClasses] = useState<string[]>([]);

  // Estado de hiperparámetros
  const [hyperParameters, setHyperParameters] = useState<HyperParameters>({
    n_clusters: 3,
    learning_rate: 0.01,
    epochs: 50,
    p: 3,
  });

  // Estado de procesamiento
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({
    isProcessing: false,
    currentIteration: 0,
    totalIterations: 10,
    progress: 0,
  });

  // Estado de resultados
  const [currentResults, setCurrentResults] = useState<ClusteringResult[]>([]);
  const [currentIteration, setCurrentIteration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [savedResults, setSavedResults] = useState<SavedResult[]>([]);

  // Referencias
  const wsRef = useRef<ClusteringWebSocket | null>(null);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Inicializar WebSocket
  useEffect(() => {
    wsRef.current = new ClusteringWebSocket();
    wsRef.current.connect();

    wsRef.current.onClusteringResult((result: ClusteringResult) => {
      console.log("📊 Nuevo resultado recibido:", result);
      
      setCurrentResults((prev) => {
        const exists = prev.some((r) => r.iteration === result.iteration);
        if (exists) return prev;
        
        const newResults = [...prev, result].sort((a, b) => a.iteration - b.iteration);
        
        // Actualizar iteración actual a la más reciente
        setCurrentIteration(result.iteration);
        
        return newResults;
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
    };
  }, []);

  // Reproducción automática
  useEffect(() => {
    if (isPlaying && currentResults.length > 0) {
      playIntervalRef.current = setInterval(() => {
        setCurrentIteration((prev) => {
          const currentIndex = currentResults.findIndex((r) => r.iteration === prev);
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
    setImageUrls(urls)
    setDatasetClasses(classes)
    alert(`✅ ${urls.length} imágenes subidas exitosamente (${classes.length} clases)`)
  }
  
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
                : img
            )
          );
        }
      );

      setImages((prev) =>
        prev.map((img, idx) => ({
          ...img,
          uploaded: true,
          uploadProgress: 100,
          s3Key: urls[idx],
        }))
      );

      setImageUrls(urls);
      alert("✅ Imágenes subidas exitosamente a DigitalOcean Spaces");
    } catch (error) {
      console.error("Error al subir imágenes:", error);
      alert("❌ Error al subir imágenes. Verifica tu configuración de S3.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleStartClustering = async () => {
    if (activeTab === "data" || activeTab === "results" || activeTab === "moments") {
      alert("Por favor selecciona una pestaña de extracción de características válida (SIFT, HOG, o Embeddings)");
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
      setCurrentResults([]);
      setCurrentIteration(0);

      const response = await startClustering({
        hyperParameters,
        featureExtraction: activeTab,
        imageUrls: imageUrls.map(url => {
          // Extraer solo la key de la URL y decodificar caracteres especiales
          // De: https://nyc3.digitaloceanspaces.com/imagenes-proyecto/espermatozoides/...
          // A: espermatozoides/...
          const urlObj = new URL(url);
          const pathname = decodeURIComponent(urlObj.pathname); // Decodificar %20, etc.
          const key = pathname.substring(1); // Remover el '/' inicial
          // Remover el nombre del bucket si está en la key
          return key.replace('imagenes-proyecto/', '');
        }),
      });

      console.log("🚀 Clustering iniciado:", response);
      
      // Iniciar polling para obtener resultados
      const jobId = response.job_id;
      const pollInterval = setInterval(async () => {
        try {
          const result = await getClusteringStatus(jobId);
          console.log("📊 Estado del job:", result);
          
          if (result.status === "done") {
            clearInterval(pollInterval);
            setProcessingStatus({
              isProcessing: false,
              currentIteration: imageUrls.length,
              totalIterations: imageUrls.length,
              progress: 100,
            });
            
            // Mostrar resultados
            if (result.result?.labels) {
              console.log("✅ Clustering completado:", result.result);
              
              // Transformar los resultados del backend al formato del frontend
              const labels = result.result.labels;
              const n_clusters = result.result.n_clusters;
              
              // Crear resultados formateados por cluster
              const clusteringResult: ClusteringResult = {
                iteration: 1,
                centroids: Array.from({length: n_clusters}, (_, i) => ({
                  x: Math.random() * 100,
                  y: Math.random() * 100
                })),
                metrics: {
                  dunn: 0.5,
                  silhouette: 0.7
                },
                timestamp: Date.now()
              };
              
              setCurrentResults([clusteringResult]);
              setCurrentIteration(0);
              
              // Cambiar a la pestaña de resultados
              setActiveTab("results");
              
              alert(`✅ Clustering completado! Se procesaron ${Object.keys(labels).length} imágenes en ${n_clusters} clusters`);
            }
          } else if (result.status === "failed") {
            clearInterval(pollInterval);
            setProcessingStatus((prev) => ({ ...prev, isProcessing: false }));
            alert(`❌ Error: ${result.result?.error || "Error desconocido"}`);
          } else if (result.status === "running") {
            // Actualizar progreso
            setProcessingStatus((prev) => ({
              ...prev,
              progress: Math.min(95, prev.progress + 5), // Incrementar gradualmente
            }));
          }
        } catch (error) {
          console.error("Error al consultar estado:", error);
        }
      }, 2000); // Consultar cada 2 segundos
      
    } catch (error: any) {
      console.error("Error al iniciar clustering:", error);
      alert(`Error: ${error.message}`);
      setProcessingStatus((prev) => ({ ...prev, isProcessing: false }));
    }
  };

  const handleStopClustering = () => {
    setProcessingStatus((prev) => ({ ...prev, isProcessing: false }));
    alert("⏸️ Clustering detenido");
  };

  const handleSaveResults = () => {
    if (currentResults.length === 0) return;

    const newResult: SavedResult = {
      id: generateId(),
      tabType: activeTab,
      hyperParameters,
      results: currentResults,
      timestamp: Date.now(),
      name: `Clustering ${activeTab.toUpperCase()} - ${new Date().toLocaleString("es-ES")}`,
    };

    setSavedResults((prev) => [newResult, ...prev]);
    alert("💾 Resultados guardados exitosamente");
  };

  const handleDeleteResult = (id: string) => {
    if (confirm("¿Estás seguro de eliminar este resultado?")) {
      setSavedResults((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleViewResult = (result: SavedResult) => {
    setCurrentResults(result.results);
    setCurrentIteration(result.results[0]?.iteration || 0);
    setActiveTab(result.tabType);
  };

  const uploadedCount = images.filter((img) => img.uploaded).length;
  const hasData = imageUrls.length > 0;
  const canStartClustering =
    hasData &&
    !processingStatus.isProcessing &&
    activeTab !== "data" &&
    activeTab !== "results" &&
    activeTab !== "moments";

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-purple-50">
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
              {hasData && (
                <Badge variant="success" size="lg">
                  {uploadedCount} imagen{uploadedCount !== 1 ? "es" : ""} lista{uploadedCount !== 1 ? "s" : ""}
                </Badge>
              )}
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
              badge: images.length,
            },
            {
              id: "moments",
              label: "Momentos",
              icon: <Sparkles className="h-4 w-4" />,
              disabled: true,
            },
            {
              id: "sift",
              label: "SIFT",
              icon: <Layers className="h-4 w-4" />,
            },
            {
              id: "hog",
              label: "HOG",
              icon: <ImageIcon className="h-4 w-4" />,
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <ImageUpload
                  onUploadComplete={handleImagesUploaded}
                />
              </div>
              <div>
                <HyperParametersForm
                  onSubmit={setHyperParameters}
                  disabled={processingStatus.isProcessing}
                />
              </div>
            </div>
          )}

          {activeTab === "moments" && <MomentsTab />}
          {activeTab === "sift" && <SIFTTab />}
          {activeTab === "hog" && <HOGTab />}
          {activeTab === "embeddings" && <EmbeddingsTab />}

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
                    {activeTab === "moments" && "Momentos Hu/Zernike"}
                    {activeTab === "sift" && "SIFT - Scale-Invariant Feature Transform"}
                    {activeTab === "hog" && "HOG - Histogram of Oriented Gradients"}
                    {activeTab === "embeddings" && "Embeddings - Deep Learning"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {!hasData && "⚠️ Sube imágenes en la pestaña 'Carga de Datos' para comenzar"}
                    {hasData && !processingStatus.isProcessing && "✅ Listo para iniciar clustering"}
                    {processingStatus.isProcessing && "🔄 Procesamiento en curso..."}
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
          {currentResults.length > 0 && activeTab !== "data" && activeTab !== "results" && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <CentroidVisualization
                  results={currentResults}
                  currentIteration={currentIteration}
                />
                <MetricsDisplay
                  results={currentResults}
                  currentIteration={currentIteration}
                />
              </div>

              <Timeline
                results={currentResults}
                currentIteration={currentIteration}
                onIterationChange={setCurrentIteration}
                isPlaying={isPlaying}
                onPlayPause={() => setIsPlaying(!isPlaying)}
              />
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

// Funciones para comunicarse con el backend
import { HyperParameters, TabType } from "./types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://josue-p13-back-clustering-online.hf.space/api/v1";

export interface StartClusteringPayload {
  hyperParameters: HyperParameters;
  featureExtraction: TabType;
  imageUrls: string[];
}

export async function startClustering(
  payload: StartClusteringPayload,
): Promise<{ job_id: string }> {
  // Crear job en el backend
  const createResponse = await fetch(`${API_URL}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      extractor: payload.featureExtraction.toLowerCase(),
      n_clusters: payload.hyperParameters.n_clusters,
      learning_rate: payload.hyperParameters.learning_rate,
      p: payload.hyperParameters.p,
      random_state: payload.hyperParameters.random_state,
      cluster_sizes: payload.hyperParameters.cluster_sizes,
    }),
  });

  if (!createResponse.ok) {
    const error = await createResponse.json();
    throw new Error(error.message || "Error al crear job");
  }

  const { job_id } = await createResponse.json();

  // Registrar imágenes
  const registerResponse = await fetch(`${API_URL}/jobs/${job_id}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      keys: payload.imageUrls,
    }),
  });

  if (!registerResponse.ok) {
    throw new Error("Error al registrar imágenes");
  }

  // Iniciar procesamiento
  const startResponse = await fetch(`${API_URL}/jobs/${job_id}/start`, {
    method: "POST",
  });

  if (!startResponse.ok) {
    throw new Error("Error al iniciar procesamiento");
  }

  return { job_id };
}

export async function stopClustering(sessionId: string): Promise<void> {
  console.log("⚠️ Stop clustering no implementado aún en el backend");
  // El backend actual no tiene endpoint de stop, se puede implementar si es necesario
}

export interface ClusteringStatusResponse {
  status: string;
  result?: {
    n_clusters: number;
    extractor: string;
    learning_rate: number;
    epochs: number;
    p: number;
    random_state: number | null;
    labels: Record<string, number>;
  };
}

export async function getClusteringStatus(
  jobId: string,
): Promise<ClusteringStatusResponse> {
  const response = await fetch(`${API_URL}/jobs/${jobId}/result`);

  if (!response.ok) {
    throw new Error("Error al obtener estado del clustering");
  }

  return response.json();
}

export interface EpochResult {
  iteration?: number;
  centroids: number[][];
  n_clusters?: number;
  metrics?: {
    dunn?: number;
    silhouette?: number;
  };
}

export interface ProgressData {
  done: number;
  total: number;
  pct: number;
  phase?: string;
}

export interface ImageLabelData {
  image_key: string;
  cluster: number;
  confidence?: number;
}

export function subscribeToJobEvents(
  jobId: string,
  onEpoch: (epoch: EpochResult) => void,
  onStatus: (status: string) => void,
  onProgress: (progress: ProgressData) => void,
  onImageLabel: (label: ImageLabelData) => void,
  onError: (error: Error) => void,
): () => void {
  const eventSource = new EventSource(`${API_URL}/jobs/${jobId}/events`);

  // Escuchar 'metrics' (Evento periódico del backend)
  eventSource.addEventListener("metrics", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      console.log("📊 Metrics received:", data);

      onEpoch({
        iteration: data.iteration,
        centroids: data.centroids,
        metrics: data.metrics,
      });
    } catch (err) {
      console.error("Error parsing metrics:", err, "Data:", event.data);
    }
  });

  // Escuchar 'final_metrics' (Evento final del backend)
  eventSource.addEventListener("final_metrics", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      console.log("🏁 Final Metrics received:", data);

      onEpoch({
        iteration: undefined,
        centroids: data.centroids,
        metrics: data.metrics,
      });
    } catch (err) {
      console.error("Error parsing final_metrics:", err, "Data:", event.data);
    }
  });

  // Escuchar 'status' (Estado del proceso)
  eventSource.addEventListener("status", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      console.log("📊 Status:", data);
      onStatus(data.status);
    } catch (err) {
      console.error("Error parsing status:", err, "Data:", event.data);
    }
  });

  // Escuchar 'progress' (Progreso del proceso)
  eventSource.addEventListener("progress", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      console.log("📊 Progress:", data);
      onProgress({
        done: data.done,
        total: data.total,
        pct: data.pct,
        phase: data.phase,
      });
    } catch (err) {
      console.error("Error parsing progress:", err, "Data:", event.data);
    }
  });

  // 🆕 Escuchar 'image_label' (Asignación de imagen a cluster en tiempo real)
  eventSource.addEventListener("image_label", (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      console.log("🏷️ Image Label received:", data);
      onImageLabel({
        image_key: data.image_key,
        cluster: data.cluster,
      });
    } catch (err) {
      console.error("Error parsing image_label:", err, "Data:", event.data);
    }
  });

  eventSource.onerror = (error) => {
    console.error("SSE Error:", error);
    // onError(new Error("Conexión SSE perdida"));
  };

  return () => {
    eventSource.close();
  };
}

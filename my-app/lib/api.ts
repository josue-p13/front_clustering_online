// Funciones para comunicarse con el backend
import { HyperParameters, TabType } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export interface StartClusteringPayload {
  hyperParameters: HyperParameters;
  featureExtraction: TabType;
  imageUrls: string[];
}

export async function startClustering(payload: StartClusteringPayload): Promise<{ job_id: string }> {
  // Crear job en el backend
  const createResponse = await fetch(`${API_URL}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      extractor: payload.featureExtraction.toLowerCase(),
      n_clusters: payload.hyperParameters.n_clusters,
      auto_delete: true,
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
  console.log('⚠️ Stop clustering no implementado aún en el backend');
  // El backend actual no tiene endpoint de stop, se puede implementar si es necesario
}

export async function getClusteringStatus(sessionId: string): Promise<any> {
  const response = await fetch(`${API_URL}/jobs/${sessionId}/result`);
  
  if (!response.ok) {
    throw new Error("Error al obtener estado del clustering");
  }

  return response.json();
}

// Funciones para comunicarse con el backend
import { HyperParameters, TabType } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export interface StartClusteringPayload {
  hyperParameters: HyperParameters;
  featureExtraction: TabType;
  imageUrls: string[];
}

// TEMPORALMENTE DESHABILITADO - Solo pruebas de S3
export async function startClustering(payload: StartClusteringPayload): Promise<{ sessionId: string }> {
  console.log('⚠️ Clustering deshabilitado - Solo modo S3')
  console.log('Payload que se enviaría:', payload)
  
  // Retornar mock data para no romper la UI
  return { sessionId: 'mock-session-' + Date.now() }
  
  /* DESCOMENTAR CUANDO TENGAS EL BACKEND LISTO
  const response = await fetch(`${API_URL}/clustering/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Error al iniciar clustering");
  }

  return response.json();
  */
}

export async function stopClustering(sessionId: string): Promise<void> {
  console.log('⚠️ Stop clustering deshabilitado - Solo modo S3')
  
  /* DESCOMENTAR CUANDO TENGAS EL BACKEND LISTO
  const response = await fetch(`${API_URL}/clustering/stop/${sessionId}`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Error al detener clustering");
  }
  */
}

export async function getClusteringStatus(sessionId: string): Promise<any> {
  console.log('⚠️ Status clustering deshabilitado - Solo modo S3')
  return { status: 'disabled' }
  
  /* DESCOMENTAR CUANDO TENGAS EL BACKEND LISTO
  const response = await fetch(`${API_URL}/clustering/status/${sessionId}`);
  
  if (!response.ok) {
    throw new Error("Error al obtener estado del clustering");
  }

  return response.json();
  */
}

// Tipos para la aplicación de clustering

export type TabType =
  | "data"
  | "moments"
  | "sift"
  | "hog"
  | "embeddings"
  | "incremental"
  | "results";

export interface HyperParameters {
  n_clusters: number;
  learning_rate: number;
  p: number;
  random_state?: number;
  cluster_sizes: number[]; // OBLIGATORIO: cantidad de imágenes por cluster
}

export interface Centroid {
  x: number;
  y: number;
}

export interface ClusteringResult {
  iteration: number;
  centroids: Centroid[];
  metrics: {
    dunn: number;
    silhouette: number;
  };
  timestamp: number;
}

export interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  uploaded: boolean;
  uploadProgress: number;
  s3Key?: string;
}

export interface ProcessingStatus {
  isProcessing: boolean;
  currentIteration: number;
  totalIterations: number;
  progress: number;
}

export interface SavedResult {
  id: string;
  tabType: TabType;
  hyperParameters: HyperParameters;
  results: ClusteringResult[];
  timestamp: number;
  name: string;
}

// Tipo para hiperparámetros por pestaña
export type HyperParametersByTab = Record<TabType, HyperParameters | null>;

// Tipos para la aplicación de clustering

export type TabType = 'data' | 'moments' | 'sift' | 'hog' | 'embeddings' | 'results';

export interface HyperParameters {
  n_clusters: number;
  learning_rate: number;
  epochs: number;
  p: number;
  random_state?: number;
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

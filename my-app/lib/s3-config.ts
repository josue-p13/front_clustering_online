// lib/s3-config.ts
// Configuración para DigitalOcean Spaces (S3)
// Las subidas se hacen a través de la API route /api/upload

export const S3_CONFIG = {
  endpoint: "https://nyc3.digitaloceanspaces.com",
  region: "NYC3",
  bucket: "imagenes-proyecto",
};

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

/**
 * Sube un archivo a S3 a través de la API route de Next.js
 */
export async function uploadToS3(
  file: File,
  folderPath?: string,
  onProgress?: (progress: UploadProgress) => void,
): Promise<string> {
  try {
    console.log("🚀 Subiendo archivo vía API route...", {
      fileName: file.name,
      fileSize: file.size,
      folderPath,
    });

    const formData = new FormData();
    formData.append("file", file);
    if (folderPath) {
      formData.append("folderPath", folderPath);
    }

    // Simular progreso (la API route no soporta streaming de progreso fácilmente)
    if (onProgress) {
      onProgress({ loaded: 0, total: file.size, percentage: 0 });
    }

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Error al subir archivo");
    }

    const data = await response.json();

    if (onProgress) {
      onProgress({ loaded: file.size, total: file.size, percentage: 100 });
    }

    console.log("✅ Archivo subido:", data.url);
    return data.url;
  } catch (error) {
    console.error("❌ Error al subir archivo:", error);
    throw new Error(
      `Error al subir ${file.name}: ${error instanceof Error ? error.message : "Error desconocido"}`,
    );
  }
}

/**
 * Sube múltiples archivos en lotes
 */
export async function uploadImagesInBatches(
  files: File[],
  onBatchProgress?: (batchIndex: number, totalBatches: number) => void,
  onImageProgress?: (imageIndex: number, progress: UploadProgress) => void,
): Promise<string[]> {
  const urls: string[] = [];
  const BATCH_SIZE = 5; // Procesar 5 a la vez para no saturar

  for (let i = 0; i < files.length; i++) {
    const file = files[i];

    try {
      const url = await uploadToS3(file, undefined, (progress) => {
        if (onImageProgress) {
          onImageProgress(i, progress);
        }
      });

      urls.push(url);

      if (onBatchProgress) {
        onBatchProgress(i + 1, files.length);
      }
    } catch (error) {
      console.error(`Error subiendo archivo ${i + 1}:`, error);
      // Continuar con los demás archivos
      urls.push(""); // URL vacía para mantener índices
    }
  }

  return urls;
}

/**
 * Elimina múltiples archivos de S3
 */
export async function deleteFromS3(urls: string[]): Promise<{
  success: boolean;
  deleted: number;
  failed: number;
}> {
  try {
    console.log("🗑️ Eliminando archivos de S3...", { count: urls.length });

    const response = await fetch("/api/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ urls }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Error al eliminar archivos");
    }

    const data = await response.json();
    console.log("✅ Archivos eliminados:", data);

    return {
      success: true,
      deleted: data.deleted,
      failed: data.failed,
    };
  } catch (error) {
    console.error("❌ Error al eliminar archivos:", error);
    throw error;
  }
}

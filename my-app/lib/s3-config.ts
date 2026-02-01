// Configuración para DigitalOcean Spaces (S3)
import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

// Configuración de DigitalOcean Spaces
// Actualiza estas variables con tus credenciales
export const S3_CONFIG = {
  endpoint: 'https://nyc3.digitaloceanspaces.com',
  region: "NYC3",
  bucket: "imagenes-proyecto",
  accessKeyId: "DO8012KLZA9PEWTVRQA3",
  secretAccessKey: "8+xFL9e4KlZeI3gsVjarz8jnT62FxSyMfE8EbkgSY5w",
};

// Cliente S3 con configuración para navegador
export const s3Client = new S3Client({
  endpoint: S3_CONFIG.endpoint,
  region: S3_CONFIG.region,
  credentials: {
    accessKeyId: S3_CONFIG.accessKeyId,
    secretAccessKey: S3_CONFIG.secretAccessKey,
  }
});

// Tamaño de lote recomendado para imágenes
// DigitalOcean Spaces tiene un límite de 5GB por archivo
// Recomendamos procesar en lotes de 10-20 imágenes a la vez
export const BATCH_SIZE = 15;

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export async function uploadImageToSpaces(
  file: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<string> {
  const key = `images/${Date.now()}-${file.name}`;

  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: S3_CONFIG.bucket,
      Key: key,
      Body: file,
      ACL: "public-read",
      ContentType: file.type,
    },
  });

  upload.on("httpUploadProgress", (progress) => {
    if (onProgress && progress.loaded && progress.total) {
      onProgress({
        loaded: progress.loaded,
        total: progress.total,
        percentage: Math.round((progress.loaded / progress.total) * 100),
      });
    }
  });

  await upload.done();
  
  // Retornar la URL pública de la imagen
  return `${S3_CONFIG.endpoint}/${S3_CONFIG.bucket}/${key}`;
}

// Función para subir directamente a S3 desde el cliente
export async function uploadToS3(
  file: File,
  folderPath?: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<string> {
  try {
    console.log('🚀 Iniciando subida directa a S3...', {
      fileName: file.name,
      fileSize: file.size,
      bucket: S3_CONFIG.bucket,
      endpoint: S3_CONFIG.endpoint,
      folderPath
    })

    // Construir la ruta: si hay folderPath, usarlo directamente
    // Estructura: Normal_Sperm/imagen.bmp
    const key = folderPath 
      ? `${folderPath}/${file.name}`
      : `images/${Date.now()}-${file.name}`

    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: S3_CONFIG.bucket,
        Key: key,
        Body: file,
        ContentType: file.type,
      },
    })

    upload.on("httpUploadProgress", (progress) => {
      if (onProgress && progress.loaded && progress.total) {
        const percentage = Math.round((progress.loaded / progress.total) * 100)
        console.log(`📊 Progreso: ${percentage}%`)
        onProgress({
          loaded: progress.loaded,
          total: progress.total,
          percentage,
        })
      }
    })

    const result = await upload.done()
    console.log('✅ Subida completada:', result)
    
    const url = `${S3_CONFIG.endpoint}/${S3_CONFIG.bucket}/${key}`
    console.log('📍 URL generada:', url)
    return url
  } catch (error) {
    console.error('❌ Error al subir archivo:', error)
    throw new Error(`Error al subir ${file.name}: ${error instanceof Error ? error.message : 'Error desconocido'}`)
  }
}

export async function uploadImagesInBatches(
  files: File[],
  onBatchProgress?: (batchIndex: number, totalBatches: number) => void,
  onImageProgress?: (imageIndex: number, progress: UploadProgress) => void
): Promise<string[]> {
  const urls: string[] = [];
  const batches: File[][] = [];
  
  // Dividir en lotes
  for (let i = 0; i < files.length; i += BATCH_SIZE) {
    batches.push(files.slice(i, i + BATCH_SIZE));
  }

  // Procesar cada lote
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    
    if (onBatchProgress) {
      onBatchProgress(batchIndex + 1, batches.length);
    }

    // Subir todas las imágenes del lote en paralelo
    const batchPromises = batch.map((file, indexInBatch) => {
      const globalIndex = batchIndex * BATCH_SIZE + indexInBatch;
      return uploadImageToSpaces(file, (progress) => {
        if (onImageProgress) {
          onImageProgress(globalIndex, progress);
        }
      });
    });

    const batchUrls = await Promise.all(batchPromises);
    urls.push(...batchUrls);
  }

  return urls;
}

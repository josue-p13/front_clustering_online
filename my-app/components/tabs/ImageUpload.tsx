"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  Upload,
  X,
  FolderOpen,
  AlertCircle,
  CheckCircle,
  Trash2,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { uploadToS3, deleteFromS3 } from "@/lib/s3-config";

interface ImageUploadProps {
  onUploadComplete: (urls: string[], classes: string[]) => void;
  persistedState?: {
    imagesByClass: ImagesByClass;
    rootFolder: string;
    urls: string[];
    classes: string[];
  } | null;
  onStateChange?: (
    state: {
      imagesByClass: ImagesByClass;
      rootFolder: string;
      urls: string[];
      classes: string[];
    } | null,
  ) => void;
}

interface ImagesByClass {
  [className: string]: File[];
}

export default function ImageUpload({
  onUploadComplete,
  persistedState,
  onStateChange,
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagesByClass, setImagesByClass] = useState<ImagesByClass>(
    persistedState?.imagesByClass || {},
  );
  const [rootFolder, setRootFolder] = useState<string>(
    persistedState?.rootFolder || "",
  );
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string>("");
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(
    persistedState?.urls || [],
  );
  const [isUploaded, setIsUploaded] = useState(
    persistedState?.urls && persistedState.urls.length > 0,
  );
  const [deleting, setDeleting] = useState(false);

  // Sincronizar cambios con el padre
  useEffect(() => {
    if (onStateChange) {
      if (Object.keys(imagesByClass).length > 0) {
        onStateChange({
          imagesByClass,
          rootFolder,
          urls: uploadedUrls,
          classes: Object.keys(imagesByClass),
        });
      }
    }
  }, [imagesByClass, rootFolder, uploadedUrls, onStateChange]);

  const handleFolderSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);

      if (files.length === 0) {
        setError("Por favor selecciona una carpeta con imágenes");
        return;
      }

      // Organizar imágenes por carpeta (clase)
      const organized: ImagesByClass = {};
      let detectedRootFolder = "";

      files.forEach((file) => {
        if (!file.type.startsWith("image/")) return;

        // Obtener estructura: rootFolder/className/imagen.bmp
        const pathParts = (file as any).webkitRelativePath?.split("/");
        if (!pathParts || pathParts.length < 3) return;

        // Primera vez, capturar la carpeta raíz
        if (!detectedRootFolder) {
          detectedRootFolder = pathParts[0];
        }

        const className = pathParts[pathParts.length - 2]; // Carpeta inmediata del archivo

        if (!organized[className]) {
          organized[className] = [];
        }
        organized[className].push(file);
      });

      const classNames = Object.keys(organized);

      if (classNames.length < 2) {
        setError(
          "La carpeta debe contener al menos 2 subcarpetas (clases) con imágenes",
        );
        return;
      }

      if (!detectedRootFolder) {
        setError("No se pudo detectar la carpeta raíz");
        return;
      }

      setRootFolder(detectedRootFolder);
      setImagesByClass(organized);
      setError("");
      setIsUploaded(false);
      setUploadedUrls([]);
    },
    [],
  );

  const removeClass = useCallback((className: string) => {
    setImagesByClass((prev) => {
      const newImages = { ...prev };
      delete newImages[className];
      return newImages;
    });
  }, []);

  const handleUpload = async () => {
    const classNames = Object.keys(imagesByClass);

    if (classNames.length < 2) {
      setError("Necesitas al menos 2 clases (carpetas) con imágenes");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const BATCH_SIZE = 10; // Subir en lotes de 10 imágenes
      const urls: string[] = [];
      const allImages: Array<{ file: File; className: string }> = [];

      // Aplanar todas las imágenes manteniendo info de clase
      classNames.forEach((className) => {
        imagesByClass[className].forEach((file) => {
          allImages.push({ file, className });
        });
      });

      // Subir en lotes
      for (let i = 0; i < allImages.length; i += BATCH_SIZE) {
        const batch = allImages.slice(i, i + BATCH_SIZE);
        const batchPromises = batch.map((item) => {
          // Estructura completa: rootFolder/className/imagen.bmp
          // Ejemplo: espermatozoides/Normal_Sperm/imagen.bmp
          const folderPath = `${rootFolder}/${item.className}`;
          return uploadToS3(item.file, folderPath);
        });
        const batchUrls = await Promise.all(batchPromises);

        urls.push(...batchUrls);
        setUploadProgress(Math.round((urls.length / allImages.length) * 100));
      }

      setUploadedUrls(urls);
      setIsUploaded(true);
      onUploadComplete(urls, classNames);
      setUploadProgress(100);
    } catch (err) {
      setError("Error al subir las imágenes. Por favor intenta de nuevo.");
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteFromStorage = async () => {
    if (uploadedUrls.length === 0) {
      alert("No hay imágenes para eliminar");
      return;
    }

    const confirmed = window.confirm(
      `¿Estás seguro de que quieres eliminar ${uploadedUrls.length} imágenes de DigitalOcean Spaces?\n\nEsta acción no se puede deshacer.`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");

    try {
      const result = await deleteFromS3(uploadedUrls);

      if (result.success) {
        alert(
          `✅ ${result.deleted} archivos eliminados exitosamente${result.failed > 0 ? `\n⚠️ ${result.failed} archivos no pudieron ser eliminados` : ""}`,
        );

        // Limpiar estado después de eliminar
        handleSelectNewFolder();
      }
    } catch (err: any) {
      setError(`Error al eliminar archivos: ${err.message}`);
      console.error("Delete error:", err);
    } finally {
      setDeleting(false);
    }
  };

  const handleSelectNewFolder = () => {
    setImagesByClass({});
    setRootFolder("");
    setUploadedUrls([]);
    setIsUploaded(false);
    setUploadProgress(0);
    setError("");
    if (onStateChange) {
      onStateChange(null);
    }
  };

  const totalImages = Object.values(imagesByClass).reduce(
    (sum, images) => sum + images.length,
    0,
  );
  const classNames = Object.keys(imagesByClass);

  return (
    <div className="space-y-6">
      <Card
        title="Cargar Dataset"
        subtitle={
          isUploaded
            ? `Dataset cargado exitosamente: ${classNames.length} clases con ${totalImages} imágenes`
            : "Selecciona una carpeta que contenga al menos 2 subcarpetas (clases)"
        }
      >
        <div className="space-y-4">
          {/* Mostrar botón de selección solo si no hay imágenes cargadas */}
          {classNames.length === 0 && (
            <div className="flex items-center justify-between">
              <input
                ref={fileInputRef}
                type="file"
                // @ts-ignore - webkitdirectory no es estándar pero funciona en navegadores modernos
                webkitdirectory="true"
                // @ts-ignore
                directory="true"
                multiple
                onChange={handleFolderSelect}
                className="hidden"
                disabled={uploading}
              />
              <Button
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <FolderOpen className="w-4 h-4 mr-2" />
                Seleccionar Carpeta
              </Button>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {isUploaded && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">
                ✅ {totalImages} imágenes subidas exitosamente a DigitalOcean
                Spaces
              </span>
            </div>
          )}

          {classNames.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <span className="font-semibold text-gray-700">
                    {classNames.length} clases
                  </span>
                  <span className="text-gray-600"> con </span>
                  <span className="font-semibold text-gray-700">
                    {totalImages} imágenes
                  </span>
                </div>
                <div className="flex gap-2">
                  {isUploaded && (
                    <>
                      <Button
                        onClick={handleDeleteFromStorage}
                        variant="danger"
                        disabled={deleting}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        {deleting ? "Eliminando..." : "Eliminar del Storage"}
                      </Button>
                      <Button
                        onClick={handleSelectNewFolder}
                        variant="secondary"
                      >
                        <FolderOpen className="w-4 h-4 mr-2" />
                        Cargar Otro Dataset
                      </Button>
                    </>
                  )}
                  {!uploading && !isUploaded && (
                    <Button onClick={handleUpload} variant="primary">
                      <Upload className="w-4 h-4 mr-2" />
                      Subir a Storage
                    </Button>
                  )}
                </div>
              </div>

              {uploading && (
                <div className="space-y-2">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-600 text-center">
                    Subiendo... {uploadProgress}%
                  </p>
                </div>
              )}

              {deleting && (
                <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-sm text-orange-700 text-center">
                    🗑️ Eliminando archivos de DigitalOcean Spaces...
                  </p>
                </div>
              )}

              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {classNames.map((className) => (
                  <Card key={className}>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-800">
                            {className}
                          </h4>
                          <p className="text-sm text-gray-600">
                            {imagesByClass[className].length} imagen
                            {imagesByClass[className].length !== 1 ? "es" : ""}
                          </p>
                        </div>
                        {!uploading && !isUploaded && (
                          <button
                            onClick={() => removeClass(className)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-6 gap-2">
                        {imagesByClass[className]
                          .slice(0, 12)
                          .map((file, index) => (
                            <img
                              key={index}
                              src={URL.createObjectURL(file)}
                              alt={file.name}
                              className="w-full h-16 object-cover rounded border border-gray-200"
                            />
                          ))}
                        {imagesByClass[className].length > 12 && (
                          <div className="w-full h-16 bg-gray-100 rounded border border-gray-200 flex items-center justify-center">
                            <span className="text-xs text-gray-600">
                              +{imagesByClass[className].length - 12}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

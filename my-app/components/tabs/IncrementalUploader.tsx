"use client";

import { useState, useRef } from "react";
import {
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ImageIcon,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

interface IncrementalResult {
  assigned_cluster: number;
  centroids: number[][];
  cluster_sizes: number[];
  image_key: string;
}

interface IncrementalUploaderProps {
  jobId: string | null;
  isEnabled: boolean;
  extractor: string;
}

export default function IncrementalUploader({
  jobId,
  isEnabled,
  extractor,
}: IncrementalUploaderProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<IncrementalResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const clusterColors = [
    "#FF6B6B",
    "#4ECDC4",
    "#45B7D1",
    "#FFA07A",
    "#98D8C8",
    "#F7DC6F",
    "#BB8FCE",
    "#85C1E2",
    "#F8B739",
    "#52BE80",
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        setError("Por favor selecciona un archivo de imagen válido");
        return;
      }
      setSelectedImage(file);
      setError("");
      setResult(null);

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedImage || !jobId) return;

    setIsProcessing(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", selectedImage);

      const response = await fetch(
        `http://localhost:8000/api/v1/incremental/upload?job_id=${jobId}`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Error al procesar la imagen");
      }

      const data: IncrementalResult = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "Error al procesar la imagen");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isEnabled) {
    return (
      <Card
        title="🔄 Clasificación Incremental"
        subtitle="Clasifica nuevas imágenes usando el modelo entrenado"
      >
        <div className="text-center py-8 text-gray-500">
          <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>
            Primero completa un entrenamiento de clustering para habilitar esta
            función
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card
      title="🔄 Clasificación Incremental"
      subtitle="Clasifica nuevas imágenes usando el modelo entrenado"
    >
      <div className="space-y-4">
        {/* Upload Area */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            id={`incremental-file-${extractor}`}
          />
          <label
            htmlFor={`incremental-file-${extractor}`}
            className="cursor-pointer flex flex-col items-center gap-2"
          >
            <Upload className="w-10 h-10 text-gray-400" />
            <div className="text-sm text-gray-600">
              <span className="font-semibold text-blue-600">
                Click para seleccionar
              </span>{" "}
              una nueva imagen
            </div>
          </label>

          {previewUrl && (
            <div className="mt-4">
              <img
                src={previewUrl}
                alt="Preview"
                className="max-w-[200px] mx-auto rounded-lg shadow-md"
              />
              <p className="mt-2 text-xs text-gray-600">
                {selectedImage?.name}
              </p>
              <Button
                onClick={() => {
                  setSelectedImage(null);
                  setPreviewUrl("");
                  setError("");
                  setResult(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                className="mt-2"
                variant="secondary"
              >
                Eliminar Imagen
              </Button>
            </div>
          )}
        </div>

        {/* Button */}
        {selectedImage && !result && (
          <Button
            onClick={handleUpload}
            disabled={isProcessing}
            className="w-full"
            variant="primary"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Clasificando...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Clasificar Imagen
              </>
            )}
          </Button>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2 text-red-900">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <div className="text-sm">{error}</div>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg p-4 animate-in fade-in duration-500">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <h4 className="font-semibold text-gray-900">
                ¡Imagen Clasificada!
              </h4>
            </div>

            <div className="bg-white rounded-lg p-3 shadow-sm text-center">
              <p className="text-xs text-gray-600 mb-1">Cluster Asignado</p>
              <p
                className="text-4xl font-bold"
                style={{ color: clusterColors[result.assigned_cluster] }}
              >
                {result.assigned_cluster + 1}
              </p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

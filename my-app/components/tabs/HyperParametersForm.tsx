// Componente para configuración de hiperparámetros
"use client";

import { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { HyperParameters } from "@/lib/types";
import { Settings, AlertCircle, Package } from "lucide-react";

interface HyperParametersFormProps {
  initialValues: HyperParameters | null;
  onSubmit: (params: HyperParameters) => void;
  disabled?: boolean;
  totalImages?: number;
  hasData?: boolean;
}

export default function HyperParametersForm({
  initialValues,
  onSubmit,
  disabled = false,
  totalImages = 0,
  hasData = false,
}: HyperParametersFormProps) {
  const [params, setParams] = useState<{
    n_clusters: number;
    learning_rate: number;
    p: number;
    random_state?: number;
  }>({
    n_clusters: initialValues?.n_clusters || 3,
    learning_rate: initialValues?.learning_rate || 0.01,
    p: initialValues?.p || 2,
    random_state: initialValues?.random_state,
  });

  const [useRandomState, setUseRandomState] = useState(
    initialValues?.random_state !== undefined,
  );

  // Calcular automáticamente cluster_sizes basado en n_clusters y totalImages
  const autoClusterSizes = useMemo(() => {
    if (totalImages > 0) {
      const baseSize = Math.floor(totalImages / params.n_clusters);
      const remainder = totalImages % params.n_clusters;
      const sizes = Array(params.n_clusters).fill(baseSize);
      for (let i = 0; i < remainder; i++) {
        sizes[i]++;
      }
      return sizes;
    }
    return Array(params.n_clusters).fill(0);
  }, [totalImages, params.n_clusters]);

  const [clusterSizes, setClusterSizes] = useState<number[]>(
    initialValues?.cluster_sizes || autoClusterSizes,
  );

  // Sincronizar cuando cambia n_clusters manualmente
  useEffect(() => {
    if (!initialValues?.cluster_sizes && totalImages > 0) {
      // Solo sincronizar si el número de elementos no coincide
      if (clusterSizes.length !== params.n_clusters) {
        setClusterSizes(autoClusterSizes);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.n_clusters]);

  const handleClusterSizeChange = (index: number, value: string) => {
    const newValue = parseInt(value) || 0;
    const newSizes = [...clusterSizes];
    newSizes[index] = newValue;
    setClusterSizes(newSizes);
  };

  const distributeEvenly = () => {
    if (totalImages === 0) return;

    const baseSize = Math.floor(totalImages / params.n_clusters);
    const remainder = totalImages % params.n_clusters;

    const newSizes = Array(params.n_clusters).fill(baseSize);

    // Distribuir el resto entre los primeros clusters
    for (let i = 0; i < remainder; i++) {
      newSizes[i]++;
    }

    setClusterSizes(newSizes);
  };

  const resetToDefaults = () => {
    setParams({
      n_clusters: 3,
      learning_rate: 0.01,
      p: 2,
      random_state: undefined,
    });
    setUseRandomState(false);

    if (totalImages > 0) {
      const baseSize = Math.floor(totalImages / 3);
      const remainder = totalImages % 3;
      const sizes = Array(3).fill(baseSize);
      for (let i = 0; i < remainder; i++) {
        sizes[i]++;
      }
      setClusterSizes(sizes);
    } else {
      setClusterSizes([0, 0, 0]);
    }

    alert("Valores restaurados. Haz clic en 'Aplicar' para establecer.");
  };

  const handleApply = () => {
    // Validación obligatoria de datos
    if (!hasData || totalImages === 0) {
      alert(
        "⚠️ Debes cargar imágenes en la pestaña 'Data' antes de configurar hiperparámetros",
      );
      return;
    }

    // Validación obligatoria de cluster_sizes
    const sum = clusterSizes.reduce((acc, val) => acc + val, 0);
    if (sum < totalImages) {
      alert(
        `⚠️ La suma de imágenes por cluster (${sum}) debe ser al menos igual al total de imágenes (${totalImages}). Faltan ${totalImages - sum} espacios.`,
      );
      return;
    }

    // Validar que ningún cluster tenga 0 o valores negativos
    if (clusterSizes.some((size) => size <= 0)) {
      alert("⚠️ Cada cluster debe tener al menos 1 imagen");
      return;
    }

    const hyperParams: HyperParameters = {
      ...params,
      random_state: useRandomState ? params.random_state : undefined,
      cluster_sizes: clusterSizes,
    };

    onSubmit(hyperParams);
    alert("✅ Hiperparámetros establecidos correctamente");
  };

  const totalImagesInClusters = clusterSizes.reduce((acc, val) => acc + val, 0);
  const isValidDistribution =
    hasData &&
    totalImages > 0 &&
    totalImagesInClusters >= totalImages &&
    clusterSizes.every((size) => size > 0);

  return (
    <Card
      title="Hiperparámetros del Clustering"
      subtitle="Configura los parámetros del algoritmo Inverse Weighted K-Means"
    >
      <div className="space-y-6">
        {/* Advertencia si no hay datos */}
        {!hasData && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border-2 border-red-300 rounded-lg text-red-800">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <div className="text-sm">
              <strong className="font-bold">⚠️ DATOS REQUERIDOS</strong>
              <p className="mt-1">
                Debes cargar imágenes en la pestaña{" "}
                <strong>&quot;Data&quot;</strong> antes de configurar
                hiperparámetros.
              </p>
            </div>
          </div>
        )}

        {/* Información del dataset */}
        {hasData && totalImages > 0 && (
          <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700">
            <Package className="w-5 h-5 shrink-0" />
            <span className="text-sm">
              <strong>Dataset cargado:</strong> {totalImages} imágenes totales
              disponibles
            </span>
          </div>
        )}

        {/* Grid horizontal para inputs principales */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Número de Clusters (k)"
            type="number"
            min={2}
            max={20}
            value={params.n_clusters}
            onChange={(e) =>
              setParams({
                ...params,
                n_clusters: parseInt(e.target.value) || 2,
              })
            }
            disabled={disabled || !hasData}
            helperText="Cantidad de clusters (2-20)"
          />

          <Input
            label="Learning Rate"
            type="number"
            step={0.001}
            min={0.001}
            max={1}
            value={params.learning_rate}
            onChange={(e) =>
              setParams({
                ...params,
                learning_rate: parseFloat(e.target.value) || 0.01,
              })
            }
            disabled={disabled || !hasData}
            helperText="Tasa de aprendizaje (0.001 - 1.0)"
          />

          <Input
            label="Parámetro p"
            type="number"
            min={1}
            max={5}
            value={params.p}
            onChange={(e) =>
              setParams({ ...params, p: parseInt(e.target.value) || 2 })
            }
            disabled={disabled || !hasData}
            helperText="Exponente IWK (1-5)"
          />
        </div>

        {/* Sección de Random State */}
        <div className="border-t border-gray-200 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <input
                id="use-random-state"
                type="checkbox"
                checked={useRandomState}
                onChange={(e) => setUseRandomState(e.target.checked)}
                disabled={disabled || !hasData}
                className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <label
                htmlFor="use-random-state"
                className="text-sm font-medium text-gray-700 cursor-pointer"
              >
                Usar semilla aleatoria (reproducibilidad)
              </label>
            </div>

            {useRandomState && (
              <div className="w-48">
                <Input
                  label=""
                  type="number"
                  min={0}
                  value={params.random_state || 42}
                  onChange={(e) =>
                    setParams({
                      ...params,
                      random_state: parseInt(e.target.value) || 42,
                    })
                  }
                  disabled={disabled || !hasData}
                />
              </div>
            )}
          </div>
        </div>

        {/* Sección OBLIGATORIA: Tamaño de clusters */}
        <div className="border-t-2 border-blue-300 pt-4 bg-blue-50/30 -mx-6 px-6 py-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <span className="text-red-600">*</span>
                  Distribución de Imágenes por Cluster
                  <span className="text-xs font-normal text-gray-600 bg-yellow-100 px-2 py-0.5 rounded">
                    OBLIGATORIO
                  </span>
                </h4>
                {hasData && totalImages > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    Distribuye las {totalImages} imágenes entre los{" "}
                    {params.n_clusters} clusters
                  </p>
                )}
              </div>
              {hasData && totalImages > 0 && (
                <Button
                  variant="secondary"
                  onClick={distributeEvenly}
                  disabled={disabled}
                  className="text-xs py-1 px-3"
                >
                  Distribuir Equitativamente
                </Button>
              )}
            </div>

            {hasData && totalImages > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {Array.from({ length: params.n_clusters }).map((_, index) => (
                    <Input
                      key={index}
                      label={`Cluster ${index + 1}`}
                      type="number"
                      min={1}
                      max={totalImages}
                      value={clusterSizes[index] || 0}
                      onChange={(e) =>
                        handleClusterSizeChange(index, e.target.value)
                      }
                      disabled={disabled}
                      helperText={`Imágenes en C${index + 1}`}
                    />
                  ))}
                </div>

                {/* Indicador de suma */}
                <div
                  className={`p-3 rounded-lg border-2 ${
                    isValidDistribution
                      ? "bg-green-50 border-green-300 text-green-800"
                      : "bg-red-50 border-red-300 text-red-800"
                  }`}
                >
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>
                      Total distribuido: {totalImagesInClusters} / {totalImages}{" "}
                      imágenes
                    </span>
                    {isValidDistribution ? (
                      <span className="text-xs font-bold bg-green-200 px-2 py-1 rounded">
                        ✅ VÁLIDO
                      </span>
                    ) : (
                      <span className="text-xs font-bold bg-red-200 px-2 py-1 rounded">
                        ❌ INVÁLIDO
                      </span>
                    )}
                  </div>
                  {!isValidDistribution &&
                    totalImagesInClusters < totalImages && (
                      <p className="text-xs mt-2">
                        Faltan ${totalImages - totalImagesInClusters} espacios
                        por agregar
                      </p>
                    )}
                  {isValidDistribution &&
                    totalImagesInClusters > totalImages && (
                      <p className="text-xs mt-2 text-green-700">
                        ℹ️ Hay {totalImagesInClusters - totalImages} espacios de
                        sobra (válido)
                      </p>
                    )}
                </div>
              </>
            ) : (
              <div className="text-center py-6 text-sm text-gray-500">
                Carga datos primero para configurar la distribución
              </div>
            )}
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Settings className="h-4 w-4" />
            <span>
              <strong>Config:</strong> k={params.n_clusters}, lr=
              {params.learning_rate}, p={params.p}
              {useRandomState && `, seed=${params.random_state}`}
              {hasData &&
                totalImages > 0 &&
                `, sizes=[${clusterSizes.join(", ")}]`}
            </span>
          </div>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={resetToDefaults}
              disabled={disabled || !hasData}
            >
              Restaurar
            </Button>
            <Button
              variant="primary"
              onClick={handleApply}
              disabled={disabled || !isValidDistribution}
            >
              Aplicar Configuración
            </Button>
          </div>
        </div>

        {/* Nota informativa */}
        <div className="bg-(--muted) border border-(--border) rounded-lg p-3">
          <p className="text-xs text-[color-mix(in_oklab,var(--foreground)_80%,transparent)]">
            💡 <strong className="text-(--primary) font-semibold">Nota:</strong>{" "}
            El algoritmo ejecutará hasta 100 iteraciones o hasta convergencia
            (cambio &lt; 0.0001). Los clusters tendrán{" "}
            <strong>exactamente</strong> la cantidad de imágenes especificada.
          </p>
        </div>
      </div>
    </Card>
  );
}

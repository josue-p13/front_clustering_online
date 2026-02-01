// Componente para configuración de hiperparámetros
"use client";

import { useState } from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { HyperParameters } from "@/lib/types";
import { Settings } from "lucide-react";

interface HyperParametersFormProps {
  onSubmit: (params: HyperParameters) => void;
  disabled?: boolean;
}

const DEFAULT_PARAMS: HyperParameters = {
  n_clusters: 3,
  learning_rate: 0.01,
  epochs: 50,
  p: 3,
  random_state: undefined,
};

export default function HyperParametersForm({
  onSubmit,
  disabled = false,
}: HyperParametersFormProps) {
  const [params, setParams] = useState<HyperParameters>(DEFAULT_PARAMS);
  const [useRandomState, setUseRandomState] = useState(false);

  const handleSubmit = () => {
    onSubmit({
      ...params,
      random_state: useRandomState ? params.random_state : undefined,
    });
  };

  const resetToDefaults = () => {
    setParams(DEFAULT_PARAMS);
    setUseRandomState(false);
  };

  return (
    <Card
      title="Hiperparámetros"
      subtitle="Configura los parámetros del algoritmo Inverse Weighted K-Means"
    >
      <div className="space-y-4">
        <Input
          label="Número de Clusters (k)"
          type="number"
          min={2}
          max={20}
          value={params.n_clusters}
          onChange={(e) =>
            setParams({ ...params, n_clusters: parseInt(e.target.value) || 2 })
          }
          disabled={disabled}
          helperText="Cantidad de clusters a formar (mínimo 2)"
        />

        <Input
          label="Learning Rate"
          type="number"
          step={0.001}
          min={0.001}
          max={1}
          value={params.learning_rate}
          onChange={(e) =>
            setParams({ ...params, learning_rate: parseFloat(e.target.value) || 0.01 })
          }
          disabled={disabled}
          helperText="Tasa de aprendizaje para la actualización de centroides (0.001 - 1.0)"
        />

        <Input
          label="Epochs"
          type="number"
          min={1}
          max={500}
          value={params.epochs}
          onChange={(e) =>
            setParams({ ...params, epochs: parseInt(e.target.value) || 1 })
          }
          disabled={disabled}
          helperText="Número de iteraciones completas sobre los datos"
        />

        <Input
          label="Parámetro p"
          type="number"
          min={1}
          max={10}
          value={params.p}
          onChange={(e) =>
            setParams({ ...params, p: parseInt(e.target.value) || 2 })
          }
          disabled={disabled}
          helperText="Exponente para el cálculo de pesos inversos (mayor p = más penalización a distancias grandes)"
        />

        <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
          <input
            id="use-random-state"
            type="checkbox"
            checked={useRandomState}
            onChange={(e) => setUseRandomState(e.target.checked)}
            disabled={disabled}
            className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
          />
          <label
            htmlFor="use-random-state"
            className="text-sm font-medium text-gray-700 cursor-pointer"
          >
            Usar semilla aleatoria (random_state)
          </label>
        </div>

        {useRandomState && (
          <Input
            label="Random State"
            type="number"
            min={0}
            value={params.random_state || 42}
            onChange={(e) =>
              setParams({ ...params, random_state: parseInt(e.target.value) || 42 })
            }
            disabled={disabled}
            helperText="Semilla para reproducibilidad de resultados"
          />
        )}

        <div className="flex gap-3 pt-4 border-t border-gray-200">
          <Button
            variant="secondary"
            onClick={resetToDefaults}
            disabled={disabled}
            className="flex-1"
          >
            Restaurar valores por defecto
          </Button>
        </div>

        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-start gap-3">
            <Settings className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-blue-900 mb-1">
                Configuración actual
              </h4>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• <strong>Clusters:</strong> {params.n_clusters}</li>
                <li>• <strong>Learning Rate:</strong> {params.learning_rate}</li>
                <li>• <strong>Epochs:</strong> {params.epochs}</li>
                <li>• <strong>Parámetro p:</strong> {params.p}</li>
                {useRandomState && params.random_state !== undefined && (
                  <li>• <strong>Random State:</strong> {params.random_state}</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

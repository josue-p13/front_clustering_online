// Componente de línea de tiempo interactiva
"use client";

import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { ClusteringResult } from "@/lib/types";

interface TimelineProps {
  results: ClusteringResult[];
  currentIteration: number;
  onIterationChange: (iteration: number) => void;
  isPlaying: boolean;
  onPlayPause: () => void;
}

export default function Timeline({
  results,
  currentIteration,
  onIterationChange,
  isPlaying,
  onPlayPause,
}: TimelineProps) {
  const maxIteration = results.length > 0 ? Math.max(...results.map((r) => r.iteration)) : 0;
  const minIteration = results.length > 0 ? Math.min(...results.map((r) => r.iteration)) : 0;

  const handlePrevious = () => {
    const currentIndex = results.findIndex((r) => r.iteration === currentIteration);
    if (currentIndex > 0) {
      onIterationChange(results[currentIndex - 1].iteration);
    }
  };

  const handleNext = () => {
    const currentIndex = results.findIndex((r) => r.iteration === currentIteration);
    if (currentIndex < results.length - 1) {
      onIterationChange(results[currentIndex + 1].iteration);
    }
  };

  const handleFirst = () => {
    if (results.length > 0) {
      onIterationChange(results[0].iteration);
    }
  };

  const handleLast = () => {
    if (results.length > 0) {
      onIterationChange(results[results.length - 1].iteration);
    }
  };

  const progress = maxIteration > minIteration
    ? ((currentIteration - minIteration) / (maxIteration - minIteration)) * 100
    : 0;

  if (results.length === 0) {
    return (
      <Card title="Línea de Tiempo">
        <div className="flex items-center justify-center h-32">
          <p className="text-gray-500">No hay datos para mostrar</p>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Línea de Tiempo" subtitle={`Iteración ${currentIteration} de ${maxIteration}`}>
      <div className="space-y-4">
        {/* Barra de progreso interactiva */}
        <div className="relative px-2">
          <input
            type="range"
            min={minIteration}
            max={maxIteration}
            value={currentIteration}
            onChange={(e) => onIterationChange(parseInt(e.target.value))}
            className="w-full h-3 bg-[var(--muted)] rounded-lg appearance-none cursor-pointer slider"
            style={{
              background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${progress}%, var(--muted) ${progress}%, var(--muted) 100%)`,
            }}
          />
          
          {/* Marcadores de iteraciones disponibles */}
          <div className="absolute top-6 left-0 right-0 flex justify-between px-2">
            {results.map((result) => (
              <div
                key={result.iteration}
                className="flex flex-col items-center"
                style={{
                  position: "absolute",
                  left: `${((result.iteration - minIteration) / (maxIteration - minIteration)) * 100}%`,
                  transform: "translateX(-50%)",
                }}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    result.iteration === currentIteration
                      ? "bg-[var(--primary)] ring-4 ring-[var(--primary)]/30"
                      : "bg-[color-mix(in oklab,var(--foreground)40%,transparent)]"
                  }`}
                />
                <span className="text-xs text-gray-600 mt-1">
                  {result.iteration}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Controles de reproducción */}
        <div className="flex items-center justify-center gap-2 pt-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleFirst}
            disabled={currentIteration === minIteration}
            title="Primera iteración"
          >
            <SkipBack className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handlePrevious}
            disabled={currentIteration === minIteration}
            title="Anterior"
          >
            <SkipBack className="h-4 w-4" fill="currentColor" />
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={onPlayPause}
            disabled={results.length === 0}
            className="w-24"
          >
            {isPlaying ? (
              <>
                <Pause className="h-5 w-5 mr-2" />
                Pausar
              </>
            ) : (
              <>
                <Play className="h-5 w-5 mr-2" fill="currentColor" />
                Reproducir
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleNext}
            disabled={currentIteration === maxIteration}
            title="Siguiente"
          >
            <SkipForward className="h-4 w-4" fill="currentColor" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleLast}
            disabled={currentIteration === maxIteration}
            title="Última iteración"
          >
            <SkipForward className="h-4 w-4" />
          </Button>
        </div>

        {/* Información adicional */}
        <div className="flex justify-between text-sm text-[color-mix(in oklab,var(--foreground)70%,transparent)] pt-2 border-t border-[var(--border)]">
          <span>Iteraciones cargadas: {results.length}</span>
          <span>Progreso: {progress.toFixed(1)}%</span>
        </div>
      </div>
    </Card>
  );
}

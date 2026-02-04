# 🏷️ Ejemplo de Implementación del Evento `image_label` en el Backend

## 📋 Resumen

El backend debe enviar eventos `image_label` **uno por uno** conforme cada imagen es asignada a un cluster durante el proceso de clustering.

---

## 🎯 ¿Cuándo enviar el evento?

Envía un evento `image_label` cada vez que:
- Una imagen es asignada definitivamente a un cluster
- Se completa el cálculo de la asignación de una imagen
- El algoritmo determina a qué cluster pertenece cada imagen

---

## 📤 Formato del Evento SSE

### **Estructura del evento:**

```
event: image_label
data: {"image_key": "ruta/imagen.jpg", "cluster": 0, "confidence": 0.92}

```

### **Campos requeridos:**

| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| `image_key` | `string` | ✅ Sí | Ruta/clave de la imagen en S3 |
| `cluster` | `number` | ✅ Sí | Índice del cluster (0, 1, 2, ...) |
| `confidence` | `number` | ⚪ Opcional | Confianza de la asignación (0.0 - 1.0) |

---

## 🐍 Ejemplo en Python (FastAPI + SSE)

### **Opción 1: Durante el clustering (streaming)**

```python
from fastapi import FastAPI
from sse_starlette.sse import EventSourceResponse
import asyncio
import json

app = FastAPI()

@app.get("/api/v1/jobs/{job_id}/events")
async def job_events(job_id: str):
    async def event_generator():
        try:
            # ... código de inicialización ...
            
            # Extraer características
            features = extract_features(images)
            
            # Iniciar clustering
            kmeans = InverseWeightedKMeans(
                n_clusters=n_clusters,
                learning_rate=learning_rate,
                p=p,
                random_state=random_state
            )
            
            # Durante el entrenamiento
            for iteration in range(max_iterations):
                # Calcular centroides
                centroids = kmeans.update_centroids(features)
                
                # Enviar métricas de iteración
                yield {
                    "event": "metrics",
                    "data": json.dumps({
                        "iteration": iteration + 1,
                        "centroids": centroids.tolist(),
                        "metrics": calculate_metrics(features, labels)
                    })
                }
                
                # 🆕 NUEVO: Asignar cada imagen a un cluster
                for idx, image_key in enumerate(image_keys):
                    cluster_assignment = kmeans.predict_one(features[idx])
                    confidence = calculate_confidence(features[idx], centroids)
                    
                    # Enviar evento image_label
                    yield {
                        "event": "image_label",
                        "data": json.dumps({
                            "image_key": image_key,
                            "cluster": int(cluster_assignment),
                            "confidence": float(confidence)
                        })
                    }
                    
                    # Pequeña pausa para no saturar
                    await asyncio.sleep(0.01)
                
                # Verificar convergencia
                if has_converged(kmeans):
                    break
            
            # Métricas finales
            yield {
                "event": "final_metrics",
                "data": json.dumps({
                    "centroids": kmeans.centroids.tolist(),
                    "metrics": final_metrics
                })
            }
            
            # Estado final
            yield {
                "event": "status",
                "data": json.dumps({"status": "done"})
            }
            
        except Exception as e:
            yield {
                "event": "status",
                "data": json.dumps({"status": "failed"})
            }
    
    return EventSourceResponse(event_generator())
```

---

### **Opción 2: Después del clustering (batch)**

Si el algoritmo primero completa todo el clustering y luego asigna las etiquetas:

```python
@app.get("/api/v1/jobs/{job_id}/events")
async def job_events(job_id: str):
    async def event_generator():
        try:
            # ... ejecutar clustering completo ...
            
            # Al finalizar, obtener todas las asignaciones
            labels = kmeans.labels_  # Array con cluster de cada imagen
            
            # Enviar métricas finales primero
            yield {
                "event": "final_metrics",
                "data": json.dumps({
                    "centroids": kmeans.centroids.tolist(),
                    "metrics": final_metrics
                })
            }
            
            # 🆕 Luego enviar asignaciones una por una
            for image_key, cluster_idx in zip(image_keys, labels):
                # Calcular confianza (distancia al centroide más cercano)
                confidence = calculate_assignment_confidence(
                    features[image_keys.index(image_key)],
                    kmeans.centroids[cluster_idx]
                )
                
                yield {
                    "event": "image_label",
                    "data": json.dumps({
                        "image_key": image_key,
                        "cluster": int(cluster_idx),
                        "confidence": float(confidence)
                    })
                }
                
                await asyncio.sleep(0.02)  # 20ms entre eventos
            
            # Estado final
            yield {
                "event": "status",
                "data": json.dumps({"status": "done"})
            }
            
        except Exception as e:
            yield {
                "event": "status",
                "data": json.dumps({"status": "failed"})
            }
    
    return EventSourceResponse(event_generator())
```

---

## 🔢 Ejemplo de Cálculo de Confidence

```python
import numpy as np

def calculate_assignment_confidence(feature_vector, assigned_centroid):
    """
    Calcula la confianza de la asignación basándose en la distancia.
    
    Returns:
        float entre 0.0 y 1.0 donde:
        - 1.0 = máxima confianza (distancia 0)
        - 0.0 = mínima confianza (muy alejado)
    """
    # Calcular distancia euclidiana
    distance = np.linalg.norm(feature_vector - assigned_centroid)
    
    # Convertir distancia a confianza (inversa normalizada)
    # Ajustar según el rango típico de distancias en tu dataset
    max_expected_distance = 100.0  # Ajustar según tu caso
    
    confidence = max(0.0, 1.0 - (distance / max_expected_distance))
    
    return confidence


def calculate_confidence_softmax(feature_vector, all_centroids):
    """
    Alternativa: Usar softmax sobre distancias inversas.
    
    Returns:
        float: Probabilidad del cluster asignado
    """
    # Calcular distancias a todos los centroides
    distances = np.array([
        np.linalg.norm(feature_vector - centroid)
        for centroid in all_centroids
    ])
    
    # Invertir distancias (más cerca = mayor valor)
    inv_distances = 1.0 / (distances + 1e-10)
    
    # Aplicar softmax
    exp_scores = np.exp(inv_distances - np.max(inv_distances))
    probabilities = exp_scores / np.sum(exp_scores)
    
    # Retornar probabilidad del cluster más cercano
    assigned_cluster = np.argmin(distances)
    confidence = probabilities[assigned_cluster]
    
    return float(confidence)
```

---

## 📊 Ejemplo Completo de Flujo

### **Secuencia de eventos esperada:**

```python
# 1. Progreso de extracción de características
event: progress
data: {"done": 50, "total": 150, "pct": 33.33, "phase": "feature_extraction"}

event: progress
data: {"done": 100, "total": 150, "pct": 66.67, "phase": "feature_extraction"}

event: progress
data: {"done": 150, "total": 150, "pct": 100.0, "phase": "feature_extraction"}


# 2. Métricas de cada iteración del clustering
event: metrics
data: {"iteration": 1, "centroids": [[10.5, 20.3], [15.2, 18.7], [22.1, 25.4]], "metrics": {"dunn": 0.75, "silhouette": 0.65}}

event: metrics
data: {"iteration": 2, "centroids": [[11.2, 21.1], [14.8, 19.2], [21.5, 24.8]], "metrics": {"dunn": 0.78, "silhouette": 0.68}}

# ... más iteraciones ...


# 3. Métricas finales
event: final_metrics
data: {"centroids": [[12.8, 21.5], [16.3, 19.2], [23.5, 26.1]], "metrics": {"dunn": 0.92, "silhouette": 0.78}}


# 4. 🆕 Asignaciones de imágenes (UNA POR UNA)
event: image_label
data: {"image_key": "dataset/perro1.jpg", "cluster": 0, "confidence": 0.92}

event: image_label
data: {"image_key": "dataset/perro2.jpg", "cluster": 0, "confidence": 0.88}

event: image_label
data: {"image_key": "dataset/gato1.jpg", "cluster": 1, "confidence": 0.95}

event: image_label
data: {"image_key": "dataset/gato2.jpg", "cluster": 1, "confidence": 0.89}

event: image_label
data: {"image_key": "dataset/pajaro1.jpg", "cluster": 2, "confidence": 0.91}

# ... 145 eventos más (uno por cada imagen) ...


# 5. Estado final
event: status
data: {"status": "done"}

```

---

## ⚡ Consideraciones de Performance

### **1. Tasa de envío**

```python
# Opción A: Envío rápido (todas las imágenes casi inmediato)
await asyncio.sleep(0.001)  # 1ms entre eventos

# Opción B: Envío moderado (para ver animación)
await asyncio.sleep(0.02)   # 20ms = ~50 imágenes/segundo

# Opción C: Envío lento (debugging)
await asyncio.sleep(0.1)    # 100ms = 10 imágenes/segundo
```

### **2. Buffering de eventos**

```python
# Para evitar saturar la red, puedes enviar en mini-batches
BATCH_SIZE = 10

for i in range(0, len(image_keys), BATCH_SIZE):
    batch = image_keys[i:i+BATCH_SIZE]
    
    for image_key in batch:
        yield {
            "event": "image_label",
            "data": json.dumps({...})
        }
    
    # Pausa entre batches
    await asyncio.sleep(0.05)
```

---

## 🧪 Testing con curl

```bash
# Conectarse al endpoint SSE
curl -N -H "Accept: text/event-stream" \
  http://localhost:8000/api/v1/jobs/abc123/events

# Deberías ver salida como:
event: progress
data: {"done": 50, "total": 150, "pct": 33.33}

event: metrics
data: {"iteration": 1, "centroids": [...], "metrics": {...}}

event: image_label
data: {"image_key": "img1.jpg", "cluster": 0, "confidence": 0.92}

event: image_label
data: {"image_key": "img2.jpg", "cluster": 1, "confidence": 0.85}

event: status
data: {"status": "done"}
```

---

## ✅ Checklist de Implementación

- [ ] Endpoint SSE configurado en `/api/v1/jobs/{job_id}/events`
- [ ] Evento `image_label` implementado con formato correcto
- [ ] Se envía **un evento por cada imagen**
- [ ] Campo `image_key` coincide con las keys registradas
- [ ] Campo `cluster` es un entero (0, 1, 2, ...)
- [ ] Campo `confidence` es opcional pero recomendado
- [ ] Los eventos se envían en orden lógico (después de metrics/final_metrics)
- [ ] Se incluye pequeña pausa entre eventos (`asyncio.sleep`)
- [ ] Manejo de errores implementado
- [ ] Evento `status: done` se envía al final

---

## 📝 Notas Importantes

1. **Orden de eventos**: Envía `image_label` DESPUÉS de `final_metrics`
2. **Uno por uno**: No envíes todas las asignaciones en un solo evento
3. **Confidence**: Si no puedes calcular confidence, envía solo `image_key` y `cluster`
4. **Keys**: Asegúrate que `image_key` coincida EXACTAMENTE con las keys registradas
5. **Formato JSON**: Usa `json.dumps()` para serializar correctamente
6. **Await sleep**: Usa `asyncio.sleep()` para dar tiempo al frontend de procesar

---

## 🔗 Referencias

- [Server-Sent Events MDN](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [FastAPI SSE](https://github.com/sysid/sse-starlette)
- [EventSource API](https://developer.mozilla.org/en-US/docs/Web/API/EventSource)

---

**Última actualización:** 2025-01-XX
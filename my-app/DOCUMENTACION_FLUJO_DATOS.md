# 📊 Documentación del Flujo de Datos - Frontend ↔️ Backend

## 📤 **LO QUE EL FRONTEND ENVÍA AL BACKEND**

### **1. Crear Job de Clustering**

**Endpoint:** `POST /api/v1/jobs`

**Payload enviado:**
```json
{
  "extractor": "sift" | "hog" | "embeddings",
  "n_clusters": 3,
  "learning_rate": 0.01,
  "p": 2,
  "random_state": 42,
  "cluster_sizes": [50, 50, 50]
}
```

| Campo | Tipo | Descripción | Ejemplo |
|-------|------|-------------|---------|
| `extractor` | `string` | Método de extracción de características | `"sift"`, `"hog"`, `"embeddings"` |
| `n_clusters` | `number` | Número de clusters (2-20) | `3` |
| `learning_rate` | `number` | Tasa de aprendizaje (0.001-1.0) | `0.01` |
| `p` | `number` | Exponente del algoritmo IWK (1-5) | `2` |
| `random_state` | `number \| null` | Semilla aleatoria para reproducibilidad | `42` o `null` |
| `cluster_sizes` | `number[]` | **🆕 Distribución de imágenes por cluster** | `[50, 50, 50]` |

**Ejemplo con distribución desigual:**
```json
{
  "extractor": "embeddings",
  "n_clusters": 4,
  "learning_rate": 0.005,
  "p": 3,
  "random_state": 123,
  "cluster_sizes": [20, 30, 25, 25]
}
```

---

### **2. Registrar Imágenes**

**Endpoint:** `POST /api/v1/jobs/{job_id}/register`

**Payload enviado:**
```json
{
  "keys": [
    "imagen1.jpg",
    "imagen2.jpg",
    "imagen3.jpg",
    "carpeta/imagen4.jpg"
  ]
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `keys` | `string[]` | Lista de claves (paths) de imágenes en S3 |

---

### **3. Iniciar Procesamiento**

**Endpoint:** `POST /api/v1/jobs/{job_id}/start`

**Payload:** Vacío (solo el POST)

---

## 📥 **LO QUE EL BACKEND ENVÍA AL FRONTEND**

### **1. Respuesta al Crear Job**

**Respuesta de:** `POST /api/v1/jobs`

```json
{
  "job_id": "abc123-def456-ghi789"
}
```

---

### **2. Eventos en Tiempo Real (SSE)**

**Endpoint de conexión:** `GET /api/v1/jobs/{job_id}/events`

El backend envía **5 tipos de eventos** mediante Server-Sent Events (SSE):

---

#### **Evento A: `metrics`** (Métricas de cada iteración)

**Frecuencia:** Se envía en cada iteración del algoritmo

```json
{
  "iteration": 1,
  "centroids": [
    [10.5, 20.3],
    [15.2, 18.7],
    [22.1, 25.4]
  ],
  "metrics": {
    "dunn": 0.85,
    "silhouette": 0.72
  }
}
```

| Campo | Tipo | Descripción | Obligatorio |
|-------|------|-------------|-------------|
| `iteration` | `number` | Número de iteración actual | ✅ Sí |
| `centroids` | `number[][]` | Array de coordenadas [x, y] de cada centroide | ✅ Sí |
| `metrics` | `object` | Métricas de calidad del clustering | ✅ Sí |
| `metrics.dunn` | `number` | Índice Dunn (mayor = mejor) | ✅ Sí |
| `metrics.silhouette` | `number` | Coeficiente Silhouette (-1 a 1) | ✅ Sí |

---

#### **Evento B: `final_metrics`** (Métricas finales)

**Frecuencia:** Se envía una sola vez al finalizar el algoritmo

```json
{
  "centroids": [
    [12.8, 21.5],
    [16.3, 19.2],
    [23.5, 26.1]
  ],
  "metrics": {
    "dunn": 0.92,
    "silhouette": 0.78
  }
}
```

**⚠️ Nota:** Este evento **NO incluye `iteration`**. El frontend asume que es la iteración final.

---

#### **Evento C: `status`** (Estado del proceso)

**Frecuencia:** Se envía cuando cambia el estado del job

```json
{
  "status": "processing"
}
```

**Posibles valores de `status`:**

| Valor | Descripción |
|-------|-------------|
| `"processing"` | El clustering está en proceso |
| `"completed"` | El clustering terminó exitosamente |
| `"failed"` | Ocurrió un error durante el proceso |
| `"done"` | ✅ **Usado actualmente** - Proceso completado |

---

#### **Evento D: `progress`** (Progreso del procesamiento)

**Frecuencia:** Se envía periódicamente durante la extracción de características

```json
{
  "done": 50,
  "total": 150,
  "pct": 33.33,
  "phase": "feature_extraction"
}
```

| Campo | Tipo | Descripción | Obligatorio |
|-------|------|-------------|-------------|
| `done` | `number` | Cantidad de items procesados | ✅ Sí |
| `total` | `number` | Total de items a procesar | ✅ Sí |
| `pct` | `number` | Porcentaje completado (0-100) | ✅ Sí |
| `phase` | `string` | Fase actual del proceso | ⚪ Opcional |

**Fases posibles:**
- `"feature_extraction"` - Extrayendo características de imágenes
- `"clustering"` - Ejecutando algoritmo de clustering

---

#### **🆕 Evento E: `image_label`** (Asignación de imagen a cluster)

**Frecuencia:** Se envía **UNO POR UNO** conforme cada imagen es asignada a un cluster

```json
{
  "image_key": "carpeta/imagen1.jpg",
  "cluster": 0,
  "confidence": 0.89
}
```

| Campo | Tipo | Descripción | Obligatorio |
|-------|------|-------------|-------------|
| `image_key` | `string` | Clave/path de la imagen en S3 | ✅ Sí |
| `cluster` | `number` | Índice del cluster asignado (0, 1, 2, ...) | ✅ Sí |
| `confidence` | `number` | Confianza de la asignación (0-1) | ⚪ Opcional |

**Ejemplo de flujo completo:**
```json
// Primera imagen
{"image_key": "img1.jpg", "cluster": 0, "confidence": 0.92}

// Segunda imagen
{"image_key": "img2.jpg", "cluster": 1, "confidence": 0.85}

// Tercera imagen
{"image_key": "img3.jpg", "cluster": 0, "confidence": 0.78}

// ... así sucesivamente para cada imagen
```

---

### **3. Consulta de Resultado Final (Opcional)**

**Endpoint:** `GET /api/v1/jobs/{job_id}/result`

```json
{
  "status": "completed",
  "result": {
    "n_clusters": 3,
    "extractor": "sift",
    "learning_rate": 0.01,
    "epochs": 25,
    "p": 2,
    "random_state": 42,
    "labels": {
      "imagen1.jpg": 0,
      "imagen2.jpg": 1,
      "imagen3.jpg": 0,
      "imagen4.jpg": 2,
      "imagen5.jpg": 1
    }
  }
}
```

| Campo | Descripción |
|-------|-------------|
| `labels` | Objeto que mapea cada imagen a su cluster final |

---

## 🎨 **VISUALIZACIONES EN EL FRONTEND**

### **1. Histograma de Clusters (ClusterHistogram)**

**Actualización:** Tiempo real conforme llegan eventos `image_label`

**Muestra:**
- Gráfico de barras con cantidad de imágenes por cluster
- Porcentaje de distribución
- Progreso de asignación
- Colores vibrantes por cluster

**Props:**
```typescript
{
  clusterCounts: Record<number, number>,  // { 0: 50, 1: 45, 2: 55 }
  totalImages: number,                     // 150
  nClusters: number,                       // 3
  isProcessing: boolean                    // true/false
}
```

---

### **2. Galería de Clusters (ClusterGallery)**

**Actualización:** Tiempo real conforme llegan eventos `image_label`

**Muestra:**
- Imágenes agrupadas visualmente por cluster
- Vista expandible/colapsable por cluster
- Miniatura de cada imagen con overlay de información
- Badge de cluster y confianza

**Props:**
```typescript
{
  imageAssignments: Array<{
    imageKey: string,
    cluster: number,
    confidence?: number
  }>,
  nClusters: number,
  imageUrls: string[],
  isProcessing: boolean
}
```

---

## 📊 **INTERFACES TYPESCRIPT**

### **Frontend → Backend**

```typescript
// Payload para crear job
interface StartClusteringPayload {
  hyperParameters: HyperParameters;
  featureExtraction: "sift" | "hog" | "embeddings";
  imageUrls: string[];
}

interface HyperParameters {
  n_clusters: number;
  learning_rate: number;
  p: number;
  random_state?: number;
  cluster_sizes: number[];  // 🆕 OBLIGATORIO
}
```

### **Backend → Frontend**

```typescript
// Evento de métricas
interface EpochResult {
  iteration?: number;
  centroids: number[][];
  n_clusters?: number;
  metrics?: {
    dunn?: number;
    silhouette?: number;
  };
}

// Evento de progreso
interface ProgressData {
  done: number;
  total: number;
  pct: number;
  phase?: string;
}

// 🆕 Evento de asignación de imagen
interface ImageLabelData {
  image_key: string;
  cluster: number;
  confidence?: number;
}
```

---

## 🔄 **FLUJO COMPLETO DE DATOS**

### **Secuencia de Comunicación:**

```
┌─────────────┐                                    ┌─────────────┐
│  FRONTEND   │                                    │   BACKEND   │
└─────────────┘                                    └─────────────┘
       │                                                   │
       │ 1. POST /jobs (hyperparams, cluster_sizes)       │
       │─────────────────────────────────────────────────>│
       │                                                   │
       │ 2. { job_id }                                    │
       │<─────────────────────────────────────────────────│
       │                                                   │
       │ 3. POST /jobs/{id}/register (image keys)         │
       │─────────────────────────────────────────────────>│
       │                                                   │
       │ 4. OK                                            │
       │<─────────────────────────────────────────────────│
       │                                                   │
       │ 5. POST /jobs/{id}/start                         │
       │─────────────────────────────────────────────────>│
       │                                                   │
       │ 6. Abrir conexión SSE /jobs/{id}/events          │
       │<════════════════════════════════════════════════>│
       │                                                   │
       │     EVENT: progress (extracción features)        │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │     EVENT: metrics (iteración 1)                 │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │     EVENT: image_label (img1 → cluster 0) 🆕     │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │     EVENT: image_label (img2 → cluster 1) 🆕     │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │     EVENT: metrics (iteración 2)                 │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │     ... más eventos ...                          │
       │                                                   │
       │     EVENT: final_metrics                         │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │     EVENT: status (done)                         │
       │<─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─│
       │                                                   │
       │ 7. Cerrar conexión SSE                           │
       │════════════════════════════════════════════════X │
       │                                                   │
```

---

## ✅ **CHECKLIST PARA EL BACKEND**

### **Endpoints requeridos:**

- [x] `POST /api/v1/jobs` - Crear job
  - ✅ Recibir `cluster_sizes` en el body
  - ❌ **NO** incluir `auto_delete` (fue eliminado)

- [x] `POST /api/v1/jobs/{job_id}/register` - Registrar imágenes
  - ✅ Recibir array de `keys`

- [x] `POST /api/v1/jobs/{job_id}/start` - Iniciar procesamiento

- [x] `GET /api/v1/jobs/{job_id}/events` - SSE para eventos

### **Eventos SSE a implementar:**

- [x] `metrics` - Métricas de cada iteración
- [x] `final_metrics` - Métricas finales
- [x] `status` - Estado del proceso
- [x] `progress` - Progreso de extracción
- [ ] 🆕 `image_label` - **NUEVO** - Asignación de imagen a cluster

### **Formato del evento `image_label`:**

```javascript
// Debe enviarse UNO POR UNO conforme se asigna cada imagen
event: image_label
data: {"image_key": "imagen1.jpg", "cluster": 0, "confidence": 0.92}

event: image_label
data: {"image_key": "imagen2.jpg", "cluster": 1, "confidence": 0.85}

// ... así para cada imagen
```

---

## 🎯 **EJEMPLO COMPLETO**

### **1. Usuario configura hiperparámetros:**
```json
{
  "n_clusters": 3,
  "learning_rate": 0.01,
  "p": 2,
  "random_state": 42,
  "cluster_sizes": [50, 50, 50]
}
```

### **2. Usuario hace clic en "Iniciar Clustering"**

### **3. Frontend envía al backend:**
```json
POST /api/v1/jobs
{
  "extractor": "sift",
  "n_clusters": 3,
  "learning_rate": 0.01,
  "p": 2,
  "random_state": 42,
  "cluster_sizes": [50, 50, 50]
}
```

### **4. Backend responde:**
```json
{ "job_id": "job_abc123" }
```

### **5. Frontend registra 150 imágenes y las procesa**

### **6. Backend envía eventos en tiempo real:**

```javascript
// Progreso de extracción
event: progress
data: {"done": 50, "total": 150, "pct": 33.33, "phase": "feature_extraction"}

// Primera iteración
event: metrics
data: {"iteration": 1, "centroids": [[10,20],[15,18],[22,25]], "metrics": {...}}

// Asignaciones individuales
event: image_label
data: {"image_key": "img1.jpg", "cluster": 0, "confidence": 0.92}

event: image_label
data: {"image_key": "img2.jpg", "cluster": 1, "confidence": 0.85}

// ... 148 eventos más de image_label ...

// Métricas finales
event: final_metrics
data: {"centroids": [[12,21],[16,19],[23,26]], "metrics": {...}}

// Estado final
event: status
data: {"status": "done"}
```

### **7. Frontend muestra:**
- ✅ Gráfico de centroides por iteración
- ✅ Timeline de iteraciones
- ✅ Métricas (Dunn, Silhouette, etc.)
- 🆕 **Histograma de distribución por cluster**
- 🆕 **Galería visual de imágenes agrupadas**

---

## 📝 **NOTAS IMPORTANTES**

1. **`cluster_sizes` es OBLIGATORIO** - El frontend valida que la suma coincida con el total de imágenes

2. **`auto_delete` fue ELIMINADO** - Ya no se envía al backend

3. **`image_label` se envía UNO POR UNO** - No en batch, sino conforme cada imagen es asignada

4. **Colores consistentes** - El histograma y la galería usan la misma paleta de colores por cluster

5. **Actualización en tiempo real** - Las visualizaciones se actualizan conforme llegan los eventos SSE

6. **Manejo de errores** - El frontend maneja desconexiones SSE y errores del backend

---

## 🔧 **ARCHIVOS MODIFICADOS**

### **Frontend:**
- ✅ `lib/api.ts` - Agregado `cluster_sizes`, eliminado `auto_delete`, agregado evento `image_label`
- ✅ `lib/types.ts` - Interface `HyperParameters` incluye `cluster_sizes`
- 🆕 `components/visualization/ClusterHistogram.tsx` - Nuevo componente
- 🆕 `components/visualization/ClusterGallery.tsx` - Nuevo componente
- ✅ `app/page.tsx` - Integración de nuevos componentes y manejo de eventos

### **Backend (pendiente):**
- ⚠️ Endpoint `POST /api/v1/jobs` - Debe aceptar `cluster_sizes`
- ⚠️ SSE - Debe emitir eventos `image_label` uno por uno

---

## 🚀 **PRÓXIMOS PASOS**

1. ✅ Frontend configurado y listo
2. ⏳ Backend debe implementar evento `image_label`
3. ⏳ Backend debe recibir y procesar `cluster_sizes`
4. 🧪 Probar flujo completo con datos reales

---

**Última actualización:** 2025-01-XX
**Versión:** 2.0.0
# Sistema de Clustering Inverse Weighted K-Means

Frontend completo para sistema de clustering con extracción de características de imágenes.

## 🚀 Características

- **Carga de imágenes** con drag & drop
- **Upload automático a DigitalOcean Spaces** (S3) en lotes de 15 imágenes
- **Extracción de características**: SIFT, HOG, Embeddings, Momentos (próximamente)
- **Clustering en tiempo real** con algoritmo Inverse Weighted K-Means
- **Visualización interactiva** de centroides con gráficas
- **Línea de tiempo** para reproducir la evolución del clustering
- **Métricas en tiempo real**: Índice de Dunn y Coeficiente de Silueta
- **Guardado de resultados** con historial completo
- **WebSocket** para recibir actualizaciones en tiempo real del backend

## 📋 Requisitos Previos

- Node.js 18+ 
- npm o yarn
- Cuenta de DigitalOcean Spaces (o cualquier S3-compatible)
- Backend con API REST y WebSocket (en desarrollo)

## 🛠️ Instalación

1. **Clonar el repositorio**
```bash
cd my-app
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**

Copia el archivo `.env.local.example` a `.env.local`:
```bash
cp .env.local.example .env.local
```

Edita `.env.local` con tus credenciales:
```env
# DigitalOcean Spaces
NEXT_PUBLIC_DO_SPACES_ENDPOINT=https://nyc3.digitaloceanspaces.com
NEXT_PUBLIC_DO_SPACES_REGION=nyc3
NEXT_PUBLIC_DO_SPACES_BUCKET=tu-bucket
NEXT_PUBLIC_DO_SPACES_KEY=tu-access-key
NEXT_PUBLIC_DO_SPACES_SECRET=tu-secret-key

# Backend
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_WS_URL=http://localhost:5000
```

4. **Ejecutar en modo desarrollo**
```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 📦 Estructura del Proyecto

```
my-app/
├── app/
│   ├── globals.css          # Estilos globales
│   ├── layout.tsx           # Layout principal
│   └── page.tsx             # Página principal
├── components/
│   ├── ui/                  # Componentes UI reutilizables
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── ProgressBar.tsx
│   │   └── Tabs.tsx
│   ├── tabs/                # Componentes de pestañas
│   │   ├── ImageUpload.tsx
│   │   ├── HyperParametersForm.tsx
│   │   ├── SIFTTab.tsx
│   │   ├── HOGTab.tsx
│   │   ├── EmbeddingsTab.tsx
│   │   ├── MomentsTab.tsx
│   │   └── ResultsTab.tsx
│   └── visualization/       # Componentes de visualización
│       ├── CentroidVisualization.tsx
│       ├── Timeline.tsx
│       └── MetricsDisplay.tsx
├── lib/
│   ├── types.ts            # Tipos TypeScript
│   ├── utils.ts            # Utilidades generales
│   ├── s3-config.ts        # Configuración S3
│   ├── websocket.ts        # Cliente WebSocket
│   └── api.ts              # Cliente API REST
└── .env.local              # Variables de entorno (crear)
```

## 🔧 Configuración de DigitalOcean Spaces

1. **Crear un Space**
   - Ve a [DigitalOcean Spaces](https://cloud.digitalocean.com/spaces)
   - Crea un nuevo Space
   - Selecciona la región más cercana

2. **Generar API Keys**
   - Ve a API → Tokens/Keys → Spaces Keys
   - Genera un nuevo par de claves
   - Copia el Access Key y Secret Key

3. **Configurar CORS** (opcional pero recomendado)
   ```json
   {
     "CORSRules": [
       {
         "AllowedOrigins": ["http://localhost:3000"],
         "AllowedMethods": ["GET", "PUT", "POST"],
         "AllowedHeaders": ["*"],
         "MaxAgeSeconds": 3000
       }
     ]
   }
   ```

## 📡 API del Backend

El frontend espera que el backend implemente los siguientes endpoints:

### REST API

**POST /api/clustering/start**
```json
{
  "hyperParameters": {
    "n_clusters": 3,
    "learning_rate": 0.01,
    "epochs": 50,
    "p": 3,
    "random_state": 42
  },
  "featureExtraction": "sift" | "hog" | "embeddings",
  "imageUrls": ["url1", "url2", ...]
}
```

Respuesta:
```json
{
  "sessionId": "unique-session-id"
}
```

**POST /api/clustering/stop/:sessionId**
- Detiene el proceso de clustering

**GET /api/clustering/status/:sessionId**
- Obtiene el estado del clustering

### WebSocket Events

**Conectarse a**: `ws://localhost:5000`

**Eventos que recibe el frontend:**

1. `clustering_result` - Nuevo resultado de iteración
```json
{
  "iteration": 1,
  "centroids": [
    {"x": 1.5, "y": 2.3},
    {"x": 4.2, "y": 1.8}
  ],
  "metrics": {
    "dunn": 0.5234,
    "silhouette": 0.7821
  },
  "timestamp": 1234567890
}
```

2. `processing_complete` - Procesamiento completado

3. `processing_error` - Error en el procesamiento
```json
{
  "error": "Mensaje de error"
}
```

## 🎨 Personalización

### Colores

Edita `app/globals.css` para cambiar los colores principales:
```css
:root {
  --primary: #3B82F6;    /* Azul */
  --secondary: #8B5CF6;  /* Púrpura */
  --accent: #EC4899;     /* Rosa */
}
```

### Tamaño de Lotes de Imágenes

Edita `lib/s3-config.ts`:
```typescript
export const BATCH_SIZE = 15; // Cambia el tamaño del lote
```

### Total de Iteraciones Esperadas

Edita `app/page.tsx`:
```typescript
const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({
  totalIterations: 10, // Cambia aquí
  // ...
});
```

## 🚦 Uso

### 1. Cargar Imágenes
- Ve a la pestaña **"Carga de Datos"**
- Arrastra imágenes o haz clic para seleccionar
- Haz clic en **"Subir a Storage"**

### 2. Configurar Hiperparámetros
- Ajusta los parámetros en el panel lateral:
  - **k**: Número de clusters
  - **Learning Rate**: Tasa de aprendizaje
  - **Epochs**: Número de iteraciones
  - **p**: Exponente de pesos inversos

### 3. Seleccionar Extracción de Características
- Ve a la pestaña deseada: **SIFT**, **HOG**, o **Embeddings**
- El backend usará el método correspondiente

### 4. Iniciar Clustering
- Haz clic en **"Iniciar Clustering"**
- Observa la visualización en tiempo real
- Usa la línea de tiempo para navegar por las iteraciones

### 5. Guardar Resultados
- Los resultados se guardan automáticamente al finalizar
- También puedes guardar manualmente con el botón **"Guardar Resultados"**
- Ve a la pestaña **"Resultados"** para ver el historial

## 📊 Métricas

### Índice de Dunn
- Mide la separación entre clusters
- **Mayor valor = Mejor separación**
- Valores > 0.5 son excelentes

### Coeficiente de Silueta
- Mide la calidad del clustering
- **Rango: -1 a 1**
- Valores > 0.7 son excelentes
- Valores > 0.5 son buenos

## 🐛 Solución de Problemas

### Error al subir imágenes
- Verifica tus credenciales de DigitalOcean Spaces
- Comprueba que el bucket existe y tiene permisos públicos
- Revisa la configuración de CORS

### No se reciben actualizaciones en tiempo real
- Verifica que el backend esté ejecutándose
- Comprueba la URL del WebSocket en `.env.local`
- Revisa la consola del navegador para errores

### Las gráficas no se muestran
- Asegúrate de que recharts está instalado
- Verifica que los datos tienen el formato correcto
- Revisa la consola para errores de React

## 🚀 Producción

Para construir para producción:

```bash
npm run build
npm start
```

## 📝 Tareas Pendientes

- [ ] Implementar pestaña de Momentos (Hu/Zernike)
- [ ] Agregar exportación de gráficas como PNG
- [ ] Implementar zoom en visualizaciones
- [ ] Agregar comparación de múltiples resultados
- [ ] Implementar descarga de imágenes procesadas
- [ ] Agregar autenticación de usuarios
- [ ] Implementar persistencia con base de datos

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es de código abierto.

## 👨‍💻 Autor

Desarrollado para el proyecto de clustering Inverse Weighted K-Means.

---

**¡Disfruta del clustering!** 🎉

'use client'

import { useState, useCallback, useRef } from 'react'
import { Upload, X, FolderOpen, AlertCircle } from 'lucide-react'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { uploadToS3 } from '@/lib/s3-config'

interface ImageUploadProps {
  onUploadComplete: (urls: string[], classes: string[]) => void
}

interface ImagesByClass {
  [className: string]: File[]
}

export default function ImageUpload({ onUploadComplete }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [imagesByClass, setImagesByClass] = useState<ImagesByClass>({})
  const [rootFolder, setRootFolder] = useState<string>('')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string>('')

  const handleFolderSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    if (files.length === 0) {
      setError('Por favor selecciona una carpeta con imágenes')
      return
    }

    // Organizar imágenes por carpeta (clase)
    const organized: ImagesByClass = {}
    let detectedRootFolder = ''
    
    files.forEach(file => {
      if (!file.type.startsWith('image/')) return
      
      // Obtener estructura: rootFolder/className/imagen.bmp
      const pathParts = (file as any).webkitRelativePath?.split('/')
      if (!pathParts || pathParts.length < 3) return
      
      // Primera vez, capturar la carpeta raíz
      if (!detectedRootFolder) {
        detectedRootFolder = pathParts[0]
      }
      
      const className = pathParts[pathParts.length - 2] // Carpeta inmediata del archivo
      
      if (!organized[className]) {
        organized[className] = []
      }
      organized[className].push(file)
    })

    const classNames = Object.keys(organized)
    
    if (classNames.length < 2) {
      setError('La carpeta debe contener al menos 2 subcarpetas (clases) con imágenes')
      return
    }
    
    if (!detectedRootFolder) {
      setError('No se pudo detectar la carpeta raíz')
      return
    }
    
    setRootFolder(detectedRootFolder)
    setImagesByClass(organized)
    setError('')
  }, [])

  const removeClass = useCallback((className: string) => {
    setImagesByClass(prev => {
      const newImages = { ...prev }
      delete newImages[className]
      return newImages
    })
  }, [])

  const handleUpload = async () => {
    const classNames = Object.keys(imagesByClass)
    
    if (classNames.length < 2) {
      setError('Necesitas al menos 2 clases (carpetas) con imágenes')
      return
    }

    setUploading(true)
    setError('')
    
    try {
      const BATCH_SIZE = 10 // Subir en lotes de 10 imágenes
      const urls: string[] = []
      const allImages: Array<{file: File, className: string}> = []
      
      // Aplanar todas las imágenes manteniendo info de clase
      classNames.forEach(className => {
        imagesByClass[className].forEach(file => {
          allImages.push({ file, className })
        })
      })
      
      // Subir en lotes
      for (let i = 0; i < allImages.length; i += BATCH_SIZE) {
        const batch = allImages.slice(i, i + BATCH_SIZE)
        const batchPromises = batch.map(item => {
          // Estructura completa: rootFolder/className/imagen.bmp
          // Ejemplo: espermatozoides/Normal_Sperm/imagen.bmp
          const folderPath = `${rootFolder}/${item.className}`
          return uploadToS3(item.file, folderPath)
        })
        const batchUrls = await Promise.all(batchPromises)
        
        urls.push(...batchUrls)
        setUploadProgress(Math.round((urls.length / allImages.length) * 100))
      }
      
      onUploadComplete(urls, classNames)
      setImagesByClass({})
      setUploadProgress(0)
    } catch (err) {
      setError('Error al subir las imágenes. Por favor intenta de nuevo.')
      console.error('Upload error:', err)
    } finally {
      setUploading(false)
    }
  }

  const totalImages = Object.values(imagesByClass).reduce((sum, images) => sum + images.length, 0)
  const classNames = Object.keys(imagesByClass)

  return (
    <div className="space-y-6">
      <Card 
        title="Cargar Dataset" 
        subtitle="Selecciona una carpeta que contenga al menos 2 subcarpetas (clases)"
      >
        <div className="space-y-4">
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

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm">{error}</span>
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
                {!uploading && (
                  <Button 
                    onClick={handleUpload}
                    variant="primary"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Subir a Storage
                  </Button>
                )}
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

              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {classNames.map((className) => (
                  <Card key={className}>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-800">{className}</h4>
                          <p className="text-sm text-gray-600">
                            {imagesByClass[className].length} imagen{imagesByClass[className].length !== 1 ? 'es' : ''}
                          </p>
                        </div>
                        {!uploading && (
                          <button
                            onClick={() => removeClass(className)}
                            className="text-red-500 hover:text-red-700 p-1"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-6 gap-2">
                        {imagesByClass[className].slice(0, 12).map((file, index) => (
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
  )
}

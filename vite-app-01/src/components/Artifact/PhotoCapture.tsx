// src/components/Artifact/PhotoCapture.tsx
import { useCallback, useEffect, useRef, useState } from 'react'

type CaptureType = 'artifact' | 'caption'

interface PhotoCaptureProps {
  onCapture: (payload: { type: CaptureType; dataUrl: string; blob: Blob }) => void
  onClose?: () => void
  initialType?: CaptureType
}

export function PhotoCapture({ onCapture, onClose, initialType = 'artifact' }: PhotoCaptureProps) {
  const cropContainerRef = useRef<HTMLDivElement | null>(null)
  const cropImageRef = useRef<HTMLImageElement | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [captureType, setCaptureType] = useState<CaptureType>(initialType)
  const [rotation, setRotation] = useState(0)
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null)
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [cropMode, setCropMode] = useState(false)
  const [cropArea, setCropArea] = useState({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 })
  const [draggingEdge, setDraggingEdge] = useState<string | null>(null)

  // Camera capture flow removed; uploads now handle capture

  const onFileSelected = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      
      setError(null)
      
      try {
        let blobToDisplay: Blob = file
        
        // Check file type
        const isJpegPng = file.type === 'image/jpeg' || file.type === 'image/png' || /\.(jpg|jpeg|png)$/i.test(file.name)
        const isHeic = file.type === 'image/heic' || file.type === 'image/heif' || /\.heic$/i.test(file.name)
        
        if (!isJpegPng && !isHeic) {
          setError(`Unsupported file format: ${file.type || 'unknown'}. Please upload JPEG, PNG, or HEIC.`)
          e.target.value = ''
          return
        }
        
        // For HEIC files, send to server for conversion via ImageMagick
        if (isHeic) {
          try {
            console.log('Sending HEIC to server for conversion...')
            const formData = new FormData()
            formData.append('file', file)
            
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), 30000) // 30 second timeout
            
            const response = await fetch('http://localhost:3001/api/convert-heic', {
              method: 'POST',
              body: formData,
              signal: controller.signal,
            })
            
            clearTimeout(timeoutId)
            
            if (response.ok) {
              const result = await response.json()
              console.log('✅ Server conversion succeeded')
              
              // Convert base64 data URL back to blob
              const base64 = result.dataUrl.split(',')[1]
              const binary = atob(base64)
              const bytes = new Uint8Array(binary.length)
              for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i)
              }
              blobToDisplay = new Blob([bytes], { type: 'image/jpeg' })
            } else {
              const errorText = await response.text()
              console.error('Server conversion failed:', response.status, errorText)
              setError(
                `Server conversion failed.\n\n` +
                `Make sure the server is running:\n` +
                `node server.js\n\n` +
                `Error: ${response.status}`
              )
              e.target.value = ''
              return
            }
          } catch (serverErr) {
            console.error('Server request failed:', serverErr)
            setError(
              `Cannot reach conversion server.\n\n` +
              `Make sure to start the server first:\n` +
              `1. Open a terminal\n` +
              `2. Run: cd /Users/emmafan/app/vite-app-01\n` +
              `3. Run: node server.js\n` +
              `4. Then try uploading again`
            )
            e.target.value = ''
            return
          }
        }
        
        // Create preview from blob
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(blobToDisplay)
        })
        
        setPreviewDataUrl(dataUrl)
        setPreviewBlob(blobToDisplay)
        setRotation(0)
        e.target.value = ''
        console.log('✅ Image loaded successfully')
      } catch (err) {
        console.error('File processing failed:', err)
        const errorMsg = err instanceof Error ? err.message : 'Unknown error'
        setError(`Failed to load image: ${errorMsg}`)
        e.target.value = ''
      }
    },
    []
  )

  const applyRotation = useCallback(
    (degrees: number) => {
      if (!previewDataUrl) return
      const newRotation = (rotation + degrees) % 360
      setRotation(newRotation)
    },
    [rotation, previewDataUrl]
  )

  const applyPreview = useCallback(async () => {
    if (!previewDataUrl || !previewBlob) return
    
    // If rotation is 0, just use the preview as-is
    if (rotation === 0) {
      onCapture({ type: captureType, dataUrl: previewDataUrl, blob: previewBlob })
      setPreviewDataUrl(null)
      setPreviewBlob(null)
      setRotation(0)
      return
    }

    // Apply rotation
    const img = new Image()
    img.onload = async () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      
      // Set canvas dimensions based on rotation
      if (rotation === 90 || rotation === 270) {
        canvas.width = img.height
        canvas.height = img.width
      } else {
        canvas.width = img.width
        canvas.height = img.height
      }
      
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.drawImage(img, -img.width / 2, -img.height / 2)
      
      const rotatedDataUrl = canvas.toDataURL('image/jpeg', 0.6)
      const rotatedBlob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b as Blob), 'image/jpeg', 0.6)
      )
      
      onCapture({ type: captureType, dataUrl: rotatedDataUrl, blob: rotatedBlob })
      setPreviewDataUrl(null)
      setPreviewBlob(null)
      setRotation(0)
    }
    img.src = previewDataUrl
  }, [previewDataUrl, previewBlob, rotation, captureType, onCapture])

  const cancelPreview = useCallback(() => {
    setPreviewDataUrl(null)
    setPreviewBlob(null)
    setRotation(0)
    setCropMode(false)
    setCropArea({ x: 0.1, y: 0.1, width: 0.8, height: 0.8 })
    setDraggingEdge(null)
  }, [])

  const handleCropMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>, edge: string) => {
    e.preventDefault()
    setDraggingEdge(edge)
  }, [])

  const handleCropTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>, edge: string) => {
    e.preventDefault()
    setDraggingEdge(edge)
  }, [])

  const applyCrop = useCallback(async () => {
    if (!previewDataUrl) return
    
    const img = new Image()
    img.onload = async () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      
      // Calculate crop coordinates from the full-size image
      const cropX = Math.round(cropArea.x * img.width)
      const cropY = Math.round(cropArea.y * img.height)
      const cropWidth = Math.round(cropArea.width * img.width)
      const cropHeight = Math.round(cropArea.height * img.height)
      
      canvas.width = cropWidth
      canvas.height = cropHeight
      
      // Extract just the selected area from the source image
      ctx.drawImage(
        img,
        cropX, cropY, cropWidth, cropHeight,  // source rectangle
        0, 0, cropWidth, cropHeight           // destination rectangle
      )
      
      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.6)
      const croppedBlob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b as Blob), 'image/jpeg', 0.6)
      )
      
      setPreviewDataUrl(croppedDataUrl)
      setPreviewBlob(croppedBlob)
      setCropMode(false)
    }
    img.src = previewDataUrl
  }, [previewDataUrl, cropArea])

  useEffect(() => {
    if (draggingEdge && cropMode) {
      const updateFromPoint = (clientX: number, clientY: number) => {
        if (!cropImageRef.current) return
        const img = cropImageRef.current
        const rect = img.getBoundingClientRect()
        const x = (clientX - rect.left) / rect.width
        const y = (clientY - rect.top) / rect.height

        const minSize = 0.1
        const newCrop = { ...cropArea }
        switch (draggingEdge) {
          case 'nw':
            newCrop.x = Math.min(x, cropArea.x + cropArea.width - minSize)
            newCrop.y = Math.min(y, cropArea.y + cropArea.height - minSize)
            newCrop.width = cropArea.x + cropArea.width - newCrop.x
            newCrop.height = cropArea.y + cropArea.height - newCrop.y
            break
          case 'ne':
            newCrop.y = Math.min(y, cropArea.y + cropArea.height - minSize)
            newCrop.width = Math.max(Math.min(x - cropArea.x, 1 - cropArea.x), minSize)
            newCrop.height = cropArea.y + cropArea.height - newCrop.y
            break
          case 'sw':
            newCrop.x = Math.min(x, cropArea.x + cropArea.width - minSize)
            newCrop.width = cropArea.x + cropArea.width - newCrop.x
            newCrop.height = Math.max(Math.min(y - cropArea.y, 1 - cropArea.y), minSize)
            break
          case 'se':
            newCrop.width = Math.max(Math.min(x - cropArea.x, 1 - cropArea.x), minSize)
            newCrop.height = Math.max(Math.min(y - cropArea.y, 1 - cropArea.y), minSize)
            break
          case 'n':
            newCrop.y = Math.min(y, cropArea.y + cropArea.height - minSize)
            newCrop.height = cropArea.y + cropArea.height - newCrop.y
            break
          case 's':
            newCrop.height = Math.max(Math.min(y - cropArea.y, 1 - cropArea.y), minSize)
            break
          case 'e':
            newCrop.width = Math.max(Math.min(x - cropArea.x, 1 - cropArea.x), minSize)
            break
          case 'w':
            newCrop.x = Math.min(x, cropArea.x + cropArea.width - minSize)
            newCrop.width = cropArea.x + cropArea.width - newCrop.x
            break
          case 'move':
            const dx = x - (cropArea.x + cropArea.width / 2)
            const dy = y - (cropArea.y + cropArea.height / 2)
            newCrop.x = Math.max(0, Math.min(cropArea.x + dx, 1 - cropArea.width))
            newCrop.y = Math.max(0, Math.min(cropArea.y + dy, 1 - cropArea.height))
            break
        }

        setCropArea(newCrop)
      }

      const handleDocumentMouseMove = (e: MouseEvent) => {
        updateFromPoint(e.clientX, e.clientY)
      }

      const handleDocumentMouseUp = () => {
        setDraggingEdge(null)
      }

      const handleDocumentTouchMove = (e: TouchEvent) => {
        const t = e.touches[0]
        if (!t) return
        e.preventDefault()
        updateFromPoint(t.clientX, t.clientY)
      }

      const handleDocumentTouchEnd = () => {
        setDraggingEdge(null)
      }

      document.addEventListener('mousemove', handleDocumentMouseMove)
      document.addEventListener('mouseup', handleDocumentMouseUp)
      document.addEventListener('touchmove', handleDocumentTouchMove, { passive: false })
      document.addEventListener('touchend', handleDocumentTouchEnd)
      document.addEventListener('touchcancel', handleDocumentTouchEnd)
      return () => {
        document.removeEventListener('mousemove', handleDocumentMouseMove)
        document.removeEventListener('mouseup', handleDocumentMouseUp)
        document.removeEventListener('touchmove', handleDocumentTouchMove)
        document.removeEventListener('touchend', handleDocumentTouchEnd)
        document.removeEventListener('touchcancel', handleDocumentTouchEnd)
      }
    }
  }, [draggingEdge, cropArea, cropMode])

  if (previewDataUrl) {
    // Show interactive crop mode (iPhone-style)
    if (cropMode) {
      return (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h3 style={{ margin: 0 }}>Crop Photo (Drag corners/edges to adjust)</h3>
            <label style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: 8,
              background: cropMode ? '#ffc107' : '#e9ecef',
              padding: '6px 12px',
              borderRadius: 20,
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '14px',
              userSelect: 'none'
            }}>
              <input
                type="checkbox"
                checked={cropMode}
                onChange={() => setCropMode(!cropMode)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              Crop Mode
            </label>
          </div>

          <div
            style={{
              position: 'relative',
              display: 'inline-block',
              maxWidth: '100%',
            }}
          >
            <div
              ref={cropContainerRef}
              style={{
                position: 'relative',
                display: 'inline-block',
                borderRadius: 8,
                overflow: 'visible',
                userSelect: 'none',
                lineHeight: 0,
              }}
              onMouseLeave={() => setDraggingEdge(null)}
            >
              <img
                ref={cropImageRef}
                src={previewDataUrl}
                alt="crop preview"
                style={{
                  maxWidth: '100%',
                  maxHeight: 400,
                  display: 'block',
                  opacity: 1,
                }}
              />
            
            {/* Crop area overlay */}
            <div
              style={{
                position: 'absolute',
                left: `${cropArea.x * 100}%`,
                top: `${cropArea.y * 100}%`,
                width: `${cropArea.width * 100}%`,
                height: `${cropArea.height * 100}%`,
                border: '3px solid #fff',
                boxSizing: 'border-box',
                boxShadow: '0 0 0 999px rgba(0,0,0,0.5)',
                touchAction: 'none',
              }}
            >
              {/* Center drag area */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  cursor: 'move',
                  zIndex: 5,
                }}
                onMouseDown={(e) => handleCropMouseDown(e, 'move')}
                onTouchStart={(e) => handleCropTouchStart(e, 'move')}
              />

              {/* Corner and edge handles */}
              {/* Top-left corner */}
              <div
                style={{
                  position: 'absolute',
                  top: -6,
                  left: -6,
                  width: 20,
                  height: 20,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'nwse-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'nw')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'nw')}
              />
              
              {/* Top-right corner */}
              <div
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  width: 20,
                  height: 20,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'nesw-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'ne')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'ne')}
              />
              
              {/* Bottom-left corner */}
              <div
                style={{
                  position: 'absolute',
                  bottom: -6,
                  left: -6,
                  width: 20,
                  height: 20,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'nesw-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'sw')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'sw')}
              />
              
              {/* Bottom-right corner */}
              <div
                style={{
                  position: 'absolute',
                  bottom: -6,
                  right: -6,
                  width: 20,
                  height: 20,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'nwse-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'se')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'se')}
              />
              
              {/* Top edge */}
              <div
                style={{
                  position: 'absolute',
                  top: -4,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 30,
                  height: 12,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'ns-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'n')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'n')}
              />
              
              {/* Bottom edge */}
              <div
                style={{
                  position: 'absolute',
                  bottom: -4,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 30,
                  height: 12,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'ns-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 's')}
                  onTouchStart={(e) => handleCropTouchStart(e, 's')}
              />
              
              {/* Left edge */}
              <div
                style={{
                  position: 'absolute',
                  left: -4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 12,
                  height: 30,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'ew-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'w')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'w')}
              />
              
              {/* Right edge */}
              <div
                style={{
                  position: 'absolute',
                  right: -4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 12,
                  height: 30,
                  background: '#fff',
                  borderRadius: 2,
                  cursor: 'ew-resize',
                  zIndex: 10,
                }}
                  onMouseDown={(e) => handleCropMouseDown(e, 'e')}
                  onTouchStart={(e) => handleCropTouchStart(e, 'e')}
              />
            </div>
          </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={applyCrop}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                background: '#406C5E',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              ✓ Apply Crop
            </button>
            <button
              onClick={() => setCropMode(false)}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                background: '#7A4F2E',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Back
            </button>
          </div>
        </div>
      )
    }

    // Show preview with rotation/crop controls
    return (
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>Edit Photo</h3>
          <label style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: 8,
            background: cropMode ? '#D9923B' : '#F3E8D0',
            padding: '6px 12px',
            borderRadius: 20,
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '14px',
            userSelect: 'none',
            color: cropMode ? 'white' : '#7A4F2E'
          }}>
            <input
              type="checkbox"
              checked={cropMode}
              onChange={() => setCropMode(!cropMode)}
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
            />
            Crop Mode
          </label>
        </div>
        <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
          <img
            src={previewDataUrl}
            alt="preview"
            style={{
              maxWidth: '100%',
              maxHeight: 400,
              display: 'block',
              transform: `rotate(${rotation}deg)`,
              borderRadius: 8,
            }}
          />
        </div>
        
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => applyRotation(-90)}
              style={{
                padding: '10px 16px',
                fontSize: '14px',
                background: '#7A4F2E',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              ⟲ Rotate Left
            </button>
            <button
              onClick={() => applyRotation(90)}
              style={{
                padding: '10px 16px',
                fontSize: '14px',
                background: '#7A4F2E',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Rotate Right ⟳
            </button>
          </div>
          
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={applyPreview}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                background: '#406C5E',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              ✓ Use Photo
            </button>
            <button
              onClick={cancelPreview}
              style={{
                padding: '10px 20px',
                fontSize: '14px',
                background: '#0C0E3A',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              ✕ Cancel
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '8px 0' }}>
        <strong style={{ fontSize: '16px' }}>Type:</strong>
        <label style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: 8, 
          padding: '8px 16px', 
          border: captureType === 'artifact' ? '2px solid #D9923B' : '2px solid #F3E8D0',
          borderRadius: 8,
          background: captureType === 'artifact' ? '#F3E8D0' : 'white',
          cursor: 'pointer',
          fontSize: '16px',
          fontWeight: captureType === 'artifact' ? 600 : 400,
          color: captureType === 'artifact' ? '#D9923B' : '#7A4F2E'
        }}>
          <input
            type="radio"
            name="captureType"
            value="artifact"
            checked={captureType === 'artifact'}
            onChange={() => setCaptureType('artifact')}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          Artifact
        </label>
        <label style={{ 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: 8, 
          padding: '8px 16px', 
          border: captureType === 'caption' ? '2px solid #D9923B' : '2px solid #F3E8D0',
          borderRadius: 8,
          background: captureType === 'caption' ? '#F3E8D0' : 'white',
          cursor: 'pointer',
          fontSize: '16px',
          fontWeight: captureType === 'caption' ? 600 : 400,
          color: captureType === 'caption' ? '#D9923B' : '#7A4F2E'
        }}>
          <input
            type="radio"
            name="captureType"
            value="caption"
            checked={captureType === 'caption'}
            onChange={() => setCaptureType('caption')}
            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
          />
          Caption
        </label>
      </div>

      {error && (
        <div style={{ 
          color: '#721c24', 
          padding: 12, 
          background: '#f8d7da', 
          border: '1px solid #f5c6cb',
          borderRadius: 6,
          whiteSpace: 'pre-wrap',
          fontSize: '14px',
          lineHeight: '1.5',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 8
        }}>
          <span style={{ flex: 1 }}>{error}</span>
          <button
            onClick={() => setError(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#721c24',
              cursor: 'pointer',
              fontSize: '20px',
              padding: 0,
              fontWeight: 'bold'
            }}
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input
            type="file"
            // Allow all images; HEIC will be auto-converted to JPEG
            accept="image/*"
            // Mobile hint to use rear camera
            capture="environment"
            onChange={onFileSelected}
            style={{ display: 'none' }}
          />
          <span style={{ 
            padding: '10px 20px', 
            fontSize: '16px',
            border: '2px solid #6c757d', 
            borderRadius: 6, 
            cursor: 'pointer',
            background: 'white',
            color: '#6c757d',
            fontWeight: 500,
            display: 'inline-block'
          }}>
            📁 Capture
          </span>
        </label>
        {onClose && (
          <button onClick={onClose} style={{ marginLeft: 'auto' }}>
            Close
          </button>
        )}
      </div>

    </div>
  )
}
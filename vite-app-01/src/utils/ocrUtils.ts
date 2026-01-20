// src/utils/ocrUtils.ts
import { createWorker } from 'tesseract.js'
import exifr from 'exifr'

let worker: any | null = null

const cdnConfigs = [
  {
    workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@v4.0.2/dist/worker.min.js',
    corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@v4.0.2/tesseract-core.wasm.js',
    langPath: 'https://tessdata.projectnaptha.com/4.0.0',
  },
  {
    workerPath: 'https://unpkg.com/tesseract.js@4.0.2/dist/worker.min.js',
    corePath: 'https://unpkg.com/tesseract.js-core@4.0.2/tesseract-core.wasm.js',
    langPath: 'https://tessdata.projectnaptha.com/4.0.0',
  },
]

async function ensureWorker() {
  if (worker) return worker
  const createWorkerAny: any = createWorker as any
  let lastErr: unknown
  for (const cfg of cdnConfigs) {
    try {
      const w = await createWorkerAny(cfg)
      await w.loadLanguage('eng')
      await w.initialize('eng')
      worker = w
      return worker
    } catch (e) {
      lastErr = e
      // try next CDN config
    }
  }
  throw lastErr ?? new Error('Failed to initialize OCR worker')
}

export async function parseCaption(imageUrl: string): Promise<string> {
  try {
    const w = await ensureWorker()
    // Prefer single block of text for captions (PSM 6)
    if (w.setParameters) {
      try {
        await w.setParameters({ tessedit_pageseg_mode: 6 } as any)
      } catch {}
    }
    const { data } = await w.recognize(imageUrl)
    return (data?.text as string) || ''
  } catch (workerErr) {
    // Fallback to non-worker recognize if worker init or recognition fails
    try {
      const mod: any = await import('tesseract.js')
      const result = await mod.recognize(imageUrl, 'eng', { logger: () => {} } as any)
      return (result?.data?.text as string) || ''
    } catch (fallbackErr) {
      throw fallbackErr
    }
  }
}

export async function warmupOCR(): Promise<void> {
  await ensureWorker()
}

export async function prepareImageForOCR(dataUrl: string, maxWidth = 1200): Promise<string> {
  // Downscale and grayscale the image to speed up OCR
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = dataUrl
  })
  const scale = Math.min(1, maxWidth / img.width)
  const width = Math.round(img.width * scale)
  const height = Math.round(img.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  // Boost contrast and grayscale to help OCR detect characters
  ctx.filter = 'contrast(150%) brightness(110%) grayscale(100%)'
  ctx.drawImage(img, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

export async function binarizeImageForOCR(dataUrl: string, threshold = 170): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = dataUrl
  })
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = imageData.data
  for (let i = 0; i < data.length; i += 4) {
    // Luminance
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    const v = y >= threshold ? 255 : 0
    data[i] = v
    data[i + 1] = v
    data[i + 2] = v
  }
  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

export async function normalizeOrientation(dataUrl: string): Promise<string> {
  // Convert dataURL to Blob to read EXIF
  const resp = await fetch(dataUrl)
  const blob = await resp.blob()
  let orientation: number | undefined
  try {
    // exifr returns orientation from IFD0 by default
    const meta: any = await exifr.parse(blob)
    orientation = meta?.Orientation
  } catch {
    orientation = undefined
  }
  if (!orientation || orientation === 1) return dataUrl
  const imageBitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const w = imageBitmap.width
  const h = imageBitmap.height
  // Handle common EXIF orientations (2-8)
  switch (orientation) {
    case 2: // horizontal flip
      canvas.width = w; canvas.height = h
      ctx.translate(w, 0); ctx.scale(-1, 1)
      break
    case 3: // 180
      canvas.width = w; canvas.height = h
      ctx.translate(w, h); ctx.rotate(Math.PI)
      break
    case 4: // vertical flip
      canvas.width = w; canvas.height = h
      ctx.translate(0, h); ctx.scale(1, -1)
      break
    case 5: // transpose
      canvas.width = h; canvas.height = w
      ctx.rotate(0.5 * Math.PI); ctx.scale(1, -1); ctx.translate(0, -h)
      break
    case 6: // 90 CW
      canvas.width = h; canvas.height = w
      ctx.rotate(0.5 * Math.PI); ctx.translate(0, -h)
      break
    case 7: // transverse
      canvas.width = h; canvas.height = w
      ctx.rotate(0.5 * Math.PI); ctx.scale(-1, 1); ctx.translate(-w, -h)
      break
    case 8: // 90 CCW
      canvas.width = h; canvas.height = w
      ctx.rotate(-0.5 * Math.PI); ctx.translate(-w, 0)
      break
    default:
      canvas.width = w; canvas.height = h
  }
  ctx.drawImage(imageBitmap, 0, 0)
  return canvas.toDataURL('image/jpeg', 0.9)
}
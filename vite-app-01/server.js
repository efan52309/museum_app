import express from 'express'
import multer from 'multer'
import cors from 'cors'
import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import os from 'os'

const execPromise = promisify(exec)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const upload = multer({ storage: multer.memoryStorage() })

app.use(cors())
app.use(express.json({ limit: '50mb' }))

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

// HEIC to JPEG conversion endpoint using Python
app.post('/api/convert-heic', upload.single('file'), async (req, res) => {
  let tempInputPath = null
  let tempOutputPath = null
  
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' })
    }

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    tempInputPath = path.join(os.tmpdir(), `${filename}.heic`)
    tempOutputPath = path.join(os.tmpdir(), `${filename}.jpg`)

    console.log(`Converting file: ${req.file.originalname} (${req.file.size} bytes)`)

    // Write temp file
    await fs.promises.writeFile(tempInputPath, req.file.buffer)

    // Try Python script with pillow-heif
    const pythonScript = path.join(__dirname, 'convert_heic.py')
    const command = `python3 "${pythonScript}" "${tempInputPath}" "${tempOutputPath}"`
    
    console.log('Running Python conversion...')
    await execPromise(command)
    console.log('✅ Python conversion succeeded')

    // Read converted file
    const jpegBuffer = await fs.promises.readFile(tempOutputPath)
    const base64 = jpegBuffer.toString('base64')
    const dataUrl = `data:image/jpeg;base64,${base64}`

    console.log(`✅ Successfully converted (${jpegBuffer.length} bytes)`)
    res.json({
      success: true,
      dataUrl,
      size: jpegBuffer.length,
    })
  } catch (error) {
    console.error('❌ Conversion error:', error)
    res.status(500).json({
      error: 'Conversion failed: ' + (error instanceof Error ? error.message : String(error)),
      hint: 'Install Python dependencies: pip3 install pillow pillow-heif'
    })
  } finally {
    // Clean up temp files
    if (tempInputPath) {
      try {
        await fs.promises.unlink(tempInputPath)
      } catch (e) {}
    }
    if (tempOutputPath) {
      try {
        await fs.promises.unlink(tempOutputPath)
      } catch (e) {}
    }
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`✅ HEIC Conversion Server running on http://localhost:${PORT}`)
  console.log('   Using Python script: convert_heic.py')
  console.log('   Dependencies: pip3 install pillow pillow-heif')
})


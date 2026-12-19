import 'dotenv/config'
import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.ADMIN_PORT || 3005
const DATA_DIR = path.join(__dirname, 'public', 'data')
let PASSWORD = process.env.ADMIN_PASSWORD
if (!PASSWORD) {
  console.error('ADMIN_PASSWORD must be set')
  process.exit(1)
}
const ALLOWED = new Set(['hero', 'work', 'testimonials', 'platforms', 'posts'])

app.use(express.json({ limit: '10mb' }))

function requireAuth(req, res, next) {
  if (req.headers['x-admin-password'] !== PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  next()
}

app.post('/api/change-password', requireAuth, (req, res) => {
  const { newPassword } = req.body
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters' })
  }
  if (/['\r\n]/.test(newPassword)) {
    return res.status(400).json({ error: "New password can't contain an apostrophe" })
  }
  try {
    const envPath = path.join(__dirname, '.env')
    let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : ''
    if (/^ADMIN_PASSWORD=.*/m.test(envContent)) {
      envContent = envContent.replace(/^ADMIN_PASSWORD=.*/m, () => `ADMIN_PASSWORD='${newPassword}'`)
    } else {
      envContent += `\nADMIN_PASSWORD='${newPassword}'`
    }
    fs.writeFileSync(envPath, envContent)
    PASSWORD = newPassword
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/auth', (req, res) => {
  req.body?.password === PASSWORD
    ? res.json({ ok: true })
    : res.status(401).json({ error: 'Wrong password' })
})

app.get('/api/data/:section', (req, res) => {
  if (!ALLOWED.has(req.params.section)) return res.status(400).end()
  const file = path.join(DATA_DIR, `${req.params.section}.json`)
  if (!fs.existsSync(file)) return res.status(404).end()
  try {
    res.json(JSON.parse(fs.readFileSync(file, 'utf8')))
  } catch {
    res.status(500).end()
  }
})

// Saves have their own address so Cloudflare Access can protect them;
// /api/data has to stay public for visitors.
app.put('/api/save/:section', requireAuth, (req, res) => {
  if (!ALLOWED.has(req.params.section)) return res.status(400).end()
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
    const file = path.join(DATA_DIR, `${req.params.section}.json`)
    fs.writeFileSync(file, JSON.stringify(req.body, null, 2))
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.post('/api/photo', requireAuth, (req, res) => {
  const { data, mimeType } = req.body
  if (!data || !mimeType) return res.status(400).json({ error: 'Missing data or mimeType' })
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }[mimeType]
  if (!ext) return res.status(400).json({ error: 'Photos must be JPG, PNG, WebP, GIF or AVIF' })
  const uploadsDir = path.join(__dirname, 'public', 'uploads')
  fs.mkdirSync(uploadsDir, { recursive: true })
  const filename = `tami-photo.${ext}`
  fs.writeFileSync(path.join(uploadsDir, filename), Buffer.from(data, 'base64'))
  res.json({ url: `/uploads/${filename}?t=${Date.now()}` })
})

app.listen(PORT, '127.0.0.1', () => console.log(`Admin API running on :${PORT}`))

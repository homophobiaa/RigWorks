// Offline catalog maintenance only. Node 22 + sharp, independent of the application build.
const fs = require('node:fs/promises')
const path = require('node:path')
const { createHash } = require('node:crypto')
const sharp = require('sharp')

const size = 896
const root = path.resolve(__dirname, '..')
const digest = data => createHash('sha256').update(data).digest('hex')

// Mask only the near-white studio sweep reachable from a border. A global colour
// key would erase white lettering, labels and bright interior hardware details.
async function optimize(bytes, threshold = 246) {
  // A lower per-image threshold is reserved for reviewed dark products with grey shadows.
  if (!Number.isInteger(threshold) || threshold < 145 || threshold > 255) throw Error('Invalid threshold')
  const { data, info: { width: w, height: h } } = await sharp(bytes, { limitInputPixels: 40000000 })
    .rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const queue = new Int32Array(w * h)
  const visited = new Uint8Array(w * h)
  let end = 0
  function visit(i) {
    if (visited[i]) return
    visited[i] = 1
    const j = i * 4
    const low = Math.min(data[j], data[j + 1], data[j + 2])
    if (data[j + 3] === 0 || low >= threshold) {
      data[j + 3] = 0
      queue[end++] = i
    } else if (low >= threshold - 21) {
      data[j + 3] = Math.min(data[j + 3], (threshold - low) * 12)
    }
  }
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1) }
  for (let k = 0; k < end; k++) {
    const i = queue[k]
    if (i % w) visit(i - 1)
    if (i % w !== w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i < (h - 1) * w) visit(i + w)
  }
  if (end < w * h * 0.06 || end > w * h * 0.98) throw Error('Review background before publishing')
  let left = w, top = h, right = 0, bottom = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[4 * (y * w + x) + 3] < 60) continue
    left = Math.min(left, x); top = Math.min(top, y)
    right = Math.max(right, x); bottom = Math.max(bottom, y)
  }
  const background = { r: 0, g: 0, b: 0, alpha: 0 }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize(size - 96, size - 96, { fit: 'contain', background })
    .extend({ top: 48, bottom: 48, left: 48, right: 48, background })
    .webp({ quality: 87, alphaQuality: 94, effort: 5 }).toBuffer()
}

async function acquire(sourceUrl) {
  const url = new URL(sourceUrl)
  if (![
    'https://cdna.pcpartpicker.com', 'https://cdn.noctua.at', 'https://lian-li.com',
    'https://www.thermalright.com', 'https://www.arctic.de', 'https://assets.corsair.com',
    'https://www.bequiet.com', 'https://phanteks.com',
  ].includes(url.origin)) throw Error('Review image origin')
  const result = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) })
  if (!result.ok) throw Error(url + ' returned ' + result.status)
  return Buffer.from(await result.arrayBuffer())
}

async function main() {
  const dir = path.join(root, 'backend/RigWorks.Api/wwwroot/api/catalog-images')
  await fs.mkdir(dir, { recursive: true })
  if (process.argv[2] === '--prepare') {
    const sourceUrl = process.argv[3]
    const backgroundThreshold = Number(process.argv[4] ?? 246)
    const original = await acquire(sourceUrl)
    const { width, height } = await sharp(original).metadata()
    if (Math.max(width, height) < 380) throw Error('Source too small')
    const bytes = await optimize(original, backgroundThreshold)
    const sha256 = digest(bytes)
    const image = {
      path: '/api/catalog-images/' + sha256 + '.webp', sourceUrl,
      widthPx: size, heightPx: size, bytes: bytes.length, sha256,
      originalSha256: digest(original), backgroundThreshold,
    }
    await fs.writeFile(path.join(dir, sha256 + '.webp'), bytes)
    console.log(JSON.stringify(image, null, 2))
    return
  }
  const manifest = JSON.parse(await fs.readFile(path.join(root, 'catalog/products.json'), 'utf8'))
  const pending = manifest.filter(row => row.image)
  let restored = 0
  async function worker() {
    while (pending.length) {
      const { image } = pending.pop()
      if (image.path !== '/api/catalog-images/' + image.sha256 + '.webp' || !/^[a-f0-9]{64}$/.test(image.sha256))
        throw Error('Invalid image key')
      const target = path.join(dir, path.basename(image.path))
      const existing = await fs.readFile(target).catch(e => { if (e.code !== 'ENOENT') throw e })
      if (existing && digest(existing) === image.sha256) continue
      const url = image.sourceUrl
      const bytes = await acquire(url)
      if (digest(bytes) !== image.originalSha256) throw Error('Source changed: ' + url)
      const output = await optimize(bytes, image.backgroundThreshold)
      if (digest(output) !== image.sha256) throw Error('Check processor version or review changed output: ' + url)
      await fs.writeFile(target, output)
      restored++
      await new Promise(resolve => setTimeout(resolve, 300))
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
  console.log('Restored ' + restored + ' catalog images')
}

module.exports = { optimize, digest, size }
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1 })

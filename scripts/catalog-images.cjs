// Offline catalog maintenance only. Node 22 + sharp, independent of the application build.
const fs = require('node:fs/promises')
const path = require('node:path')
const { createHash } = require('node:crypto')
const sharp = require('sharp')

const size = 896
const root = path.resolve(__dirname, '..')
const digest = data => createHash('sha256').update(data).digest('hex')

// Work on the existing matte, keeping the original for all neighbourhood
// decisions. Eight-way connectivity keeps diagonally attached leads intact.
function refineEdges(data, w, h, stats) {
  const count = w * h
  const offsets = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]
  const seen = new Uint8Array(count)
  const queue = new Int32Array(count)
  let debris = 0
  for (let i = 0; i < count; i++) {
    if (seen[i] || !data[4 * i + 3]) continue
    let end = 1, pale = true
    queue[0] = i
    seen[i] = 1
    for (let k = 0; k < end; k++) {
      const p = queue[k], j = p * 4
      const min = Math.min(data[j], data[j + 1], data[j + 2])
      if (min < 158 || Math.max(data[j], data[j + 1], data[j + 2]) - min > 32) pale = false
      for (const step of offsets) {
        const q = p + step
        if (q < 0 || q >= count || seen[q] || !data[q * 4 + 3] || Math.abs(q % w - p % w) > 1) continue
        seen[q] = 1
        queue[end++] = q
      }
    }
    if (!pale || end > Math.max(12, count * 0.00035)) continue
    for (let k = 0; k < end; k++) data[queue[k] * 4 + 3] = 0
    debris += end
  }

  // A second pixel of spill can survive JPEG compression. Look for an
  // outward path to clear space and two consistent opaque samples inward.
  // Limit correction to colours explained by mixing that surface with white.
  const source = Buffer.from(data)
  let refined = 0
  for (let i = 3 * w; i < count - 3 * w; i++) {
    const j = i * 4
    if (!source[j + 3] || i % w < 3 || i % w >= w - 3) continue
    const light = Math.min(source[j], source[j + 1], source[j + 2])
    if (light < 85) continue
    let best = 1
    for (const offset of offsets) {
      const d = 4 * offset
      if (source[j - d + 3] > 45 && (source[j - 2 * d + 3] > 20 ||
          Math.min(source[j - d], source[j - d + 1], source[j - d + 2]) < light - 10)) continue
      const a = j + d, b = a + d
      if (source[a + 3] < 245 || source[b + 3] < 245) continue
      const floor = Math.min(source[b], source[b + 1], source[b + 2])
      if (floor > 155 || light - floor < 46) continue
      const alpha = (255 - light) / (255 - floor)
      let consistent = true
      for (let c = 0; c < 3; c++) {
        const expected = 255 - alpha * (255 - source[b + c])
        if (Math.abs(source[a + c] - source[b + c]) > 45 ||
            Math.abs(source[j + c] - expected) > 16) consistent = false
      }
      if (consistent) best = Math.min(best, alpha)
    }
    if (best === 1) continue
    const coverage = Math.max(0.06, best)
    for (let c = 0; c < 3; c++)
      data[j + c] = Math.max(0, Math.round(255 - (255 - source[j + c]) / coverage))
    data[j + 3] = Math.round(source[j + 3] * coverage)
    refined++
  }
  stats.debris = debris
  stats.refined = refined
}

// Classify separate areas of the studio sweep before matting the boundary.
// Do not key every bright pixel. Transparent originals already have an artist's
// matte, and labels on boxed hardware can look just like enclosed white space.
function maskStudio(data, w, h, threshold, { openings, legacy, refine, stats }) {
  const count = w * h
  const queue = new Int32Array(count)
  const visited = new Uint8Array(count)
  const low = new Uint8Array(count)
  let transparent = 0
  for (let i = 0; i < count; i++) {
    const j = i * 4
    low[i] = Math.min(data[j], data[j + 1], data[j + 2])
    if (!data[j + 3]) transparent++
  }
  if (!legacy && transparent > count * 0.06) return transparent

  let end = 0
  function visit(i) {
    if (visited[i]) return
    visited[i] = 1
    const a = i * 4 + 3
    // A relaxed shadow threshold must not eat a warm or coloured housing.
    const neutral = Math.max(data[a - 3], data[a - 2], data[a - 1]) - low[i] <= 18
    if (!data[a] || (low[i] >= threshold && (legacy || neutral || low[i] >= 246))) {
      data[a] = 0
      queue[end++] = i
    } else if (legacy && low[i] >= threshold - 21) {
      data[a] = Math.min(data[a], (threshold - low[i]) * 12)
    }
  }
  function neighbors(i, fn) {
    if (i % w) fn(i - 1)
    if (i % w !== w - 1) fn(i + 1)
    if (i >= w) fn(i - w)
    if (i < count - w) fn(i + w)
  }
  for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1) }
  for (let k = 0; k < end; k++) neighbors(queue[k], visit)
  if (legacy) return end

  // A hole needs a broad, nearly pure white core and a distinct rim.
  // Leave narrow strokes, textured highlights and gradual white bevels intact.
  const exterior = end
  let removed = end
  if (openings) {
    // Pale fan frames cast less contrast than a radiator or chassis.
    const minContrast = openings === 'fan' ? 0.21 : 0.59
    let pure, edges, contrast, hub
    function collect(i) {
      if (low[i] < 232) {
        edges++
        // A saturated flare can have a white centre surrounded by colour.
        const j = 4 * i
        if (Math.max(data[j], data[j + 1], data[j + 2]) < 232) contrast++
      } else if (!visited[i]) {
        visited[i] = 1
        queue[end++] = i
      }
    }
    for (let i = 0; i < count; i++) {
      if (visited[i] || low[i] < 232) continue
      end = pure = edges = contrast = hub = 0
      collect(i)
      for (let k = 0; k < end; k++) {
        if (low[queue[k]] >= (threshold < 220 ? 235 : 248)) pure++
        // Keep central fan hub lettering, including solid white emblems.
        if (openings === 'fan' && Math.abs(queue[k] % w - w / 2) < w * 0.13 &&
            Math.abs(queue[k] / w - h / 2) < h * 0.13) hub++
        neighbors(queue[k], collect)
      }
      // Small, compact white openings at the corners of fan frames can be
      // well below the normal area cutoff. Keep this exception away from hubs.
      const mount = refine && openings === 'fan' &&
        Math.abs(i % w - w / 2) > w * 0.3 && Math.abs(i / w - h / 2) > h * 0.3 &&
        end >= 24 && end < count * 0.002 && pure > end * 0.82 &&
        contrast > edges * 0.55 && edges * edges < 34 * end
      if (mount) stats.mounts = (stats.mounts ?? 0) + 1
      if (!mount && (end < Math.max(50, count * 0.00015) || pure < end * 0.66 ||
          hub > end * 0.5 || end < edges * Math.max(1.5, Math.min(w, h) / 270) || contrast < edges * minContrast)) continue
      for (let k = 0; k < end; k++) data[queue[k] * 4 + 3] = 0
      removed += end
    }
  }
  stats.holes = removed - exterior

  // Estimate edge coverage from the next foreground sample along the
  // inward normal. Undo compositing on white in straight-alpha space.
  // Only process a one-pixel rim. Never erode a wire with no solid interior.
  let changed = 0
  for (let i = w + 1; i < count - w - 1; i++) {
    const j = i * 4
    if (!data[j + 3] || low[i] < 30 || i % w === 0 || i % w === w - 1) continue
    const dx = Number(data[j - 1] === 0) - Number(data[j + 7] === 0)
    const dy = Number(data[j - 4 * w + 3] === 0) - Number(data[j + 4 * w + 3] === 0)
    // Retain the old soft fringe on bright isolated pixels and JPEG specks
    // where opposite transparent neighbours cancel the estimated normal.
    const soft = Math.min(255, (threshold - low[i]) * 12)
    if (soft >= 0 && soft < 255 &&
        (!data[j - 1] || !data[j + 7] || !data[j - 4 * w + 3] || !data[j + 4 * w + 3]))
      data[j + 3] = Math.min(data[j + 3], soft)
    if (!dx && !dy) continue
    const inside = i + dx + dy * w
    if (!data[inside * 4 + 3] || low[i] - low[inside] < 20) continue
    const alpha = Math.max(0.04, (255 - low[i]) / (255 - low[inside]))
    for (let c = 0; c < 3; c++) data[j + c] = Math.max(0, Math.round(255 - (255 - data[j + c]) / alpha))
    data[j + 3] = Math.min(data[j + 3], Math.round(255 * alpha))
    changed++
  }
  stats.rim = changed
  return removed
}

function openingMode(category) {
  if (category === 'CaseFan') return 'fan'
  return category === 'CpuCooler' || category === 'Case'
}

async function optimize(bytes, threshold = 246, { openings = false, legacy = false, refine = true, stats = {} } = {}) {
  // A lower per-image threshold is reserved for reviewed dark products with grey shadows.
  if (!Number.isInteger(threshold) || threshold < 145 || threshold > 255) throw Error('Invalid threshold')
  const { data, info: { width: w, height: h } } = await sharp(bytes, { limitInputPixels: 40000000 })
    .rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const end = maskStudio(data, w, h, threshold, { openings, legacy, refine, stats })
  if (end < w * h * 0.06 || end > w * h * 0.98) throw Error('Review background before publishing')
  let left = w, top = h, right = 0, bottom = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[4 * (y * w + x) + 3] < 60) continue
    left = Math.min(left, x); top = Math.min(top, y)
    right = Math.max(right, x); bottom = Math.max(bottom, y)
  }
  // Measure framing before tidying the matte so detached specks cannot shift a product.
  if (refine && !legacy && stats.rim !== undefined) refineEdges(data, w, h, stats)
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
    const stats = {}
    const bytes = await optimize(original, backgroundThreshold, { openings: openingMode(process.argv[5]), stats })
    console.error('Enclosed pixels removed:', stats.holes ?? 0, 'Edge pixels adjusted:', stats.rim ?? 0,
      'Detached pixels removed:', stats.debris ?? 0, 'Fringe pixels refined:', stats.refined ?? 0)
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
      const { image, category } = pending.pop()
      if (image.path !== '/api/catalog-images/' + image.sha256 + '.webp' || !/^[a-f0-9]{64}$/.test(image.sha256))
        throw Error('Invalid image key')
      const target = path.join(dir, path.basename(image.path))
      const existing = await fs.readFile(target).catch(e => { if (e.code !== 'ENOENT') throw e })
      if (existing && digest(existing) === image.sha256) continue
      const url = image.sourceUrl
      const bytes = await acquire(url)
      if (digest(bytes) !== image.originalSha256) throw Error('Source changed: ' + url)
      let output = await optimize(bytes, image.backgroundThreshold, { openings: openingMode(category) })
      if (digest(output) !== image.sha256)
        output = await optimize(bytes, image.backgroundThreshold, { openings: openingMode(category), refine: false })
      // Retained cutouts use the original matte. The pinned digest decides
      // which version is acceptable, without adding runtime schema fields.
      if (digest(output) !== image.sha256)
        output = await optimize(bytes, image.backgroundThreshold, { legacy: true })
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

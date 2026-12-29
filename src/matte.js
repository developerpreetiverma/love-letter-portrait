// Cuts the person out of a photo, on this device.
import { blur, canvas, clamp, smooth } from './util.js'

let segmenter
function loadSegmenter() {
  segmenter ??= (async () => {
    const base = new URL('mediapipe/', document.baseURI).href
    await new Promise((ok, no) => {
      const s = document.createElement('script')
      s.src = base + 'selfie_segmentation.js'; s.onload = ok; s.onerror = () => no(new Error('model script'))
      document.head.append(s)
    })
    const seg = new window.SelfieSegmentation({ locateFile: (f) => base + f })
    seg.setOptions({ modelSelection: 0 })
    await seg.initialize()
    return seg
  })()
  segmenter.catch(() => { segmenter = undefined })
  return segmenter
}

async function personMask(src, w, h) {
  const seg = await loadSegmenter()
  const mask = await new Promise((ok, no) => {
    const timer = setTimeout(() => no(new Error('segmentation timed out')), 30000)
    seg.onResults((r) => {
      const c = canvas(w, h, true)
      c.g.drawImage(r.segmentationMask, 0, 0, w, h)
      clearTimeout(timer); ok(c.g.getImageData(0, 0, w, h).data)
    })
    seg.send({ image: src }).catch(no)
  })
  const out = new Float32Array(w * h)
  for (let i = 0; i < out.length; i++) out[i] = mask[i * 4 + 3] / 255
  return out
}

// Guided filter: snaps the model's soft, low resolution mask to real edges in the photo.
function guided(I, p, w, h, r, eps) {
  const n = w * h, mul = (a, b) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i] * b[i]; return o }
  const B = (a) => blur(a, w, h, r, 1)
  const mI = B(I), mp = B(p), cIp = B(mul(I, p)), cII = B(mul(I, I))
  const a = new Float32Array(n), b = new Float32Array(n)
  for (let i = 0; i < n; i++) { a[i] = (cIp[i] - mI[i] * mp[i]) / (cII[i] - mI[i] * mI[i] + eps); b[i] = mp[i] - a[i] * mI[i] }
  const ma = B(a), mb = B(b)
  for (let i = 0; i < n; i++) a[i] = ma[i] * I[i] + mb[i]
  return a
}

export async function cutOut(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height
  const k = Math.min(1, 1500 / Math.max(iw, ih)), W = Math.round(iw * k), H = Math.round(ih * k)
  const photo = canvas(W, H); photo.g.drawImage(img, 0, 0, W, H)
  const s = Math.min(1, 640 / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s)
  const small = canvas(w, h, true); small.g.drawImage(photo, 0, 0, w, h)
  const px = small.g.getImageData(0, 0, w, h).data

  let alpha = new Float32Array(w * h), clear = 0, found = true
  for (let i = 0; i < alpha.length; i++) { alpha[i] = px[i * 4 + 3] / 255; if (alpha[i] < 0.1) clear++ }
  if (clear < alpha.length * 0.04) { // no transparency of its own, so remove the background
    let sum = 0
    try {
      const raw = await personMask(small, w, h)
      const lum = new Float32Array(w * h)
      for (let i = 0; i < lum.length; i++) lum[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255
      const g = guided(lum, raw, w, h, 7, 0.0012)
      for (let i = 0; i < g.length; i++) { alpha[i] = smooth(0.3, 0.75, clamp(g[i] * 0.6 + raw[i] * 0.4)); sum += alpha[i] }
    } catch (e) { console.warn('Background removal unavailable:', e) }
    if (sum < alpha.length * 0.03) { // nobody found: keep the picture in a soft oval
      found = false
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const d = Math.hypot((x / w - 0.5) / 0.48, (y / h - 0.5) / 0.48)
        alpha[y * w + x] = 1 - smooth(0.86, 1, d)
      }
    }
  }

  let x0 = w, y0 = h, x1 = 0, y1 = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha[y * w + x] > 0.4) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  // A full-length photo keeps head and shoulders rather than shrinking the face.
  y1 = Math.min(y1, y0 + (x1 - x0) * 1.45)
  const m = canvas(w, h), md = m.g.createImageData(w, h)
  for (let i = 0; i < alpha.length; i++) md.data[i * 4 + 3] = alpha[i] * 255
  m.g.putImageData(md, 0, 0)
  photo.g.globalCompositeOperation = 'destination-in'; photo.g.imageSmoothingQuality = 'high'; photo.g.drawImage(m, 0, 0, W, H)
  const pad = 6, cx = Math.max(0, x0 - pad), cy = Math.max(0, y0 - pad)
  const cw = Math.min(w, x1 + pad) - cx, ch = Math.min(h, y1 + 1) - cy
  const out = canvas(cw / s, ch / s); out.g.drawImage(photo, -cx / s, -cy / s)
  return { image: out, found }
}

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const easeOut = (t) => 1 - (1 - t) ** 3
export function rng(seed = 7) {
  let s = seed >>> 0
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export function canvas(w, h, read = false) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  c.g = c.getContext('2d', read ? { willReadFrequently: true } : undefined)
  return c
}
// Separable box blur with clamped edges, cheap at any radius.
export function blur(src, w, h, r, passes = 2) {
  let a = Float32Array.from(src), b = new Float32Array(src.length)
  const n = 2 * r + 1
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0
      for (let k = -r; k <= r; k++) s += a[o + clamp(k, 0, w - 1)]
      for (let x = 0; x < w; x++) { b[o + x] = s / n; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)] }
    }
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let k = -r; k <= r; k++) s += b[clamp(k, 0, h - 1) * w + x]
      for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x] }
    }
  }
  return a
}

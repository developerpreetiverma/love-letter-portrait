// The background-removal model is served from this app, never from a CDN.
import { cpSync, mkdirSync, readdirSync } from 'node:fs'
const from = new URL('../node_modules/@mediapipe/selfie_segmentation/', import.meta.url)
const to = new URL('../public/mediapipe/', import.meta.url)
mkdirSync(to, { recursive: true })
for (const f of readdirSync(from)) {
  if (/^selfie_segmentation.*\.(js|wasm|tflite|binarypb|data)$/.test(f)) cpSync(new URL(f, from), new URL(f, to))
}

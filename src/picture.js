import { PAGE } from './letter.js'
import { blur, canvas, clamp } from './util.js'

const W = 1024, H = Math.round(W * PAGE.h / PAGE.w)
// Places the person on the page. The colours go in RGB, and a contrasty black and white copy goes in alpha.
export function preparePicture(person) {
  // centre the head: look at where the person is in the top third of the picture
  const tiny = canvas(64, 64, true); tiny.g.drawImage(person, 0, 0, 64, 64); const see = tiny.g.getImageData(0, 0, 64, 20).data; let sum = 0, count = 1e-6
  for (let i = 0; i < 64 * 20; i++) { const a = see[i * 4 + 3]; sum += (i % 64 + 0.5) * a; count += a }
  const c = canvas(W, H, true), g = c.g, s = Math.max(Math.min((W * 1.42) / person.width, (H * 1.12) / person.height), (H * 0.93) / person.height), w = person.width * s, h = person.height * s
  const x = clamp(W / 2 - (sum / count / 64) * w, Math.min(0, W - w), Math.max(0, W - w)), y = H * 0.07
  const soft = canvas(W, H); soft.g.filter = 'blur(16px)'; soft.g.globalAlpha = 0.75; soft.g.drawImage(person, x, y, w, h)
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(person, x, y, w, h)
  const d = g.getImageData(0, 0, W, H), n = W * H, lum = new Float32Array(n), who = soft.g.getImageData(0, 0, W, H).data
  for (let i = 0; i < n; i++) lum[i] = (d.data[i * 4] * 0.3 + d.data[i * 4 + 1] * 0.59 + d.data[i * 4 + 2] * 0.11) / 255
  const wide = blur(lum, W, H, 46), near = blur(lum, W, H, 2)
  const px = new Uint8Array(n * 4)
  for (let i = 0; i < n; i++) {
    const detail = lum[i] + (lum[i] - near[i]) * 1.1 + (lum[i] - wide[i]) * 0.25 // bring out the eyes, the smile and the hair
    const rim = clamp(who[i * 4 + 3] / 255 * 1.4) * 0.07, v = clamp(((detail - 0.06) / 0.86)) ** 1.25 + rim
    px[i * 4] = d.data[i * 4]; px[i * 4 + 1] = d.data[i * 4 + 1]; px[i * 4 + 2] = d.data[i * 4 + 2]; px[i * 4 + 3] = clamp(v) * 255
  }
  return { data: px, width: W, height: H }
}

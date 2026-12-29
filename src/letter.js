import { PHRASES } from './phrases.js'
import { rng } from './util.js'

// Lays the words out like a page of handwriting, and draws each phrase once into a shared picture.
export const COUNT = 7000
export const PAGE = { w: 1, h: 1.16 } // the size of the whole letter
const INK = 128, LINE = 196, WIDTH = 8192
const FONT = `600 ${INK}px "Cormorant Garamond", Georgia, "Noto Serif", "Kohinoor Devanagari", "Songti SC", serif`

export function drawPhrases() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = FONT
  let x = 0, y = 0
  const spots = PHRASES.map(([, words]) => { const w = Math.ceil(g.measureText(words).width) + 46; if (x + w > WIDTH) { x = 0; y += LINE } const s = { x, y, w }; x += w; return s })
  c.width = WIDTH; c.height = Math.ceil((y + LINE) / 4) * 4
  g.font = FONT; g.fillStyle = '#fff'; g.textBaseline = 'middle'
  spots.forEach((s, i) => g.fillText(PHRASES[i][1], s.x + 23, s.y + LINE / 2))
  return { sheet: c, spots: spots.map((s) => ({ u: s.x / c.width, v: 1 - (s.y + LINE) / c.height, du: s.w / c.width, dv: LINE / c.height, ratio: s.w / LINE })) }
}

// Finds the row height that makes exactly COUNT words fill the page.
export function layOut(spots) {
  const fill = (row) => {
    const R = rng(14), words = [], rows = Math.round(PAGE.h / row), step = PAGE.h / rows; let bag = []
    for (let r = 0; r < rows; r++) {
      let x = -PAGE.w / 2 - R() * row * 3; const y = PAGE.h / 2 - (r + 0.5) * step
      while (x < PAGE.w / 2) {
        if (!bag.length) bag = spots.map((_, i) => i).sort(() => R() - 0.5)
        const i = bag.pop(), size = 1.24, w = spots[i].ratio * step * size * 0.88
        words.push({ i, x: x + w / 2, y, w, h: step * size, seed: R() }); x += w * 0.985
      }
    }
    return words
  }
  let low = 0.004, high = 0.03
  for (let k = 0; k < 22; k++) { const mid = (low + high) / 2; if (fill(mid).length > COUNT) low = mid; else high = mid }
  // exactly COUNT: leave out the few words that hang furthest over the sides
  const words = fill(low).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, COUNT)
  // the word in the very middle is always "I love you"
  const middle = words.reduce((a, b) => (Math.hypot(b.x, b.y) + Math.abs(b.w - spots[0].ratio * b.h * 0.88) < Math.hypot(a.x, a.y) + Math.abs(a.w - spots[0].ratio * a.h * 0.88) ? b : a))
  middle.i = 0
  return { words, middle }
}

// An original illustrated sitter, so the app has something to paint before you add a photo.
import { canvas, lerp, rng } from './util.js'

export function demoPortrait() {
  const c = canvas(960, 1000), g = c.g, R = rng(42)
  const path = (d) => new Path2D(d)
  const grad = (x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([o, col]) => q.addColorStop(o, col)); return q }
  const soft = (x, y, r, col, sx = 1, sy = 1) => { g.save(); g.translate(x, y); g.scale(sx, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore() }
  g.lineCap = g.lineJoin = 'round'

  // Locks of hair between two guide curves
  const bez = (p, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]) }
  const locks = (a, b, n, wave = 9) => {
    for (let i = 0; i < n; i++) {
      const m = R(), P = a.map((q, k) => [lerp(q[0], b[k][0], m), lerp(q[1], b[k][1], m)]), ph = R() * 6, amp = wave * R(), tone = R()
      const shine = Math.exp(-(((m - 0.45) / 0.2) ** 2))
      const [r, gg, bb] = tone < 0.42 ? [38, 17, 22] : tone < 0.8 ? [82, 40, 38] : [132 + shine * 50, 72 + shine * 34, 56 + shine * 22]
      g.strokeStyle = `rgba(${r | 0},${gg | 0},${bb | 0},${lerp(0.35, 0.8, R())})`; g.lineWidth = lerp(1.2, 5, R() ** 2)
      g.beginPath(); for (let s = 0; s <= 24; s++) { const t = s / 24, [x, y] = bez(P, t), o = Math.sin(t * 7 + ph) * amp * t; s ? g.lineTo(x + o, y) : g.moveTo(x + o, y) } g.stroke()
    }
  }

  // Back hair
  g.fillStyle = grad(0, 60, 0, 1000, [0, '#4b2424'], [0.5, '#38191d'], [1, '#2a1119'])
  g.fill(path('M500 48 C330 30 218 150 214 330 C212 450 140 560 122 690 C104 810 60 880 78 1000 L892 1000 C908 880 850 800 838 690 C824 560 756 450 752 330 C746 150 660 40 500 48Z'))
  locks([[330, 120], [170, 330], [220, 640], [60, 1000]], [[430, 140], [330, 420], [360, 700], [330, 1000]], 260, 30)
  locks([[540, 130], [640, 420], [610, 700], [640, 1000]], [[640, 120], [800, 330], [750, 640], [905, 1000]], 260, 30)

  // Neck and shoulders
  g.save(); g.translate(0, -62); g.translate(482, 0); g.scale(1.12, 1); g.translate(-482, 0)
  g.fillStyle = grad(0, 640, 0, 960, [0, '#c97f63'], [0.35, '#e6a585'], [1, '#efb595'])
  g.fill(path('M405 610 C410 700 402 760 372 790 C330 822 280 838 232 868 L232 1080 L740 1080 L740 868 C690 838 634 822 592 790 C562 760 554 700 558 610Z'))
  soft(482, 700, 130, 'rgba(120,48,44,.55)', 0.85, 0.42)
  g.strokeStyle = 'rgba(160,82,66,.35)'; g.lineWidth = 5; g.stroke(path('M330 850 C380 846 430 858 464 884 M634 850 C584 846 534 858 500 884'))
  g.fillStyle = grad(0, 850, 0, 1000, [0, '#a2386f'], [1, '#561c56'])
  g.fill(path('M196 1080 C196 930 216 880 262 852 C320 940 400 966 482 966 C564 966 644 940 702 852 C750 880 768 930 768 1080Z'))
  g.lineWidth = 2.5; for (let i = 0; i < 46; i++) { const x = 205 + i * 12.2; g.strokeStyle = R() < 0.5 ? 'rgba(255,150,200,.28)' : 'rgba(50,8,50,.35)'; g.beginPath(); g.moveTo(x, 1080); g.quadraticCurveTo(x + (482 - x) * 0.05, 940, x + (482 - x) * 0.1, 896 + 90 * (1 - Math.abs(x - 482) / 290)); g.stroke() }

  g.restore()

  // Face
  const face = path('M482 170 C372 170 312 262 312 390 C312 520 366 618 430 664 C462 688 502 688 534 664 C598 618 652 520 652 390 C652 262 592 170 482 170Z')
  g.fillStyle = grad(330, 200, 640, 640, [0, '#ffd9bd'], [0.55, '#f7bd9b'], [1, '#dd9273']); g.fill(face)
  g.save(); g.clip(face)
  soft(312, 440, 130, 'rgba(190,98,76,.5)', 0.6, 1.8); soft(655, 440, 150, 'rgba(176,84,70,.6)', 0.65, 1.8); soft(482, 690, 120, 'rgba(188,96,76,.5)', 1.5, 0.45)
  soft(482, 190, 170, 'rgba(110,46,42,.55)', 1.2, 0.6)
  soft(382, 505, 74, 'rgba(255,100,104,.42)', 1, 0.75); soft(582, 505, 74, 'rgba(255,100,104,.42)', 1, 0.75)
  soft(470, 300, 95, 'rgba(255,244,226,.6)', 1.2, 0.7); soft(474, 460, 40, 'rgba(255,246,230,.6)', 0.4, 2.2); soft(480, 634, 34, 'rgba(255,240,222,.55)', 1.2, 0.7)
  g.restore()

  for (const s of [-1, 1]) { // eyes
    g.save(); g.translate(482 + s * 82, 414); g.scale(s, 1)
    soft(0, -12, 58, 'rgba(150,64,72,.45)', 1.05, 0.55)
    const eye = path('M-42 7 C-26 -23 16 -28 45 -5 C22 21 -20 23 -42 7Z')
    g.fillStyle = '#fff6f0'; g.fill(eye); g.save(); g.clip(eye); g.scale(s, 1)
    const ir = g.createRadialGradient(3, -2, 3, 3, -2, 22); ir.addColorStop(0, '#1b0c0c'); ir.addColorStop(0.4, '#1b0c0c'); ir.addColorStop(0.5, '#6d3a20'); ir.addColorStop(0.85, '#8d5630'); ir.addColorStop(1, '#341811')
    g.fillStyle = ir; g.beginPath(); g.arc(3, -2, 22, 0, 7); g.fill()
    g.fillStyle = 'rgba(70,20,30,.28)'; g.fillRect(-60, -30, 120, 15)
    g.fillStyle = '#fff'; g.beginPath(); g.arc(10, -10, 5.5, 0, 7); g.arc(-5, 6, 2.4, 0, 7); g.fill(); g.restore()
    g.strokeStyle = '#2a1016'; g.lineWidth = 6.5; g.stroke(path('M-42 6 C-26 -24 16 -29 48 -8'))
    g.lineWidth = 2; for (let i = 3; i < 9; i++) { const t = 0.3 + i * 0.085, x = lerp(-42, 48, t), y = -22 + (t - 0.55) ** 2 * 62; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5 + i, y - 5, x + 6 + i * 1.5, y - 8 - i * 0.4); g.stroke() }
    g.strokeStyle = 'rgba(110,44,44,.6)'; g.lineWidth = 2.5; g.stroke(path('M-36 13 C-16 25 22 23 43 0')); g.stroke(path('M-36 -18 C-18 -38 20 -42 46 -24'))
    g.fillStyle = '#40201f'; g.fill(path('M-48 -46 C-20 -70 24 -76 60 -50 C26 -62 -14 -57 -46 -34 C-53 -35 -54 -41 -48 -46Z'))
    g.restore()
  }
  g.strokeStyle = 'rgba(166,82,66,.55)'; g.lineWidth = 3.5; g.stroke(path('M456 420 C462 458 452 490 446 506')) // nose
  soft(482, 534, 34, 'rgba(158,70,60,.5)', 1.2, 0.35)
  g.strokeStyle = 'rgba(140,58,52,.75)'; g.lineWidth = 4; g.stroke(path('M444 512 C440 526 452 534 462 528 M520 512 C524 526 512 534 502 528 M468 533 C478 539 488 539 498 533'))

  g.fillStyle = '#7a1f34'; g.fill(path('M420 578 C450 580 514 580 544 578 C528 612 436 612 420 578Z')) // smile
  g.fillStyle = '#fffaf5'; g.fill(path('M430 580 C456 582 508 582 534 580 C518 598 446 598 430 580Z'))
  g.fillStyle = grad(0, 556, 0, 586, [0, '#c13c56'], [1, '#df5a6d']); g.fill(path('M412 577 C436 566 456 554 470 557 C478 559 486 559 494 557 C508 554 528 566 552 577 C524 584 440 584 412 577Z'))
  g.fillStyle = grad(0, 590, 0, 628, [0, '#f0708a'], [1, '#c23f58']); g.fill(path('M418 580 C440 602 524 602 546 580 C532 622 508 630 482 630 C456 630 432 622 418 580Z'))
  soft(482, 613, 22, 'rgba(255,225,225,.75)', 1.4, 0.35)

  // Front hair, falling from a side parting
  const L = path('M540 74 C390 40 250 140 236 330 C228 470 200 560 150 700 C120 790 130 850 96 930 C200 900 262 820 286 720 C306 640 300 560 312 470 C318 400 330 320 392 262 C450 212 510 170 540 74Z')
  const Q = path('M540 74 C660 58 728 170 732 330 C738 470 768 560 812 700 C836 790 832 850 872 930 C770 900 706 820 684 720 C664 640 668 560 654 470 C646 390 636 310 604 252 C576 206 548 150 540 74Z')
  for (const [shape, x0, x1] of [[L, 200, 480], [Q, 520, 760]]) { g.fillStyle = grad(x0, 100, x1, 700, [0, '#6a3630'], [0.5, '#4a2422'], [1, '#30151a']); g.fill(shape) }
  g.save(); g.clip(L); locks([[538, 74], [190, 70], [270, 520], [90, 940]], [[542, 90], [360, 270], [340, 560], [230, 900]], 240, 26); g.restore()
  g.save(); g.clip(Q); locks([[540, 74], [770, 50], [710, 520], [880, 940]], [[538, 90], [640, 300], [630, 560], [740, 900]], 230, 26); g.restore()
  for (const x of [330, 640]) { g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, 566, 8, 0, 7); g.fill(); g.fillStyle = '#fff4d6'; g.beginPath(); g.ellipse(x, 592, 8, 14, 0, 0, 7); g.fill() }
  return c
}

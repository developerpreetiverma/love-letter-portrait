import * as THREE from 'three'
import { demoPortrait } from './demo.js'
import { COUNT, drawPhrases, layOut, PAGE } from './letter.js'
import { cutOut } from './matte.js'
import { PHRASES } from './phrases.js'
import { preparePicture } from './picture.js'
import { clamp, lerp, smooth } from './util.js'

const $ = (id) => document.getElementById(id), view = $('scene')
let renderer
try { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, preserveDrawingBuffer: true }) } catch (e) { $('fallback').hidden = false; throw e }
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(new THREE.Color().setRGB(0.027, 0.02, 0.047, THREE.LinearSRGBColorSpace))
await document.fonts.load('italic 500 40px "Cormorant Garamond"')
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2, 2)

const { sheet, spots } = drawPhrases(), { words, middle } = layOut(spots)
const ink = new THREE.CanvasTexture(sheet); ink.minFilter = THREE.LinearMipmapLinearFilter; ink.anisotropy = 8
const photo = new THREE.DataTexture(new Uint8Array(4), 1, 1); photo.magFilter = THREE.LinearFilter; photo.minFilter = THREE.LinearFilter
const usePicture = (person) => { const p = preparePicture(person); photo.dispose(); photo.image = { data: p.data, width: p.width, height: p.height }; photo.needsUpdate = true }
usePicture(demoPortrait())

const uniforms = { ink: { value: ink }, photo: { value: photo }, time: { value: 0 }, portrait: { value: 0 }, near: { value: new THREE.Vector3(9, 9, 0.1) }, warm: { value: 0 }, ring: { value: new THREE.Vector3(9, 9, -9) } }
const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv)
const add = (name, size, f) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(words.flatMap(f)), size))
add('box', 4, (w) => [w.x, w.y, w.w, w.h]); add('cut', 4, (w) => { const s = spots[w.i]; return [s.u, s.v, s.du, s.dv] }); add('seed', 1, (w) => [w === middle ? 0 : w.seed * 0.98 + 0.02]); g.instanceCount = words.length

const letter = new THREE.Mesh(g, new THREE.ShaderMaterial({
  uniforms, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: /* glsl */ `
  attribute vec4 box, cut; attribute float seed; uniform float time, portrait, warm; uniform vec3 near, ring; varying vec2 vUv, vPage; varying float vSeed, vNear, vRing;
  void main() {
    float d = length(box.xy - near.xy); vNear = exp(-d * d / (near.z * near.z)) * warm; vSeed = seed;
    float age = time - ring.z, e = length(box.xy - ring.xy); vRing = exp(-pow((e - age * .42) * 26., 2.)) * exp(-age * 1.8) * step(0., age);
    float push = pow(near.z / .115, 3.) * vNear; // less when zoomed in, so words never pile up
    vec2 p = box.xy + position.xy * box.zw * (1. + push * .5 + vRing * .5); vPage = p;
    p += normalize(box.xy - near.xy + 1e-5) * push * .006 + vec2(sin(time * 1.3 + seed * 40.), cos(time * 1.1 + seed * 60.)) * push * .003; p.y += sin(p.x * 5. + time) * .0012 * portrait;
    vUv = cut.xy + uv * cut.zw; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.);
  }`,
  fragmentShader: /* glsl */ `
  uniform sampler2D ink, photo; uniform float portrait, time; varying vec2 vUv, vPage; varying float vSeed, vNear, vRing;
  void main() {
    float a = texture2D(ink, vUv, -.8).r; if (a < .01) discard;
    vec4 pic = texture2D(photo, vec2(vPage.x + .5, .5 - vPage.y / ${PAGE.h.toFixed(3)}));
    vec3 gold = vec3(1., .84, .50), pink = vec3(1., .52, .78), lilac = vec3(.80, .64, 1.);
    float k = fract(vSeed * 7.3); vec3 love = vSeed == 0. ? mix(gold, pink, smoothstep(-.010, .012, vPage.x)) * 1.1 : (k < .34 ? gold : k < .67 ? pink : lilac) * (.72 + .28 * fract(vSeed * 31.));
    float v = pic.a * .92 + .035; vec3 grey = vec3(v) * vec3(1., .985, .97);
    vec3 own = pic.rgb * 1.15 + vec3(.08, .02, .05);                      // her own colours come back near the cursor
    vec3 c = mix(love, grey, portrait) * mix(1., step(abs(vPage.x), .499), portrait); c = mix(c, own + pic.a * vec3(.12, .04, .06), clamp(vNear * 1.25, 0., 1.) * portrait); c += (vNear * .22 + vRing * .8) * mix(pink, gold, fract(vSeed * 3.)) * (.25 + pic.a) * portrait;
    gl_FragColor = vec4(c * a, 1.);
  }`,
}))
letter.frustumCulled = false
// A faint print of the photo under the ink keeps the face readable at a distance.
const under = new THREE.Mesh(new THREE.PlaneGeometry(PAGE.w, PAGE.h), new THREE.ShaderMaterial({ uniforms, depthTest: false, transparent: true, vertexShader: `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D photo; uniform float portrait, warm; uniform vec3 near; varying vec2 q; void main() { vec4 p = texture2D(photo, vec2(q.x + .5, .5 - q.y / ${PAGE.h.toFixed(3)})); float d = length(q - near.xy), n = exp(-d * d / (near.z * near.z)) * warm; gl_FragColor = vec4(mix(vec3(p.a) * .46, p.rgb * .62, n) * portrait + vec3(.027, .02, .047), 1.); }` }))
letter.renderOrder = 1; scene.add(under, letter)

let aspect = 1
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5)); renderer.setSize(innerWidth, innerHeight, false); aspect = innerWidth / innerHeight }
addEventListener('resize', resize); resize()

// The camera: how much of the page fits on screen, on a scale that feels even when zooming.
const CLOSE = middle.h * 2.5, WHOLE = () => (aspect > PAGE.w / PAGE.h ? Math.min(PAGE.h * 0.93, 0.96 / aspect * 1.18) : 1 / aspect * 0.98)
const OUT = 7.6
const cam = { x: middle.x, y: middle.y, h: CLOSE }, hand = { x: 0, y: 0, on: false }, spot = { x: 0, y: 0 }
const free = { zoom: 1, x: 0, y: 0 }
const toPage = (px, py) => [cam.x + (px / innerWidth - 0.5) * cam.h * aspect, cam.y + (0.5 - py / innerHeight) * cam.h]
let now = 0, picked = null, down = null
view.addEventListener('pointermove', (e) => { hand.px = e.clientX; hand.py = e.clientY; hand.on = true; if (down && e.buttons && free.zoom > 1.05) { free.x -= (e.movementX / innerWidth) * cam.h * aspect; free.y += (e.movementY / innerHeight) * cam.h } })
view.addEventListener('pointerdown', (e) => { down = true; hand.px = e.clientX; hand.py = e.clientY; hand.on = true; view.setPointerCapture(e.pointerId); uniforms.ring.value.set(...toPage(e.clientX, e.clientY), now) })
view.addEventListener('pointerup', () => { down = false }); view.addEventListener('pointerleave', () => { hand.on = false })
view.addEventListener('wheel', (e) => { // zoom into the words under the cursor
  e.preventDefault(); if (now < OUT) return
  const [x, y] = toPage(e.clientX, e.clientY), z = clamp(free.zoom * Math.exp(-e.deltaY * 0.0016), 1, 40), k = 1 - free.zoom / z
  free.x += (x - free.x) * k; free.y += (y - free.y) * k; free.zoom = z; if (z === 1) free.x = free.y = 0
}, { passive: false })

const LINES = [[2.2, 5.2, 'every line is i love you'], [6.4, 9.6, 'in a different language each time'], [10.8, 14.4, 'and together they are you']]
function draw(t, dt) {
  now = t; const whole = WHOLE(), k = smooth(1.1, OUT, t), out = k * k * (3 - 2 * k) * 0.35 + k * 0.65
  const want = { h: Math.exp(lerp(Math.log(CLOSE), Math.log(whole / free.zoom), out)), x: lerp(middle.x, free.x, smooth(0.2, 1, out)), y: lerp(middle.y, free.y, smooth(0.2, 1, out)) }
  const e = t < OUT ? 1 : 1 - Math.exp(-dt * 8); for (const i of ['h', 'x', 'y']) cam[i] += (want[i] - cam[i]) * e
  camera.left = (-cam.h * aspect) / 2; camera.right = -camera.left; camera.top = cam.h / 2; camera.bottom = -camera.top; camera.position.set(cam.x, cam.y, 1); camera.updateProjectionMatrix()
  const u = uniforms; u.time.value = t; u.portrait.value = smooth(0.62, 0.95, out)
  const live = hand.on && t > OUT; if (live) { const [x, y] = toPage(hand.px, hand.py), m = 1 - Math.exp(-dt * 10); spot.x += (x - spot.x) * m; spot.y += (y - spot.y) * m }
  u.warm.value += ((live ? 1 : 0) - u.warm.value) * (1 - Math.exp(-dt * 5)); u.near.value.set(spot.x, spot.y, 0.115 * Math.min(1, cam.h / whole + 0.25))
  const line = LINES.find(([a, b]) => t >= a && t < b); $('line').textContent = line?.[2] ?? ''; if (line) $('line').style.opacity = smooth(line[0], line[0] + 0.6, t) * (1 - smooth(line[1] - 0.6, line[1], t))
  picked = live ? words.reduce((a, b) => (Math.hypot((b.x - spot.x) / 3, b.y - spot.y) < Math.hypot((a.x - spot.x) / 3, a.y - spot.y) ? b : a)) : null
  $('tag').hidden = !picked
  if (picked) { const [name, text] = PHRASES[picked.i]; $('tag').firstChild.textContent = name; $('tag').lastChild.textContent = text; const w = $('tag').offsetWidth; $('tag').style.transform = `translate(${Math.min(innerWidth - w - 10, hand.px + 26)}px, ${Math.min(innerHeight - 50, hand.py + 26)}px)` }
  renderer.render(scene, camera)
}

let start = performance.now(), held = null, before = 0
const replay = () => { start = performance.now(); held = null; free.zoom = 1; free.x = free.y = 0; before = 0 }
$('replay').addEventListener('click', replay)
$('photo').addEventListener('change', async (e) => {
  const file = e.target.files[0]; if (!file) return
  $('status').textContent = 'Reading your photo'
  try { const img = await createImageBitmap(file); const { image } = await cutOut(img); usePicture(image); $('status').textContent = ''; replay() } catch (err) { console.warn(err); $('status').textContent = 'That file could not be read. Try a JPG or PNG photo.' }
  e.target.value = ''
})
$('save').addEventListener('click', () => view.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'love-letter.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000) }))
window.film = { seek(t) { held = t; before = t }, count: words.length, wanted: COUNT }
requestAnimationFrame(function loop(ms) { const t = held ?? Math.max(0, ms - start) / 1000; draw(t, clamp(t - before || 0.016, 0, 0.1)); before = t; requestAnimationFrame(loop) })

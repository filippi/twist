import * as T from 'three'
import { LEVELS, GEOMETRIES, ISO, neighbours, route, state, find, viewDir } from './logic.js'
import { place } from './shape.js'
import { Radiosity } from './radiosity.js'
import { makeFil } from './trait.js'

const $ = q => document.querySelector(q)
const canvas = $('canvas')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.toneMapping = T.ACESFilmicToneMapping
const scene = new T.Scene()
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)

const H = 0.26                                  // demi-épaisseur d'une dalle
const STEPS = 6                                 // marches d'un escalier
const lin = hex => new T.Color(hex).toArray()
const STONE = lin('#e8cfae'), STONE2 = lin('#cfa884'), SIDE = lin('#b9737a'), UNDER = lin('#8f8ac4')
const TRIM = lin('#d98c5f'), STARTC = lin('#63c7b8'), DOORC = lin('#ffc22e'), NONE = [0, 0, 0]

let level, index = 0, geo, az, el, span, pio, walking, won, radio, morph, quadsOf, mesh, drag
let clock = 0, surprise = 0, facing = 1, framed = null

// ---------------------------------------------------------------- maillage en coordonnées du niveau
function face(list, a, b, c, d, n, albedo, tile, side, emit = NONE) {
  // carreaux de la face a-b-c-d (coins en [u, v, h]), n x m
  const [nu, nv] = n, mix = (p, q, t) => p.map((x, k) => x + (q[k] - x) * t)
  const at = (i, j) => mix(mix(a, b, i / nu), mix(d, c, i / nu), j / nv)
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++)
    list.push({ p: [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], albedo, emit, tile, side })
}

// boîte [u0,u1]x[v0,v1]x[h0,h1], faces orientées vers l'extérieur
function box(list, u, v, h, albedos, tile, div = 3, emit = NONE, hidden = []) {
  const [u0, u1] = u, [v0, v1] = v, [h0, h1] = h, t = [div, div]
  const first = list.length
  face(list, [u0, v0, h1], [u0, v1, h1], [u1, v1, h1], [u1, v0, h1], t, albedos.top, tile, 1, emit)
  face(list, [u0, v0, h0], [u1, v0, h0], [u1, v1, h0], [u0, v1, h0], t, albedos.under, tile, -1, emit)
  if (albedos.trim) for (let k = first; k < list.length; k++) {
    const i = Math.floor((k - first) / div) % div, j = (k - first) % div
    if (i === 0 || j === 0 || i === div - 1 || j === div - 1) list[k].albedo = albedos.trim
  }
  const s = [div, 1]
  if (!hidden.includes('v-')) face(list, [u0, v0, h0], [u0, v0, h1], [u1, v0, h1], [u1, v0, h0], [1, div], albedos.side, tile, 0, emit)
  if (!hidden.includes('v+')) face(list, [u0, v1, h0], [u1, v1, h0], [u1, v1, h1], [u0, v1, h1], s, albedos.side, tile, 0, emit)
  if (!hidden.includes('u-')) face(list, [u0, v0, h0], [u0, v1, h0], [u0, v1, h1], [u0, v0, h1], s, albedos.side, tile, 0, emit)
  if (!hidden.includes('u+')) face(list, [u1, v0, h0], [u1, v0, h1], [u1, v1, h1], [u1, v1, h0], [1, div], albedos.side, tile, 0, emit)
}

function build() {
  const list = []
  level.tiles.forEach((t, i) => {
    const top = (t.u + t.v) % 2 ? STONE : STONE2
    const albedos = { top, under: UNDER, side: SIDE, trim: TRIM }
    const flat = (du, dv) => level.tiles.some(o => o.u === t.u + du && o.v === t.v + dv && o.e === t.e && !o.stair && !t.stair)
    const hidden = [['u-', -1, 0], ['u+', 1, 0], ['v-', 0, -1], ['v+', 0, 1]].filter(([, du, dv]) => flat(du, dv)).map(f => f[0])
    const u = [t.u - 0.5, t.u + 0.5], v = [t.v - 0.5, t.v + 0.5]
    if (t.stair) {
      // STEPS marches égales : la première part du palier bas, la dernière arrive au palier haut
      for (let k = 0; k < STEPS; k++) {
        const h = t.e + t.stair * (k + 1) / (STEPS + 1)
        box(list, [u[0] + k / STEPS, u[0] + (k + 1) / STEPS], v, [t.e - H, h], albedos, i, 2)
      }
    } else box(list, u, v, [t.e - H, t.e], albedos, i, 6, NONE, hidden)
  })
  // marques du départ et porte : cadre lumineux qui éclaire les dalles autour
  const mark = (p, color, door) => {
    const t = level.tiles[find(level, p.u, p.v)], s = p.s, h = (a, b) => [t.e + Math.min(a * s, b * s) - (s < 0 ? H : 0), t.e + Math.max(a * s, b * s) - (s < 0 ? H : 0)]
    const paint = c => ({ top: c, under: c, side: c })
    if (!door) return box(list, [p.u - 0.3, p.u + 0.3], [p.v - 0.3, p.v + 0.3], h(0.02, 0.07), paint(color), -1, 5, color.map(c => c * 0.6))
    const glow = [2.2, 1.0, 0.08], frame = paint(lin('#7a3d55'))
    for (const dv of [-0.36, 0.36]) box(list, [p.u + 0.22, p.u + 0.4], [p.v + dv - 0.09, p.v + dv + 0.09], h(0.002, 0.82), frame, -1, 2)
    box(list, [p.u + 0.22, p.u + 0.4], [p.v - 0.45, p.v + 0.45], h(0.82, 1.0), frame, -1, 2)
    box(list, [p.u + 0.28, p.u + 0.34], [p.v - 0.27, p.v + 0.27], h(0.002, 0.82), paint(color), -1, 2, glow)
  }
  // lanternes : de petites sources colorées qui peignent les dalles de leur lumière
  level.tiles.forEach((t, i) => {
    if (i % 3 !== 1 || t.stair) return
    const c = i % 9 === 1 ? [2.6, 0.12, 0.8] : i % 9 === 4 ? [0.05, 1.5, 1.9] : [2.4, 0.9, 0.03]
    const u = [t.u + 0.3, t.u + 0.4], v = [t.v - 0.42, t.v - 0.32]
    for (const s of level.geometries.length > 1 ? [1, -1] : [1]) {
      const base = s > 0 ? t.e : t.e - H
      const range = (a, b) => [Math.min(base + a * s, base + b * s), Math.max(base + a * s, base + b * s)]
      const paint = k => ({ top: k, under: k, side: k })
      box(list, u, v, range(0.002, 0.34), paint(lin('#5a3560')), -1, 1)
      box(list, [u[0] - 0.04, u[1] + 0.04], [v[0] - 0.04, v[1] + 0.04], range(0.34, 0.54), paint(lin('#ffffff')), -1, 1, c)
    }
  })
  mark(level.start, STARTC, false)
  mark(level.door, DOORC, true)
  return list
}

// ---------------------------------------------------------------- géométrie affichée et lumière
const worldQuads = (list, at) => list.map(q => ({ corners: q.p.map(at), albedo: q.albedo, emit: q.emit, q }))

// les replis retournent l'orientation de certaines faces : la normale doit sortir de la matière
const reversed = () => {
  const o = place(level, geo, 0, 0, 0)
  const du = place(level, geo, 0.01, 0, 0).sub(o), dv = place(level, geo, 0, 0.01, 0).sub(o), dh = place(level, geo, 0, 0, 0.01).sub(o)
  return du.cross(dv).dot(dh) > 0
}

function rebuild(from) {
  const list = quadsOf, flip = reversed()
  const oriented = worldQuads(list, p => place(level, geo, ...p))
  if (flip) oriented.forEach(q => q.corners.reverse())
  radio = new Radiosity(oriented)
  const target = new Float32Array(list.length * 18)
  list.forEach((q, i) => [0, 1, 2, 0, 2, 3].forEach((c, k) => place(level, geo, ...q.p[c]).toArray(target, i * 18 + k * 3)))
  if (!mesh || mesh.geometry.attributes.position.array.length !== target.length) {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose() }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(target.slice(), 3))
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(target.length), 3))
    mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  morph = from ? { from: mesh.geometry.attributes.position.array.slice(), to: target, t: 0 } : null
  if (!from) { mesh.geometry.attributes.position.array.set(target); mesh.geometry.attributes.position.needsUpdate = true }
  colour()
}

// couleurs aux sommets : moyenne des carreaux voisins d'une même face, pour une lumière lisse
function colour() {
  const sums = new Map(), keys = []
  radio.quads.forEach(w => w.corners.forEach(c => {
    const n = w.normal
    const key = `${c.x.toFixed(3)},${c.y.toFixed(3)},${c.z.toFixed(3)},${Math.round(n.x * 2)},${Math.round(n.y * 2)},${Math.round(n.z * 2)}`
    let s = sums.get(key)
    if (!s) sums.set(key, s = [0, 0, 0, 0])
    s[0] += w.light[0]; s[1] += w.light[1]; s[2] += w.light[2]; s[3]++
    keys.push(s)
  }))
  const out = mesh.geometry.attributes.color.array, flip = reversed()
  radio.quads.forEach((w, i) => [0, 1, 2, 0, 2, 3].forEach((c, k) => {
    const s = keys[i * 4 + (flip ? 3 - c : c)]
    const at = i * 18 + k * 3
    out[at] = s[0] / s[3]; out[at + 1] = s[1] / s[3]; out[at + 2] = s[2] / s[3]
  }))
  mesh.geometry.attributes.color.needsUpdate = true
}

// ---------------------------------------------------------------- Fil
// position et "haut" d'un point de dalle, dans la géométrie courante
function foot(u, v, e, s) {
  const h = e + (s > 0 ? 0 : -H)
  const p = place(level, geo, u, v, h)
  const up = place(level, geo, u, v, h + 0.05 * s).sub(p).normalize()
  return { p, up }
}
const height = t => t.e + (t.stair ? t.stair / 2 : 0)
const standing = (i, s) => { const t = level.tiles[i]; return foot(t.u, t.v, height(t), s) }

// ---------------------------------------------------------------- jeu
function load(n) {
  index = (n + LEVELS.length) % LEVELS.length
  level = LEVELS[index]
  geo = 'plan'
  ;({ az, el } = level.view)
  pio = { ...state(level, level.start), face: 0 }
  walking = []
  won = false
  framed = null
  quadsOf = build()
  if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null }
  rebuild(false)
  interfaceUpdate()
}

function setGeometry(g) {
  if (g === geo || walking.length || morph) return
  geo = g
  rebuild(true)
  surprise = 1
  chime([523, 659, 784, 1047])
  if (g !== 'plan') { el = Math.max(el, 0.62) }
  interfaceUpdate()
}

function walkTo(i, s) {
  if (walking.length || morph || won) return
  const path = route(level, geo, { i: pio.i, s: pio.s }, { i, s }, geo === 'plan' ? { az, el } : null)
  if (!path) return say('Aucun chemin… pour l’instant.')
  let from = { i: pio.i, s: pio.s }
  for (const node of path) { walking.push({ from, to: { i: node.i, s: node.s }, step: node.step, t: 0 }); from = node }
}

function pioAt() {
  const move = walking[0]
  if (!move) { const f = standing(pio.i, pio.s); return { ...f, forward: null } }
  const a = level.tiles[move.from.i], b = level.tiles[move.to.i], [du, dv] = move.step.dir
  const edgeHeight = a.e + (a.stair && du === 1 ? a.stair : 0)
  let p, up
  if (move.t < 0.5) {
    const k = move.t * 2
    ;({ p, up } = foot(a.u + du * 0.5 * k, a.v + dv * 0.5 * k, height(a) + (edgeHeight - height(a)) * k, move.from.s))
  } else {
    // seconde demi-case : on entre dans la dalle d'arrivée par le bord opposé
    const k = (move.t - 0.5) * 2, flip = move.to.s === move.from.s ? 1 : -1
    const back = b.e + (b.stair && du === -1 ? b.stair : 0)
    const ev = flip < 0 && dv !== 0 ? -dv : dv
    ;({ p, up } = foot(b.u - du * 0.5 * (1 - k), b.v - ev * 0.5 * (1 - k), back + (height(b) - back) * k, move.to.s))
  }
  const ahead = foot(a.u + du * 0.3, a.v + dv * 0.3, height(a), move.from.s).p.sub(standing(move.from.i, move.from.s).p)
  return { p, up, forward: ahead }
}

function arrive() {
  const d = state(level, level.door)
  if (pio.i === d.i && pio.s === d.s && !won) {
    won = true
    surprise = 1
    chime([659, 784, 988, 1319, 1568])
    interfaceUpdate()
  }
}

// ---------------------------------------------------------------- interface
let sound
function chime(notes) {
  sound ??= new (window.AudioContext || window.webkitAudioContext)()
  notes.forEach((f, i) => {
    const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * 0.09
    o.frequency.value = f
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.06, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2)
    o.connect(g).connect(sound.destination)
    o.start(t)
    o.stop(t + 1.3)
  })
}

let timer
function say(text) {
  $('#note').textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => { $('#note').textContent = '' }, 2600)
}

function interfaceUpdate() {
  $('#chapter').textContent = `Monde ${index + 1} / ${LEVELS.length}`
  $('h1').textContent = level.name
  $('#hint').textContent = won ? 'Fil a trouvé la porte.' : level.hint
  $('#next').hidden = !won
  $('#geometries').replaceChildren(...level.geometries.map(g => {
    const b = document.createElement('button')
    b.textContent = GEOMETRIES[g]
    b.className = g === geo ? 'on' : ''
    b.onclick = () => setGeometry(g)
    return b
  }))
  $('#geometries').hidden = level.geometries.length < 2
}

canvas.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY, az, el, moved: false }; canvas.setPointerCapture(e.pointerId) }
canvas.onpointermove = e => {
  if (!drag) return
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y
  if (Math.hypot(dx, dy) > 6) drag.moved = true
  if (drag.moved) {
    az = drag.az - dx * 0.008
    el = Math.max(-1.25, Math.min(1.35, drag.el + dy * 0.006))
  }
}
canvas.onpointerup = e => {
  if (drag && !drag.moved) {
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera)
    mesh.geometry.boundingSphere = null
    const hit = ray.intersectObject(mesh)[0]
    if (hit) {
      const q = quadsOf[Math.floor(hit.faceIndex / 2)]
      if (q.tile >= 0 && q.side) walkTo(q.tile, q.side)
      else if (q.tile < 0) walkTo(state(level, level.door).i, level.door.s)
    }
  }
  drag = null
}
$('#next').onclick = () => load(index + 1)
$('#previous').onclick = () => load(index - 1)
$('#skip').onclick = () => load(index + 1)
$('#again').onclick = () => load(index)

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight, false)
}
onresize = resize

function tick(dt) {
  clock += dt
  surprise = Math.max(0, surprise - dt * 0.9)
  if (morph) {
    morph.t = Math.min(1, morph.t + dt / 1.6)
    const k = morph.t * morph.t * (3 - 2 * morph.t), a = mesh.geometry.attributes.position.array
    for (let i = 0; i < a.length; i++) a[i] = morph.from[i] + (morph.to[i] - morph.from[i]) * k
    mesh.geometry.attributes.position.needsUpdate = true
    if (morph.t === 1) morph = null
  }
  // aimant : près de la vue isométrique, le raccord du premier monde s'ajuste exactement
  if (!drag && level.solution === 'plan') {
    const turn = Math.atan2(Math.sin(ISO.az - az), Math.cos(ISO.az - az))
    if (Math.abs(turn) < 0.11 && Math.abs(ISO.el - el) < 0.09) {
      az += turn * Math.min(1, dt * 7)
      el += (ISO.el - el) * Math.min(1, dt * 7)
    }
  }
  const move = walking[0]
  if (move) {
    move.t += dt * 3.2
    if (move.t >= 1) {
      pio.i = move.to.i; pio.s = move.to.s
      walking.shift()
      arrive()
    }
  }
}

const character = makeFil()
scene.add(character)

function draw() {
  const d = new T.Vector3(...viewDir(az, el))
  camera.position.copy(d).multiplyScalar(60)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const x = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), y = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  const a = mesh.geometry.attributes.position.array, v = new T.Vector3()
  for (let i = 0; i < a.length; i += 18) {
    v.fromArray(a, i)
    const px = v.dot(x), py = v.dot(y)
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
  }
  const r = innerWidth / innerHeight
  const want = [(x0 + x1) / 2, (y0 + y1) / 2 + 0.5, Math.max((x1 - x0 + 1.6) / 2 / r, (y1 - y0 + 3) / 2 / 0.66)]
  framed = framed && !walking.length ? framed.map((f, i) => f + (want[i] - f) * (drag ? 0.04 : 0.12)) : framed ?? want
  const [cx, cy, size] = framed
  Object.assign(camera, { left: cx - size * r, right: cx + size * r, top: cy + size, bottom: cy - size })
  camera.updateProjectionMatrix()

  const { p, up, forward } = pioAt()
  character.position.copy(p)
  // le trait reste face à nous, debout sur la surface
  const right = new T.Vector3().crossVectors(up, d).normalize()
  if (right.lengthSq() < 0.5) right.set(1, 0, 0).applyQuaternion(camera.quaternion)
  const front = new T.Vector3().crossVectors(right, up).normalize()
  character.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, front))
  if (forward) facing = forward.dot(right) < 0 ? -1 : 1
  character.userData.animate(clock, walking.length > 0, Math.min(1, surprise * 1.8), facing)
  character.visible = !morph
  renderer.render(scene, camera)
}

let last = 0
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  tick(dt)
  if (!morph && radio.step(drag ? 4 : 14)) colour()
  $('#light').textContent = radio.pass < radio.bounces ? `Lumière : rebond ${radio.pass + 1} / ${radio.bounces}` : ''
  draw()
}

resize()
load(Number(location.hash.slice(1)) || 0)
renderer.setAnimationLoop(frame)

// pour les essais automatiques
window.mondes = {
  load, setGeometry, walkTo, state, LEVELS, lumiere: () => radio.quads.map(w => ({ side: w.q ? w.q.side : quadsOf[radio.quads.indexOf(w)].side, l: w.light[0] + w.light[1] + w.light[2], y: w.normal.y, sun: w.sun })),
  view: (a, b) => { az = a; el = b },
  get vue() { return [az, el] },
  // position à l'écran du dessus d'une dalle, pour simuler un toucher
  ecran: (u, v, s = 1) => { const t = level.tiles[find(level, u, v)], p = foot(t.u, t.v, height(t), s).p.project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight] },
  go: () => { const d = state(level, level.door); walkTo(d.i, d.s) },
  get status() { return { index, geo, won, pio: { ...pio }, walking: walking.length, bounce: radio.pass, quads: radio.quads.length, morphing: !!morph } },
}

// Règles pures, sans rendu : dalles, recollements, raccords de perspective, niveaux.
// Une dalle est (u, v, e) : le long, en travers, altitude. On marche sur ses deux faces (s = ±1).
export const GEOMETRIES = { plan: 'Plan', anneau: 'Anneau', mobius: 'Möbius', sphere: 'Sphère', tore: 'Tore' }
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

// Vue du raccord parfait du premier chapitre : azimut 45°, élévation isométrique.
export const ISO = { az: Math.PI / 4, el: Math.atan(Math.SQRT1_2) }

export const viewDir = (az, el) => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]

const mod = (a, n) => ((a % n) + n) % n

// Recollement : où arrive-t-on en quittant la dalle (u, v) par la direction d ?
function glue(level, geo, u, v, s, d) {
  const { L, V = 6 } = level
  let nu = u + d[0], nv = v + d[1], ns = s
  if (geo === 'anneau') nu = mod(nu, L)
  if (geo === 'mobius' && (nu < 0 || nu >= L)) { nu = mod(nu, L); nv = -nv; ns = -s }
  if (geo === 'tore') { nu = mod(nu, L); nv = mod(nv, V) }
  if (geo === 'sphere') {
    nu = mod(nu, L)
    if (nv > 2 || nv < -3) { nv = v; nu = mod(u + L / 2, L) } // par-dessus le pôle
  }
  return [nu, nv, ns]
}

export const find = (level, u, v) => level.tiles.findIndex(t => t.u === u && t.v === v)

// Altitude d'une dalle sur le bord qui regarde dans la direction d (escaliers compris).
const edge = (t, d) => t.e + (t.stair && d[0] === 1 ? t.stair : 0)

// Voisins d'un état (dalle i, face s). view = {az, el} active les raccords de perspective.
export function neighbours(level, geo, i, s, view) {
  const t = level.tiles[i], out = []
  for (const d of DIRS) {
    const [nu, nv, ns] = glue(level, geo, t.u, t.v, s, d)
    const j = find(level, nu, nv)
    if (j >= 0 && j !== i) {
      const back = [-d[0], -d[1]]
      if (edge(t, d) === edge(level.tiles[j], back)) { out.push({ i: j, s: ns, dir: d }); continue }
    }
    if (geo === 'plan' && view && s === 1) {
      const k = seen(level, i, d, view)
      if (k >= 0) out.push({ i: k, s, dir: d, illusion: true })
    }
  }
  return out
}

// Raccord visuel : une dalle qui, à l'image, occupe exactement la case voisine.
export function seen(level, i, d, view, tolerance = 0.16) {
  const t = level.tiles[i], axis = viewDir(view.az, view.el)
  const from = [t.u + d[0], edge(t, d), t.v + d[1]]
  let best = -1, gap = tolerance
  level.tiles.forEach((o, j) => {
    if (j === i) return
    const delta = [o.u - from[0], edge(o, [-d[0], -d[1]]) - from[1], o.v - from[2]]
    const along = delta[0] * axis[0] + delta[1] * axis[1] + delta[2] * axis[2]
    const dist = Math.hypot(delta[0] - along * axis[0], delta[1] - along * axis[1], delta[2] - along * axis[2])
    if (dist < gap && Math.abs(along) > 0.5) { gap = dist; best = j }
  })
  return best
}

// Chemin le plus court vers (dalle, face), ou null.
export function route(level, geo, from, to, view) {
  const key = a => a.i + ':' + a.s
  const queue = [from], came = new Map([[key(from), null]])
  while (queue.length) {
    const a = queue.shift()
    if (a.i === to.i && a.s === to.s) {
      const path = []
      for (let p = a; p !== from; p = came.get(key(p)).prev) path.unshift({ ...p, step: came.get(key(p)).step })
      return path
    }
    for (const n of neighbours(level, geo, a.i, a.s, view)) {
      const next = { i: n.i, s: n.s }
      if (!came.has(key(next))) { came.set(key(next), { prev: a, step: n }); queue.push(next) }
    }
  }
  return null
}

const row = (us, v = 0, e = 0) => us.map(u => ({ u, v, e }))
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k)

// La seconde moitié est décalée de (k, k, k) : invisible seulement dans l'axe isométrique.
const K = 3

export const LEVELS = [
  {
    name: 'Le pont qui n’existe pas', hint: 'Tourne le monde jusqu’à ce que les deux chemins se touchent.',
    geometries: ['plan'], L: 9, view: { az: -0.35, el: 0.62 },
    tiles: [...row([0, 1]), { u: 2, v: 0, e: 0, stair: 1 }, ...row([3], 0, 1),
      ...span(4, 7).map(u => ({ u: u + K, v: K, e: 1 + K }))],
    start: { u: 0, v: 0, s: 1 }, door: { u: 7 + K, v: K, s: 1 }, solution: 'plan',
  },
  {
    name: 'La boucle', hint: 'Un grand vide… mais un ruban peut se refermer.',
    geometries: ['plan', 'anneau'], L: 14, view: ISO,
    tiles: row([...span(0, 5), ...span(8, 13)]),
    start: { u: 3, v: 0, s: 1 }, door: { u: 10, v: 0, s: 1 }, solution: 'anneau',
  },
  {
    name: 'La porte sous tes pieds', hint: 'La porte est sur l’autre face. Une face, vraiment ?',
    geometries: ['plan', 'anneau', 'mobius'], L: 18, view: { az: 0.5, el: 0.72 },
    tiles: row(span(0, 17)),
    start: { u: 4, v: 0, s: 1 }, door: { u: 4, v: 0, s: -1 }, solution: 'mobius',
  },
  {
    name: 'Par-dessus le pôle', hint: 'Sur une boule, monter assez loin fait redescendre ailleurs.',
    geometries: ['plan', 'anneau', 'mobius', 'sphere'], L: 12, view: { az: 0.3, el: 0.75 },
    tiles: [...span(0, 2).map(v => ({ u: 0, v, e: 0 })), ...span(0, 2).map(v => ({ u: 6, v, e: 0 })),
      ...row([1, 11]), ...row([5, 7])],
    start: { u: 0, v: 0, s: 1 }, door: { u: 6, v: 0, s: 1 }, solution: 'sphere',
  },
  {
    name: 'Le monde sans bord', hint: 'Partir par le bas pour revenir par le haut.',
    geometries: ['plan', 'anneau', 'mobius', 'sphere', 'tore'], L: 12, V: 6, view: { az: 0.6, el: 0.7 },
    tiles: [...row(span(0, 3)), { u: 3, v: 5, e: 0 }, { u: 3, v: 4, e: 0 }, ...row(span(4, 8), 4),
      { u: 8, v: 3, e: 0 }, { u: 8, v: 2, e: 0 }],
    start: { u: 0, v: 0, s: 1 }, door: { u: 8, v: 2, s: 1 }, solution: 'tore',
  },
]

export const state = (level, p) => ({ i: find(level, p.u, p.v), s: p.s })

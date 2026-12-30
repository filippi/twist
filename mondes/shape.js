// Les repliements : (u, v, h) du niveau vers l'espace.
import { Vector3 } from 'three'

const TAU = Math.PI * 2
const V3 = (x, y, z) => new Vector3(x, y, z)

export function place(level, geo, u, v, h) {
  const L = level.L, mid = (L - 1) / 2
  if (geo === 'plan') return V3(u - centre(level)[0], h - centre(level)[1], v - centre(level)[2])
  const a = TAU * u / L
  if (geo === 'anneau') {
    const R = L / TAU
    return V3((R + v) * Math.sin(a), h, (R + v) * Math.cos(a))
  }
  if (geo === 'mobius') {
    const R = L / TAU, f = a / 2, c = Math.cos(f), s = Math.sin(f)
    const r = R + v * c - h * s
    return V3(r * Math.sin(a), v * s + h * c, r * Math.cos(a))
  }
  if (geo === 'sphere') {
    const lat = (v + 0.5) * TAU / L, r = L / TAU + h
    return V3(r * Math.cos(lat) * Math.sin(a), r * Math.sin(lat), r * Math.cos(lat) * Math.cos(a))
  }
  const b = TAU * v / (level.V || 6), R = L / TAU + 0.7, r = (level.V || 6) / TAU + 0.25 + h
  return V3((R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.cos(a))
}

const centres = new WeakMap()
function centre(level) {
  if (!centres.has(level)) {
    const range = k => (Math.min(...level.tiles.map(t => t[k])) + Math.max(...level.tiles.map(t => t[k]))) / 2
    centres.set(level, [range('u'), range('e'), range('v')])
  }
  return centres.get(level)
}

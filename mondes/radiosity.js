// Radiosité par rassemblement : chaque carreau lance des rayons sur l'hémisphère,
// reçoit le ciel, le soleil et la lumière renvoyée par les autres carreaux, rebond après rebond.
import { BufferGeometry, BufferAttribute, Ray, Vector3, DoubleSide } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

const SUN = new Vector3(-0.45, 0.8, 0.35).normalize()
const SUN_LIGHT = [1.05, 0.72, 0.46]

export function sky(dy) {
  const t = Math.max(0, Math.min(1, dy * 0.5 + 0.5))
  return [0.62 - 0.48 * t, 0.3 - 0.12 * t, 0.36 + 0.26 * t]
}

function halton(i, base) {
  let f = 1, r = 0
  while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base) }
  return r
}

export class Radiosity {
  // quads : { corners:[4 Vector3], albedo:[3], emit:[3] }
  constructor(quads, rays = 144, bounces = 4) {
    this.quads = quads
    this.rays = rays
    this.bounces = bounces
    const pos = new Float32Array(quads.length * 18)
    quads.forEach((q, i) => [0, 1, 2, 0, 2, 3].forEach((c, k) => q.corners[c].toArray(pos, i * 18 + k * 3)))
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setIndex([...Array(quads.length * 6).keys()])
    this.bvh = new MeshBVH(g)
    this.index = g.index.array                       // le BVH réordonne les triangles
    this.ray = new Ray()
    for (const q of quads) {
      const [a, b, c, d] = q.corners
      q.centre = new Vector3().add(a).add(b).add(c).add(d).multiplyScalar(0.25)
      q.normal = new Vector3().subVectors(c, a).cross(new Vector3().subVectors(d, b)).normalize()
      q.tangent = new Vector3().subVectors(b, a).normalize()
      q.bitangent = new Vector3().crossVectors(q.normal, q.tangent)
      // sur la diagonale du carreau : elle appartient à ses deux triangles, même s'il est vrillé
      q.origin = new Vector3().addVectors(a, c).multiplyScalar(0.5).addScaledVector(q.normal, 0.006)
      q.sun = 0
      const facing = q.normal.dot(SUN)
      if (facing > 0) {
        this.ray.origin.copy(q.origin)
        this.ray.direction.copy(SUN)
        if (!this.bvh.raycastFirst(this.ray, DoubleSide)) q.sun = facing
      }
      // première image : lumière directe seule
      const amb = sky(q.normal.y)
      q.direct = [0, 1, 2].map(k => q.emit[k] + q.albedo[k] * SUN_LIGHT[k] * q.sun)
      q.light = [0, 1, 2].map(k => q.direct[k] + q.albedo[k] * amb[k] * 0.55)
      q.next = [0, 0, 0]
    }
    this.pass = 0
    this.cursor = 0
    this.sample = []
    for (let i = 0; i < rays; i++) {
      const r = Math.sqrt(halton(i + 1, 2)), a = 2 * Math.PI * halton(i + 1, 3)
      this.sample.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)])
    }
  }

  // Travaille au plus `budget` millisecondes ; vrai quand un rebond complet vient de finir.
  step(budget = 12) {
    if (this.pass >= this.bounces) return false
    const end = performance.now() + budget, { ray, quads } = this, dir = ray.direction
    while (this.cursor < quads.length) {
      const q = quads[this.cursor++]
      let r = 0, g = 0, b = 0
      ray.origin.copy(q.origin)
      for (const [x, y, z] of this.sample) {
        dir.set(0, 0, 0).addScaledVector(q.tangent, x).addScaledVector(q.bitangent, y).addScaledVector(q.normal, z)
        const hit = this.bvh.raycastFirst(ray, DoubleSide)
        if (!hit) { const s = sky(dir.y); r += s[0]; g += s[1]; b += s[2]; continue }
        const other = quads[Math.floor(this.index[hit.faceIndex * 3] / 6)]
        if (other.normal.dot(dir) < 0) { r += other.light[0]; g += other.light[1]; b += other.light[2] }
      }
      q.next[0] = q.direct[0] + q.albedo[0] * r / this.rays
      q.next[1] = q.direct[1] + q.albedo[1] * g / this.rays
      q.next[2] = q.direct[2] + q.albedo[2] * b / this.rays
      if (performance.now() > end) return false
    }
    for (const q of quads) { const t = q.light; q.light = q.next; q.next = t }
    this.cursor = 0
    this.pass++
    return true
  }
}

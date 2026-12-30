// Fil : un personnage dessiné d'un seul trait, qui sort du sol et y retourne.
import * as T from 'three'

const INK = new T.MeshBasicMaterial({ color: '#241c4f' })
const CHALK = new T.MeshBasicMaterial({ color: '#ffffff' })

// Le trait, du sol de gauche au sol de droite. pas : phase de marche ; wow : surprise (0..1).
function stroke(t, pas, wow, walking) {
  const sway = Math.sin(t * 2.2) * 0.015
  const lift = k => walking ? Math.max(0, Math.sin(pas + k)) * 0.11 : 0
  const step = k => walking ? Math.cos(pas + k) * 0.11 : 0
  const hop = walking ? Math.abs(Math.sin(pas)) * 0.035 : 0
  const y = v => v * (1 + 0.14 * wow) + hop
  const P = (x, v) => new T.Vector3(x + sway * v, v === 0 ? 0 : y(v), 0)
  const L = step(0), R = step(Math.PI), hl = lift(0), hr = lift(Math.PI)
  const arm = 0.5 + 0.34 * wow + (walking ? Math.sin(pas) * 0.04 : 0)
  // mèche : spirale au repos, point d'exclamation quand il est surpris
  const curl = [[0.02, 1.1], [-0.05, 1.19], [-0.12, 1.15], [-0.09, 1.08], [-0.04, 1.1]]
  const bang = [[-0.02, 1.16], [-0.01, 1.34], [0.0, 1.5], [0.015, 1.33], [0.01, 1.14]]
  const tuft = curl.map(([x, v], i) => P(x + (bang[i][0] - x) * wow, v + (bang[i][1] - v) * wow))
  return [
    new T.Vector3(-0.62, 0.012, 0), new T.Vector3(-0.3 + L, 0.012, 0),
    new T.Vector3(-0.14 + L, hl + 0.012, 0), P(-0.09 + L * 0.5, 0.17), P(-0.07, 0.31),
    P(-0.17, 0.44), P(-0.16, 0.57), P(-0.25, 0.7), P(-0.24, 0.88), P(-0.11, 0.99), P(0.0, 1.01),
    ...tuft, P(0.1, 1.0), P(0.23, 0.87), P(0.22, 0.71), P(0.09, 0.61),
    P(0.2, 0.53), P(0.34, arm), P(0.43, arm + 0.04), P(0.41, arm - 0.06), P(0.31, arm - 0.04), P(0.11, 0.45),
    P(0.11, 0.31), P(0.09 + R * 0.5, 0.17),
    new T.Vector3(0.08 + R, hr + 0.012, 0), new T.Vector3(0.24 + R, hr + 0.012, 0), new T.Vector3(0.62, 0.012, 0),
  ]
}

export function makeFil() {
  const group = new T.Group(), flip = new T.Group()
  group.add(flip)
  const under = new T.Mesh(new T.BufferGeometry(), INK), line = new T.Mesh(new T.BufferGeometry(), CHALK)
  under.position.z = -0.11
  flip.add(under, line)
  const dot = (r, material, x, y, z) => {
    const m = new T.Mesh(new T.CircleGeometry(r, 24), material)
    m.position.set(x, y, z)
    flip.add(m)
    return m
  }
  const eyes = [-0.075, 0.075].map(x => [dot(0.066, INK, x, 0.83, 0.02), dot(0.047, CHALK, x, 0.83, 0.025), dot(0.027, INK, x + 0.012, 0.83, 0.03)])
  const mouth = dot(0.034, INK, 0.01, 0.715, 0.02)
  group.scale.setScalar(1.5)
  group.userData.animate = (t, walking, wow, facing) => {
    const curve = new T.CatmullRomCurve3(stroke(t, t * 13, wow, walking), false, 'centripetal')
    for (const [mesh, radius] of [[under, 0.062], [line, 0.032]]) {
      mesh.geometry.dispose()
      mesh.geometry = new T.TubeGeometry(curve, 260, radius, 8)
    }
    flip.scale.x = facing
    const blink = t % 3.3 < 0.13
    const up = (0.83 * (1 + 0.14 * wow)) + (walking ? Math.abs(Math.sin(t * 13)) * 0.035 : 0)
    eyes.forEach(parts => parts.forEach(m => { m.position.y = up; m.scale.set(1 + 0.5 * wow, blink ? 0.14 : 1 + 0.5 * wow, 1) }))
    mouth.position.y = up - 0.12
    mouth.scale.set(0.6 + wow * 0.6, 0.22 + wow, 1)
  }
  return group
}

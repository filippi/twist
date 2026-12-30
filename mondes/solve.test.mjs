// node solve.test.mjs : chaque niveau se résout dans sa géométrie, et dans aucune autre proposée.
import { LEVELS, ISO, route, state } from './logic.js'
let failed = 0
const check = (ok, message) => { if (!ok) failed++; console.log(ok ? 'ok ' : 'ÉCHEC ', message) }

for (const level of LEVELS) {
  const from = state(level, level.start), to = state(level, level.door)
  check(from.i >= 0 && to.i >= 0, `${level.name} : départ et porte posés`)
  check(new Set(level.tiles.map(t => t.u + ',' + t.v)).size === level.tiles.length, `${level.name} : dalles uniques`)
  for (const geo of level.geometries) {
    if (level.solution === 'plan') {
      check(!route(level, geo, from, to, level.view), `${level.name} : bloqué à la vue de départ`)
      check(!!route(level, geo, from, to, ISO), `${level.name} : résolu à la vue isométrique`)
    } else {
      const solved = !!route(level, geo, from, to, null)
      check(solved === (geo === level.solution), `${level.name} : ${geo} ${solved ? 'ouvre' : 'ferme'} le passage`)
    }
  }
}
process.exit(failed ? 1 : 0)

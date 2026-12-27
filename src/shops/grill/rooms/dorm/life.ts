// (item 1960, the owner's 「整體很生活化」) The things of those living upstairs (blender/dormlife.py's one model, one picture for all of it): what stands in the
// room (the low shelf of books, comics and snacks under the window, the game console, the towels' rack with the washing's basket, the vacuum's dock, the
// rota on the wall) goes in with the room's own pieces and is merged with them; what's taken up and put back is kept here by its name, its shape and its
// ink line, for what they hold (rooms/dorm/held) and what lies about till someone takes it (rooms/dorm/LooseThings).
import * as THREE from 'three'
import { inkTogether } from '@/scene/render/inkHull'

export const LIFE_URL = import.meta.env.BASE_URL + 'models/dormLife.glb'
/** what's part of the room, merged with it */
const STANDS = ['LifeShelf', 'LifeRack', 'LifeConsole', 'LifeConsoleLight']
/** a line round what's in their hands (their figure's units), and round what lies about (the room's metres) */
const HELD_LINE = 0.0021, ROOM_LINE = 0.0016

export type LifePart = { geo: THREE.BufferGeometry; ink: THREE.Mesh }
export type Life = {
  /** what stands in the room, for the room's own pass over its materials, its lines and its merges */
  stands: THREE.Object3D[]
  /** a thing's shape by its node's name, about its own middle (what lies about, where it lies in the room), and its line */
  part: (name: string, room?: boolean) => LifePart | null
  names: readonly string[]
  dispose: () => void
}
export function lifeOf(scene: THREE.Object3D): Life {
  const root = scene.getObjectByName('LifeRoot') ?? scene, by = new Map<string, THREE.Mesh>(), made = new Map<string, LifePart>()
  for (const o of root.children) if ((o as THREE.Mesh).isMesh) by.set(o.name, o as THREE.Mesh)
  return {
    stands: STANDS.flatMap((n) => { const m = by.get(n); return m ? [m.clone()] : [] }),
    names: [...by.keys()],
    part(name, room = false) {
      const key = room ? `${name}@` : name, had = made.get(key), m = by.get(name)
      if (had || !m) return had ?? null
      // (where it lies in the room: its place in the model put into its shape)
      m.updateMatrix()
      const geo = room ? m.geometry.clone().applyMatrix4(m.matrix) : m.geometry
      const one = new THREE.Mesh(geo), ink = inkTogether([one], { width: room ? ROOM_LINE : HELD_LINE, weld: true })!
      const p = { geo, ink }
      made.set(key, p)
      return p
    },
    // (its shapes let go of the graphics card with the room; the loader's own are sent up again as it's next gone up to)
    dispose() { for (const p of made.values()) { p.geo.dispose(); p.ink.geometry.dispose() } for (const m of by.values()) m.geometry.dispose() },
  }
}

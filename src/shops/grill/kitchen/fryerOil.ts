// The fryer's oil at work (item 1971, the owner's 「油炸台模型看起來太陽春簡陋，請重新做過。」): still as glass till something's let down into it, boiling round that then, big bubbles
// over small ones, less as what's in it dries; and what drips off a basket as it's lifted out and hung up. In the fryer's own frame (blender/fryer.py's: metres, 0 the counter's
// top). Two draws while it boils, one while it drips, none the rest of the time.
import * as THREE from 'three'

/** the bubbles' picture: rings of all sizes, a glint on each, over and over whichever way it's laid (made once) */
let picture: THREE.CanvasTexture | null = null
function bubbles() {
  if (picture) return picture
  const n = 256, c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d')!
  let seed = 1971
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
  for (let i = 0; i < 74; i++) {
    const r = 5 + 21 * rnd() ** 2.4, x = rnd() * n, y = rnd() * n
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      if (x + dx < -r - 4 || x + dx > n + r + 4 || y + dy < -r - 4 || y + dy > n + r + 4) continue
      g.beginPath(); g.arc(x + dx, y + dy, r, 0, 2 * Math.PI)
      g.fillStyle = 'rgba(255, 226, 150, 0.22)'; g.fill()
      g.lineWidth = Math.max(2, r * 0.2); g.strokeStyle = 'rgba(255, 240, 196, 0.92)'; g.stroke()
      g.beginPath(); g.arc(x + dx - r * 0.34, y + dy - r * 0.36, Math.max(1.2, r * 0.17), 0, 2 * Math.PI)
      g.fillStyle = 'rgba(255, 255, 255, 0.95)'; g.fill()
    }
  }
  picture = new THREE.CanvasTexture(c)
  picture.colorSpace = THREE.SRGBColorSpace
  picture.wrapS = picture.wrapT = THREE.RepeatWrapping
  return picture
}

/** half as wide and as deep as a basket's in the oil, and a little over (m); how often a layer of bubbles comes up and is gone (a second); how many of its picture across that */
const WIDE = 0.066, DEEP = 0.112, ROUND = 1.7, ACROSS = 1.15
const DROPS = 7
/** where they hang off a basket, from its floor's middle: along its front foot, and a couple off its sides (m) */
const HANG: readonly (readonly [number, number])[] = [[-0.045, 0.1], [-0.018, 0.101], [0.012, 0.101], [0.041, 0.1], [0.058, 0.06], [-0.058, 0.04], [0.028, 0.101]]
/** so long from one off the same place to the next (s); how much of that it's swelling there before it lets go */
const DRIP_S = 0.62, SWELL = 0.66

export type OilWork = { group: THREE.Group; /** a frame of it */ frame: (t: number, boil: number, at: THREE.Vector3, wet: number, basket: THREE.Vector3, oil: number) => void; letGo: () => void }

export function oilWork(): OilWork {
  const group = new THREE.Group()
  group.name = 'fryer-oil-work'
  const flat = new THREE.PlaneGeometry(2 * WIDE, 2 * DEEP).rotateX(-Math.PI / 2)
  const sheets = [0, 1].map((i) => {
    const map = bubbles().clone()
    map.needsUpdate = true
    // (the same program as the gas flames': lit from within, see-through)
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    const m = new THREE.Mesh(flat, mat)
    m.name = 'fryer-bubbles'
    m.renderOrder = 2 + i
    m.raycast = () => {}
    m.visible = false
    group.add(m)
    return { m, map, mat, nth: -1, x: 0, y: 0 }
  })
  // (the drops: one shape, each its own six points in it, moved as they fall)
  const one = new THREE.OctahedronGeometry(1, 0).toNonIndexed(), N = one.attributes.position.count
  const shape = one.attributes.position.array as Float32Array
  const at = new THREE.BufferAttribute(new Float32Array(DROPS * N * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const drops = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', at), new THREE.MeshBasicMaterial({ color: '#f4b542' }))
  one.dispose()
  drops.name = 'fryer-drops'
  drops.frustumCulled = false
  drops.raycast = () => {}
  drops.visible = false
  group.add(drops)
  return {
    group,
    frame(t, boil, from, wet, basket, oil) {
      for (let i = 0; i < sheets.length; i++) {
        const s = sheets[i], on = boil > 0.02
        s.m.visible = on
        if (!on) continue
        const u = t * ROUND + i * 0.5, n = Math.floor(u), k = u - n
        if (n !== s.nth) { s.nth = n; s.x = (Math.sin(n * 12.9 + i * 4.7) * 43758.5) % 1; s.y = (Math.sin(n * 7.3 + i * 9.1) * 24634.6) % 1 }
        // (each layer up from small to big, and gone as the next comes)
        const many = ACROSS * (1.35 - 0.5 * k)
        s.map.repeat.set(many, (many * DEEP) / WIDE)
        s.map.offset.set(s.x - many / 2, s.y - (many * DEEP) / WIDE / 2)
        s.mat.opacity = Math.min(1, boil * 1.25) * Math.sqrt(Math.sin(Math.PI * k))
        s.m.position.set(from.x, oil + 0.0012 + 0.0014 * i + 0.0012 * Math.sin(t * 27 + i * 2), from.z)
      }
      drops.visible = wet > 0.02
      if (!drops.visible) return
      const a = at.array as Float32Array
      for (let i = 0; i < DROPS; i++) {
        const u = t / DRIP_S + i * 0.618, k = u - Math.floor(u), hang = k < SWELL
        // (fewer of them as it runs dry)
        const on = (i + 0.5) / DROPS < wet
        const fall = hang ? 0 : ((k - SWELL) / (1 - SWELL)) ** 2, y = basket.y - 0.004 - fall * (basket.y - oil)
        const r = !on || y < oil ? 0 : 0.0036 * (hang ? 0.35 + 0.65 * (k / SWELL) : 1), tall = hang ? 1.25 : 1.9
        for (let j = 0; j < N * 3; j += 3) {
          const o = i * N * 3 + j
          a[o] = basket.x + HANG[i][0] + shape[j] * r
          a[o + 1] = y + shape[j + 1] * r * tall
          a[o + 2] = basket.z + HANG[i][1] + shape[j + 2] * r
        }
      }
      at.needsUpdate = true
    },
    letGo() {
      flat.dispose(); drops.geometry.dispose(); (drops.material as THREE.Material).dispose()
      for (const s of sheets) { s.map.dispose(); s.mat.dispose() }
    },
  }
}

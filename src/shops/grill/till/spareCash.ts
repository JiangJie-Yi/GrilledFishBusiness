// The shop's spare money in the walnut stand's two drawers (item 1399, the owner's, 2026-12-09: 「抽屜裡塞滿錢，作為備用金」): yen, as the register's is
// (item 195, his 「面額是日元才對」). The left one full of notes in banded bundles (the mesh blender/tilldesk.py's note_bundles, its picture painted here
// out of the register's own notes), the right one of loose coins, a compartment a kind (no rolls: item 204, his 「棒金可以不用」), cards as the register's
// are. Each is one draw, and only while its drawer's out at all
import * as THREE from 'three'
import { coinPicture, coinRadius, notePicture, type CoinKind, type Note } from './Cash'

/** the notes' picture: its size; each bundle's face in it, a loose note's, the bundles' long sides seven deep and their short ones (blender/tilldesk.py's
 * SHEET, FACES, LOOSE, SIDE_L, SIDE_S: the mesh's corners are laid out on it there) */
const SHEET = { w: 1024, h: 768, fw: 512, fh: 256 } as const
const FACES: readonly (readonly [Note, number, number])[] = [[10000, 0, 0], [5000, 512, 0], [1000, 0, 256]]
const LOOSE: readonly (readonly [Note, number, number])[] = [[10000, 512, 256], [1000, 0, 512]]
const SIDES: readonly (readonly [number, number, number, number, boolean])[] = [[512, 512, 512, 126, true], [512, 640, 256, 126, false]]
const LAYERS = 7
/** the paper band round a bundle of a hundred (帯封): how wide it is on the picture */
const BAND = 88
const INK: Record<Note, string> = { 1000: '#2e4d78', 5000: '#5a3d7c', 10000: '#5e4a26' }
const font = '"Noto Serif JP", "Yu Mincho", "Microsoft JhengHei", serif'

function paintSheet(g: CanvasRenderingContext2D) {
  const { fw, fh } = SHEET
  let seed = 1399
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const note = (kind: Note, x: number, y: number) => {
    g.drawImage(notePicture(kind).image as HTMLCanvasElement, x, y, fw, fh)
    // (its own edge, so one's told from the next it lies against)
    g.strokeStyle = 'rgba(48, 34, 20, 0.6)'
    g.lineWidth = 5
    g.strokeRect(x + 1.5, y + 1.5, fw - 3, fh - 3)
  }
  for (const [kind, x, y] of LOOSE) note(kind, x, y)
  for (const [kind, x, y] of FACES) {
    note(kind, x, y)
    const bx = x + (fw - BAND) / 2
    // (pressed in by the band: a shade either side of it)
    for (const [from, to] of [[bx - 16, bx], [bx + BAND + 16, bx + BAND]] as const) {
      const s = g.createLinearGradient(from, 0, to, 0)
      s.addColorStop(0, 'rgba(40, 28, 16, 0)')
      s.addColorStop(1, 'rgba(40, 28, 16, 0.45)')
      g.fillStyle = s
      g.fillRect(Math.min(from, to), y, 16, fh)
    }
    g.fillStyle = '#f3ecdb'
    g.fillRect(bx, y, BAND, fh)
    g.strokeStyle = 'rgba(120, 100, 70, 0.22)'
    g.lineWidth = 1
    for (let k = 0; k < 26; k++) { const a = bx + rnd() * BAND, b = y + rnd() * fh; g.beginPath(); g.moveTo(a, b); g.lineTo(a + 3 - rnd() * 6, b + 8 + rnd() * 8); g.stroke() }
    // (two stripes of the note's colour along its edges, how many there are, the shop's red seal across it)
    g.fillStyle = INK[kind]
    g.fillRect(bx + 5, y, 4, fh)
    g.fillRect(bx + BAND - 9, y, 4, fh)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `bold 26px ${font}`
    g.fillText('百枚', bx + BAND / 2, y + 62)
    g.strokeStyle = g.fillStyle = '#c0301f'
    g.lineWidth = 4
    g.beginPath(); g.arc(bx + BAND / 2, y + 158, 30, 0, Math.PI * 2); g.stroke()
    g.font = `bold 22px ${font}`
    g.fillText('火鉢', bx + BAND / 2, y + 159)
  }
  for (const [x, y, w, h, band] of SIDES) {
    const l = h / LAYERS
    g.fillStyle = '#ddd5bf'
    g.fillRect(x, y, w, h)
    for (let k = 0; k < LAYERS; k++) {
      const y0 = y + k * l
      // (the notes' edges, some standing out a little, some in)
      for (let q = 1; q < l - 2; q += 1.5) { g.fillStyle = `rgba(${rnd() < 0.5 ? '70, 54, 34' : '255, 250, 236'}, ${0.1 + rnd() * 0.26})`; g.fillRect(x, y0 + q, w, 1) }
      if (band) {
        g.fillStyle = '#f6f0e0'
        g.fillRect(x + (w - BAND) / 2, y0, BAND, l)
        g.fillStyle = 'rgba(90, 70, 44, 0.55)'
        g.fillRect(x + (w - BAND) / 2 - 1.5, y0, 1.5, l)
        g.fillRect(x + (w + BAND) / 2, y0, 1.5, l)
      }
      // (the dark between one bundle and the next)
      g.fillStyle = 'rgba(38, 26, 14, 0.85)'
      g.fillRect(x, y0 + l - 2.5, w, 2.5)
    }
    // (less light the further down between them)
    const dark = g.createLinearGradient(0, y, 0, y + h)
    dark.addColorStop(0, 'rgba(30, 20, 10, 0.06)')
    dark.addColorStop(1, 'rgba(30, 20, 10, 0.72)')
    g.fillStyle = dark
    g.fillRect(x, y, w, h)
  }
}
let notesMade: THREE.Material | null = null
/** what the bundles' mesh is drawn with (the register's notes' own kind of material: the same program) */
export function spareNotesMat() {
  if (notesMade) return notesMade
  const c = document.createElement('canvas')
  c.width = SHEET.w
  c.height = SHEET.h
  paintSheet(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  // (the model's corners count from its top)
  t.flipY = false
  return (notesMade = new THREE.MeshToonMaterial({ color: '#ffffff', map: t }))
}

/** the coins' compartments in the stand's own frame (blender/tilldesk.py's coin_tray), each one's kind, the back row first, left to right; where the lowest
 * of them seen lie, the tray's rim, and how much higher they're heaped in the middle of each (under the opening's top, 0.122: they go in with it) */
const CELLS_X = [[0.0225, 0.0815], [0.0845, 0.1435], [0.1465, 0.2055]] as const, CELLS_Z = [[-0.042, 0.0573], [0.0603, 0.1595]] as const
const KINDS: readonly (readonly CoinKind[])[] = [[500, 100, 50], [10, 5, 1]]
const FLOOR = 0.0984, RIM = 0.11, HEAP = 0.0072
/** a coin's thickness, as the register's are drawn; how far they tip; a coin's place on their picture (a cell's side, the room left round it) */
const THICK = 0.0016, TIP = 0.16, CELL = 160, PAD = 4
let coinsMade: THREE.Mesh | null = null
/** the coins in the right drawer: each compartment full to its rim and heaped over it in the middle, every one put where it's lowest of a few places
 * tried (more of them along the sides and in the corners, so those fill too), flat or a little tipped, till there's no room */
export function spareCoins() {
  if (coinsMade) return coinsMade
  const side = CELL + 2 * PAD, c = document.createElement('canvas')
  c.width = 3 * side
  c.height = 2 * side
  const g = c.getContext('2d')!
  let seed = 93
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), toEdge = () => 0.5 - 0.5 * Math.cos(Math.PI * rnd())
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], o = new THREE.Object3D(), v = new THREE.Vector3()
  KINDS.forEach((row, j) => row.forEach((kind, i) => {
    g.drawImage(coinPicture(kind).image as HTMLCanvasElement, i * side + PAD, j * side + PAD, CELL, CELL)
    const r = coinRadius(kind), [x0, x1] = CELLS_X[i], [z0, z1] = CELLS_Z[j], laid: THREE.Vector3[] = []
    const u0 = (i * side + PAD) / c.width, u1 = (i * side + PAD + CELL) / c.width, v0 = 1 - (j * side + PAD) / c.height, v1 = 1 - (j * side + PAD + CELL) / c.height
    for (;;) {
      let best: [number, number, number] | null = null
      for (let t = 0; t < 40; t++) {
        const x = x0 + r + toEdge() * (x1 - x0 - 2 * r), z = z0 + r + toEdge() * (z1 - z0 - 2 * r)
        let y = FLOOR
        for (const p of laid) if (Math.hypot(p.x - x, p.z - z) < r * 1.7) y = Math.max(y, p.y + THICK)
        const dx = (2 * x - x0 - x1) / (x1 - x0 - 2 * r), dz = (2 * z - z0 - z1) / (z1 - z0 - 2 * r), left = RIM - 0.0005 + HEAP * (1 - dx * dx) * (1 - dz * dz) - y
        if (left > 0 && (!best || y < best[1])) best = [x, y, z]
      }
      if (!best) break
      o.position.set(...best)
      o.rotation.set((rnd() - 0.5) * TIP, rnd() * Math.PI * 2, (rnd() - 0.5) * TIP)
      o.updateMatrix()
      laid.push(o.position.clone())
      const n = pos.length / 3
      for (const [a, b, p, q] of [[-r, -r, u0, v0], [-r, r, u0, v1], [r, r, u1, v1], [r, -r, u1, v0]]) { v.set(a, 0, b).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); uv.push(p, q) }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
  }))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  // (struck metal, as the register's (Cash's coinMats), a little less of a mirror: in here it has only the dark wood round it to show)
  coinsMade = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', map: t, metalness: 0.5, roughness: 0.38, envMapIntensity: 1.3, alphaTest: 0.5 }))
  coinsMade.name = 'DeskCash1'
  coinsMade.castShadow = false
  coinsMade.receiveShadow = true
  return coinsMade
}

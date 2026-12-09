// The stray cat (items 1192, 1203, 1222): public/models/strayCat.glb made from the owner's Bicolor Cat (blender/sources/cat/bicolor_cat.glb,
// kenchoo's, CC BY 4.0, via Sketchfab: credited in src/data/credits.ts, the About tab and README.md). The owner's 「可以的話把貓拿掉，用我給的
// "…\public\models\cat"」: its body, its eyes and its whiskers as they are (their shapes, their UVs), put together as one mesh in their rest pose
// (the cat standing, its feet on y 0, its nose along +z, its left +x, the model's own metres); its skin's joints taken onto the parts the game
// moves (guestbar/strayCat's bones: each joint's weight given to the part it moves with, the parts' pivots on its joints, empty nodes named
// Pivot<part>); its blink and its ears laid back kept (morph targets), its own animation not (the game moves it); its picture made the four
// coats the game gives its cats, side by side in one picture (the model's own orange and white, then as a brown tabby, a calico and a black
// and white: its orange fur recoloured, its white as it is), its other pictures (normals, roughness) left out (it's drawn in the shop's toon
// light). Its top of the head and of its back marked (CatCrown, CatBack: where the owner's hand strokes it).
//
//   node scripts/stray-cat.mjs [source.glb] [out.glb]
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'

// (item 1261: the owner's original kept out of public/ (not copied into the build), and out of git, like the other downloads' originals)
const SRC = process.argv[2] ?? 'blender/sources/cat/bicolor_cat.glb'
const OUT = process.argv[3] ?? 'public/models/strayCat.glb'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).setVertexLayout(VertexLayout.SEPARATE)

/** the game's parts, in the order the game binds them (guestbar/strayCat's BONES): its body, its head, its tail's first three, its legs' upper
 * and lower parts; then its neck (half its head's turn), its tail's tip, its forepaws, its hind legs' hocks and paws */
const PARTS = ['Body', 'Head', 'Tail1', 'Tail2', 'Tail3', 'FL1', 'FL2', 'FR1', 'FR2', 'BL1', 'BL2', 'BR1', 'BR2', 'Neck', 'Tail4', 'FL3', 'FR3', 'BL3', 'BR3', 'BL4',
  'BR4']
const PI = Object.fromEntries(PARTS.map((b, k) => [b, k]))
/** each part's pivot: the model's joint it turns at (its body's between its hips, where its hind legs meet it) */
/** its hind paws' bases and their toes' tips (the model's own ankle joints are at its toes' front, its upright metatarsus from its hock
 * straight down to its paw: measured on its mesh, the paw's heel at z -0.19, its toes' front at -0.13) */
const HIND_PAW_L = [0.058, 0.024, -0.178], HIND_PAW_R = [-0.056, 0.024, -0.178], HIND_TOE_L = [0.058, 0.006, -0.128], HIND_TOE_R = [-0.056, 0.006, -0.128]
const PIVOT_OF = { Body: ['l_HindLeg_Hip', 'r_HindLeg_Hip'], Head: ['Neck_Top'], Neck: ['Neck_01'], Tail1: ['Tail_01_02'], Tail2: ['Tail_01_03'],
  Tail3: ['Tail_01_04'], Tail4: ['Tail_01_05'], FL1: ['l_FrontLeg_Hip'], FL2: ['l_FrontLeg_Knee'], FL3: ['l_FrontLeg_Ankle'], FR1: ['r_FrontLeg_Hip'],
  FR2: ['r_FrontLeg_Knee'], FR3: ['r_FrontLeg_Ankle'], BL1: ['l_HindLeg_Hip'], BL2: ['l_HindLeg_Knee1'], BL3: ['l_HindLeg_Knee2'], BL4: [HIND_PAW_L],
  BR1: ['r_HindLeg_Hip'], BR2: ['r_HindLeg_Knee1'], BR3: ['r_HindLeg_Knee2'], BR4: [HIND_PAW_R] }
/** which of its limbs each of the model's joints is (its own weights only say that much well: they spread a joint's weight far along its
 * limb, its elbows and knees taking little, its spine none): its legs, its tail, its head and neck, its body */
const groupOf = (n) => (n.includes('l_FrontLeg') ? 'LF' : n.includes('r_FrontLeg') ? 'RF' : n.includes('l_HindLeg') ? 'LH' : n.includes('r_HindLeg') ? 'RH'
  : n.includes('Tail') ? 'T' : n.includes('Head_Jaw') || n.includes('Neck') || n.includes('hair') ? 'H' : 'B')
/** each limb's joints along it, and the parts between them (each limb's weight shared out along it by where a vertex lies along it, eased
 * over `r` either side of each joint); `fade`: where along it (its length before its first joint, negative) its weight starts to be its own
 * and where it's all its own (its shoulder blade and its haunch above that its body's, eased into its leg's round its first joint itself:
 * any higher, its leg's swing would carry its back's skin over the top of its shoulder or its hip, folded, as it sits or trots); `reach`:
 * how far from it a vertex can be and still be its (its own weight eased out between the two: the model's weights spill a little of its
 * legs' over its back and sides, which lie level with its shoulder or its hip along its leg, far off it; a little of its leg's swing there,
 * that far from its pivot, rucks its back up); (item 1385) its forelegs' `mid`: its skin across its middle between them, above where they
 * part (`y`, eased in over its two heights), its body's within `x` of its middle (all of it at the first, eased out to none at the second):
 * its chest's underside between its elbows. The model's weights give it to its legs (its forearms', from its elbows inside its chest),
 * shared between the two by the side they're on: one foreleg up at its mouth grooming, the other on the ground, its chest's underside was
 * torn between them. Below where they part, its legs' inner sides are 7 mm or more off its middle (tests/tmp1101/_catslice1385.mjs), so `x`
 * stops short of them; `tube`: its forearm's and its paw's weights only on its leg's own skin up at its chest (TUBE) */
const CHAIN_OF = {
  LF: { joints: ['l_FrontLeg_Hip', 'l_FrontLeg_Knee', 'l_FrontLeg_Ankle', 'l_FrontLeg_Toe'], parts: ['FL1', 'FL2', 'FL3'], r: [0.014, 0.01], fade: [-0.015, 0.02], reach: [0.05, 0.08],
    mid: { x: [0, 0.015], y: [0.11, 0.12] }, tube: true },
  RF: { joints: ['r_FrontLeg_Hip', 'r_FrontLeg_Knee', 'r_FrontLeg_Ankle', 'r_FrontLeg_Toe'], parts: ['FR1', 'FR2', 'FR3'], r: [0.014, 0.01], fade: [-0.015, 0.02], reach: [0.05, 0.08],
    mid: { x: [0, 0.015], y: [0.11, 0.12] }, tube: true },
  LH: { joints: ['l_HindLeg_Hip', 'l_HindLeg_Knee1', 'l_HindLeg_Knee2', HIND_PAW_L, HIND_TOE_L], parts: ['BL1', 'BL2', 'BL3', 'BL4'], r: [0.016, 0.012, 0.008],
    fade: [-0.02, 0.02], reach: [0.06, 0.09] },
  RH: { joints: ['r_HindLeg_Hip', 'r_HindLeg_Knee1', 'r_HindLeg_Knee2', HIND_PAW_R, HIND_TOE_R], parts: ['BR1', 'BR2', 'BR3', 'BR4'], r: [0.016, 0.012, 0.008],
    fade: [-0.02, 0.02], reach: [0.06, 0.09] },
  T: { joints: ['Tail_01_02', 'Tail_01_03', 'Tail_01_04', 'Tail_01_05', 'Tail_01_05+'], parts: ['Tail1', 'Tail2', 'Tail3', 'Tail4'], r: [0.03, 0.025, 0.02], fade: [-0.03, 0.005], reach: [1, 2] },
}
/** where its head ends and its neck begins, and its neck and its body: a plane each (a point on it, the way to the head's side), eased over `r`
 * either side (the head turning on its neck, the neck half as much on its body) */
const HEAD_CUT = { at: [0, 0.3, 0.185], n: [0, 0.577, 0.817], r: 0.012 }
const NECK_CUT = { at: [0, 0.244, 0.2], n: [0, 0.878, 0.479], r: 0.04 }
/** (item 1385) how far either side of its middle its legs' weights are eased from one side's to the other's: its paws' inner sides come within
 * 7 mm of it. Over the 15 mm they were eased over before, a tenth to a fifth of each paw's inner side went with the other paw: one forepaw up at
 * its mouth grooming, the other on the ground, its inner side was drawn out between them, a thin white sliver (the owner's 「貓手抬起來權重沒
 * 畫好」) */
const MID_SPLIT = 0.003
/** (item 1385) its hind legs' split eased wider up at its groin (over `y`, to `x` either side of its middle): its thighs' inner sides there
 * share its belly between them, as they did (its belly's middle given to its body instead, walking, the skin from it to its thighs stretched
 * twice as far, a strip a few millimetres wide: tests/e2e/_cat1385groom.mjs) */
const GROIN = { y: [0.125, 0.145], x: 0.015 }
/** (item 1385) its forelegs' split eased wider up at its chest's underside, as its hind legs' at its groin (its middle there its body's: their
 * `mid`) */
const CHEST = { y: [0.11, 0.12], x: 0.015 }
/** (item 1385) its forelegs' own skin below its chest: each one's middle (a vertical line, x and z) and how far its skin reaches from it to
 * the sides and fore and aft (an ellipse round it: its points' furthest), measured on the model's mesh between `y` (over its paws, under its
 * chest's underside, which is 0.125 to 0.135 up); up at its chest (over y[1], eased in over `up`), a point further off that line than its
 * skin reaches (by `m`, eased) is its body's, not its forearm's or its paw's. The model's elbows are inside its chest, 2.6 cm over its
 * underside, and a point's part along its limb is where it lies along it: its forearms took its chest's underside round them and its ribs
 * behind its elbows, and one foreleg up at its mouth grooming, those went up with it, 8 cm (tests/e2e/_cat1385groom.mjs) */
const TUBE = { y: [0.03, 0.11], up: 0.012, m: [0, 0.025] }
/** each foreleg's skin's middle and reach (TUBE), from the body's points (A) and its limbs' weights at each (GW, the model's) */
function tubesOf(A, GW) {
  const out = {}
  for (const [g, sgn] of [['LF', 1], ['RF', -1]]) {
    const pts = A.filter((v, i) => v[1] >= TUBE.y[0] && v[1] <= TUBE.y[1] && Math.sign(v[0]) === sgn && (GW[i].LF ?? 0) + (GW[i].RF ?? 0) > 0.5)
    const x = pts.reduce((s, v) => s + v[0], 0) / pts.length, z = pts.reduce((s, v) => s + v[2], 0) / pts.length
    let rx = Math.max(...pts.map((v) => Math.abs(v[0] - x))), rz = Math.max(...pts.map((v) => Math.abs(v[2] - z)))
    // (the ellipse through its furthest point)
    const k = Math.max(...pts.map((v) => Math.hypot((v[0] - x) / rx, (v[2] - z) / rz)))
    rx *= k; rz *= k
    out[g] = { x, z, rx, rz, n: pts.length }
  }
  console.log('forelegs\' skin below its chest', JSON.stringify(out, (key, v) => (typeof v === 'number' ? +v.toFixed(4) : v)))
  return out
}
let TUBES = null
/** how much of a point is its foreleg's (`g`), by its leg's own skin (TUBE): 1 under its chest, and up at it, inside the ellipse */
function tubeOwn(g, v) {
  const tb = TUBES?.[g]
  if (!tb || v[1] <= TUBE.y[1]) return 1
  const d = (Math.hypot((v[0] - tb.x) / tb.rx, (v[2] - tb.z) / tb.rz) - 1) * Math.min(tb.rx, tb.rz)
  return 1 - smooth(TUBE.y[1], TUBE.y[1] + TUBE.up, v[1]) * smooth(TUBE.m[0], TUBE.m[1], d)
}
/** the morph targets kept, by their place in the model's own (named here: the model's are unnamed) */
const TARGETS = [['blink', 0], ['eyes', 1], ['ears', 2]]

// (4x4 matrices column-major, as glTF's)
const mul = (a, b) => {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s }
  return o
}
const point = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]
const dir = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z]
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }

const src = await io.read(SRC)
const root = src.getRoot()
const skin = root.listSkins()[0]
const joints = skin.listJoints()
const ibm = skin.getInverseBindMatrices().getArray()
const jointGroup = joints.map((j) => groupOf(j.getName()))
// (each joint's skinning matrix at rest: where its weight puts a vertex of the mesh)
const skinMat = joints.map((j, k) => mul(j.getWorldMatrix(), Array.from(ibm.slice(k * 16, k * 16 + 16))))
const worldOf = (name) => {
  if (Array.isArray(name)) return name
  const j = joints.find((q) => q.getName().includes(name)) ?? root.listNodes().find((q) => q.getName().includes(name))
  if (!j) throw new Error(`no joint ${name}`)
  const m = j.getWorldMatrix()
  return [m[12], m[13], m[14]]
}
const pivots = PARTS.map((b) => {
  const ps = PIVOT_OF[b].map(worldOf)
  return [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i], 0) / ps.length)
})
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// (each limb's joints, its tail's carried on past its last joint as far again as its last part)
const CHAINS = Object.fromEntries(Object.entries(CHAIN_OF).map(([g, c]) => {
  const pts = c.joints.map((n, k) => {
    if (Array.isArray(n) || !n.endsWith('+')) return worldOf(n)
    const a = worldOf(c.joints[k - 2]), b = worldOf(c.joints[k - 1])
    return [2 * b[0] - a[0], 2 * b[1] - a[1], 2 * b[2] - a[2]]
  })
  const cum = [0]
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(...sub(pts[k], pts[k - 1])))
  return [g, { ...c, pts, cum }]
}))
/** how far along a limb a point lies (its nearest point on the limb's line, as a length from its first joint: before it, negative), and how
 * far it is from the limb's line */
function along(ch, v) {
  let best = Infinity, s = 0
  for (let k = 0; k + 1 < ch.pts.length; k++) {
    const a = ch.pts[k], d = sub(ch.pts[k + 1], a), L = ch.cum[k + 1] - ch.cum[k]
    const t0 = dot(sub(v, a), d) / (L * L), t = Math.min(1, Math.max(0, t0))
    const e = sub(v, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]), dist = Math.hypot(...e)
    if (dist < best - 1e-9) { best = dist; s = ch.cum[k] + (k === 0 && t0 < 0 ? t0 : t) * L }
  }
  return [s, best]
}
/** a limb's weight shared out along it at `s`: each part its own stretch, eased into the next over r either side of the joint between */
function shareAlong(ch, s) {
  const out = []
  for (let k = 0; k < ch.parts.length; k++) {
    const lo = k === 0 ? 1 : smooth(ch.cum[k] - ch.r[k - 1], ch.cum[k] + ch.r[k - 1], s)
    const hi = k === ch.parts.length - 1 ? 0 : smooth(ch.cum[k + 1] - ch.r[k], ch.cum[k + 1] + ch.r[k], s)
    const w = lo - hi
    if (w > 1e-4) out.push([ch.parts[k], w])
  }
  return out
}
const side = (cut, v) => smooth(-cut.r, cut.r, dot(sub(v, cut.at), cut.n))
/** a vertex's parts and their weights (up to four): its body's, its head's and neck's by the cuts, its limbs' shared out along them */
function partsOf(v, gw, only = null) {
  const w = new Map()
  const add = (b, x) => { if (x > 1e-5) w.set(PI[b], (w.get(PI[b]) ?? 0) + x) }
  if (only) add(only, 1)
  else {
    // (its body's own weight too: what of it lies up its neck from the cut turns with its neck (the model's neck weights end in a line across
    // the top of its neck; its neck bent down to eat, its skin there would step down over that line))
    const nb = side(NECK_CUT, v)
    add('Neck', (gw.B ?? 0) * nb); add('Body', (gw.B ?? 0) * (1 - nb))
    if (gw.H) {
      const h = side(HEAD_CUT, v), nk = side(NECK_CUT, v)
      add('Head', gw.H * h); add('Neck', gw.H * (1 - h) * nk); add('Body', gw.H * (1 - h) * (1 - nk))
    }
    // (its legs' weights taken by the side they're on: the model's own spill over from one leg to the other's side; split within MID_SPLIT,
    // its hind legs' wider up at its groin: GROIN)
    const fb = MID_SPLIT + (CHEST.x - MID_SPLIT) * smooth(CHEST.y[0], CHEST.y[1], v[1]), left = smooth(-fb, fb, v[0])
    const hb = MID_SPLIT + (GROIN.x - MID_SPLIT) * smooth(GROIN.y[0], GROIN.y[1], v[1]), leftH = smooth(-hb, hb, v[0])
    const legs = { LF: ((gw.LF ?? 0) + (gw.RF ?? 0)) * left, RF: ((gw.LF ?? 0) + (gw.RF ?? 0)) * (1 - left),
      LH: ((gw.LH ?? 0) + (gw.RH ?? 0)) * leftH, RH: ((gw.LH ?? 0) + (gw.RH ?? 0)) * (1 - leftH), T: gw.T ?? 0 }
    for (const g of Object.keys(CHAINS)) {
      if (!legs[g]) continue
      const ch = CHAINS[g], [s, off] = along(ch, v)
      // (item 1385: its skin across its middle between them, its body's: `mid`)
      const mid = ch.mid ? (1 - smooth(ch.mid.x[0], ch.mid.x[1], Math.abs(v[0]))) * smooth(ch.mid.y[0], ch.mid.y[1], v[1]) : 0
      const own = smooth(ch.fade[0], ch.fade[1], s) * (1 - smooth(ch.reach[0], ch.reach[1], off)) * (1 - mid)
      add('Body', legs[g] * (1 - own))
      // (item 1385: its forearm's and its paw's only on its leg's own skin up at its chest: `tube`)
      const tb = ch.tube ? tubeOwn(g, v) : 1
      for (const [b, x] of shareAlong(ch, s)) {
        const k = b === ch.parts[0] ? 1 : tb
        add(b, legs[g] * own * x * k); add('Body', legs[g] * own * x * (1 - k))
      }
    }
  }
  const top = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const tot = top.reduce((s, [, x]) => s + x, 0)
  return top.map(([b, x]) => [b, x / tot])
}

/** one of the model's meshes at rest in the cat's frame: its points, normals, UVs, its parts and their weights (four each), its targets' moves */
function restOf(node, only = null) {
  const prim = node.getMesh().listPrimitives()[0]
  const P = prim.getAttribute('POSITION'), N = prim.getAttribute('NORMAL'), UV = prim.getAttribute('TEXCOORD_0')
  const J = prim.getAttribute('JOINTS_0'), W = prim.getAttribute('WEIGHTS_0')
  const n = P.getCount()
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), part = new Uint8Array(n * 4), wt = new Float32Array(n * 4)
  const lin = new Array(n)
  const nodeMat = node.getWorldMatrix()
  const p = [], q = [], u = [], jj = [], ww = [], A = new Array(n), GW = new Array(n)
  for (let i = 0; i < n; i++) {
    P.getElement(i, p); N.getElement(i, q); UV.getElement(i, u)
    let M
    const gw = {}
    if (J && W) {
      J.getElement(i, jj); W.getElement(i, ww)
      M = new Array(16).fill(0)
      let sum = 0
      for (let k = 0; k < 4; k++) {
        if (ww[k] <= 0) continue
        sum += ww[k]
        for (let e = 0; e < 16; e++) M[e] += ww[k] * skinMat[jj[k]][e]
        gw[jointGroup[jj[k]]] = (gw[jointGroup[jj[k]]] ?? 0) + ww[k]
      }
      for (let e = 0; e < 16; e++) M[e] /= sum
    } else M = nodeMat
    lin[i] = M
    const a = point(M, p[0], p[1], p[2]), b = norm(dir(M, q[0], q[1], q[2]))
    pos.set(a, i * 3); nor.set(b, i * 3); uv.set(u, i * 2)
    A[i] = a; GW[i] = gw
  }
  // (item 1385: the body's forelegs' own skin below its chest, before its points' parts: TUBE)
  if (!only && !TUBES) TUBES = tubesOf(A, GW)
  for (let i = 0; i < n; i++) {
    const a = A[i], gw = GW[i]
    partsOf(a, gw, only).forEach(([pt, w], k) => { part[i * 4 + k] = pt; wt[i * 4 + k] = w })
    if (PROBES) for (const pr of PROBES) { const d = Math.hypot(a[0] - pr.at[0], a[1] - pr.at[1], a[2] - pr.at[2]); if (d < pr.d) Object.assign(pr, { d, a, gw: { ...gw }, parts: partsOf(a, gw, only).map(([b, w]) => `${PARTS[b]} ${w.toFixed(2)}`) }) }
  }
  const targets = prim.listTargets().map((t) => {
    const D = t.getAttribute('POSITION'), out = new Float32Array(n * 3), d = []
    if (D) for (let i = 0; i < n; i++) { D.getElement(i, d); out.set(dir(lin[i], d[0], d[1], d[2]), i * 3) }
    return out
  })
  const idx = Array.from(prim.getIndices().getArray())
  return { n, pos, nor, uv, part, wt, targets, idx }
}
/** a piece with only the triangles whose corners all pass `keep` (its index), its vertices taken down to those they use */
function only(pc, keep) {
  const idx = []
  for (let t = 0; t < pc.idx.length; t += 3) if (keep(pc.idx[t]) && keep(pc.idx[t + 1]) && keep(pc.idx[t + 2])) idx.push(pc.idx[t], pc.idx[t + 1], pc.idx[t + 2])
  const map = new Map()
  for (const i of idx) if (!map.has(i)) map.set(i, map.size)
  const n = map.size, pick = (arr, k) => { const o = new arr.constructor(n * k); for (const [i, j] of map) for (let e = 0; e < k; e++) o[j * k + e] = arr[i * k + e]; return o }
  return { n, pos: pick(pc.pos, 3), nor: pick(pc.nor, 3), uv: pick(pc.uv, 2), part: pick(pc.part, 4), wt: pick(pc.wt, 4), targets: pc.targets.map((t) => pick(t, 3)),
    idx: idx.map((i) => map.get(i)) }
}

/** a piece turned the right way out, if it's inside out: the model's body is (its triangles wound, and its normals pointing, into it: drawn from
 * both sides in the model, it didn't show; drawn from the front only, as the shop draws it, you'd see its far side from inside, and its ink,
 * the hull pushed along its normals, would be pushed in and drawn over it). Judged at its outermost points along each axis, where an
 * outward normal points away from the middle */
function outward(pc, label) {
  let out = 0, inn = 0
  for (let ax = 0; ax < 3; ax++) {
    const order = [...Array(pc.n).keys()].sort((a, b) => pc.pos[a * 3 + ax] - pc.pos[b * 3 + ax])
    for (const i of order.slice(0, 30)) pc.nor[i * 3 + ax] < 0 ? out++ : inn++
    for (const i of order.slice(-30)) pc.nor[i * 3 + ax] > 0 ? out++ : inn++
  }
  console.log(label, 'normals at its outermost points: out', out, 'in', inn, inn > out ? '(turned right way out)' : '')
  if (inn <= out) return pc
  for (let i = 0; i < pc.nor.length; i++) pc.nor[i] = -pc.nor[i]
  for (let t = 0; t < pc.idx.length; t += 3) [pc.idx[t + 1], pc.idx[t + 2]] = [pc.idx[t + 2], pc.idx[t + 1]]
  return pc
}

/** (to look into: PROBE="x,y,z;x,y,z" prints the vertex nearest each, its limbs' weights from the model and its parts) */
const PROBES = process.env.PROBE ? process.env.PROBE.split(';').map((t) => ({ at: t.split(',').map(Number), d: Infinity })) : null
const meshNodes = root.listNodes().filter((q) => q.getMesh())
const byMat = (name) => meshNodes.filter((q) => q.getMesh().listPrimitives()[0].getMaterial()?.getName() === name)
// (the body: the skinned mesh in the picture's material; its eyes: the skinned one in the other; its whiskers: the one with no skin)
const bodyNode = byMat('cat_diffuse').find((q) => q.getSkin())
const eyeNode = meshNodes.find((q) => q.getSkin() && q !== bodyNode)
const whiskerNode = meshNodes.find((q) => !q.getSkin())
// (its eyes' mesh carries a few triangles of something else under its belly (weighted to its root): left out)
const eyesAll = restOf(eyeNode, 'Head')
const pieces = [outward(restOf(bodyNode), 'body'), outward(only(eyesAll, (i) => eyesAll.pos[i * 3 + 1] > 0.2), 'eyes'), restOf(whiskerNode, 'Head')]
const [body, eyes, whiskers] = pieces

// (the rest pose's checks: its feet on the ground, its size, which part takes what)
const box = (pc) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < pc.n; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], pc.pos[i * 3 + k]); hi[k] = Math.max(hi[k], pc.pos[i * 3 + k]) }
  return { lo: lo.map((v) => +v.toFixed(3)), hi: hi.map((v) => +v.toFixed(3)) }
}
console.log('body', box(body), 'eyes', box(eyes), 'whiskers', box(whiskers))
if (PROBES) for (const pr of PROBES) console.log('probe', pr.at.join(','), 'nearest', pr.a?.map((v) => v.toFixed(3)).join(','), JSON.stringify(pr.gw), pr.parts?.join(' | '))
const counts = PARTS.map(() => 0)
for (let i = 0; i < body.n; i++) counts[body.part[i * 4]]++
console.log('verts by part', Object.fromEntries(PARTS.map((b, k) => [b, counts[k]])))

// (its crown: the top of its head along its middle, between its ears; its back's top, halfway from its hips to its shoulders)
let crown = null, back = null
const head = PI.Head, backZ = (pivots[PI.FL1][2] + pivots[PI.BL1][2]) / 2
for (let i = 0; i < body.n; i++) {
  const x = body.pos[i * 3], y = body.pos[i * 3 + 1], z = body.pos[i * 3 + 2]
  if (Math.abs(x) < 0.006 && body.part[i * 4] === head && body.wt[i * 4] > 0.6 && (!crown || y > crown[1])) crown = [0, y, z]
  if (Math.abs(x) < 0.008 && Math.abs(z - backZ) < 0.02 && (!back || y > back[1])) back = [0, y, z]
}
console.log('crown', crown, 'back', back)

// ---- its coats
/** how much a pixel is of its orange fur (0..1): orange's hue, saturated, not too dark; not its white, its pads' and nose's pink, its eyes' green */
function orangeness(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  if (mx < 0.05 || d < 1e-4) return 0
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  h *= 60
  if (h < 0) h += 360
  return smooth(2, 12, h) * (1 - smooth(46, 58, h)) * smooth(0.14, 0.32, d / mx)
}
/** a smooth noise over the picture (0..1): the calico's patches (its own grid of random heights, eased between) */
function patchNoise(cells, seed) {
  const g = []
  let s = seed
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
  for (let i = 0; i <= cells; i++) { g.push([]); for (let j = 0; j <= cells; j++) g[i].push(rnd()) }
  return (u, v) => {
    const x = u * cells, y = v * cells, i = Math.min(cells - 1, Math.floor(x)), j = Math.min(cells - 1, Math.floor(y))
    const fx = smooth(0, 1, x - i), fy = smooth(0, 1, y - j)
    const a = g[i][j] + (g[i + 1][j] - g[i][j]) * fx, b = g[i][j + 1] + (g[i + 1][j + 1] - g[i][j + 1]) * fx
    return a + (b - a) * fy
  }
}
const lin2 = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

const picture = bodyNode.getMesh().listPrimitives()[0].getMaterial().getBaseColorTexture().getImage()
const { data: px, info } = await sharp(Buffer.from(picture)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const W0 = info.width, H0 = info.height
const coarse = patchNoise(5, 7), fine = patchNoise(13, 29)
/** the coats, in the game's order (game/world/strayCats' CAT_COATS: chatora, kijitora, mike, hachiware): the orange fur kept, or recoloured
 * by its own light and dark (its stripes kept): a brown tabby's agouti brown with black stripes; the calico's patches of the orange and of
 * black; a black's sheen */
const COATS = [
  null,
  (L) => (L < 0.3 ? mix3([0.05, 0.04, 0.03], [0.2, 0.15, 0.1], L / 0.3) : mix3([0.2, 0.15, 0.1], [0.55, 0.47, 0.36], Math.min(1, (L - 0.3) / 0.35))),
  'calico',
  (L) => mix3([0.025, 0.025, 0.03], [0.16, 0.15, 0.16], Math.min(1, L / 0.6)),
]
const black = COATS[3]
const T = 480, G = 16, CELL = T + 2 * G
const tiles = []
for (const [k, coat] of COATS.entries()) {
  const out = Buffer.alloc(W0 * H0 * 3)
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
    const i = (y * W0 + x) * 4, o = (y * W0 + x) * 3
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255
    let c = [r, g, b]
    const m = coat ? orangeness(r, g, b) : 0
    if (m > 0) {
      // (its light by the fur's own: linear, its stripes' dark and light)
      const L = Math.min(1, (0.2126 * lin2(r) + 0.7152 * lin2(g) + 0.0722 * lin2(b)) * 2.2) ** 0.5
      let to
      if (coat === 'calico') {
        const n = 0.7 * coarse(x / W0, y / H0) + 0.3 * fine(x / W0, y / H0)
        const kb = smooth(0.5, 0.56, n)
        to = mix3([r, g, b], black(L), kb)
      } else to = coat(L)
      c = mix3(c, to, m)
    }
    out[o] = Math.round(Math.min(1, Math.max(0, c[0])) * 255)
    out[o + 1] = Math.round(Math.min(1, Math.max(0, c[1])) * 255)
    out[o + 2] = Math.round(Math.min(1, Math.max(0, c[2])) * 255)
  }
  // (each coat a tile: made smaller, its edges carried out round it (no other coat bleeds in as it's drawn small))
  const tile = await sharp(out, { raw: { width: W0, height: H0, channels: 3 } }).resize(T, T, { kernel: 'lanczos3' })
    .extend({ top: G, bottom: G, left: G, right: G, extendWith: 'copy' }).raw().toBuffer()
  tiles.push({ input: tile, raw: { width: CELL, height: CELL, channels: 3 }, left: (k % 2) * CELL, top: Math.floor(k / 2) * CELL })
}
const atlas = await sharp({ create: { width: 2 * CELL, height: 2 * CELL, channels: 3, background: '#ffffff' } }).composite(tiles).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
console.log('coats', `${2 * CELL} px`, `${(atlas.length / 1024).toFixed(0)} KB`)

// ---- the model written
const doc = new Document()
const buf = doc.createBuffer()
const acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf)
const scene = doc.createScene('Scene')
const top = doc.createNode('StrayCat')
scene.addChild(top)
const pivNodes = PARTS.map((b, k) => doc.createNode(`Pivot${b}`).setTranslation(pivots[k]))
for (const q of pivNodes) top.addChild(q)
top.addChild(doc.createNode('CatCrown').setTranslation(crown))
top.addChild(doc.createNode('CatBack').setTranslation(back))
const ibmOut = new Float32Array(16 * PARTS.length)
pivots.forEach((p, k) => { ibmOut.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1], k * 16) })
const catSkin = doc.createSkin('CatSkin').setInverseBindMatrices(acc('MAT4', ibmOut))
for (const q of pivNodes) catSkin.addJoint(q)

// (its body first, then its eyes, then its whiskers: the ink goes round the first only (extras inkVerts, inkTris))
const N = pieces.reduce((s, p) => s + p.n, 0)
const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), part = new Uint8Array(N * 4), wt = new Float32Array(N * 4)
const paint = new Float32Array(N * 3)
const morphs = TARGETS.map(() => new Float32Array(N * 3))
const idx = []
let base = 0
pieces.forEach((pc, k) => {
  pos.set(pc.pos, base * 3); nor.set(pc.nor, base * 3); uv.set(pc.uv, base * 2); part.set(pc.part, base * 4); wt.set(pc.wt, base * 4)
  // (its eyes drawn flat (they show in the dark), all of it taking the shop's shadows)
  for (let i = 0; i < pc.n; i++) { paint[(base + i) * 3] = k === 1 ? 1 : 0; paint[(base + i) * 3 + 1] = 1 }
  TARGETS.forEach(([, t], m) => { if (pc.targets[t]) morphs[m].set(pc.targets[t], base * 3) })
  for (const i of pc.idx) idx.push(base + i)
  base += pc.n
})
const mat = doc.createMaterial('StrayCat').setBaseColorTexture(doc.createTexture('StrayCatCoats').setImage(new Uint8Array(atlas)).setMimeType('image/jpeg'))
  .setMetallicFactor(0).setRoughnessFactor(1)
const prim = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor)).setAttribute('TEXCOORD_0', acc('VEC2', uv))
  .setAttribute('JOINTS_0', acc('VEC4', part)).setAttribute('WEIGHTS_0', acc('VEC4', wt)).setAttribute('_PAINT', acc('VEC3', paint))
  .setIndices(acc('SCALAR', new Uint16Array(idx))).setMaterial(mat)
TARGETS.forEach(([name], m) => prim.addTarget(doc.createPrimitiveTarget(name).setAttribute('POSITION', acc('VEC3', morphs[m]))))
const mesh = doc.createMesh('Cat').addPrimitive(prim).setWeights(TARGETS.map(() => 0))
  .setExtras({ targetNames: TARGETS.map(([name]) => name), inkVerts: body.n, inkTris: body.idx.length / 3, parts: PARTS })
top.addChild(doc.createNode('Cat').setMesh(mesh).setSkin(catSkin))
doc.getRoot().getAsset().extras = { title: 'Bicolor Cat', author: 'kenchoo (https://sketchfab.com/kenchoo)', license: 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
  source: 'https://sketchfab.com/3d-models/bicolor-cat-e623a618ca344a8393d7ba4d63ec23cf', changed: 'made one mesh at rest, its joints taken onto the game\'s parts, its coat recoloured four ways, its animation and other pictures left out' }
await io.write(OUT, doc)
console.log('wrote', OUT, 'verts', N, 'tris', idx.length / 3)

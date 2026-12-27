// (item 2030) the quilts laid out flat: how they're cut, for blender/futon.py to make them and print them by. The game bends each over the one in it
// (src/game/staff/sleepQuilt.ts). A flat cloth over someone round is stretched here and squeezed there whatever's done (the crosses down his sides came out
// twice as long, leaning, laid out by how far each is along its row and its column): these are cut with the least of that there can be over all the
// ways each is seen to lie, asleep: his face up, turned on its pillow, rolled over.
// Writes blender/futon_quilt.json: `across` their columns from their middle to their hem (0 .. 1), `along` their rows from their foot to their edge (0 .. 1
// of their length); for each of them (`owner`; `staff`, slimmer: less of it goes over them, it's cut narrower) `x` and `z`, where each row's columns are,
// laid flat (the futon's own units). Run it again after changing how a quilt lies, then futon.py.
//   node scripts/quilt-flat.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { OVER_OWNER, OVER_STAFF, QUILT, foldsOf, layQuilt, newQuilt, quiltRows } from '../src/game/staff/sleepQuilt.ts'

/** their columns: closest where it bends most over him, one just in from its hem for the hem's round */
export const ACROSS = [0, 0.17, 0.34, 0.53, 0.74, 0.94, 1], ROWS = 18
/** how they lie asleep, and how much of the time */
const WAYS = [[1, {}], [1, { face: 0.55 }], [0.3, { face: 0.74, roll: 0.3 }]]

/** `out`, `up`: how each place across and along the middle surface of the cloth over `over`, cut as flat as can be */
function cut(over, across, V) {
  const n = across.length, R = V.length, both = [...across.slice(1).map((a) => -a).reverse(), ...across], C = both.length, M = new Float64Array(R * C * 3), T = []
  // (each triangle of either half of it, each square of its grid cut both ways, each way it lies: its corners, how it's undone (the inverse of it by
  // itself, laid flat), how much of the whole it is)
  for (const [much, pose] of WAYS) {
    layQuilt({ ...newQuilt(), turned: 1, ...pose }, over, V, both, M)
    for (const side of [1, -1]) for (let j = 0; j + 1 < R; j++) for (let i = 0; i + 1 < n; i++) {
      const [a, b, c, d] = [[j, i], [j, i + 1], [j + 1, i], [j + 1, i + 1]].map(([r, k]) => ({ at: r * n + k, p: M.subarray((r * C + n - 1 + side * k) * 3, (r * C + n - 1 + side * k) * 3 + 3) }))
      for (const [p, q, r] of [[a, b, c], [b, d, c], [a, b, d], [a, d, c]]) {
        const e = [0, 1, 2].map((k) => q.p[k] - p.p[k]), f = [0, 1, 2].map((k) => r.p[k] - p.p[k]), l = Math.hypot(...e), x = (e[0] * f[0] + e[1] * f[1] + e[2] * f[2]) / l, y = Math.sqrt(Math.max(1e-12, f[0] ** 2 + f[1] ** 2 + f[2] ** 2 - x * x))
        T.push([p.at, q.at, r.at, 1 / l, -x / (l * y), 1 / y, much * l * y])
      }
    }
  }
  // (what it costs, `u` where each place is on the flat: stretched and squeezed count alike, folded over not allowed; `g` which way is dearer. Its middle
  // stays its middle, its foot straight)
  const N = R * n * 2, held = (k) => (k % 2 ? k < 2 * n : (k / 2) % n === 0)
  const cost = (u, g) => {
    let E = 0
    g.fill(0)
    for (const [a, b, c, p, q, r, w] of T) {
      const ex = u[2 * b] - u[2 * a], ez = u[2 * b + 1] - u[2 * a + 1], fx = u[2 * c] - u[2 * a], fz = u[2 * c + 1] - u[2 * a + 1], A = ex * p, B = ex * q + fx * r, D = ez * p, F = ez * q + fz * r, d = A * F - B * D
      if (d <= 1e-3) return Infinity
      const all = A * A + B * B + D * D + F * F, s = 2 * (1 + 1 / (d * d)), t = (2 * all) / d ** 3, gA = w * (A * s - t * F), gB = w * (B * s + t * D), gD = w * (D * s + t * B), gF = w * (F * s - t * A)
      E += (w * all * s) / 2
      const x1 = gA * p + gB * q, x2 = gB * r, z1 = gD * p + gF * q, z2 = gF * r
      g[2 * b] += x1; g[2 * c] += x2; g[2 * a] -= x1 + x2; g[2 * b + 1] += z1; g[2 * c + 1] += z2; g[2 * a + 1] -= z1 + z2
    }
    for (let k = 0; k < N; k++) if (held(k)) g[k] = 0
    return E
  }
  // (down it from a plain one, each step told by the last few: L-BFGS)
  let u = Float64Array.from({ length: N }, (_, k) => { const i = (k >> 1) % n; return k % 2 ? V[Math.floor(k / 2 / n)] * (1 - 0.3 * across[i]) : across[i] * 0.5 }), g = new Float64Array(N), E = cost(u, g)
  const was = [], dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0)
  for (let round = 0; round < 600; round++) {
    const q = Float64Array.from(g), al = []
    for (let i = was.length - 1; i >= 0; i--) { const { s, y } = was[i]; al[i] = dot(s, q) / dot(y, s); for (let k = 0; k < N; k++) q[k] -= al[i] * y[k] }
    const last = was.at(-1), size = last ? dot(last.s, last.y) / dot(last.y, last.y) : 1e-3
    for (let k = 0; k < N; k++) q[k] *= size
    was.forEach(({ s, y }, i) => { const be = dot(y, q) / dot(y, s); for (let k = 0; k < N; k++) q[k] += s[k] * (al[i] - be) })
    const down = dot(g, q), h = new Float64Array(N)
    let step = 1, to = u, F = Infinity
    while (step > 1e-9) { to = u.map((v, k) => v - step * q[k]); F = cost(to, h); if (F <= E - 1e-4 * step * down) break; step /= 2 }
    if (step <= 1e-9) break
    const s = to.map((v, k) => v - u[k]), y = h.map((v, k) => v - g[k]), done = E - F < 1e-11 * E
    if (dot(s, y) > 1e-15) { was.push({ s, y }); if (was.length > 12) was.shift() }
    u = to; g = h; E = F
    if (done) break
  }
  const at = (o) => Array.from({ length: R }, (_, j) => across.map((_, i) => Math.round(u[(j * n + i) * 2 + o] * 1e4) / 1e4 + 0))
  return { x: at(0), z: at(1) }
}
export function quiltFlat(across = ACROSS, rows = ROWS) {
  const V = new Float64Array(rows), p = newQuilt()
  foldsOf(p); quiltRows(rows, V, p.shakes)
  return { across, along: Array.from(V, (v) => Math.round((v / QUILT.long) * 1e4) / 1e4), owner: cut(OVER_OWNER, across, V), staff: cut(OVER_STAFF, across, V) }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const q = quiltFlat(), row = (r) => '[' + r.join(', ') + ']', rows = (m) => `[\n      ${m.map(row).join(',\n      ')}\n    ]`, one = (o) => `{\n    "x": ${rows(o.x)},\n    "z": ${rows(o.z)}\n  }`
  writeFileSync(new URL('../blender/futon_quilt.json', import.meta.url), `{\n  "across": ${row(q.across)},\n  "along": ${row(q.along)},\n  "owner": ${one(q.owner)},\n  "staff": ${one(q.staff)}\n}\n`)
  for (const k of ['owner', 'staff']) console.log(k, 'half its width', q[k].x[0].at(-1), 'at its foot,', Math.max(...q[k].x.map((r) => r.at(-1))), 'at its widest; its length', q[k].z.at(-1)[0], 'along its middle,', q[k].z.at(-1).at(-1), 'along its hem')
}

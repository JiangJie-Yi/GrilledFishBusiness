/**
 * (item 2030, the owner's 「棉被會蓋到鬍子以上一點，會比較有可愛感。」「這邊怪怪，應該會看到身體。」「搖醒老闆的時候，棉被被拉動的樣子很怪。」) the quilt
 * over the owner asleep on his futon, and over the staff on theirs: a cloth, not a block (roasting/quiltCloth bends blender/futon.py's by this).
 *
 * What it was: a solid slab, its head's end a white wall 0.4 high before his chin, his moustache lying across the top of that wall (items 1557,
 * 1675) and nothing of him seen between it and his head; pulled up, slipping as he was shaken, put back as he sat up, the whole of it was squeezed
 * and drawn out along its length like an accordion, its print sliding on it.
 *
 * What it is: its middle a line laid over what's under it (his feet, his belly, his chest, his chin, to just under his nose), its sides hanging from
 * that down to the mattress. Its own length never changes, so what's printed on it neither stretches nor slides: whatever happens to it is a
 * fold. Folded in three at his feet, it's drawn out over him; as he sits up it's turned back over itself to his lap, its white lining up; shaken,
 * it goes after his shoulders a moment late, one crease runs down it to his feet and dies away, its edge slips a little further down off his face
 * each time, and he pulls it up under his nose again. Its edge is cut in down his sides, so his collar and his shoulders show below his jaw.
 *
 * Pure: numbers in, points out, in the futon's own frame (blender/futon.py's: x across, y up, z along it from its foot to its head; the bar's
 * units). `v` is how far along the cloth from its foot's hem (0 .. QUILT.long), `a` how far across it (-1 .. 1).
 */
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** the cloth: its length along its middle; half its width as it lies; how high its middle lies when it's flat on the mattress (half its thickness
 * over it; `pressed`: folded away, its layers pressed down); how much lower its hems hang, past the mattress's edge; half of how far apart two
 * layers of it lie, folded away (`loop`) and turned back at his lap (`soft`); how much further down its edge is at its hems than in its middle */
export const QUILT = { long: 1.1, half: 0.39, rest: 0.092, pressed: 0.084, droop: 0.03, loop: 0.0125, soft: 0.032, back: 0.275 }

// ---- across it: how it falls from its middle to the mattress
/** its slope across it, of its steepest: puffed up over his belly, rounded to `full` of the way out and steep down his sides; round his face and his shoulders snug,
 * round as his cheeks are from its middle on to `round` of the way out; flattened out onto the mattress again from `flat` on, all but `hem` of it gone at its hem */
const FALL = { full: 0.74, round: 0.62, flat: 0.86, hem: 0.72 }
const slopeAt = (t: number, snug: number) => (snug ? 1 - (1 - clamp(t / FALL.round)) ** 2 : smooth(0, FALL.full, t)) * (1 - FALL.hem * smooth(FALL.flat, 1, t))
const RATIOS = 60, RATIO_MOST = 2.4, PLACES = 40, WIDE = PLACES + 1, BOTH = (RATIOS + 1) * WIDE
/** worked out once for each fall there may be (its height over its half width) and place across it, puffed up and (after them all) snug: how far out (of its half
 * width), how far down (of its height) and its slope there (rad) */
const OUT = new Float64Array(BOTH * 2), DOWN = new Float64Array(BOTH * 2), SLOPE = new Float64Array(BOTH * 2)
for (let snug = 0; snug < 2; snug++) {
  const N = PLACES * 4, xs = new Float64Array(N + 1), ds = new Float64Array(N + 1), o = snug * BOTH
  const run = (most: number) => { for (let i = 0; i < N; i++) { const q = most * slopeAt((i + 0.5) / N, snug); xs[i + 1] = xs[i] + Math.cos(q) / N; ds[i + 1] = ds[i] + Math.sin(q) / N } return ds[N] / xs[N] }
  for (let r = 0; r <= RATIOS; r++) {
    let lo = 0, hi = Math.PI * 0.6
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (run(m) < (r / RATIOS) * RATIO_MOST) lo = m; else hi = m }
    run(lo)
    for (let t = 0; t < WIDE; t++) { const k = t * 4, i = o + r * WIDE + t; OUT[i] = xs[k] / xs[N]; DOWN[i] = r ? ds[k] / ds[N] : 0; SLOPE[i] = lo * slopeAt(t / PLACES, snug) }
  }
  for (let t = 0; t < WIDE; t++) DOWN[o + t] = DOWN[o + WIDE + t]
}
const FELL = { out: 0, down: 0, slope: 0 }
/** how it's fallen `t` of the way across (0 .. 1), `ratio` its height there over its half width, `snug` of the way from puffed up to snug */
function fell(ratio: number, t: number, snug: number) {
  const r = clamp(ratio / RATIO_MOST) * RATIOS, r0 = Math.min(RATIOS - 1, Math.floor(r)), fr = r - r0, k = clamp(t) * PLACES, k0 = Math.min(PLACES - 1, Math.floor(k)), fk = k - k0
  FELL.out = 0; FELL.down = 0; FELL.slope = 0
  for (let s = snug > 0 ? 1 : 0; s >= (snug < 1 ? 0 : 1); s--) {
    const w = s ? snug : 1 - snug, i = s * BOTH + r0 * WIDE + k0, j = i + WIDE, a = (1 - fk) * (1 - fr) * w, b = fk * (1 - fr) * w, c = (1 - fk) * fr * w, d = fk * fr * w
    FELL.out += OUT[i] * a + OUT[i + 1] * b + OUT[j] * c + OUT[j + 1] * d
    FELL.down += DOWN[i] * a + DOWN[i + 1] * b + DOWN[j] * c + DOWN[j + 1] * d
    FELL.slope += SLOPE[i] * a + SLOPE[i + 1] * b + SLOPE[j] * c + SLOPE[j + 1] * d
  }
  return FELL
}

// ---- along it: over what's under it
/** who's under it, lying on their back: the line its middle lies along over them ([along from the futon's foot, up]), how far along it reaches drawn all
 * the way up (just under their nose), how much higher it is over their mouth with their face straight up (less than nothing: lower), and where they bend as they sit up */
export type QuiltOver = { line: readonly (readonly [number, number])[]; edge: number; nose: number; waist: readonly [number, number] }
/** the owner, lying as he does (staff/Boss's, game/staff/layFromHead's): over his round belly and his chest, down into his neck a little and up over
 * his chin and his moustache (half way between a breath in and out); his face straight up, lower over his mouth than over his cheek, his nose up out of it: as high as that, its edge hid
 * his nose from his feet */
export const OVER_OWNER: QuiltOver = {
  line: [[0, 0.085], [0.05, 0.096], [0.12, 0.155], [0.2, 0.285], [0.28, 0.42], [0.36, 0.503], [0.46, 0.547], [0.56, 0.555], [0.66, 0.546], [0.74, 0.522],
    [0.8, 0.547], [0.845, 0.577], [0.875, 0.587], [0.93, 0.592]],
  edge: 0.875, nose: -0.012, waist: [0.483, 0.282],
}
/** one of those living in, slimmer than he is and none of a moustache to them: over their front and up over their chin, to just under their nose as well */
export const OVER_STAFF: QuiltOver = {
  line: [[0, 0.085], [0.05, 0.098], [0.1, 0.155], [0.15, 0.255], [0.2, 0.335], [0.27, 0.382], [0.35, 0.408], [0.43, 0.412], [0.52, 0.4], [0.6, 0.384],
    [0.67, 0.385], [0.72, 0.39], [0.76, 0.392], [0.8, 0.397], [0.93, 0.402]],
  edge: 0.778, nose: 0, waist: [0.483, 0.2],
}
/** a smooth line through those points */
function lineAt(P: QuiltOver['line'], z: number) {
  const n = P.length
  let i = 0
  while (i < n - 2 && z > P[i + 1][0]) i++
  const slope = (k: number) => (k <= 0 ? 0 : k >= n - 1 ? (P[n - 1][1] - P[n - 2][1]) / (P[n - 1][0] - P[n - 2][0]) : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]))
  if (z >= P[n - 1][0]) return P[n - 1][1] + (z - P[n - 1][0]) * slope(n - 1)
  const h = P[i + 1][0] - P[i][0], u = (z - P[i][0]) / h, u2 = u * u, u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * P[i][1] + (u3 - 2 * u2 + u) * slope(i) * h + (3 * u2 - 2 * u3) * P[i + 1][1] + (u3 - u2) * slope(i + 1) * h
}
const STEPS = 120, REACH = 0.96, stepZ = (m: number) => (m / STEPS) * REACH
/** each one's line, its height at each step along, and how far over them it is from the futon's foot to where its edge comes (worked out once) */
const LAIN = new WeakMap<QuiltOver, { up: Float64Array; long: number }>()
function lainOver(o: QuiltOver) {
  let l = LAIN.get(o)
  if (!l) {
    const up = new Float64Array(STEPS + 1)
    for (let m = 0; m <= STEPS; m++) up[m] = lineAt(o.line, stepZ(m))
    let long = 0
    for (let m = 1; m <= STEPS && stepZ(m - 1) < o.edge; m++) long += Math.min(1, (o.edge - stepZ(m - 1)) / (stepZ(m) - stepZ(m - 1))) * Math.hypot(stepZ(m) - stepZ(m - 1), up[m] - up[m - 1])
    LAIN.set(o, l = { up, long })
  }
  return l
}

/** how it lies just now, and what's under it is doing */
export type QuiltPose = {
  /** how far it's drawn up: 0 folded in three at his feet .. 1 to just under his nose */
  up: number
  /** which way it goes between the two: 0 drawn out of its fold in three; 1 turned back over itself, its lining up, to his lap (LAP.up) and folded away
   * from there */
  turned: number
  /** how far he's sat up under it from lying (rad) */
  sit: number
  /** how much higher his chest and his belly are than as he lies still (his breath; heaving over as he turns) */
  heave: number
  /** how far round his face is on its pillow (rad, toward +x), and his body rolled over with it (the same way) */
  face: number
  roll: number
  /** how far down off his face its edge has slipped (slipOf) */
  slip: number
  /** how far short of the mattress its hems hang either side, of how high it is there (over two of them, with no room to let it out) */
  short: number
  /** how long ago each of his last shakes was (s, the oldest first; Infinity: none) */
  shakes: number[]
}
/** what's under it is doing, by itself */
export type QuiltUnder = Omit<QuiltPose, 'up' | 'turned'>
/** `p` as it lies drawn up by `cover`, the futon `fold` of the way folded up, over what's under it (`u`) */
export function quiltAs(p: QuiltPose, cover: number, turned: number, fold: number, u: QuiltUnder) {
  p.up = cover * (1 - smooth(0, 1, fold)); p.turned = turned
  p.sit = u.sit; p.heave = u.heave; p.face = u.face; p.roll = u.roll; p.slip = u.slip; p.short = u.short
  for (let i = 0; i < p.shakes.length; i++) p.shakes[i] = u.shakes[i]
  return p
}
export const newQuilt = (): QuiltPose => ({ up: 1, turned: 0, sit: 0, heave: 0, face: 0, roll: 0, slip: 0, short: 0, shakes: [Infinity, Infinity, Infinity] })
/** what's under it as he sleeps downstairs, from staff/Boss each frame */
export const QUILT_UNDER: QuiltUnder = { sit: 0, heave: 0, face: 0, roll: 0, slip: 0, short: 0, shakes: [Infinity, Infinity, Infinity] }
/** how much higher his chest and his belly come by one of his breath as it's counted (staff/Boss's `br`: his size, so much of it), swelling as he lies there */
export const CHEST_BY_BREATH = 0.85
/** turned back at his lap: how far drawn up that is; how far along the cloth it's folded there; how much lower it lies over his feet with him sat up (`sat`
 * rad: all of it), none of his belly to hold it up; how much of it by its foot lies as it did, the rest of it gathered to so much of its length under what's
 * turned back over it */
export const LAP = { up: 0.18, at: 0.64, low: 0.45, sat: 1.29, foot: 0.13, gather: 0.51 }

/** the line its middle lies along as he is just now: where each step of it is (along, up), how far along the line that is, how far its upper half is
 * turned up with him, its height over where its hems lie, and how snug it is */
const LZ = new Float64Array(STEPS + 1), LY = new Float64Array(STEPS + 1), LS = new Float64Array(STEPS + 1), LT = new Float64Array(STEPS + 1), LH = new Float64Array(STEPS + 1),
  LN = new Float64Array(STEPS + 1)
/** how far along him it's puffed up, and from where on it's snug; and from where on it's over his mouth */
const SNUG = [0.6, 0.82] as const, MOUTH = [0.76, 0.86] as const
/** his face turned so far (rad) it's off his nose and his mouth and over his cheek */
const ASIDE = 0.5
/** higher as he breathes in, it's drawn up over him from its foot by so much of that (it stays under his nose) */
const DRAWN = 0.6
let drawn = 0
/** (the crease at his lap, eased round over this many steps either side of it) */
const CREASE = 9
let steps = STEPS
function layLine(o: QuiltOver, p: QuiltPose, open: number) {
  const L = lainOver(o).up, [wz, wy] = o.waist, c = Math.cos(p.sit), s = Math.sin(p.sit), low = 1 - LAP.low * smooth(0, LAP.sat, p.sit)
  const nose = o.nose * (1 - smooth(0, ASIDE, Math.abs(p.face)))
  drawn = DRAWN * p.heave * open * (1 - smooth(0, 0.3, p.sit))
  const over = (m: number) => L[m] + p.heave * smooth(0.25, 0.5, stepZ(m)) + nose * smooth(MOUTH[0], MOUTH[1], stepZ(m)), lap = (m: number) => QUILT.rest + (over(m) - QUILT.rest) * low
  // (sat up: over his feet as far as where his belly comes up out of it, his upper half's line turned up about his waist from there)
  let from = STEPS + 1, meet = 0
  if (p.sit > 1e-4) for (let m = Math.round((wz / REACH) * STEPS); m <= STEPS; m++) {
    const dz = stepZ(m) - wz, dy = over(m) - wy, z = wz + dz * c - dy * s, y = wy + dz * s + dy * c, at = clamp(z / REACH) * STEPS, a0 = Math.min(STEPS - 1, Math.floor(at))
    if (y > lerp(lap(a0), lap(a0 + 1), at - a0)) { from = m; meet = z; break }
  }
  const feet = from > STEPS ? STEPS : clamp(Math.floor((meet / REACH) * STEPS), 1, STEPS)
  steps = Math.min(STEPS, feet + (from > STEPS ? 0 : STEPS - from))
  for (let m = 0; m <= feet; m++) { LZ[m] = stepZ(m); LY[m] = lap(m); LT[m] = 0; LH[m] = LY[m] - QUILT.rest; LN[m] = smooth(SNUG[0], SNUG[1], stepZ(m)) }
  for (let i = feet + 1; i <= steps; i++) {
    const m = from + i - feet - 1, dz = stepZ(m) - wz, y0 = over(m), dy = y0 - wy
    LZ[i] = wz + dz * c - dy * s; LY[i] = wy + dz * s + dy * c; LT[i] = p.sit; LH[i] = y0 - QUILT.rest; LN[i] = smooth(SNUG[0], SNUG[1], stepZ(m))
  }
  if (from <= STEPS) {
    const a = Math.max(0, feet - CREASE), e = Math.min(steps, feet + CREASE + 1), az = LZ[a], ay = LY[a], ah = LH[a], ez = LZ[e], ey = LY[e], eh = LH[e], mz = (LZ[feet] + LZ[feet + 1]) / 2, my = (LY[feet] + LY[feet + 1]) / 2
    for (let i = a; i <= e; i++) { const u = (i - a) / (e - a), q = 1 - u; LZ[i] = q * q * az + 2 * u * q * mz + u * u * ez; LY[i] = q * q * ay + 2 * u * q * my + u * u * ey; LT[i] = p.sit * u; LH[i] = lerp(ah, eh, u) }
  }
  // (folded away at his feet, none of him under it: down on the mattress)
  if (open < 1) for (let i = 0; i <= steps; i++) { LY[i] = lerp(QUILT.pressed, LY[i], open); LH[i] *= open }
  LS[0] = 0
  for (let i = 1; i <= steps; i++) LS[i] = LS[i - 1] + Math.hypot(LZ[i] - LZ[i - 1], LY[i] - LY[i - 1])
}
const ON = { z: 0, y: 0, turn: 0, high: 0, snug: 0, nz: 0, ny: 1 }
/** where `s` along that line is, and which way's out of it there */
function onLine(s: number) {
  let a = 0, b = steps
  if (s <= 0) b = 1
  else if (s >= LS[steps]) a = steps - 1
  else while (b - a > 1) { const m = (a + b) >> 1; if (LS[m] <= s) a = m; else b = m }
  const u = (s - LS[a]) / (LS[b] - LS[a] || 1e-9), i0 = Math.max(0, a - 2), i1 = Math.min(steps, b + 2), dz = LZ[i1] - LZ[i0], dy = LY[i1] - LY[i0], l = Math.hypot(dz, dy) || 1
  ON.z = lerp(LZ[a], LZ[b], u); ON.y = lerp(LY[a], LY[b], u); ON.turn = lerp(LT[a], LT[b], clamp(u)); ON.high = Math.max(0, lerp(LH[a], LH[b], clamp(u))); ON.snug = lerp(LN[a], LN[b], clamp(u))
  ON.nz = -dy / l; ON.ny = dz / l
  return ON
}

// ---- its folds: where each place along the cloth is along that line, and how far off it
/** where along the cloth it's folded back on itself, and where forward again (past its end: not at all); half of how far apart its layers are there; how
 * much it's gathered along the line, from how far up from its foot on; how far it's opened out (0 folded away, pressed down flat); how much of its edge's cut down his sides each
 * of the two folds goes along with (`bent`, `bentOn`: as its edge first comes over there, all the way down to its hems with it, straight across once there's enough of it over) */
export const FOLD = { back: 0, on: 0, loop: 0, gather: 1, foot: 0, open: 1, bent: 0, bentOn: 0 }
/** at the least so much of it turned over at its hems as well, from the start (straight across from the start, its edge crossed from over it to beside it half way down his sides,
 * twisted into spikes there) */
const TURNED = 0.1
export function foldsOf(p: QuiltPose) {
  const L = QUILT.long, up = clamp(p.up), off = L + 2.2 * QUILT.soft, never = L * 1.2
  // (drawn out of its fold in three: its bottom third stays where it is, its edge comes up over it)
  const drawn = L / 3 + (L / 3 - IN) * (1 - up)
  // (turned back over itself, the fold going down from its edge to his lap; from there folded in three again, what comes back over its foot folded in)
  const down = clamp((1 - up) / (1 - LAP.up)), away = clamp(1 - up / LAP.up), lying = up >= LAP.up, lap = lerp(LAP.at, L / 3, away)
  FOLD.back = lerp(L / 3, lying ? lerp(off, LAP.at, down) : lap, p.turned)
  FOLD.on = lerp(drawn, lying ? never : lerp(never, 2 * lap - IN, smooth(0, 0.3, away)), p.turned)
  FOLD.loop = lerp(QUILT.loop, lerp(QUILT.soft, QUILT.loop, away), p.turned)
  FOLD.gather = lerp(lerp(GATHERED, 1, smooth(0, 0.6, up)), lying ? lerp(1, LAP.gather, down) : lerp(LAP.gather, GATHERED, away), p.turned)
  FOLD.foot = p.turned * LAP.foot * (lying ? 1 : 1 - away)
  FOLD.open = smooth(0, 0.2, up)
  FOLD.bent = clamp(1 - (L - FOLD.back - TURNED) / QUILT.back); FOLD.bentOn = clamp(1 - (L - FOLD.on - TURNED) / QUILT.back)
  return FOLD
}
/** folded away at his feet, how much it's gathered: a third of it over as much of the mattress as the old one took up there (0.247), what he
 * stands before, steps over and carries (staff/Boss's layBow, the pillow on it, rooms/DormRoom's QUILT_ON) */
const GATHERED = 0.66
/** how far in from its foot it's folded over itself there again */
const IN = 0.012
const PARTS = 160, FW = new Float64Array(PARTS + 1), FO = new Float64Array(PARTS + 1)
function foldLine() {
  const dv = QUILT.long / PARTS, turn = (v: number, at: number) => clamp((v - at) / FOLD.loop + Math.PI / 2, 0, Math.PI)
  let w = 0, o = 0
  for (let i = 0; i <= PARTS; i++) { FW[i] = w; FO[i] = o; const v = (i + 0.5) * dv, q = turn(v, FOLD.back) - turn(v, FOLD.on); w += Math.cos(q) * dv; o += Math.sin(q) * dv }
}
/** how far short of under his nose its edge is (along him): what of his face it's left bare */
export function edgeShort(p: QuiltPose) {
  foldsOf(p)
  const L = QUILT.long
  return p.slip + Math.max(0, Math.min(L, FOLD.on) - FOLD.back) * 2
}

// ---- its rows: where along the cloth the points it's drawn by are
/** its rows by its foot's hem and by its edge are always there; the rest between them, most of them where it's folded or creased */
export const FOOT_ROWS = [0, 0.014, 0.045], HEAD_ROWS = [0.1, 0.055, 0.02, 0]
const BITS = 96, SUM = new Float64Array(BITS + 1)
export function quiltRows(n: number, out: Float64Array, shakes: readonly number[]) {
  const L = QUILT.long, f = FOOT_ROWS.length, h = HEAD_ROWS.length, a = FOOT_ROWS[f - 1], b = L - HEAD_ROWS[0], k = Math.PI * FOLD.loop * 0.6, one = Math.exp(-(((FOLD.on - FOLD.back) / (2 * k)) ** 2))
  for (let i = 0; i < BITS; i++) {
    const v = lerp(a, b, (i + 0.5) / BITS), p = (v - FOLD.back) / k, q = (v - FOLD.on) / k
    let crease = 0
    for (const t of shakes) if (t < SHAKE.over) crease += creaseAt(t, v / L)
    SUM[i + 1] = SUM[i] + 1 + 9 * (Math.exp(-p * p) + Math.exp(-q * q)) * (1 - one) + 40 * crease
  }
  for (let i = 0; i < f; i++) out[i] = FOOT_ROWS[i]
  for (let i = 0; i < h; i++) out[n - h + i] = L - HEAD_ROWS[i]
  const m = n - f - h + 1
  for (let i = 1, j = 0; i < m; i++) { const want = (i / m) * SUM[BITS]; while (j < BITS - 1 && SUM[j + 1] < want) j++; out[f - 1 + i] = lerp(a, b, (j + (want - SUM[j]) / (SUM[j + 1] - SUM[j])) / BITS) }
}

// ---- all of it
/** its edge a touch lower right under his nose than over his cheeks: by how much, how wide (of the way to its hem), how far across it is as he turns his face (a rad) */
const NOSE = { dip: 0.014, wide: 0.12, round: 0.65 }
/** where its edge is cut in down his sides, his shoulders seen past it: from how far out across it and all of it by where, from how far along */
const CUT = { from: 0.3, to: 0.95, along: 0.5 }
/** his face turned, his chin carries it round with him: so far across him for each rad (of its half width), none of it at its hems, all of it from so far along
 * (from .. by). (Its cut went across it after his face, what's printed on it leaning over with that) */
const CARRIED = { by: 0.2, along: [0.25, 0.8] as const }
/** slipped down off him, its foot goes off the mattress's end and hangs to the floor there, its corners no lower than its middle: so far down, by so far past it, that
 * much less far out for it */
const HANG = { down: 0.062, by: 0.1, in: 0.03 }
/** rolled over, his arm on the side away from where he faces comes up under it: by how much of each rad, from how far out, where along (up by .. down
 * from) */
const ROLLED = { up: 0.22, from: 0.15, along: [0.5, 0.64, 0.86, 1] as const }
/** its middle surface as it lies: for each of its rows (`V`, along the cloth) and columns (`A`, across), a point (x, y, z), into `out` */
export function layQuilt(p: QuiltPose, o: QuiltOver, V: ArrayLike<number>, A: ArrayLike<number>, out: Float64Array) {
  foldsOf(p); layLine(o, p, FOLD.open); foldLine()
  const L = QUILT.long, fit = lerp(1, lainOver(o).long / L, FOLD.open), { foot, gather, bent, bentOn } = FOLD, between = (FOLD.back + FOLD.on) / 2, carried = clamp(CARRIED.by * p.face, -0.3, 0.3), nose = clamp(NOSE.round * p.face, -0.45, 0.45)
  for (let j = 0, m = 0; j < V.length; j++) {
    const along = V[j] / L, cut = QUILT.back * smooth(CUT.along, 1, along), dip = NOSE.dip * smooth(0.85, 1, along), round = carried * smooth(CARRIED.along[0], CARRIED.along[1], along)
    const arm = p.roll ? ROLLED.up * smooth(ROLLED.along[0], ROLLED.along[1], along) * (1 - smooth(ROLLED.along[2], ROLLED.along[3], along)) : 0
    let crease = 0, sway = 0
    for (const t of p.shakes) if (t < SHAKE.over) { crease += creaseAt(t, along); sway += quiltSway(t, along) }
    for (let i = 0; i < A.length; i++, m += 3) {
      const a = A[i], at = a + round * (1 - Math.abs(a)), t = Math.abs(at), g = Math.sign(at)
      const aside = cut * smooth(CUT.from, CUT.to, Math.abs(a)), own = V[j] - aside - dip * Math.exp(-(((at - nose) / NOSE.wide) ** 2)), b = aside * bent, n = aside * bentOn
      // (its folds that much nearer its foot here: the same line, so far along; past the second of them, what's between the two that much shorter)
      const past = own > between - (b + n) / 2, k = clamp((own + (past ? n : b)) / L) * PARTS, k0 = Math.min(PARTS - 1, Math.floor(k)), w = lerp(FW[k0], FW[k0 + 1], k - k0) + (past ? n - 2 * b : -b)
      const q = onLine((w > foot ? foot + (w - foot) * gather : w) * fit + drawn - p.slip), f = fell(q.high / QUILT.half, t, q.snug)
      const hung = q.z < 0 ? smooth(0, HANG.by, -q.z) : 0, down = f.down * (1 - p.short) * q.high
      let off = lerp(FO[k0], FO[k0 + 1], k - k0) + crease * (1 - t * t)
      if (p.roll * g < 0) off -= p.roll * g * arm * smooth(ROLLED.from, 0.45, t) * (1 - smooth(0.6, 0.9, t))
      const sn = Math.sin(f.slope) * g, cs = Math.cos(f.slope), l = Math.hypot(sn, cs * q.nz, cs * q.ny) || 1, x = g * f.out * QUILT.half + (sn / l) * off
      out[m] = x + sway * (1 - f.down)
      out[m + 1] = q.y - Math.cos(q.turn) * down + ((cs * q.ny) / l) * off - QUILT.droop * smooth(0.27, 0.39, Math.abs(x)) * (1 - smooth(0, 0.4, q.turn)) * (1 - hung) - HANG.down * hung
      out[m + 2] = q.z + HANG.in * hung + Math.sin(q.turn) * down + ((cs * q.nz) / l) * off
    }
  }
}
/**
 * (item 2030) Let out over two of a night (item 1674) it's drawn wider than it's cut: where on it, laid flat, each place across the middle of a row reads its print, so what's printed there is
 * as big as ever (drawn out along with it, its little flowers were nearly twice as wide as they're high): as far in from the last of them as the cloth between is drawn, and on past its middle
 * into its other half's, the same the other way round. `x`, `z`: the row's `n` places laid flat, from its middle's (x 0) out to the one that stays where it is; `by`: how many times as long as
 * it's cut each piece from one to the next is drawn; into `X` (less than nothing past its middle) and `Z`
 */
export function letOut(n: number, x: ArrayLike<number>, z: ArrayLike<number>, by: ArrayLike<number>, X: Float64Array, Z: Float64Array) {
  const long = (i: number) => Math.hypot(x[i + 1] - x[i], z[i + 1] - z[i])
  X[n - 1] = x[n - 1]; Z[n - 1] = z[n - 1]
  for (let i = n - 2, d = 0; i >= 0; i--) {
    d += long(i) * by[i]
    // (in to its middle, then out over its other half)
    let left = d, k = n - 2
    while (k >= 0 && left > long(k)) left -= long(k--)
    if (k >= 0) { const f = left / long(k); X[i] = lerp(x[k + 1], x[k], f); Z[i] = lerp(z[k + 1], z[k], f); continue }
    for (k = 0; k < n - 2 && left > long(k);) left -= long(k++)
    const f = clamp(left / long(k)); X[i] = -lerp(x[k], x[k + 1], f); Z[i] = lerp(z[k], z[k + 1], f)
  }
}

// ---- drawn up and put back by the one under it
/** how far drawn up it is as he sits up in it: turned back off his face to his chest first (`back`: 0 .. 1), `first` of the way to his lap; the rest of it
 * falls there as he comes up out of it (`up`: 0 lying .. 1 sat) */
export const SAT = { first: 0.42, by: 0.85 }
export const coverSat = (back: number, up: number) => 1 - (1 - LAP.up) * (SAT.first * clamp(back) + (1 - SAT.first) * smooth(0, SAT.by, up))
/** drawn up over himself, his hands take hold of its edge once it's come up past them where they lie at his sides (so far drawn up) */
export const PASSES = 0.56
/**
 * His hands at its edge: `a` out across it (of half its width), below his cheeks and before his shoulders (nearer his face, his mittens came through his cheeks on their way and
 * his sleeves up through the quilt); `off` a mitten's middle off the cloth's (the cloth between his thumb under it and his fingers over it), so far in from its edge (`hold`);
 * under it from beside him (`from`, of the way along it, `by` out across it), out round its edge (`wide` of that further off it half way round) and over onto it, by `round` (rad, from straight
 * under its edge); `reach` s about it, `let` s back. As it's turned back off him (all of it by so far down, `crest`: up to .. from): on the crest of its fold (`on` out across it), from his own side of it,
 * `past` where it's turned back; pushed down there with them, and they lie on it at his lap. (Nowhere further from his shoulders than his short arms go, 0.3 of his own measure,
 * as they're kept)
 */
export const HANDS = { a: 0.6, by: 0.78, on: 0.4, off: 0.07, wide: 0.3, hold: 0.04, from: 0.64, round: 2.85, reach: 0.4, let: 0.5, crest: [0.7, 0.9], past: 0.02 }
const HAND_V = [0, 0], HAND_A = [0, 0], FOUR = new Float64Array(12), HELD = { x: 0, y: 0, z: 0 }
/** a point of the cloth `v` along it, `a` across it (`side` 1 or -1), and off it by `up` on its top's side and `on` further along it, into HELD */
function offCloth(p: QuiltPose, o: QuiltOver, v: number, a: number, side: number, up: number, on: number) {
  HAND_V[0] = v - 0.02; HAND_V[1] = v; HAND_A[0] = side > 0 ? a - 0.05 : -a - 0.05; HAND_A[1] = HAND_A[0] + 0.05
  if (side < 0) { HAND_A[0] += 0.05; HAND_A[1] += 0.05 }
  layQuilt(p, o, HAND_V, HAND_A, FOUR)
  // (the four: [row, column] 0 0, 0 1, 1 0, 1 1; its own is the outer of the last two on +x, the inner of them on -x)
  const c = side > 0 ? 9 : 6, d = side > 0 ? 3 : 0, wx = FOUR[c] - FOUR[d], wy = FOUR[c + 1] - FOUR[d + 1], wz = FOUR[c + 2] - FOUR[d + 2], wl = Math.hypot(wx, wy, wz) || 1
  const ux = FOUR[9] - FOUR[6], uy = FOUR[10] - FOUR[7], uz = FOUR[11] - FOUR[8], nx = wy * uz - wz * uy, ny = wz * ux - wx * uz, nz = wx * uy - wy * ux, nl = Math.hypot(nx, ny, nz) || 1
  HELD.x = FOUR[c] + (nx / nl) * up + (wx / wl) * on; HELD.y = FOUR[c + 1] + (ny / nl) * up + (wy / wl) * on; HELD.z = FOUR[c + 2] + (nz / nl) * up + (wz / wl) * on
  return HELD
}
/** how far his hands are on the crest of what's turned back of it (1), not at its edge */
export const crestOf = (up: number, turned: number) => turned * (1 - smooth(HANDS.crest[0], HANDS.crest[1], up))
/** where the middle of one of his hands is (`side`: 1 toward +x): `k` of its way from beside him under the quilt (0) out onto its edge (1), or, turned back off him, to its fold */
export function handOn(p: QuiltPose, o: QuiltOver, k: number, side: number) {
  // (as it's turned back, under its edge and not round it: on the side of it that comes up, what's turned back never goes through them)
  k = Math.min(k, 1 - 0.5 * p.turned * (1 - smooth(0.8, 1, p.up)))
  const L = QUILT.long, lap = crestOf(p.up, p.turned), under = clamp(k / 0.55), out = clamp((k - 0.45) / 0.55), q = -Math.PI / 2 + HANDS.round * out * out * (3 - 2 * out)
  // (drawn up out of its fold in three: from its edge itself as that comes up to them, not from what of it's still at his feet)
  const wide = 1 + HANDS.wide * Math.sin(Math.PI * out), from = lerp(HANDS.from * L, L - HANDS.hold, (1 - p.turned) * clamp((1 - p.up) / (1 - PASSES)))
  offCloth(p, o, lerp(from, L - HANDS.hold, under * under * (3 - 2 * under)), lerp(HANDS.by, HANDS.a, smooth(0.6, 1, k)), side,
    HANDS.off * wide * Math.sin(q), (HANDS.off + HANDS.hold * Math.cos(q)) * wide * Math.cos(q) * smooth(0.5, 1, under))
  if (lap > 0) {
    const { x, y, z } = HELD
    foldsOf(p)
    // (what's turned back there has its underside up)
    offCloth(p, o, Math.min(L, FOLD.back + HANDS.past), HANDS.on, side, -HANDS.off, 0)
    HELD.x = lerp(x, HELD.x, lap); HELD.y = lerp(y, HELD.y, lap); HELD.z = lerp(z, HELD.z, lap)
  }
  return HELD
}

// ---- shaken
/**
 * Shaken in his sleep: his shoulders rock (`sway` rad about his feet, `roll` about his length, `beat` times a second, dying away in `fade` s); the cloth
 * goes after them (`follow` across at the most), later the further from them it is (`late` s behind, `lag` s more at his feet); one crease of it runs
 * from his shoulders to his feet in `run` s, `crease` high at its start, `wide` of its length; its edge slips `slip` a shake down off his face (`most` at
 * the most), the whole of it, in `slide` s; and `rest` s after the last of them, his eyes shut, his hands come up to it and he pulls it up under his nose again, in `pull`
 * s. Nothing of a shake is left on the cloth after `over` s
 */
export const SHAKE = { sway: 0.085, roll: 0.1, beat: 4.4, fade: 0.17, follow: 0.06, late: 0.05, lag: 0.16, crease: 0.05, wide: 0.075, run: 0.85, slip: 0.04, most: 0.1, slide: 0.26,
  rest: 0.75, pull: 0.8, over: 1.4 }
const rock = (t: number, beat: number, fade: number) => (t <= 0 ? 0 : Math.sin(2 * Math.PI * beat * t) * Math.exp(-t / fade))
/** how far his shoulders are rocked over (of SHAKE's sway and roll), `t` s after a shake */
export const shoulderRock = (t: number) => (t < SHAKE.over ? rock(t, SHAKE.beat, SHAKE.fade) : 0)
/** how far the cloth's carried across with them, `t` s after a shake, `along` it (0 its foot .. 1 its edge): what's over his face goes with his face, as far and as
 * soon (his cheek came through it before it had moved), the rest of it after */
export const quiltSway = (t: number, along: number) => {
  const by = smooth(0.62, 0.92, along), late = SHAKE.late + SHAKE.lag * (1 - clamp(along))
  return SHAKE.follow * smooth(0.12, 0.8, along) * (1 - by) * rock(t - late, SHAKE.beat * 0.8, SHAKE.fade * 1.5) + SHAKE.sway * OVER_OWNER.edge * by * shoulderRock(t)
}
/** where along it the crease is, `k` (0 .. 1) through its run: from his shoulders, quick at first, to his feet */
export const creaseFrom = (k: number) => lerp(0.84, 0.14, 1 - (1 - k) ** 1.5)
/** how high the crease stands `along` it, `t` s after a shake */
export function creaseAt(t: number, along: number) {
  const k = (t - SHAKE.late) / SHAKE.run
  if (k <= 0 || k >= 1) return 0
  const d = (along - creaseFrom(k)) / SHAKE.wide
  return SHAKE.crease * smooth(0, 0.12, k) * (1 - k) ** 1.4 * Math.exp(-d * d)
}
/** how far he's pulled it up again (0 .. 1, a touch past it and back), `t` s after the last shake: a tug, a breath, and a longer one */
export function pullUp(t: number) {
  const k = clamp((t - SHAKE.rest) / SHAKE.pull)
  return k <= 0 || k >= 1 ? k : 0.42 * smooth(0, 0.3, k) + 0.66 * smooth(0.42, 0.8, k) - 0.08 * smooth(0.82, 1, k)
}
/** whether his hands are to be at its edge, `t` s after the last shake: up to it in time to pull (they take HANDS.reach s), let go of it after */
export const holdsAfter = (t: number) => t > SHAKE.rest - HANDS.reach && t < SHAKE.rest + SHAKE.pull + 0.1
/** how far up he lifts his head and his shoulders, groaning, as he's shaken (0 lying .. 1), for how long ago each of the shakes was: up at once, down again as
 * he pulls the quilt up over himself */
export function stirOf(shakes: readonly number[]) {
  let s = 0
  for (const t of shakes) if (t < SHAKE.rest + SHAKE.pull) s = Math.max(s, smooth(0.03, 0.36, t) * (1 - smooth(SHAKE.rest - 0.05, SHAKE.rest + 0.6, t)))
  return s
}
/** how far down off his face its edge has slipped, for how long ago each of the shakes was (s, the oldest first): further with each, up again as he pulls */
export function slipOf(shakes: readonly number[]) {
  let s = 0
  for (let i = 0; i < shakes.length; i++) {
    if (shakes[i] === Infinity) continue
    // (this one's, till the next came)
    const t = shakes[i] - (i + 1 < shakes.length ? shakes[i + 1] : 0)
    if (t <= 0) continue
    s = (s + (Math.min(SHAKE.most, s + SHAKE.slip) - s) * (1 - (1 - clamp(t / SHAKE.slide)) ** 3)) * (1 - pullUp(t))
  }
  return s
}

/**
 * Where what's cleared off a place goes on the server's tray with its plate (item 1831). The plates are stacked, the bowls nested
 * (game/service/obon's clearLay); the bottle or can, its cup and a paper cup of water stand on the tray's floor beside them where there's
 * room, as a server sets them down, else on a plate's flat beside what's stacked on it, and only what's left over on the top one; the
 * crumpled tissue and the used pair stay on the plate they were left on. (Every bottle, cup and tissue had one spot on its plate, whatever
 * its kind: two bottles of one round stood in each other, the lower through the plate over it, a beer's glass 6 mm in its bottle.)
 * Everything here in the bar's metres: from the tray's middle, `s` across it to the server's right and `fw` out from them.
 */
import { BOWL_ACROSS, OBON_EDGE, OBON_IN, clearLay, type OnObon } from './obon'
import { PLATE_DIMS, offPlate, type PlateKind } from './plateSize'

type Bowl = 'rice' | 'soup'
/** a thing that stands (or lies) by itself: how far round it is; which of the stack's plates it came with (`of`, 0 the bottom one); `soft` a
 * ball of paper, that may lie on what's left of the food, or in one of the bowls on the tray by then (`into`) */
export type Loose = { r: number; of: number; soft?: boolean; into?: readonly Bowl[] }
/** where it goes: `on` the tray's floor, one of the stack's plates (0 the bottom one), or in a bowl */
export type LooseAt = OnObon & { on: 'tray' | number | Bowl }

/** a plate's own frame: x along it (the tray's `s`), z toward the server. The used pair's middle on it, along it (across a round one's rim);
 * the crumpled tissue's; what's left of the food (service's SCRAPS) and of its garnish: [x, z, half along, half across] */
export const PAIR_ON: Record<PlateKind, readonly [number, number]> = { long: [-0.075, -0.0535], wide: [-0.06, -0.099], round: [0, -0.07], mame: [0, -0.055] }
export const TISSUE_ON: Record<PlateKind, readonly [number, number]> = { long: [-0.052, 0.036], wide: [-0.055, 0.06], round: [-0.045, -0.03], mame: [0.032, -0.014] }
const PAIR_HALF = [0.11, 0.0112] as const, TISSUE_R = 0.022
type Zone = readonly [number, number, number, number]
const LEFT_ON: Record<PlateKind, readonly Zone[]> = {
  long: [[-0.128, 0.02, 0.031, 0.044], [0.1, 0.046, 0.04, 0.022]], wide: [[-0.133, 0.06, 0.031, 0.044], [0.12, 0.066, 0.042, 0.024]],
  round: [[-0.039, 0.038, 0.027, 0.039], [0.045, 0.058, 0.032, 0.022]], mame: [[-0.027, 0.026, 0.019, 0.027], [0.018, 0.044, 0.028, 0.018]] }
/** how far in from a plate's edge its floor's flat; the air left between two things; the tray's inside corners' radius; the search's step */
const FLAT_IN = 0.01, AIR = 0.002, CORNER = 0.024, STEP = 0.005

/** how far something `r` round at a point `x`, `z` from a box's middle is from the box (negative: in it by that much) */
const offBox = (x: number, z: number, hx: number, hz: number, r: number) => {
  const dx = Math.abs(x) - hx, dz = Math.abs(z) - hz
  return (dx > 0 || dz > 0 ? Math.hypot(Math.max(0, dx), Math.max(0, dz)) : Math.max(dx, dz)) - r
}
/** how far in from the tray's rim something `r` round is */
const inTray = (s: number, fw: number, r: number) => {
  const dx = Math.abs(s) - (OBON_IN.w / 2 - CORNER), dz = Math.abs(fw) - (OBON_IN.d / 2 - CORNER)
  return CORNER - (Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz))) - OBON_EDGE - r
}
const over = (g: number) => (g < 0 ? g * g : 0)

/** (item 1842) whether one more plate (`kind`, its middle at `lies`) put on a tray already begun on leaves what's stood there by now at `at`, `r` round, as it is: clear of the plate, or in a bowl. (The
 * bottle by the first plate would be through the one put over it) */
export const clearOf = (kind: PlateKind, lies: OnObon, at: LooseAt, r: number) => at.on === 'rice' || at.on === 'soup' || offPlate(kind, at.s - lies.s, lies.fw - at.fw) >= r

/**
 * Where each of the loose things goes, with the plates `kinds` in the stack (the bottom one first) and the bowls on the tray or not: all of
 * a round's at once, as it's begun, so nothing on the tray is moved over for what comes after. One that has a place already keeps it (`kept`,
 * in the same order). The biggest first, into the corners, so the most of them stand on the floor; on a plate, clear of the pair and the
 * tissue on it and off what's left of the food as far as can be.
 */
export function looseOn(kinds: readonly PlateKind[], bowls: boolean, loose: readonly Loose[], kept: readonly (LooseAt | undefined)[] = []): LooseAt[] {
  if (!kinds.length) return loose.map((_, i) => kept[i] ?? { s: 0, fw: 0, on: 'tray' })
  const lay = clearLay(kinds, bowls) ?? clearLay(kinds.slice(0, 1), bowls)!, out: (LooseAt | undefined)[] = loose.map((_, i) => kept[i])
  const plates = kinds.map((kind, i) => ({ kind, at: i ? lay.rest : lay.first })), last = plates.length - 1
  const from = (p: (typeof plates)[number], s: number, fw: number) => [s - p.at.s, p.at.fw - fw] as const
  /** what of a plate over the thing's own floor is in its way: its rim, and the pair across it */
  const under = (p: (typeof plates)[number], s: number, fw: number, r: number) => {
    const [x, z] = from(p, s, fw), P = PAIR_ON[p.kind]
    return Math.min(offPlate(p.kind, x, z) - r - AIR, offBox(x - P[0], z - P[1], PAIR_HALF[0], PAIR_HALF[1], r))
  }
  /** and what's in the way on a plate's own flat: its edge, the pair, the tissue */
  const flat = (p: (typeof plates)[number], s: number, fw: number, r: number) => {
    const [x, z] = from(p, s, fw), P = PAIR_ON[p.kind], T = TISSUE_ON[p.kind]
    return Math.min(-offPlate(p.kind, x, z) - FLAT_IN - r, offBox(x - P[0], z - P[1], PAIR_HALF[0], PAIR_HALF[1], r), Math.hypot(x - T[0], z - T[1]) - TISSUE_R - r)
  }
  /** how much it's on what was left of the food there */
  const onFood = (p: (typeof plates)[number], s: number, fw: number, r: number) => {
    const [x, z] = from(p, s, fw)
    return LEFT_ON[p.kind].reduce((c, l) => c + over(offBox(x - l[0], z - l[1], l[2], l[3], r)), 0)
  }
  const offBowls = (s: number, fw: number, r: number) => (bowls ? Math.min(...(['rice', 'soup'] as const).map((b) => Math.hypot(s - lay[b].s, fw - lay[b].fw) - BOWL_ACROSS[b] / 2)) - r - AIR : Infinity)
  /** every point a step apart within `hs` and `hf` of a middle, the middle one of them */
  const grid = (at: OnObon, hs: number, hf: number, each: (s: number, fw: number) => void, step = STEP) => {
    const n = Math.floor(Math.max(0, hs) / step), m = Math.floor(Math.max(0, hf) / step)
    for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) each(at.s + i * step, at.fw + j * step)
  }
  const overFlat = (p: (typeof plates)[number], r: number, each: (s: number, fw: number) => void, step = STEP) =>
    grid(p.at, PLATE_DIMS[p.kind].l / 2 - FLAT_IN - r, PLATE_DIMS[p.kind].w / 2 - FLAT_IN - r, each, step)
  const order = loose.map((_, i) => i).filter((i) => !out[i]).sort((a, b) => Number(!!loose[a].soft) - Number(!!loose[b].soft) || loose[b].r - loose[a].r)
  for (const i of order) {
    const { r, of, soft = false, into = [] } = loose[i], mine = Math.min(of, last)
    let best: LooseAt | undefined, least = Infinity
    /** how far it'd be into another thing on the same floor */
    const inOthers = (on: LooseAt['on'], s: number, fw: number) => out.reduce((g, o, j) => (o && o.on === on ? Math.min(g, Math.hypot(o.s - s, o.fw - fw) - loose[j].r - r - AIR) : g), Infinity)
    // (the tray's floor: the corner farthest from the stack, then along the edges from there; under the platter there's none)
    if (kinds[0] !== 'wide') grid({ s: 0, fw: 0 }, OBON_IN.w / 2 - r, OBON_IN.d / 2 - r, (s, fw) => {
      const c = -Math.abs(s - lay.first.s) - 1.3 * Math.abs(fw - lay.first.fw)
      if (c >= least || inTray(s, fw, r) < 0 || offBowls(s, fw, r) < 0 || plates.some((p) => under(p, s, fw, r) < 0) || inOthers('tray', s, fw) < 0) return
      least = c; best = { s, fw, on: 'tray' }
    })
    // (a plate's flat beside those on it (that's there by then), or the top one's: there from when it came, on each as the next is put on)
    for (let on = 0; on <= last && !best; on++) if (on <= mine || on === last) overFlat(plates[on], r, (s, fw) => {
      if (flat(plates[on], s, fw, r) < 0) return
      for (let k = on + 1; k <= last; k++) if (under(plates[k], s, fw, r) < 0) return
      for (let k = mine; k < on; k++) if (-offPlate(plates[k].kind, ...from(plates[k], s, fw)) - FLAT_IN - r < 0) return
      if ((on === 0 && lay.onPlate && offBowls(s, fw, r) < 0) || inOthers(on, s, fw) < 0) return
      const c = onFood(plates[on], s, fw, r) + 1e-6 * Math.hypot(s - plates[on].at.s, fw - plates[on].at.fw)
      if (c < least) { least = c; best = { s, fw, on } }
    })
    // (no room anywhere: a ball into a bowl with none in it yet; anything else on whichever plate it's least in the way on)
    if (!best) for (const b of into) if (!best && bowls && !out.some((o) => o?.on === b)) best = { ...lay[b], on: b }
    if (!best) {
      const crowd = (on: number) => (s: number, fw: number) => {
        // (a ball against another ball sooner than in a bottle: paper gives)
        let c = out.reduce((sum, o, j) => (o?.on === on ? sum + over(Math.hypot(o.s - s, o.fw - fw) - loose[j].r - r - AIR) * (soft && loose[j].soft ? 0.3 : 5) : sum), 0)
        if (c >= least) return
        for (let k = on + 1; k <= last; k++) c += 5 * over(under(plates[k], s, fw, r))
        if (on === 0 && lay.onPlate) c += 5 * over(Math.min(0, offBowls(s, fw, r)))
        c += over(flat(plates[on], s, fw, r)) * (soft ? 1 : 4) + 0.3 * onFood(plates[on], s, fw, r)
        if (c < least) { least = c; best = { s, fw, on } }
      }
      for (let on = 0; on <= last; on++) if (on <= mine || on === last) overFlat(plates[on], r * 0.4, crowd(on), 2.4 * STEP)
      const near = best as LooseAt | undefined
      if (near) grid(near, 2 * STEP, 2 * STEP, crowd(near.on as number), STEP / 2)
    }
    out[i] = best ?? { ...plates[last].at, on: last }
  }
  return out as LooseAt[]
}

// (item 1764, the owner's 「下雨天人在外面應該要撐傘」) The shop's own umbrella over those of its people who go out before the shop in the rain
// (the stock keeper out to the bins at the front and home along it, the owner out to light the stone lantern and to the cats at the door): they'd
// stayed in while it rained instead. Taken up furled from beside the door as they come out past it, opened as they head out from under the
// eave (all the way as they pass its edge), furled again as they come back under it, put back as they step in at the door; by where they are and how
// hard it's raining, never by what they're out for (scene/people/heldUmbrella draws it on their figures). And how far open it can be where
// something stands in its way: the shop's wall, a tall thing out front (the stone lantern, the door's bamboo, the menu board), what's held up
// over the head (the dumpster's lid). Pure, but for OUT_RAIN (the last below): how hard it's raining out front this frame, told each frame by
// the owner's figure for all of them, which can't reach the shop's.
//
// The way in's own frame and units (shops/grill/bar's doorAt, half the world's: scene's look-door): `x` along the front, `z` out to the
// street, `y` up from the shop's floor.
import { RAIN_GEAR } from '@/game/world/weather'

/** where they're sheltered and where it's the rain's, before the shop */
export const SHELTER = {
  /** past here they're out of the doorway, the umbrella in hand (furled), and back in past it it's put back beside the door: the door's leaf
   * is out to 0.428 (item 410), and the rod, 0.12 behind them going out (behind the shoulder: heldUmbrella's SHOULDER), clears it by 4 cm */
  door: 0.6,
  /** opened from the door out to here: all the way open short of the eave's front edge (item 1297's 1.06) */
  open: 1.0,
  /** the eave's ends along the front (item 1297), and how far in from them its shelter thins out to none (beyond them there's no eave over
   * the earth before the shop: the rain's down to its foot there) */
  eaveX: [-0.95, 0.716] as const, endIn: 0.15,
  /** the shop's wall before them (the building's foot, the door's leaf), and how far off it and anything else in its way a canopy's rim is kept */
  wall: 0.48, clear: 0.03,
  /** where before the shop they're out at all (the earth before it, the street), and only there: in, upstairs, anywhere else the way in's
   * frame reaches, nothing's taken up */
  x: [-7, 3] as const, y: [-0.9, 0.8] as const, z: 4,
} as const

/** (s) how long the rain's coming on or going off while they're out takes to open it all the way or furl it; how quick it ever opens all the
 * way (as they hurry out under the eave it opens as they go: SHELTER.open); how long it's leant back off what they've held up over the head */
export const BROLLY_S = { wet: 0.4, open: 0.3, back: 0.3 } as const
/** with something held up over the head (the dumpster's lid lifted over it): it's leant back off it and drawn in to this much open */
export const OVERHEAD_OPEN = 0.75
/** (item 1821's leftover of item 1764: at the stone lantern the owner's was two thirds open, half his head out from under it, and as he came up
 * to it drew in to a twentieth and sprang out again: its middle, forward over the head, came right over the lantern's roof) leant back off a
 * tall thing before them: how much further than on the shoulder at the most (radians), in how many steps it's tried (the least that leaves it
 * room to be open `enough`, or the one that leaves it most: awayStep; any further back and the head's out from under its front: at the lantern
 * 65 % of the head under it on the shoulder, 91 % at a quarter of a radian, 70 % at half of one), and how long the whole of it takes (s) */
export const AWAY = { most: 0.5, steps: 4, enough: 0.93, s: 0.3 } as const
/** which of those steps (0 on the shoulder .. AWAY.steps the furthest back), by the room there'd be round it at each (roomAt's) */
export function awayStep(room: ArrayLike<number>): number {
  let best = 0
  for (let i = 0; i <= AWAY.steps && room[best] < AWAY.enough; i++) if (room[i] > room[best] + 0.02) best = i
  return best
}

/** whether a body there is out before the shop (past the doorway, on the earth before it or the street) */
export function outFront(x: number, y: number, z: number): boolean {
  return z > SHELTER.door && z <= SHELTER.z && x >= SHELTER.x[0] && x <= SHELTER.x[1] && y >= SHELTER.y[0] && y <= SHELTER.y[1]
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/** how far open they'd have it there (0 furled .. 1 open): from the door out to the eave's edge more and more, all the way open past it, and
 * out from under either of its ends along the front */
export function openAt(x: number, z: number): number {
  if (z <= SHELTER.door) return 0
  const out = clamp01((z - SHELTER.door) / (SHELTER.open - SHELTER.door))
  const [lo, hi] = SHELTER.eaveX, e = SHELTER.endIn
  const end = x < lo + e ? (lo + e - x) / e : x > hi - e ? (x - (hi - e)) / e : 0
  return Math.max(out, clamp01(end))
}

/** something standing out front, a band of its height: what it takes up of the ground there (the way in's frame), from how high to how high
 * (the door's bamboo's branches spread out to 1.19 up by the eave, to 1.03 at a canopy's height) */
export type PropBox = { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }

/** how far open (0..1) a canopy reaching `reach` all the way open, about (cx, cz), from its rim (no lower than `rimY`) up to its tip
 * (`tipY`), can be there: its rim kept SHELTER.clear off the shop's wall and off what out front stands at its height */
export function roomAt(cx: number, cz: number, rimY: number, tipY: number, reach: number, props: readonly PropBox[]): number {
  let r = cz - SHELTER.wall - SHELTER.clear
  for (let i = 0; i < props.length; i++) {
    const p = props[i]
    if (p.y1 < rimY - SHELTER.clear || p.y0 > tipY + SHELTER.clear) continue
    const dx = Math.max(p.x0 - cx, 0, cx - p.x1), dz = Math.max(p.z0 - cz, 0, cz - p.z1)
    r = Math.min(r, Math.hypot(dx, dz) - SHELTER.clear)
  }
  return reach > 0 ? clamp01(r / reach) : 1
}

/** one umbrella's state: in hand (taken up at the door), how far open, the rain's share of that (eased as it comes on or goes off while
 * they're out), how far it's leant back off what's over the head (eased), and off what stands before them (0..1 of AWAY.most, eased) */
export type Brolly = { held: boolean; open: number; wet: number; back: number; away: number }
export const newBrolly = (): Brolly => ({ held: false, open: 0, wet: 0, back: 0, away: 0 })

/** this frame's: where they are (the way in's frame), how hard it's raining (guestbar/shopFront's RAIN_NOW), how far open the room round its
 * canopy lets it be (roomAt), whether something's held up over the head, how far back off a tall thing before them it'd be best (0..1 of
 * AWAY.most: awayStep's; none said: on the shoulder) */
export type BrollyAt = { x: number; y: number; z: number; rain: number; room: number; overhead: boolean; away?: number }

const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step))

/** its next frame's state, `dt` on (s), changed in place */
export function brollyStep(b: Brolly, a: BrollyAt, dt: number): Brolly {
  if (!outFront(a.x, a.y, a.z)) {
    // (in at the door, or never out: put back, or none taken up)
    b.held = false; b.open = 0; b.wet = 0; b.back = 0; b.away = 0
    return b
  }
  const wet = a.rain >= RAIN_GEAR
  if (wet && !b.held) {
    // (taken up as they come out into it: opened as they go (openAt); or out already as it came on: opened as it does)
    b.held = true
    b.wet = a.z < SHELTER.open ? 1 : 0
  }
  if (!b.held) return b
  b.wet = toward(b.wet, wet ? 1 : 0, dt / BROLLY_S.wet)
  b.back = toward(b.back, a.overhead ? 1 : 0, dt / BROLLY_S.back)
  b.away = toward(b.away, a.away ?? 0, dt / AWAY.s)
  const want = Math.min(openAt(a.x, a.z), b.wet, 1 - (1 - OVERHEAD_OPEN) * b.back, a.room)
  b.open = want <= b.open ? Math.max(0, want) : Math.min(want, b.open + dt / BROLLY_S.open)
  return b
}

/** how hard it's raining out front this frame, for the figures going out in it (guestbar/shopFront's RAIN_NOW, eased; set each frame by the
 * owner's figure, staff/Boss: scene/'s figures can't reach the shop's) */
export const OUT_RAIN = { k: 0 }

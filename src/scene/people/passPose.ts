// (item 1555, the owner's 「因地方狹窄彼此過去時會有擠壓身形讓彼此過的感覺」) A figure squeezing past someone where it's tight (game/guests/squeezePast):
// put on whoever moves them (their walker's group, bar's FIGURES) by the shop (shops/grill/guestbar/passSqueeze), drawn on the figure's own frame
// (StaffFigure's and FolkFigure's outer group, which nothing else turns): turned about their feet, leant off the other about their way; and how
// they hold themselves meanwhile (passHoldOf), the hands drawn in before them and a tray up, by the figures themselves.
// (item 1691, the owner's 「我覺得這樣做狹窄空間的穿越很怪，動作請做細緻些。」: their frame was sized too, narrower, shallower and taller (SHRINK),
// a server from behind a narrow capsule. Never sized now: the belly in is the upper body a little back about the waist, the rest their toes, their
// steps, their head)

import * as THREE from 'three'
import { turnClear, type Crowd, type PassOut } from '@/game/guests/squeezePast'

/** what the shop's put on one (squeezePast's PassOut), and what their figure says back: sat (neither squeezing nor squeezed past); something held
 * before them that the shop lays things on (a server's tray: what's on it is the shop's to place), so it's whoever moves them that turns them, the
 * tray and all, and lifts the tray (GuestBar3D's servers). Item 1827: and how close anyone else is just now, round their head (squeezePast's Crowd),
 * their figure saying which way it's turned by what they're acting out (`yaw`, radians from the way they face) */
export type PassPose = PassOut & Crowd & { sat: boolean; held: boolean; yaw: number
  /** (item 2021) when they last had a sack in their arms (ms, performance's), which goes round with them; how far their figure's turned now (radians) */
  load: number; turned: number
  /** and when somebody was last in the way of it (squeezePast's sackWaits) */
  blocked: number
  /** and what stands by them that it's to be kept out of (the rice bin), from them (their own measure: across, ahead); how far before them its middle is, how near the two's middles may come */
  by: { x: number; z: number; out: number; apart: number } | null }
/** a sack in their arms now: they turn their back to whoever's going by, not their front */
export const loaded = (p: PassPose, now: number) => now - p.load < 250
export const newPassPose = (): PassPose => ({ k: 0, turn: 0, lean: 0, hold: 0, breath: 0, tuck: 0, up: 0, look: 0, nod: 0, sat: false, held: false, behind: 0, beside: 0, before: 0, yaw: 0, load: -Infinity, turned: 0, blocked: -Infinity, by: null })
/** by whoever moves them (their walker's group) */
export const PASS_POSES = new WeakMap<object, PassPose>()

/** the pose on a figure (its frame `o`): the nearest of what holds it, a few up, the shop's put one on */
export function passPoseOf(o: THREE.Object3D): PassPose | undefined {
  let q = o.parent
  for (let n = 0; q && n < 4; q = q.parent, n++) { const p = PASS_POSES.get(q); if (p) return p }
  return undefined
}

const UP_Y = new THREE.Vector3(0, 1, 0), AHEAD_Z = new THREE.Vector3(0, 0, 1)
const Q_TURN = new THREE.Quaternion(), Q_LEAN = new THREE.Quaternion()

/**
 * The pose on the figure's own frame `o`: how much of each it can take now (0..1, eased by the figure: sat none; a tray held, not turned): the
 * turn, the lean. None (or no pose): as it stands. Never sized (item 1691). Nothing new made.
 */
export function applyPassPose(o: THREE.Object3D, p: PassPose | undefined, turn: number, lean: number) {
  const a = !p ? 0 : p.by && p.turn && loaded(p, performance.now()) ? turnClear(p.turn * turn, p.by.x, p.by.z, p.by.out, p.by.apart) : p.turn * turn, l = p ? p.lean * lean : 0
  if (p) p.turned = a
  if (a === 0 && l === 0) { if (o.quaternion.w !== 1) o.quaternion.identity() }
  else {
    // (turned about their feet, then leant about the way they face (their walker's): off the other, whichever way they're turned)
    Q_TURN.setFromAxisAngle(UP_Y, a)
    Q_LEAN.setFromAxisAngle(AHEAD_Z, l)
    o.quaternion.multiplyQuaternions(Q_LEAN, Q_TURN)
  }
}

/** (item 1691) held in squeezing past, all of it, in the figure's own measure: the upper body back this far about the waist (radians; one with no
 * waist of its own, the whole of them about their feet: the chest up and the belly in) and the breath in as it begins taking it half that again;
 * up on their toes this far, and the breath this much more; their step's bob down to this share of it (small steps); the head a nod this far down
 * at its deepest (radians); one with no neck of their own (the staff), the shoulders and the head turned to the other this share of the head's */
export const PASS_HOLD = { back: 0.07, toes: 0.014, breath: 0.008, step: 0.4, nod: 0.2, twist: 0.4 }

/** how a figure holds itself squeezing past, of all of it (passHoldOf): `back` (radians, the upper body back), `rise` (up, their own measure),
 * `step` (their step's bob, a share), `look` (radians, the head to the other, + to their left), `nod` (radians, the head down) */
export type PassHold = { back: number; rise: number; step: number; look: number; nod: number }
export const newPassHold = (): PassHold => ({ back: 0, rise: 0, step: 1, look: 0, nod: 0 })

/** how one holds themselves squeezing past (`p`, none: as they are), as much of it as they can take (`gate` 0..1, eased by the figure). Into
 * `out`, nothing new */
export function passHoldOf(p: PassPose | undefined, gate: number, out: PassHold) {
  const g = p ? gate : 0
  if (!p || g === 0) { out.back = 0; out.rise = 0; out.step = 1; out.look = 0; out.nod = 0; return out }
  const h = p.hold * g, br = p.breath * g, H = PASS_HOLD
  out.back = H.back * (h + 0.5 * br)
  out.rise = H.toes * h + H.breath * br
  out.step = 1 - (1 - H.step) * h
  out.look = p.look * g
  out.nod = H.nod * p.nod * g
  return out
}

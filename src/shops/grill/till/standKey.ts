// (item 1589, the owner's 「統一由這支開啟或鎖這兩個抽屜」) The stand's two drawers and their one key as they go: the till's one run of
// game/money/spareDrawer, kept through a hot update. It's asked of by the player (item 1637: the owner's key ring taken in hand and dragged,
// the key touched to a lock, let go; a click on an open drawer or the ring hanging from it to shut it), or by whoever's at the till (the
// cashier, item 1503: wantDrawer), and moved on a frame at a time by the drawers' own component (TillDesk's TillMatLive), which then has the
// key ring's (TillKeys) put the key where its step has it, so the key's drawn where the drawer and its lock are that same frame.
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { clickDrawer, hangKey, holdKey, letGoKey, newKeyRun, touchLock, type DrawerWant, type FrontBox, type KeyRun, type StandBox } from '@/game/money/spareDrawer'

export const KEY_RUN: KeyRun = keep(import.meta.hot, 'standKeyRun', newKeyRun())

/** (item 1637) the ring taken in hand, let go of, its key touched to drawer k's lock (true if it went in), and a click on drawer k (or its
 * lock, or the ring hanging from it): see game/money/spareDrawer */
export const holdRing = () => holdKey(KEY_RUN)
export const letGoRing = () => letGoKey(KEY_RUN)
export const touchRingLock = (k: 0 | 1) => touchLock(KEY_RUN, k)
export const clickStandDrawer = (k: 0 | 1) => clickDrawer(KEY_RUN, k)
/** (item 1813) a click on the ring in a lock: its drawer locked, the ring back on its hook, left there */
export const hangRing = () => hangKey(KEY_RUN)
/** the drawer to have open, or none: the cashier's way (item 1503), and the phone's as it rings under them (none); the same key does it */
export function wantDrawer(k: DrawerWant) { if (KEY_RUN.want !== k) KEY_RUN.want = k }

/**
 * What the key ring needs of the stand, as the drawers' component last left it: the stand (the frame the key's way round it is worked out
 * in) and its box in that frame, each drawer's lock (lit as the key's brought near it, item 1637) and its plug (turned by the run), the
 * drawers' pulls (the key in the hand keeps in front of them), and the key ring's own posing, called once the drawers and the plugs are moved
 * each frame. `near`: the lock the key in the hand is near just now (-1 none; its drawer's drawn by itself, not in the stand's one copy, for
 * its glow to show); `touch`: how far the key's tip was from the lock's mouth as it last went in (m, the stand's frame; for the checks)
 */
// (item 1503: `out`, how far each drawer's out as it's drawn this frame (0 in .. 1 out), for the cashier's hands to wait on)
export const STAND: { mat: THREE.Object3D | null; box: StandBox | null; locks: (THREE.Object3D | null)[]; plugs: (THREE.Object3D | null)[]
  pulls: FrontBox[]; pose: ((dt: number) => void) | null; near: number; touch: number; out: number[] } =
  keep(import.meta.hot, 'standKeyLink', { mat: null, box: null, locks: [null, null], plugs: [null, null], pulls: [], pose: null, near: -1, touch: -1, out: [0, 0] })
/** (item 1637) while the ring's being dragged, and when it was last let go (performance.now()): a click that ends a drag isn't a click on
 * what it's let go over */
export const RING_DRAG = keep(import.meta.hot, 'standKeyDrag', { on: false, endedAt: -1e9 })
export const justDragged = () => RING_DRAG.on || performance.now() - RING_DRAG.endedAt < 300

/** the plug's quarter turn through an unlock or a lock (`u` 0 to 1 of the step), from `from` to `to` (1 lying, locked; 0 upright, open):
 * a hair of give the other way as it's gripped, then round, a little past its stop and back */
export function plugTurn(from: number, to: number, u: number) {
  const PRE = 0.16
  if (u < PRE) return from + (from - to) * 0.06 * Math.sin((Math.PI * u) / PRE)
  const v = Math.min(1, (u - PRE) / (1 - PRE)), c1 = 1.1, c3 = c1 + 1
  return from + (to - from) * (1 + c3 * (v - 1) ** 3 + c1 * (v - 1) ** 2)
}

const TITLES = { drawer: ['備用金（鈔票）', '備用金（零錢）'], lock: ['抽屜的鎖孔', '抽屜的鎖孔'] } as const
/** open (and the key in it), being opened, being shut and locked, locked (the key to be brought to it: item 1637) */
const HINTS = ['點一下關上並上鎖', '正在開鎖', '正在上鎖', '上鎖了・把老闆的鑰匙圈拖到鎖上', '沒上鎖・點一下打開', '點一下關上'] as const
/** each title with each hint, made once: what's said is asked every frame something's pointed at, and the same words are the same object */
const WORDS = Object.fromEntries((['drawer', 'lock'] as const).map((part) => [part, TITLES[part].map((title) => HINTS.map((hint) => ({ title, hint })))])) as
  Record<'drawer' | 'lock', { title: string; hint: string }[][]>
/** what's said of drawer k, or of its lock, as the key and the drawers are now (its lines each in data/tipText) */
export function drawerWords(k: 0 | 1, part: 'drawer' | 'lock') {
  const r = KEY_RUN, d = r.now.drawers[k]
  // (item 1639: the coins' drawer kept unlocked through the cashier's shift, its key in it, not being locked)
  const standing = r.ready === k && r.now.key === k && !d.out && !d.locked && !r.step
  return WORDS[part][k][r.want === k ? (d.out ? (r.ready === k ? 5 : 0) : d.locked ? 1 : 4) : standing ? 4 : d.out || !d.locked ? 2 : 3]
}
/** (item 1637) what's said of a drawer as the key in the hand's brought near its lock (each made once) */
const NEAR_WORDS = TITLES.drawer.map((title) => ({ title, hint: '再靠近一點就插進去開鎖' }))
export const nearWords = (k: 0 | 1) => NEAR_WORDS[k]

if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __standKeys?: () => unknown }).__standKeys = () => ({ ...KEY_RUN, near: STAND.near, touch: STAND.touch })

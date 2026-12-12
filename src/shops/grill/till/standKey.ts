// (item 1589, the owner's 「統一由這支開啟或鎖這兩個抽屜」) The stand's two drawers and their one key as they go: the till's one run of
// game/money/spareDrawer, kept through a hot update. It's asked of by a click on a drawer, its lock or the key in it (the player's), or by
// whoever's at the till (the cashier, item 1503: wantDrawer), and moved on a frame at a time by the drawers' own component (TillDesk's
// TillMatLive), which then has the key ring's (TillKeys) put the key where its step has it, so the key's drawn where the drawer and its lock
// are that same frame.
import type * as THREE from 'three'
import { keep } from '@/game/system/hotKeep'
import { clickWant, newKeyRun, type DrawerWant, type KeyRun, type StandBox } from '@/game/money/spareDrawer'

export const KEY_RUN: KeyRun = keep(import.meta.hot, 'standKeyRun', newKeyRun())

/** (a click on drawer k, its lock or the key in it) it wanted open, or shut and locked again if it was */
export function askDrawer(k: 0 | 1) { KEY_RUN.want = clickWant(KEY_RUN.want, k) }
/** the drawer to have open, or none: the cashier's way (item 1503), and the phone's as it rings under them (none); the same key does it */
export function wantDrawer(k: DrawerWant) { if (KEY_RUN.want !== k) KEY_RUN.want = k }

/**
 * What the key ring needs of the stand, as the drawers' component last left it: the stand (the frame the key's way round it is worked out
 * in) and its box in that frame, each drawer's lock (its plug turned by the run), and the key ring's own posing, called once the drawers and
 * the plugs are moved each frame
 */
export const STAND: { mat: THREE.Object3D | null; box: StandBox | null; plugs: (THREE.Object3D | null)[]; pose: ((dt: number) => void) | null } =
  keep(import.meta.hot, 'standKeyLink', { mat: null, box: null, plugs: [null, null], pose: null })

/** the plug's quarter turn through an unlock or a lock (`u` 0 to 1 of the step), from `from` to `to` (1 lying, locked; 0 upright, open):
 * a hair of give the other way as it's gripped, then round, a little past its stop and back */
export function plugTurn(from: number, to: number, u: number) {
  const PRE = 0.16
  if (u < PRE) return from + (from - to) * 0.06 * Math.sin((Math.PI * u) / PRE)
  const v = Math.min(1, (u - PRE) / (1 - PRE)), c1 = 1.1, c3 = c1 + 1
  return from + (to - from) * (1 + c3 * (v - 1) ** 3 + c1 * (v - 1) ** 2)
}

const TITLES = { drawer: ['備用金（鈔票）', '備用金（零錢）'], lock: ['抽屜的鎖孔', '抽屜的鎖孔'], key: ['抽屜的鑰匙', '抽屜的鑰匙'] } as const
const HINTS = ['點一下關上並上鎖', '正在開鎖', '正在上鎖', '上鎖了・點一下開鎖'] as const
/** each title with each hint, made once: what's said is asked every frame something's pointed at, and the same words are the same object */
const WORDS = Object.fromEntries((['drawer', 'lock', 'key'] as const).map((part) => [part, TITLES[part].map((title) => HINTS.map((hint) => ({ title, hint })))])) as
  Record<'drawer' | 'lock' | 'key', { title: string; hint: string }[][]>
/** what's said of drawer k, of its lock, or of the key in it, as the key and the drawers are now (its lines each in data/tipText) */
export function drawerWords(k: 0 | 1, part: 'drawer' | 'lock' | 'key') {
  const r = KEY_RUN, d = r.now.drawers[k]
  return WORDS[part][k][r.want === k ? (d.out ? 0 : 1) : d.out || !d.locked ? 2 : 3]
}

if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __standKeys?: () => unknown }).__standKeys = () => ({ ...KEY_RUN })

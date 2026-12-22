import { afterEach, expect, test, vi } from 'vitest'
import { trackAt, type Motion } from '@/game/staff/acting'
import { DAB_BEATS } from '@/game/staff/fireActs'

/** the store read afresh with the browser holding `kept` under its key */
async function withKept(kept: Record<string, unknown>) {
  const has = new Map([['jgs-motions-1', JSON.stringify(kept)]])
  vi.stubGlobal('localStorage', { getItem: (k: string) => has.get(k) ?? null, setItem: (k: string, v: string) => { has.set(k, v) }, removeItem: (k: string) => { has.delete(k) } })
  vi.resetModules()
  const store = await import('@/scene/people/crewMotionStore')
  return { store, kept: () => (has.has('jgs-motions-1') ? (JSON.parse(has.get('jgs-motions-1')!) as Record<string, Motion & { old?: Motion }>) : null) }
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

/** kept before the shop's own were timed over (item 1829): as the editor wrote them then, with no word of when they were made */
const LAY: Motion = { s: 1, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.58, v: 0.3 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.13 }, { t: 0.58, v: 0 }, { t: 0.82, v: 0.09 }, { t: 1, v: 0 }] } }
const SEASON: Motion = { s: 1.1, tracks: { rw: [{ t: 0, v: 0 }, { t: 0.25, v: 0.5 }, { t: 0.36, v: 0.2 }, { t: 0.47, v: 0.5 }, { t: 0.58, v: 0.2 }, { t: 0.69, v: 0.5 }, { t: 1, v: 0 }] } }
const SKEWER: Motion = { s: 0.8, tracks: { rx: [{ t: 0, v: 0 }, { t: 0.35, v: 0.06 }, { t: 0.6, v: 0 }, { t: 1, v: 0 }] } }

test('an older version’s changes go with the jobs’ time as it is now, and show in the editor as they were made', async () => {
  const { store } = await withKept({ lay: LAY, season: SEASON, skewer: SKEWER })
  // (put down as the tongs let go of it: at 0.8 of the way, not at 0.58 with the skewer still up)
  expect(trackAt(store.motionOf('lay').tracks.nod!, 0.8)).toBeCloseTo(0.3, 6)
  expect(store.editedMotion('lay').tracks).toEqual(LAY.tracks)
  expect(store.DAB_AT).toEqual({ ...DAB_BEATS, pinch: [0.36, 0.58] })
  expect(store.motionChanged('lay')).toBe(true)
  // (one it can't be told of: the shop's own played, the other seen)
  expect(store.motionChanged('skewer')).toBe(false)
  expect(store.motionOf('skewer').tracks.rx!.length).toBeGreaterThan(4)
  expect(store.oldMotion('skewer')).toEqual(SKEWER)
  expect(store.changedMotions().skewer).toBeUndefined()
})
test('nothing kept is lost, whatever’s changed after it; put back, the shop’s own', async () => {
  const { store, kept } = await withKept({ lay: LAY, skewer: SKEWER })
  store.setMotion('season', SEASON)
  expect(kept()!.skewer).toEqual(SKEWER)
  expect(kept()!.lay.tracks).toEqual(LAY.tracks)
  expect(store.DAB_AT.pinch).toEqual([0.36, 0.58])
  store.setMotion('season', null)
  expect(store.DAB_AT).toEqual(DAB_BEATS)
  // (asked for all the same: played; and undone again)
  store.setMotion('skewer', store.oldMotion('skewer'))
  expect(store.motionChanged('skewer')).toBe(true)
  store.setMotion('skewer', null)
  expect(kept()!.skewer).toEqual(SKEWER)
  store.setMotion('lay', null)
  expect(kept()).toEqual({ skewer: SKEWER })
})
test('a key still being dragged is played, not yet kept', async () => {
  const { store, kept } = await withKept({})
  store.setMotion('lay', LAY, false)
  expect(store.motionChanged('lay')).toBe(true)
  expect(kept()).toEqual({})
})

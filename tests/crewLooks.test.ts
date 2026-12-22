import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { crewLooks, newCrewActing } from '@/scene/people/crewActing'
import { stillActing } from '@/game/staff/acting'
import { CLEAR_OF_HEAD, HEAD_MID } from '@/game/staff/handWay'

describe('店員低頭看手上的事（第 1829 項）', () => {
  const NECK = 0.64, DT = 1 / 60
  /** a second of looking at `at` with the hands there, the work's own nod `nod` on top; how far the head's middle is from the nearer hand after, and how far it's nodded */
  const looking = (at: THREE.Vector3, left: THREE.Vector3 | null, right: THREE.Vector3 | null, nod = 0) => {
    const k = newCrewActing(1)
    let hn = 0, ht = 0
    for (let i = 0; i < 60; i++) {
      Object.assign(k.laid, stillActing())
      k.laid.hn = nod
      crewLooks(k, at.clone(), DT, NECK, left?.clone() ?? null, right?.clone() ?? null)
      hn = k.laid.hn; ht = k.laid.ht
    }
    const mid = new THREE.Vector3(0, HEAD_MID.up, HEAD_MID.on).applyEuler(new THREE.Euler(hn, ht, 0, 'YXZ')).add(new THREE.Vector3(0, NECK, 0))
    return { hn, ht, off: Math.min(...[left, right].filter((h) => !!h).map((h) => h.distanceTo(mid))) }
  }
  // (over the board: the knife's hand near in before his chin; the other on the food)
  const KNIFE = new THREE.Vector3(-0.07, 0.68, 0.365), FOOD = new THREE.Vector3(0.05, 0.7, 0.47), BOARD = new THREE.Vector3(0, 0.63, 0.45)

  it('手就在下巴前面的時候，頭只低到剛好不碰到手', () => {
    const free = looking(BOARD, null, null, 0.15), kept = looking(BOARD, FOOD, KNIFE, 0.15)
    expect(free.hn).toBeGreaterThan(0.3)
    expect(kept.hn).toBeLessThan(free.hn - 0.05)
    expect(kept.off).toBeGreaterThan(CLEAR_OF_HEAD - 0.004)
  })
  it('手離得遠，該低多少就低多少', () => {
    const far = new THREE.Vector3(0.1, 0.6, 0.7), a = looking(far, null, null, 0.1), b = looking(far, far, new THREE.Vector3(-0.1, 0.6, 0.7), 0.1)
    expect(b.hn).toBeCloseTo(a.hn, 6)
    expect(a.hn).toBeGreaterThan(0.2)
  })
  it('手在身側，不影響低頭', () => {
    const a = looking(BOARD, null, null, 0.1), b = looking(BOARD, new THREE.Vector3(0.31, 0.26, 0.05), new THREE.Vector3(-0.31, 0.26, 0.05), 0.1)
    expect(b.hn).toBeCloseTo(a.hn, 6)
  })
  it('手舉到臉上（擦汗）也不會把頭往後推過頭', () => {
    const k = looking(BOARD, new THREE.Vector3(0.05, 0.85, 0.28), new THREE.Vector3(-0.31, 0.26, 0.05))
    expect(k.hn).toBeGreaterThan(-0.13)
  })
})

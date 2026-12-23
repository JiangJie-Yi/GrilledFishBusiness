import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'
import { CLEAR_OF_HEAD, HEAD_MID } from '@/game/staff/handWay'
import { newGo, newPlayer, play } from '@/game/staff/player'
import { layActing, layHeadActing } from '@/scene/people/crewMotionStore'

describe('手邊沒事時的小動作，手不會伸進自己的頭（第 1829 項）', () => {
  // (a figure's own: its hands' resting places, where it bends, its neck)
  const REST = new THREE.Vector3(0.31, 0.26, 0.05), WAIST = 0.3, NECK = 0.64
  const body = new THREE.Object3D(), waist = new THREE.Object3D(), head = new THREE.Object3D(), right = new THREE.Object3D(), left = new THREE.Object3D()
  body.add(waist, right, left); waist.add(head)
  /** forty people doing it once each (each one's size of it their own), to their left or their right: how far each hand's middle is from their head's, frame by frame */
  const done = (id: CrewMotionId, each: (off: number, t: number, at: THREE.Vector3, hand: THREE.Object3D) => void) => {
    const m = CREW_MOTIONS[id], inv = new THREE.Matrix4(), v = new THREE.Vector3()
    for (let who = 1; who <= 40; who++) {
      const p = newPlayer(who), go = newGo()
      go.side = id !== 'sweat' && who % 2 ? -1 : 1
      play(p, go, null, 1)
      go.id = id
      for (let t = 0; t <= 1; t += 1 / 60 / m.s) {
        go.t = t
        const a = play(p, go, m, 1 / 60)
        for (const o of [body, waist, head, right, left]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1) }
        waist.position.y = WAIST; head.position.y = NECK - WAIST; right.position.copy(REST); left.position.copy(REST).setX(-REST.x)
        layActing(a, body, waist, right, left)
        layHeadActing(a, head, null, NECK)
        body.updateMatrixWorld(true)
        inv.copy(head.matrixWorld).invert()
        for (const h of [right, left]) { v.setFromMatrixPosition(h.matrixWorld).applyMatrix4(inv); v.y -= HEAD_MID.up; v.z -= HEAD_MID.on; each(v.length(), t, v, h) }
      }
    }
  }

  it('扭脖子、伸展、敲夾子、彎腰看火、跟旁邊點頭：手都離頭遠遠的', () => {
    for (const id of ['neck', 'reachUp', 'clack', 'peer', 'nodTo'] as const) {
      let near = Infinity
      done(id, (off) => { near = Math.min(near, off) })
      expect(near, id).toBeGreaterThan(CLEAR_OF_HEAD + 0.02)
    }
  })
  it('擦汗：手每次都貼著額頭擦過去，不管這次動作做得大還是小', () => {
    let near = Infinity
    const low: number[] = [], out: number[] = []
    done('sweat', (off, t, at, hand) => { near = Math.min(near, off); if (hand === left && t > 0.29 && t < 0.55) { low.push(at.y); out.push(off) } })
    // (his palm presses on his brow, a centimetre or two; and never lower than his eyes, nor up in his hair)
    expect(near).toBeGreaterThan(CLEAR_OF_HEAD - 0.03)
    expect(Math.max(...out)).toBeLessThan(CLEAR_OF_HEAD + 0.03)
    expect(Math.min(...low)).toBeGreaterThan(0.02)
    expect(Math.max(...low)).toBeLessThan(0.13)
  })
})

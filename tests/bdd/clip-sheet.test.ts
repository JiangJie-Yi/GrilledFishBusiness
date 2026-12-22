import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { MOTIONS, MOTION_IDS, type Motion as Clip } from '@/data/motions'
import { clipOf, handAsked, sheetOf } from '@/game/guests/clipSheet'
import { handAt, sampleAt } from '@/game/guests/motion'

const LEANS = ['lean', 'turn', 'rise', 'pitch', 'yaw', 'rightTurn', 'leftTurn', 'rightRoll', 'leftRoll'] as const
feature('客人的動作放進編輯器', () => {
  scenario('放進編輯器再拿出來，動作一模一樣', ({ given, when, then }) => {
    const w = { worst: 0, at: '' }
    given('店裡現有的每一種客人動作', () => { expect(MOTION_IDS.length).toBeGreaterThanOrEqual(20) })
    when('轉成編輯器的關節曲線，再轉回來，每個動作比 101 個時刻', () => {
      for (const id of MOTION_IDS) {
        const a: Clip = MOTIONS[id], b = clipOf(sheetOf(a), a), P = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0 }
        for (let i = 0; i <= 100; i++) {
          const k = i / 100
          for (const c of LEANS) { const x = sampleAt(a, c, k), y = sampleAt(b, c, k); const d = x === x || y === y ? Math.abs(x - y) : 0; if (!(d <= w.worst)) { w.worst = d === d ? d : 9; w.at = `${id} ${c} ${k}` } }
          for (const h of ['right', 'left'] as const) { const x = handAt(a, h, k, null, P), y = handAt(b, h, k, null, Q); if (x !== y) { w.worst = 9; w.at = `${id} ${h}` } else if (x) { const d = Math.hypot(P.x - Q.x, P.y - Q.y, P.z - Q.z); if (d > w.worst) { w.worst = d; w.at = `${id} ${h} ${k}` } } }
        }
      }
    })
    then('沒有一個時刻、一個關節差到 0.001', () => { expect(w.worst, w.at).toBeLessThan(0.001) })
  })
  scenario('乾杯的手要碰到對方的杯子，編輯器不動它', ({ given, when, then, and }) => {
    const w = { sheet: sheetOf(MOTIONS.cheers), back: MOTIONS.cheers as Clip }
    given('乾杯：右手去的地方由兩個人的位置決定', () => { expect(handAsked(MOTIONS.cheers, 'right')).toBe(true) })
    when('把身體的前傾改大一倍', () => { w.back = clipOf({ ...w.sheet, tracks: { ...w.sheet.tracks, nod: (w.sheet.tracks.nod ?? []).map((k) => ({ ...k, v: k.v * 2 })) } }, MOTIONS.cheers) })
    then('編輯器裡沒有右手的位置可以拖', () => { expect(w.sheet.tracks.rx).toBeUndefined() })
    and('右手照樣伸去原來的地方，身體多傾一倍', () => {
      const P = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0 }
      handAt(MOTIONS.cheers, 'right', 0.46, null, P); handAt(w.back, 'right', 0.46, null, Q)
      expect(Q).toEqual(P); expect(sampleAt(w.back, 'lean', 0.46)).toBeCloseTo(2 * sampleAt(MOTIONS.cheers, 'lean', 0.46))
    })
  })
})

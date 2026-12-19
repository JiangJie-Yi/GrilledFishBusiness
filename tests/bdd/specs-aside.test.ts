import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SPECS_FAR, SPECS_LIFT, SPECS_S, specsFlight } from '@/game/staff/specsAside'
import { WAKE_SPECS, WAKE_STRETCH } from '@/game/staff/bossWake'

feature('老闆睡覺時眼鏡放在枕頭旁邊（第 1675 項）', () => {
  scenario('躺下時眼鏡從臉上拿下來放到枕頭旁邊，像手拿著一樣', ({ then, and }) => {
    then('從臉上出發、最後剛好放在枕頭旁邊', () => {
      expect(specsFlight(0).k).toBe(0)
      expect(specsFlight(SPECS_S).k).toBe(1)
      expect(specsFlight(SPECS_S).done).toBe(true)
      expect(specsFlight(SPECS_S * 0.99).done).toBe(false)
    })
    and('不到半秒就放好（手一放就到）', () => { expect(SPECS_S).toBeLessThanOrEqual(0.5) })
    and('途中抬起來越過枕頭邊，兩端貼著（不從墊被裡穿過去）', () => {
      expect(specsFlight(0).lift).toBe(0)
      expect(specsFlight(SPECS_S).lift).toBe(0)
      expect(specsFlight(SPECS_S / 2).lift).toBeCloseTo(1, 9)
      expect(SPECS_LIFT).toBeGreaterThan(0)
    })
    and('一路往前、不倒退，每格（60 格一秒）走不到兩成', () => {
      let was = 0
      for (let i = 1; i <= Math.ceil(SPECS_S * 60); i++) {
        const k = specsFlight(i / 60).k
        expect(k).toBeGreaterThanOrEqual(was)
        expect(k - was).toBeLessThan(0.2)
        was = k
      }
    })
    and('離得太遠（跳時間、重新整理）就直接放好，不飛過整間店', () => { expect(SPECS_FAR).toBeLessThanOrEqual(1.5) })
  })

  scenario('早上坐起來、伸完懶腰，手放下來時才拿眼鏡戴上', ({ then }) => {
    then('在伸懶腰手放下來的那段裡戴上（之前醒著都沒戴，眼睛是「3」）', () => {
      expect(WAKE_SPECS).toBeGreaterThan(WAKE_STRETCH.down[0])
      expect(WAKE_SPECS).toBeLessThan(1)
    })
  })
})

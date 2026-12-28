import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { SPECS_FAR, SPECS_LIFT, SPECS_S, bareOf, specsFlight, specsOnFloor, type SpecsSay } from '@/game/staff/specsAside'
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

feature('戴著眼鏡一律是正常的眼睛，醒著沒戴才是「3」（第 1773 項）', () => {
  // (each of his figures that does his glasses: the shop's [0] and the room upstairs' [1] (staff/Boss's bossSpecs); null, not drawn now)
  const on: SpecsSay = { off: false, coming: false }, off: SpecsSay = { off: true, coming: false }, coming: SpecsSay = { off: false, coming: true }

  scenario('醒著、眼鏡還放在枕頭旁邊：眼睛是「3」', ({ given, then }) => {
    const says: (SpecsSay | null)[] = [on, null]
    given('樓下的老闆躺著，眼鏡摘下放在墊被上', () => { says[0] = off })
    then('他的臉畫成沒戴眼鏡的（睜眼是「3」）', () => { expect(bareOf(says)).toBe(true) })
  })

  scenario('眼鏡飛回臉上的途中還沒戴上：還是「3」；戴上那一刻起是正常的眼睛', ({ given, then, when, and }) => {
    const says: (SpecsSay | null)[] = [off, null]
    given('伸完懶腰，手拿著眼鏡往臉上戴', () => { says[0] = coming })
    then('還沒到臉上，眼睛還是「3」', () => { expect(bareOf(says)).toBe(true) })
    when('眼鏡戴到臉上', () => { says[0] = on })
    and('眼睛是正常的', () => { expect(bareOf(says)).toBe(false) })
  })

  scenario('在二樓看他睡覺（眼鏡摘下），沒等他醒就轉回樓下：隔天他戴著眼鏡下樓，眼睛是正常的', ({ given, when, then, and }) => {
    const says: (SpecsSay | null)[] = [on, null]
    given('二樓在畫他：躺在空的那床被子上，眼鏡摘下放在枕頭旁', () => { says[1] = off })
    and('這時他的臉是沒戴眼鏡的', () => { expect(bareOf(says)).toBe(true) })
    when('店主轉回樓下的視角（二樓不在場景裡了，不再說眼鏡的事）', () => { says[1] = null })
    then('樓下那個老闆的眼鏡一直戴著，臉是正常的', () => { expect(bareOf(says)).toBe(false) })
  })

  scenario('「前往下一個營業日」或有人要用那床被子，他離開二樓的被子：二樓不再說眼鏡的事，臉不會留在「3」', ({ given, when, then }) => {
    const says: (SpecsSay | null)[] = [on, off]
    given('他在二樓睡著，眼鏡在枕頭旁', () => { expect(bareOf(says)).toBe(true) })
    when('他不在那床被子上了（二樓不畫他）', () => { says[1] = null })
    then('他戴著眼鏡出現在樓下，眼睛是正常的', () => { expect(bareOf(says)).toBe(false) })
  })

  scenario('二樓兩個人睡一床，枕頭兩邊的墊被都躺著人：眼鏡放在自己那一側的地上（第 1674 項「在二樓也得一樣，員工也是套用老闆的那套標準」）', ({ then, and, but }) => {
    // (a pair folded and stood up, in the room's metres: 11 cm from its front to its folded arms)
    const deep = 0.112
    then('地上寬的地方放在離墊被一個手掌遠，不會壓在頭底下', () => { expect(specsOnFloor(-0.82, -1, deep, [-1.407, 0.3, -2.12])).toBeCloseTo(0.2, 9); expect(specsOnFloor(-0.6, 1, deep, [0.3])).toBeCloseTo(0.2, 9) })
    and('墊被跟牆壁之間只剩一點，就放在正中間，兩邊都不碰到', () => {
      const gap = specsOnFloor(0.14, 1, deep, [0.3, -0.675])!
      expect(gap).toBeGreaterThan(0.01); expect(gap + deep).toBeLessThan(0.16 - 0.01)
    })
    but('三床並排，旁邊就是小屏風，沒有地方放：收起來，不疊在屏風上', () => { expect(specsOnFloor(-0.48, -1, deep, [-0.4985, -0.675])).toBe(null) })
  })

  scenario('剛載入，誰都還沒說：正常的眼睛', ({ then }) => {
    then('沒有任何一個說眼鏡摘下，就不是「3」', () => { expect(bareOf([null, null])).toBe(false) })
  })
})

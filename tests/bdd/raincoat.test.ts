import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COAT_HANG_S, COAT_TAKE_S, HOOK_SLOTS, coatHangBeat, coatTakeBeat, gearOf, newCoatPose, type CoatPose } from '@/game/guests/rainGear'
import type { GuestKind } from '@/data/guests'

const ids = Array.from({ length: 600 }, (_, i) => i + 1)
const share = (kind: GuestKind, typhoon = false) => {
  const g = ids.map((id) => gearOf(id, 1, false, kind, typhoon)).filter((x) => x)
  return g.filter((x) => x === 'coat').length / g.length
}
const keys = ['collar', 'spread', 'held', 'shake', 'turn', 'reach', 'lift'] as const
/** the ones the hands follow (held's handed over to the hook, or off it, with the hands at it: reach 1) */
const moves = ['collar', 'spread', 'shake', 'turn', 'reach'] as const
/** the biggest step any of a beat's values takes from one hundredth of a second to the next */
function biggestStep(beat: (t: number, p: CoatPose) => CoatPose, len: number) {
  let worst = 0, was = { ...beat(0, newCoatPose()) }
  for (let t = 0.01; t <= len + 1e-9; t += 0.01) {
    const p = { ...beat(t, newCoatPose()) }
    for (const k of moves) worst = Math.max(worst, Math.abs(p[k] - was[k]))
    worst = Math.max(worst, Math.abs(p.reach * p.lift - was.reach * was.lift))
    was = p
  }
  return worst
}

feature('穿雨衣的客人，在玄關脫下、抖一抖、掛起來（第 1688 項）', () => {
  scenario('騎機車來的、工地師傅、魚市場的人多半穿雨衣；上班族、穿浴衣的多半撐傘', ({ then, and }) => {
    then('騎機車的（大學生、大叔、不良少年、暴走族、樂手）一半以上穿雨衣', () => {
      for (const k of ['collegeStudent', 'uncle', 'delinquent', 'bosozoku', 'bandman'] as const) expect(share(k), k).toBeGreaterThan(0.55)
    })
    and('工地師傅、魚市場的人更多', () => { for (const k of ['constructionWorker', 'marketWorker'] as const) expect(share(k), k).toBeGreaterThan(0.65) })
    and('上班族、OL、穿浴衣的、計程車司機很少', () => {
      for (const k of ['salaryman', 'officeLady', 'yukataLady', 'taxiDriver'] as const) expect(share(k), k).toBeLessThan(0.15)
    })
    and('提公事包的照樣撐傘', () => { for (const id of ids) expect(gearOf(id, 1, true, 'constructionWorker')).not.toBe('coat') })
  })

  scenario('颱風天穿雨衣的更多，沒有人什麼都沒帶', ({ then, and }) => {
    then('每一種客人颱風天穿雨衣的比例都比平常的雨天高', () => {
      for (const k of ['salaryman', 'housewife', 'uncle', 'kid'] as const) expect(share(k, true), k).toBeGreaterThan(share(k))
    })
    // (item 1764, the owner's 「下雨天人在外面應該要撐傘」: none with nothing, a typhoon's day or not)
    and('颱風天、平常的雨天都沒有人什麼都沒帶', () => {
      const bare = (ty: boolean) => ids.filter((id) => gearOf(id, 1, false, 'housewife', ty) === null).length
      expect(bare(true)).toBe(0)
      expect(bare(false)).toBe(0)
    })
    and('沒下雨就什麼都沒有，颱風天也一樣', () => { for (const id of ids) expect(gearOf(id, 0, false, 'uncle', true)).toBe(null) })
  })

  scenario('進門一步停下：脫下、抖兩下、掛上勾子，再轉回來', ({ then, and }) => {
    const at = (t: number) => ({ ...coatHangBeat(t, newCoatPose()) })
    then('先手到領口（把帽子往後推），再從肩膀脫下', () => {
      expect(at(0.25).collar).toBeGreaterThan(0.8)
      expect(at(0.25).worn).toBe(true)
      expect(at(0.6).worn).toBe(false)
    })
    and('抖兩下：每一下先往上提一點（預備）再往下甩，之後回彈', () => {
      let downs = 0, upFirst = 0, was = 0
      for (let t = 0.8; t <= 1.8; t += 0.01) {
        const s = at(t).shake
        if (s > 0.95 && was <= 0.95) downs++
        if (s < -0.3 && was >= -0.3) upFirst++
        was = s
      }
      expect(downs).toBe(2)
      expect(upFirst).toBe(2)
    })
    and('雨衣從手上交到勾子上的那一刻，雙手就在勾子那裡', () => { expect(at(2.3).reach).toBeGreaterThan(0.95); expect(coatTakeBeat(0.5, newCoatPose()).reach).toBeGreaterThan(0.95) })
    and('拿著抖的時候雙手撐開它，掛上去之後就不在手上了', () => {
      expect(at(1.1).held).toBe(1)
      expect(at(2.2).onHook).toBe(false)
      expect(at(2.4).onHook).toBe(true)
      expect(at(2.4).held).toBe(0)
    })
    and('掛的時候轉向掛勾、手伸過去、先高過勾子再放下', () => {
      expect(at(2.1).turn).toBeGreaterThan(0.9)
      expect(at(2.1).reach).toBeGreaterThan(0.8)
      expect(at(2.1).lift).toBe(1)
      expect(at(2.4).lift).toBe(0)
    })
    and('最後手放下、轉回原本的方向', () => {
      const e = at(COAT_HANG_S)
      for (const k of keys) expect(Math.abs(e[k]), k).toBeLessThan(1e-6)
    })
    and('每一個動作都是連續的：百分之一秒裡最多動三分之一（最快的是抖的那一下往下甩，約四格）', () => { expect(biggestStep(coatHangBeat, COAT_HANG_S)).toBeLessThan(0.34) })
  })

  scenario('要走時在門內同一個地方：從勾子拿下、抖一下、穿上、拉好領口', ({ then, and }) => {
    const at = (t: number) => ({ ...coatTakeBeat(t, newCoatPose()) })
    then('一開始雨衣在勾子上，手伸過去拿下來', () => {
      expect(at(0).onHook).toBe(true)
      expect(at(0.4).reach).toBeGreaterThan(0.8)
      expect(at(0.6).onHook).toBe(false)
      expect(at(0.6).held).toBe(1)
    })
    and('抖一下，然後穿上，穿上之後才拉領口', () => {
      let downs = 0, was = 0
      for (let t = 0; t <= COAT_TAKE_S; t += 0.01) { const s = at(t).shake; if (s > 0.95 && was <= 0.95) downs++; was = s }
      expect(downs).toBe(1)
      expect(at(1.6).worn).toBe(false)
      expect(at(1.8).worn).toBe(true)
      expect(at(2.2).collar).toBeGreaterThan(0.9)
    })
    and('最後手放下、轉回門口，雨衣穿著', () => {
      const e = at(COAT_TAKE_S)
      for (const k of keys) expect(Math.abs(e[k]), k).toBeLessThan(1e-6)
      expect(e.worn).toBe(true)
      expect(e.onHook).toBe(false)
    })
    and('每一個動作都是連續的', () => { expect(biggestStep(coatTakeBeat, COAT_TAKE_S)).toBeLessThan(0.34) })
  })

  scenario('掛勾有幾個', ({ then }) => {
    then('三個（玄關牆面只有 25 公分寬）', () => { expect(HOOK_SLOTS).toBe(3) })
  })
})

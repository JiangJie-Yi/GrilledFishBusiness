import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  COAT_HANG_S, COAT_OFF_S, COAT_ON_S, COAT_TAKE_S, HOOD_S, HOOK_SLOTS, coatHangBeat, coatOffBeat, coatOnBeat, coatTakeBeat, gearOf, hoodStep, newCoatPose, newHood,
  type CoatPose, type HoodAt,
} from '@/game/guests/rainGear'
import { EAVE_Z, HOOD_LEAD, hoodWanted } from '@/game/guests/eaveRain'
import { hoodFit } from '@/game/guests/hoodFit'
import type { GuestKind } from '@/data/guests'

const ids = Array.from({ length: 600 }, (_, i) => i + 1)
const share = (kind: GuestKind, typhoon = false, rain = 1) => {
  const g = ids.map((id) => gearOf(id, rain, false, kind, typhoon)).filter((x) => x)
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

/** a hood stepped a sixtieth of a second at a time for `len` s and a frame over, as it is at each */
function run(h: HoodAt, want: boolean, len: number) {
  const out: { up: number; hand: number }[] = []
  for (let t = 0; t <= len + 1 / 60; t += 1 / 60) { hoodStep(h, want, 1 / 60); out.push({ up: h.up, hand: h.hand }) }
  return out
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

  // (item 1823, the owner's 「然後記得以及會穿雨衣」: about one in five of the usual customers whatever the rain, before)
  scenario('雨越大，穿雨衣的客人越多：毛毛雨約一成五，豪雨約四成五', ({ given, then, and }) => {
    given('一般客人（家庭主婦）在每一種雨量下', (w) => { w.at = [0.1, 0.3, 0.5, 0.7, 1].map((k) => share('housewife', false, k)) })
    then('10% 的毛毛雨約 15%', (w) => { const a = w.at as number[]; expect(a[0]).toBeGreaterThan(0.11); expect(a[0]).toBeLessThan(0.19) })
    and('100% 的豪雨約 45%', (w) => { const a = w.at as number[]; expect(a[4]).toBeGreaterThan(0.41); expect(a[4]).toBeLessThan(0.49) })
    and('雨量每高一級，比例都更高', (w) => { const a = w.at as number[]; for (let i = 1; i < a.length; i++) expect(a[i]).toBeGreaterThan(a[i - 1]) })
    and('同一個人雨小時就穿雨衣的，雨大時一定也穿', () => { for (const id of ids) if (gearOf(id, 0.2, false, 'housewife') === 'coat') expect(gearOf(id, 0.9, false, 'housewife')).toBe('coat') })
    and('騎機車來的、工地師傅、魚市場的人、小孩：雨大雨小一樣（身上本來就帶著）', () => {
      for (const k of ['uncle', 'collegeStudent', 'constructionWorker', 'marketWorker', 'kid'] as const) expect(share(k, false, 0.1), k).toBe(share(k))
    })
    and('提公事包的，豪雨也撐傘', () => { for (const id of ids) expect(gearOf(id, 1, true, 'housewife')).toBe('umbrella') })
  })

  // (item 1823: their coats' hoods were only painted, bunched at the backs of their necks: in a downpour the rain fell on their bare heads, and a
  // raincoat looked like a blue shirt)
  scenario('在雨裡，穿雨衣的人帽子戴著；雨停了往後推', ({ given, when, then, and }) => {
    given('一個穿著雨衣、從街上走進畫面的人，外面下著雨', (w) => { w.h = newHood(); hoodStep(w.h as HoodAt, hoodWanted(0.6), 1 / 60) })
    then('一出現帽子就戴著，不是走到一半才戴', (w) => { const h = w.h as HoodAt; expect(h.up).toBe(1); expect(h.hand).toBe(0) })
    when('雨停了', (w) => { w.log = run(w.h as HoodAt, hoodWanted(0), HOOD_S) })
    then('手先舉到帽緣，帽子才往後推，推完手放下', (w) => {
      const l = w.log as { up: number; hand: number }[]
      expect(l.find((x) => x.up < 0.98)!.hand).toBeGreaterThan(0.95)
      expect(l[l.length - 1]).toEqual({ up: 0, hand: 0 })
    })
    when('又下起雨', (w) => { w.log = run(w.h as HoodAt, hoodWanted(0.1), HOOD_S) })
    then('再戴起來，一樣是手先到、帽子跟著手', (w) => {
      const l = w.log as { up: number; hand: number }[]
      expect(l.find((x) => x.up > 0.02)!.hand).toBeGreaterThan(0.95)
      expect(l[l.length - 1]).toEqual({ up: 1, hand: 0 })
    })
    and('毛毛雨看得到雨絲就戴，看不到雨就不戴', () => { expect(hoodWanted(0.1)).toBe(true); expect(hoodWanted(0)).toBe(false) })
  })

  scenario('進門先把帽子推下來才脫雨衣；出門先穿好，雨還在下才戴上帽子', ({ then, and }) => {
    // (the beat's own frames, its hood kept to it, as the shop runs them)
    const along = (beat: (t: number, p: CoatPose) => CoatPose, len: number, rain: number, up: boolean) => {
      const h = newHood(), p = newCoatPose(), out: { t: number; up: number; worn: boolean }[] = []
      hoodStep(h, up, 0)
      for (let t = 0; t <= len + 1e-9; t += 1 / 60) { beat(t, p); hoodStep(h, p.worn && hoodWanted(rain), 1 / 60, p); out.push({ t, up: h.up, worn: p.worn }) }
      return out
    }
    for (const [name, beat, len] of [['掛勾', coatHangBeat, COAT_HANG_S], ['台階', coatOffBeat, COAT_OFF_S]] as const) {
      then(`${name}：雨衣離身以前，帽子已經推下來`, () => {
        const l = along(beat, len, 0.8, true)
        expect(l[0].up).toBe(1)
        expect(l.filter((x) => x.worn).pop()!.up).toBeLessThan(0.02)
        expect(l.filter((x) => !x.worn).every((x) => x.up < 0.02)).toBe(true)
      })
    }
    for (const [name, beat, len] of [['掛勾', coatTakeBeat, COAT_TAKE_S], ['台階', coatOnBeat, COAT_ON_S]] as const) {
      and(`${name}：穿上之後才戴帽子，走以前戴好；雨停了就不戴`, () => {
        const l = along(beat, len, 0.8, false)
        expect(l.filter((x) => !x.worn).every((x) => x.up === 0)).toBe(true)
        expect(l.find((x) => x.worn)!.up).toBeLessThan(0.02)
        expect(l[l.length - 1].up).toBeGreaterThan(0.98)
        expect(along(beat, len, 0, false).every((x) => x.up === 0)).toBe(true)
      })
    }
  })

  scenario('每一種髮型、每一頂帽子上都戴得了雨衣的帽子', ({ then, and }) => {
    then('短髮、低包頭：帽子照原本的大小', () => { for (const h of ['crop', 'part', 'kid', 'bald', 'bunLow']) expect(hoodFit(h, [])).toEqual({ k: 1, deep: 1, back: 0, lies: true }) })
    and('鮑伯頭、馬尾、高包頭、捲髮、雙馬尾、飛機頭的帽子做大一些，但不超過四分之一', () => {
      for (const h of ['bob', 'pony', 'bunHigh', 'perm', 'amaPerm', 'twin', 'gyaru', 'pomp', 'spiky', 'long']) { expect(hoodFit(h, []).k, h).toBeGreaterThan(1); expect(hoodFit(h, []).k, h).toBeLessThanOrEqual(1.25) }
    })
    and('暴走族的大飛機頭壓不下去：帽子推到飛機頭後面', () => { expect(hoodFit('pompBig', ['hachimaki']).back).toBeGreaterThan(0.2) })
    and('戴工地帽、鴨舌帽、小學生帽的，雨衣帽子套在外面，跟頭髮比取大的那一個', () => {
      for (const a of ['hardhat', 'cap', 'schoolhat', 'sunhat', 'drivercap']) expect(hoodFit('crop', [a]).k, a).toBeGreaterThan(1)
      expect(hoodFit('perm', ['cap']).k).toBe(hoodFit('perm', []).k)
    })
    and('背吉他的，帽子貼著琴頸壓扁', () => { expect(hoodFit('long', ['guitar']).deep).toBeLessThan(1) })
    and('推下來的帽子披在肩後；背著吉他、書包、背包的，那裡沒有位置，就不畫', () => {
      for (const a of ['guitar', 'randoseru', 'backpack']) expect(hoodFit('crop', [a]).lies, a).toBe(false)
      expect(hoodFit('crop', ['towel']).lies).toBe(true)
    })
  })

  scenario('外帶的人整趟穿著雨衣：進了屋簷推下帽子，出去淋到雨以前戴好', ({ then, and }) => {
    then('屋簷外戴著，屋簷下、店裡不戴', () => {
      expect(hoodWanted(0.5, EAVE_Z + 0.1)).toBe(true)
      expect(hoodWanted(0.5, EAVE_Z - 0.1)).toBe(false)
      expect(hoodWanted(0.5, -1)).toBe(false)
    })
    and('要出去的，走到屋簷邊以前就開始戴；還在店裡等的不戴', () => {
      expect(hoodWanted(0.5, EAVE_Z - HOOD_LEAD + 0.01, true)).toBe(true)
      expect(hoodWanted(0.5, -0.5, true)).toBe(false)
    })
    and('以走路的速度，走出屋簷時已經戴好', () => {
      // (the fastest: guestbar/walking's 1.32 a second, a child's 1.35 times that)
      expect(HOOD_LEAD / (1.32 * 1.35)).toBeGreaterThan(HOOD_S)
    })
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

// 客人喝瓶裝飲料：回座位先開瓶蓋，蓋子放在瓶子旁邊，再喝（第 1947 項；game/guests/uncap、game/service/placeSetting）
import { expect } from 'vitest'
import { UNCAP_AT, UNCAP_S, UNCAP_SIP, capIs, capKind, newUncap, opensAtPlace, uncapAt, uncapHeard, type CapKind, type Uncap } from '@/game/guests/uncap'
import { SIP_PARTS } from '@/game/guests/gulp'
import { SETTING, SETTING_R, gapBetween, plateShape, riceSpots } from '@/game/service/placeSetting'
import { feature, scenario } from './bdd'

const CUPS = new Set(['sake', 'umeshu', 'beer'])
const poured = (id: string) => CUPS.has(id)
const STEP = 1 / 60
/** every frame of it */
const frames = (kind: CapKind, back: boolean) => {
  const out: (Uncap & { t: number })[] = []
  for (let t = 0; t <= (back ? UNCAP_S : UNCAP_SIP); t += STEP) out.push({ t, ...uncapAt(t, kind, back, newUncap()) })
  return out
}

feature('開瓶蓋再喝', () => {
  scenario('哪些要自己開', ({ given, then, and }) => {
    given('冰箱裡的飲料', (w) => { w.own = (id: string) => opensAtPlace(id, poured(id)) })
    then('寶特瓶的茶、可樂、運動飲料，瓶裝燒酎，彈珠汽水、牛奶、養樂多：坐下來自己開', (w) => {
      for (const id of ['greenTea', 'cola', 'sports', 'oolong', 'shochu', 'grapeSoju', 'ramune', 'milk', 'yakult', 'yogurt']) expect(w.own(id), id).toBe(true)
    })
    and('罐裝和紙盒的沒有瓶蓋；瓶裝啤酒在冰箱旁用開瓶器開好了才拿回來', (w) => {
      for (const id of ['beerCan', 'highball', 'coffee', 'appleJuice']) { expect(capKind(id), id).toBe(null); expect(w.own(id), id).toBe(false) }
      for (const id of ['beer', 'darkBeer']) { expect(w.own(id), id).toBe(false); expect(capIs(id, poured(id), 'carried', false), id).toBe('off') }
    })
    and('清酒、梅酒倒進杯子喝，瓶蓋蓋著', () => { for (const id of ['sake', 'umeshu']) for (const when of ['carried', 'set', 'left', 'cleared'] as const) expect(capIs(id, true, when, false), `${id} ${when}`).toBe('on') })
  })

  scenario('蓋子去哪了', ({ given, when, then, and, but }) => {
    given('一瓶剛拿回來的茶', (w) => { w.id = 'greenTea' })
    then('走回來的路上、還沒開以前，蓋子在瓶子上', (w) => { for (const at of ['carried', 'set'] as const) expect(capIs(w.id, false, at, false)).toBe('on') })
    when('開了', (w) => { w.open = true })
    then('蓋子放在瓶子旁邊，喝完人走了也還在那裡', (w) => { for (const at of ['set', 'left'] as const) expect(capIs(w.id, false, at, w.open)).toBe('beside') })
    and('外場收走、或自己拿空瓶去換一瓶時，螺旋蓋蓋回瓶子上', (w) => { for (const at of ['cleared', 'again'] as const) expect(capIs(w.id, false, at, w.open)).toBe('on') })
    but('牛奶的紙蓋、養樂多的鋁箔蓋、彈珠汽水的壓蓋蓋不回去，一起收掉', () => { for (const id of ['milk', 'yakult', 'ramune']) expect(capIs(id, false, 'cleared', true), id).toBe('off') })
  })

  scenario('一個動作接一個動作：拿過來、扶好、轉開、放下蓋子，才喝', ({ given, then, and }) => {
    given('每一種蓋子，一格一格看', (w) => { w.all = (['screw', 'paper', 'foil', 'plug'] as const).flatMap((k) => [false, true].map((back) => ({ k, back, f: frames(k, back) }))) })
    then('右手碰到瓶子，瓶子才動', (w) => { for (const { f } of w.all) for (const x of f) if (x.near > 0.001) expect(x.right).toBeGreaterThan(x.t > UNCAP_SIP ? 0 : 0.99) })
    and('瓶子到面前、左手扶著了，右手才去開', (w) => { for (const { f } of w.all) for (const x of f) if (x.turn > 0.001 || x.push > 0.001 || x.peel > 0.001) if (x.t < UNCAP_AT.off) { expect(x.near).toBeGreaterThan(0.999); expect(x.left).toBeGreaterThan(0.999); expect(x.top).toBeGreaterThan(0.999) } })
    and('蓋子離開瓶口以前先轉開、壓下或掀起來', (w) => {
      for (const { k, f } of w.all) {
        const at = f.find((x: Uncap) => x.off)!
        if (k === 'screw') expect(at.turn).toBeGreaterThan(2)
        else if (k === 'plug') expect(Math.max(...f.filter((x: Uncap) => !x.off).map((x: Uncap) => x.push))).toBeGreaterThan(0.99)
        else expect(at.peel).toBeGreaterThan(0.99)
        for (const x of f) if (!x.off) { expect(x.up).toBe(0); expect(x.over).toBe(0) }
      }
    })
    and('蓋子放到吧台上了，右手才回到瓶子', (w) => { for (const { f } of w.all) for (const x of f) if (x.grasp > 0) expect(x.over).toBe(1) })
    and('聽到開瓶聲的那一刻，手正在蓋子上', (w) => { for (const { k, f } of w.all) { const x = f.find((v: { t: number }) => v.t >= uncapHeard(k))!; expect(x.top).toBe(1); expect(x.over).toBe(0) } })
    and('接著喝的那一口從手已經握著瓶子開始，不再伸一次手', () => { expect(SIP_PARTS[0] * 0.92).toBeGreaterThan(SIP_PARTS[0] * (1 - 0.035 / 0.2)); expect(SIP_PARTS[0] * 0.92).toBeLessThan(SIP_PARTS[0]) })
  })

  scenario('螺旋蓋轉兩下，手轉回去時蓋子不跟著倒轉', ({ given, then, and }) => {
    given('一瓶茶，一格一格看', (w) => { w.f = frames('screw', false) })
    then('蓋子只往一個方向轉', (w) => { for (let i = 1; i < w.f.length; i++) expect(w.f[i].turn).toBeGreaterThanOrEqual(w.f[i - 1].turn - 1e-9) })
    and('手腕轉過去、轉回來、再轉過去', (w) => {
      const v = w.f.filter((x: { t: number }) => x.t > UNCAP_AT.top && x.t < UNCAP_AT.off).map((x: Uncap) => x.wrist)
      let turns = 0
      for (let i = 2; i < v.length; i++) if ((v[i] - v[i - 1]) * (v[i - 1] - v[i - 2]) < -1e-12) turns++
      expect(turns).toBeGreaterThanOrEqual(2)
    })
  })

  scenario('沒有一格是跳的', ({ given, then }) => {
    given('每一種蓋子，喝之前和乾杯之前兩種收法', (w) => { w.all = (['screw', 'paper', 'foil', 'plug'] as const).flatMap((k) => [false, true].map((back) => frames(k, back))) })
    then('每一格每一部分最多動一成多', (w) => {
      for (const f of w.all) for (let i = 1; i < f.length; i++) for (const p of ['right', 'left', 'near', 'top', 'grasp', 'push', 'peel', 'up', 'over'] as const) expect(Math.abs(f[i][p] - f[i - 1][p]), `${p} ${f[i].t.toFixed(2)}`).toBeLessThan(0.17)
    })
  })

  scenario('同伴也拿了飲料，等一下要乾杯：瓶子先放回原位，手收回來', ({ given, then, and }) => {
    given('開完的最後一格', (w) => { w.end = uncapAt(UNCAP_S, 'screw', true, newUncap()) })
    then('瓶子在原位，兩手都收回來，蓋子留在吧台上', (w) => { expect(w.end.near).toBe(0); expect(w.end.right).toBe(0); expect(w.end.left).toBe(0); expect(w.end.over).toBe(1); expect(w.end.held).toBe(false) })
    and('手放開以前瓶子已經站好了', () => { for (const x of frames('screw', true)) if (x.t > UNCAP_SIP && x.right < 0.98) expect(x.near).toBe(0) })
  })

  for (const soySide of [1, -1]) scenario(`開瓶的地方在自己面前，碰不到盤子和飯碗（醬油碟在客人${soySide > 0 ? '左' : '右'}手邊）`, ({ given, then, and }) => {
    given('最粗的那一瓶', (w) => { const s = soySide < 0 ? 1 : -1; w.bottle = { at: [s * SETTING.open[0], SETTING.open[1]] as const, r: 0.041 } })
    then('在筷子靠自己這一側，吧台邊緣以內', (w) => { expect(w.bottle.at[1] + w.bottle.r).toBeLessThan(SETTING.chop - 0.02); expect(w.bottle.at[1] - w.bottle.r).toBeGreaterThan(-0.311) })
    and('離哪一種盤子、飯碗的位置都有空隙', (w) => {
      for (const kind of ['long', 'round', 'mame', 'wide'] as const) {
        expect(gapBetween(w.bottle, plateShape(kind)), kind).toBeGreaterThan(0.01)
        expect(gapBetween({ at: riceSpots(kind, soySide)[0], r: SETTING_R.rice }, w.bottle), kind).toBeGreaterThan(0.01)
      }
    })
  })
})

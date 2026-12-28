// (item 2002, the owner's 「圖5，送貨員來要有互動感，包括客人或任何人也需要，不能無視(除非同事間感情不好)。」)
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { COURIER_SAYS, toCourier, type MeetWho } from '@/data/courierLines'
import { BESIDE, COLD_BOND, facedBy, firstMeeting, HEARS, hisNod, hisWord, meets, MEET_MOST, VOICES, type Near } from '@/game/staff/courierMeet'

const near = (id: string, kind: Near['kind'], d: number, more: Partial<Near> = {}): Near => ({ id, kind, d, ...more })
const NONE = new Set<string>(), said = (a: ReturnType<typeof meets>) => a.filter((x) => x.say).length

feature('送貨員來了，大家有反應（第 2002 項）', () => {
  scenario('送貨員進門打招呼：近的、手上沒事的回一句，其他人轉頭點頭', ({ given, when, then, and, but }) => {
    given('老闆在門邊、外場在走道、二廚在切菜', (w) => { w.n = [near('owner', 'owner', 2), near('s', 'staff', 3), near('c', 'staff', 4, { busy: true })] })
    when('他喊一聲送貨來了', (w) => { w.a = meets('come', w.n, NONE, 1, 1) })
    then('三個人都有反應，只有最近的老闆說話', (w) => { expect(w.a.map((x: { id: string }) => x.id)).toEqual(['owner', 's', 'c']); expect(w.a.filter((x: { say?: string }) => x.say)).toEqual([expect.objectContaining({ id: 'owner', say: 'thanks' })]) })
    and('正在忙的抬個頭就好', (w) => { expect(w.a[2].act).toBe('look') })
    and('一個接一個，不是同時', (w) => { expect(w.a[1].at).toBeGreaterThan(w.a[2].at - 1000); expect(new Set(w.a.map((x: { at: number }) => x.at)).size).toBe(3) })
    but('端著菜走過去的只看一眼，不停下來也不出聲', () => { const a = meets('come', [near('s', 'staff', 1, { going: true })], NONE, 1, 0); expect(a).toEqual([expect.objectContaining({ act: 'look' })]); expect(said(a)).toBe(0) })
    and('大家都在忙，最近的那個邊做事邊回一句，不讓他的招呼沒人接', () => { const a = meets('come', [near('c', 'staff', 2, { busy: true }), near('s', 'staff', 1, { going: true })], NONE, 1, 1); expect(a.filter((x) => x.say).map((x) => x.id)).toEqual(['c']) })
    and('跟老闆處不好的員工不理他', () => { expect(meets('come', [near('s', 'staff', 1, { cold: true })], NONE, 1, 0)).toEqual([]) })
    and('太遠聽不到的沒有反應', () => { expect(meets('come', [near('s', 'staff', HEARS.staff + 0.1), near('9', 'guest', HEARS.guest + 0.1)], NONE, 1, 0)).toEqual([]) })
  })
  scenario('他在門口喊的一聲，整間店都聽得到：老闆在爐子前也會應，門邊站滿客人也一樣', ({ given, when, then, and }) => {
    given('老闆在爐子前（離門口 15.5），二廚在他旁邊，門邊站著五位客人', (w) => { w.n = [near('owner', 'owner', 15.5), near('c', 'staff', 14.2, { busy: true }), ...[1, 2, 3, 4, 5].map((k) => near(`${k}`, 'guest', 1 + k / 10))] })
    when('他喊一聲送貨來了', (w) => { w.a = meets('come', w.n, NONE, 1, 1) })
    then('老闆抬頭回他一句', (w) => { expect(w.a).toContainEqual(expect.objectContaining({ id: 'owner', act: 'nod', say: 'thanks' })) })
    and('二廚看一眼，最近的客人轉頭，加起來還是最多四個人', (w) => { expect(w.a.map((x: { id: string }) => x.id).sort()).toEqual(['1', '2', 'c', 'owner']) })
    and('老闆在忙，手上沒事的人替他回', () => { expect(meets('come', [near('owner', 'owner', 15.5, { busy: true }), near('s', 'staff', 9)], NONE, 1, 1).find((x) => x.say)?.id).toBe('s') })
  })
  scenario('坐在旁邊的客人會看他、點頭，偶爾說一句；在吃東西、看手機的不出聲', ({ then, and }) => {
    then('走過身邊才算', () => { expect(meets('by', [near('7', 'guest', BESIDE + 0.1)], NONE, 0, 0)).toEqual([]); expect(meets('by', [near('7', 'guest', 1)], NONE, 0, 1)).toEqual([expect.objectContaining({ id: '7', act: 'nod' })]) })
    and('小孩、老人、熟客各有各的話', () => { for (const is of ['child', 'old', 'regular'] as const) expect(meets('by', [near('7', 'guest', 1, { is })], NONE, 0, 0.3)[0].say).toBe(is) })
    and('嘴裡有東西、拿著手機的只看一眼', () => { const a = meets('by', [near('7', 'guest', 1, { mouth: true, is: 'regular' })], NONE, 0, 0); expect(a[0].act).toBe('look'); expect(said(a)).toBe(0) })
    and('一般客人大多不說話', () => { expect(said(meets('by', [near('7', 'guest', 1)], NONE, 0, 0.5))).toBe(0) })
  })
  scenario('不會齊聲：連他自己的，一次最多兩個泡泡', ({ given, then, and }) => {
    given('一屋子的人', (w) => { w.n = [near('owner', 'owner', 1), ...'abcdef'.split('').map((x, i) => near(x, 'staff', 1.1 + i / 100)), near('7', 'guest', 1.05, { is: 'child' })] })
    then('他在說話時最多再一個人出聲；已經有兩個泡泡就只點頭', (w) => { expect(1 + said(meets('come', w.n, NONE, 1, 0))).toBeLessThanOrEqual(VOICES); expect(said(meets('come', w.n, NONE, 2, 0))).toBe(0) })
    and(`一次最多 ${MEET_MOST} 個人有動作`, (w) => { expect(meets('come', w.n, NONE, 1, 0).length).toBe(MEET_MOST) })
    and('同一趟招呼過的不會再來一次', (w) => { expect(meets('by', w.n, new Set(w.n.map((n: Near) => n.id)), 0, 0)).toEqual([]) })
  })
  scenario('他也會跟人點頭；搬著東西在店裡過說借過，有客人到門口就請人先進去', ({ then, and }) => {
    then('走過誰旁邊就跟誰點頭，一趟一次', () => { const n = [near('a', 'staff', 1.2), near('b', 'guest', 0.8)]; expect(hisNod(n, NONE)?.id).toBe('b'); expect(hisNod(n, new Set(['b']))?.id).toBe('a'); expect(hisNod(n, new Set(['a', 'b']))).toBeNull() })
    and('話對得上場合', () => {
      expect(hisWord({ carrying: true, inside: true, toDoor: false, saying: 0 })).toBe('letBy')
      expect(hisWord({ carrying: false, inside: false, toDoor: true, saying: 0 })).toBe('afterYou')
      expect(hisWord({ carrying: true, inside: false, toDoor: false, saying: 0 })).toBeNull()
      expect(hisWord({ carrying: true, inside: true, toDoor: false, saying: VOICES })).toBeNull()
    })
  })
  scenario('話對得上來的人、時間與在場的人，三種語言都有', ({ then, and }) => {
    const all = (['zh', 'ja', 'en'] as const).flatMap((lang) => (['owner', 'staff', 'child', 'old', 'regular', 'plain'] as MeetWho[]).flatMap((who) => (['come', 'by', 'go'] as const).flatMap((when) =>
      (['food', 'drinks', 'goods'] as const).flatMap((van) => [true, false].map((inside) => toCourier(who, when, van, inside, lang))))))
    then('每一種情形都有話說', () => { for (const pool of all) { expect(pool.length).toBeGreaterThan(0); for (const x of pool) expect(x.trim()).not.toBe('') } for (const w of Object.values(COURIER_SAYS)) for (const pool of Object.values(w)) expect(pool.length).toBeGreaterThan(0) })
    and('回他的話不提早安晚安（他自己的招呼才照時間說），什麼時候聽到都對', () => { for (const x of all.flat()) expect(x).not.toMatch(/早安|午安|晚安|おはよう|こんにちは|こんばんは|[Mm]orning|[Aa]fternoon|[Ee]vening/) })
    and('熟客說的是這一台送來的東西', () => { expect(toCourier('regular', 'by', 'food', false, 'zh').join()).toMatch('魚'); expect(toCourier('regular', 'by', 'drinks', false, 'zh').join()).toMatch('酒'); expect(toCourier('regular', 'by', 'goods', false, 'zh').join()).not.toMatch(/魚|酒/) })
    and('放門口時老闆說放門口就好，要搬進去時才說搬到後面', () => { expect(toCourier('owner', 'come', 'food', false, 'zh').join()).toMatch('門口'); expect(toCourier('owner', 'come', 'food', true, 'zh').join()).not.toMatch('門口') })
  })
  scenario('同事當天第一次碰面會打招呼，感情不好的別過頭不回', ({ then, and }) => {
    then('還沒打過招呼的，點頭說一聲', () => { expect(firstMeeting(false, 60, false)).toBe('hello') })
    and('不對盤、好感低的', () => { expect(firstMeeting(false, COLD_BOND, false)).toBe('cold'); expect(firstMeeting(false, 60, true)).toBe('cold') })
    and('打過招呼的不再來一次', () => { expect(firstMeeting(true, 60, false)).toBeNull() })
  })
  scenario('老闆面前站著人就不自言自語', ({ given, then, and }) => {
    given('老闆面向店門', (w) => { w.me = { x: 0, z: 0, yaw: 0 } })
    then('送貨員站在他面前，看得到', (w) => { expect(facedBy(w.me, [{ x: 0.1, z: 0.7 }])).toEqual({ x: 0.1, z: 0.7 }) })
    and('站在背後的、遠的不算', (w) => { expect(facedBy(w.me, [{ x: 0, z: -0.7 }, { x: 0, z: 2 }])).toBeNull() })
    and('好幾個人，最近的那一位', (w) => { expect(facedBy(w.me, [{ x: 0.5, z: 0.9 }, { x: 0, z: 0.6 }])).toEqual({ x: 0, z: 0.6 }) })
  })
})

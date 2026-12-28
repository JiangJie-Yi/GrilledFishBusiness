// 第 2031 項（店主：「二樓需大改造……欠缺可互動元件」）：二樓房間裡的東西點了會變、會有人來用；平常住的人自己也會用。
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ROOM_WORDS } from '@/data/homeTalk'
import { AROUND, NOODLES, READS, SALTS, SNACKS, SPIN, THINGS, deed, lampK, lean, newThings, passTime, press, readThings, roomDue, thingsText, type Around, type ThingId, type Things } from '@/game/staff/dormThings'
import { ROOM_ACTS, roomBeats } from '@/game/staff/dormChores'
import { SOLO_ACTS, weightOf, type HomeAct, type HomeNow } from '@/game/staff/dormActs'
import { askFor, enterHome, newDay, newHome, stepHome, type Home, type HomeCtx } from '@/game/staff/dormHome'
import { BODY_R, SPOTS, WASH_ALL, clearAt, spotAt, wayBetween, type SpotId } from '@/game/staff/dormPlaces'
import { BEHIND_CURTAIN, restGain, rested } from '@/game/staff/dormRest'
import { homePose, newPose, type HomePose, type PoseIn } from '@/game/staff/dormPoses'
import { pressTip, thingTip } from '@/game/staff/dormTips'

const WHO = ['a', 'b', 'c'], LANGS = ['zh', 'ja', 'en'] as const
/** a time up there: `h`:`m` of the day 40 (before ten: the same night, after midnight) */
const at = (h: number, m = 0) => 40 * 1440 + (h < 10 ? h + 24 : h) * 60 + m
/** the room as it is at an hour, seen to by those living there */
const room = (now: number, more: Partial<Around> = {}) => { const t = newThings(), a: Around = { ...AROUND, now, living: WHO, up: 3, ...more }; passTime(t, a); return { t, a } }
/** on by `min` of the clock's minutes, a quarter of one at a time: what rang meanwhile */
const go = (t: Things, a: Around, min: number) => { const rang: string[] = []; for (let k = 0; k < min * 4; k++) { a.now += 0.25; rang.push(...passTime(t, a)) } return rang }

/** the three of them in the room with its things, run together as the room upstairs does (rooms/dorm/homeNow) */
function lived(now: number, more: Partial<Around> = {}, seed = 7) {
  const { t, a } = room(now, more), h: Home = newHome(seed), said: string[] = [], did: string[] = []
  const ctx: HomeCtx = { minute: now % 1440, of: () => ({ worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false, rain: a.rain,
    room: { due: (busy) => roomDue(t, a, busy), lean: (act, id) => lean(t, act, id, a), did: (id, d) => { did.push(d); const w = deed(t, d, id, a); if (w) said.push(w) }, hot: () => t.heat > 0.5, washed: () => t.spin >= SPIN } }
  newDay(h, 40, ctx.minute, null)
  const step = (s: number) => { for (let k = 0; k < s * 10; k++) { a.now += 0.1; ctx.minute = a.now % 1440; ctx.rain = a.rain; a.drum = h.wash.drum > 0; passTime(t, a); stepHome(h, 0.1, ctx) } }
  /** on till something's so, `s` seconds at the most: whether it came to be */
  const till = (ok: () => boolean, s: number) => { for (let k = 0; k < s * 4; k++) { if (ok()) return true; step(0.25) } return ok() }
  WHO.forEach((id, k) => enterHome(h, id, k, null, ctx))
  return { t, a, h, ctx, said, did, step, till }
}

/** how far off its shoulder a hand (`side` 1 the +x one) is as a short arm goes (0.3 to a side, 0.4 out before them; a grown-up 1.07 tall), with them leant, turned, drawn out and up as they are */
function armsOff(P: HomePose, side: 1 | -1) {
  const { a } = P, h = side > 0 ? P.r : P.l, lean = a.bend + a.nod, turn = a.twist + a.turn, WAIST = 0.27, x0 = side * 0.21, z0 = -x0 * Math.sin(turn), y0 = 0.475 * (1 - a.squash) - WAIST
  if (h.k < 0.5 || h.arm < 0.02) return 0
  const S = [x0 * Math.cos(turn), WAIST + y0 * Math.cos(lean) - z0 * Math.sin(lean) + a.up * 1.07, y0 * Math.sin(lean) + z0 * Math.cos(lean)]
  return Math.hypot(h.x - S[0], h.y + (1 - h.on) * a.up * 1.07 - S[1], (h.z - S[2]) * 0.75)
}

feature('二樓的東西：點了有變化、有人來用', () => {
  scenario('房間裡每一樣東西點下去都會變，或有人來用', ({ given, when, then, and }) => {
    const list = THINGS.filter((id) => id !== 'pudding')
    let got: { id: ThingId; changed: boolean; act?: string; did: string }[] = []
    given('晚上三個住宿的人都在樓上，至少有十八種新的東西可以點', () => { expect(list.length).toBeGreaterThanOrEqual(18) })
    when('每一樣各點一下', () => {
      got = list.map((id) => { const { t, a } = room(at(23), { dark: true, season: 'cold' }), was = JSON.stringify(t), p = press(t, id, a); return { id, changed: JSON.stringify(t) !== was, act: p.act ?? p.nap, did: p.did } })
    })
    then('東西自己馬上變了，或請到一個人去做，或打開一頁可以看的', () => { for (const g of got) expect([g.id, g.changed || !!g.act || READS.has(g.id)]).toEqual([g.id, true]) })
    and('指到與點了以後，中、日、英都有一句短的', () => {
      for (const lang of LANGS) for (const id of THINGS) {
        const { t, a } = room(at(23), { season: 'cold' }), name = (x: string) => `(${x})`, tips = [thingTip(id, t, a, 0, lang, name)], p = press(t, id, a)
        for (const who of ['a', '', null]) tips.push(pressTip(id, p, t, a, who, lang, name))
        for (const x of tips) { expect(x.title, `${id} ${lang}`).toMatch(/\S/); expect(x.hint, `${id} ${lang}`).toMatch(/\S/); expect(`${x.title}${x.hint}`, `${id} ${lang}`).not.toMatch(/undefined|\{|\}/); expect(x.hint.length, x.hint).toBeLessThan(lang === 'en' ? 66 : 34) }
      }
    })
  })

  scenario('杯子、布丁剩一個的時候，英文不寫成複數', ({ given, then }) => {
    const { t, a } = room(at(15)), name = (x: string) => x
    given('水槽裡一個杯子，冰箱裡一個布丁', () => { t.cups = 1; t.door = true; t.puddings = ['a'] })
    then('one cup、one pudding', () => { expect(thingTip('sink', t, a, 0, 'en', name).hint).toMatch(/^1 cup to/); expect(thingTip('fridge', t, a, 0, 'en', name).hint).toMatch(/^1 pudding｜/) })
  })

  scenario('還沒有人住下來的時候，每一樣都說得出話、點得動，冰箱裡沒有布丁', ({ given, then, and }) => {
    const { t, a } = room(at(15)), known = (x: string) => { if (!x) throw new Error('nobody has no name'); return x }
    given('樓上沒有人住', () => { a.living = []; a.here = []; a.up = 0; t.duty = ''; t.puddings = [] })
    then('三種語言指到、點下去都有話說', () => {
      for (const l of ['zh', 'ja', 'en'] as const) for (const id of THINGS) {
        expect(thingTip(id, t, a, 0, l, known).hint.length).toBeGreaterThan(1)
        const p = press(t, id, a)
        expect(pressTip(id, p, t, a, p.act ? null : '', l, known).title.length).toBeGreaterThan(0)
      }
    })
    and('打開的冰箱說的是沒有布丁', () => { t.door = true; expect(thingTip('fridge', t, a, 0, 'zh', known).hint).toContain('沒有布丁') })
  })

  scenario('老闆的床：開店前的白天是補眠到四點，收店後才是睡到隔天', ({ given, then, and }) => {
    const { t, a } = room(at(14)), name = (x: string) => x
    given('樓上沒有人住，老闆睡樓上', () => { a.living = [] })
    then('下午兩點說的是補眠到 16:00', () => expect(thingTip('bed0', t, a, 0, 'zh', name).hint).toContain('16:00'))
    and('凌晨三點、早上八點說的是睡到隔天', () => { for (const h of [3, 8]) expect(thingTip('bed0', t, { ...a, now: at(h) }, 0, 'zh', name).hint).toContain('隔天') })
  })

  scenario('請人做的事，每一件都有地方站、走得到、手構得到', ({ given, then, and }) => {
    const beats = ROOM_ACTS.flatMap((act) => [0, 1, 2].flatMap((k) => roomBeats(act, { r: 0.3, k, hot: false }).map((b) => ({ act, b }))))
    given('所有新的家事與活動', () => { expect(ROOM_ACTS.length).toBeGreaterThanOrEqual(15) })
    then('每一段都站在不會卡進擺設的地方，從房間中間走得到', () => {
      for (const { act, b } of beats) if (b.at && b.at !== 'seat' && b.at !== 'scene') {
        const p = spotAt(b.at as SpotId), way = wayBetween(spotAt('mat'), p)
        expect([act, b.at, clearAt(p.x, p.z) > BODY_R - 0.09, way.length >= 2]).toEqual([act, b.at, true, true])
      }
    })
    and('手要碰的東西在伸手、踮腳或小跳構得到的範圍', () => {
      for (const { act, b } of beats) if (b.to && b.at && b.at !== 'seat') {
        const p = spotAt(b.at as SpotId), far = Math.hypot(b.to[0] - p.x, b.to[2] - p.z)
        expect([act, b.at, far < 0.5, b.to[1] < 0.98], `${act} ${b.at} ${far.toFixed(2)}`).toEqual([act, b.at, true, true])
      }
    })
  })

  scenario('手短短的：太遠的彎身、側身去拿，太高的踮腳去拿，沒有人跳（第 2040 項）', ({ given, then, and }) => {
    const P = newPose(), far: Record<string, number> = {}, hops: Record<string, number> = {}
    given('每一件請人做的事，手伸出去的每一刻', () => {
      for (const act of ROOM_ACTS) for (const b of roomBeats(act, { r: 0.2, k: 1, hot: false, stove: true })) {
        if (!b.to || b.stance !== 'stand') continue
        const p = spotAt(b.at as SpotId), c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = b.to[0] - p.x, dz = b.to[2] - p.z, hand = { x: (dx * c - dz * s) / 0.823, y: (b.to[1] - 0.055) / 0.823, z: (dx * s + dz * c) / 0.823 }, key = `${act} ${b.pose}`
        for (let t = 0; t <= b.s; t += 0.04) { homePose({ pose: b.pose, t, s: b.s, hold: b.hold ?? null, seed: 0.3, r: 0.2, seat: 0, pt: -1, side: 0, places: null, way: null, says: false, hears: false, steer: 0, tense: 0, end: 0, ended: 0, hand } as PoseIn, P); far[key] = Math.max(far[key] ?? 0, armsOff(P, -1), armsOff(P, 1)) }
        if (hand.y > 0.75 && (b.pose === 'pull' || b.pose === 'fetch')) { homePose({ pose: b.pose, t: b.doesAt ?? 0, s: b.s, hold: b.hold ?? null, seed: 0.3, r: 0.2, seat: 0, pt: -1, side: 0, places: null, way: null, says: false, hears: false, steer: 0, tense: 0, end: 0, ended: 0, hand } as PoseIn, P); hops[key] = P.a.up * 1.07 }
      }
    })
    then('手離肩膀都不到兩條手臂長，身體跟著過去', () => { for (const [k, d] of Object.entries(far)) expect(d, k).toBeLessThan(0.57) })
    and('頭頂上的燈繩、架上的泡麵，是踮起腳拿到的', () => { expect(Object.keys(hops).length).toBeGreaterThanOrEqual(3); for (const [k, up] of Object.entries(hops)) { expect(up, k).toBeGreaterThan(0.03); expect(up, k).toBeLessThan(0.08) } })
  })

  scenario('下雨開著窗會潑進來，有人來關、來擦', ({ given, when, then, and }) => {
    const w = lived(at(13))
    given('白天玩家把紙門和窗都拉開', () => { press(w.t, 'window', w.a); press(w.t, 'window', w.a); expect(w.t.window).toBe(2) })
    when('下起大雨', () => { w.a.rain = 0.6 })
    then('有人來把窗關上', () => { expect(w.till(() => w.t.window === 0, 60)).toBe(true); expect(w.did).toContain('shut') })
    and('榻榻米淋濕了一塊，也有人擦乾', () => { expect(w.t.wet).toBeGreaterThan(0.05); expect(w.till(() => w.t.wet === 0, 90)).toBe(true) })
  })

  scenario('按下熱水壺，燒開後有人倒茶，坐著的人有茶喝、恢復得快一點', ({ given, when, then, and }) => {
    const w = lived(at(12, 30))
    let rang: string[] = []
    given('水壺是冷的，玩家點一下', () => { w.t.heat = 0; expect(press(w.t, 'kettle', w.a).did).toBe('lit'); expect(w.t.ring).toBe(true) })
    when('過十分鐘', () => { rang = go({ ...w.t }, { ...w.a }, 11) })
    then('水開了，會叫', () => { expect(rang).toContain('boils') })
    and('有人把火關掉、把茶倒給桌邊的人', () => { expect(w.till(() => w.did.includes('poured'), 90)).toBe(true); expect(w.t.ring).toBe(false) })
    and('喝到茶的人一小時內恢復得比較快', () => { expect(restGain({ tea: w.a.now + 60 }, w.a.now)).toBeGreaterThan(1.2); expect(restGain({ tea: w.a.now - 1 }, w.a.now)).toBe(1); expect(restGain(undefined, w.a.now)).toBe(1) })
  })

  scenario('冰箱裡寫了名字的布丁被別人吃掉，主人會發現', ({ given, when, then, and }) => {
    const { t, a } = room(at(23))
    given('每個人都有一個自己的布丁', () => { expect(t.puddings).toEqual(WHO) })
    when('甲吃掉自己的，又吃了一個', () => { deed(t, 'pudding', 'a', a); deed(t, 'pudding', 'a', a) })
    then('少的是別人的，而且沒人說', () => { expect(t.puddings.length).toBe(1); expect(t.gone?.who).toBe('a'); expect(t.gone?.whose).not.toBe('a') })
    and('過一會兒，主人去開冰箱找', () => { Object.assign(t, { bin: 0, teas: 2 }); expect(roomDue(t, a)?.act).not.toBe('missed'); go(t, a, 12); expect(roomDue(t, a)).toMatchObject({ act: 'missed', who: t.gone!.whose }) })
    and('發現以後就念一句，不再找', () => { expect(deed(t, 'missed', t.gone!.whose, a)).toBe('pudding'); expect(t.gone).toBeNull() })
  })

  scenario('值日表點一下換人，那個人真的去打掃', ({ given, when, then, and }) => {
    const w = lived(at(14))
    let who = ''
    given('今天還沒打掃', () => { w.t.cleaned = false; w.h.done = {} })
    when('點一下值日表', () => { const was = w.t.duty, p = press(w.t, 'duty', w.a); who = p.who!; expect(who).not.toBe(was); askFor(w.h, p.act!, w.ctx, who) })
    then('換到的那個人去吸地板', () => { expect(w.till(() => w.h.who.get(who)!.act === 'vacuum', 90)).toBe(true) })
    and('做完就算今天的值日', () => { expect(w.till(() => w.t.cleaned, 160)).toBe(true) })
    and('晚上太吵，改成擦桌子', () => { const n = room(at(23)); expect(press(n.t, 'duty', n.a).act).toBe('wipe') })
  })

  scenario('洗衣機洗好才拿去曬，衣服一件都不會多、不會少', ({ given, when, then, and }) => {
    const w = lived(at(10, 5)), all = () => { const x = w.h.wash; return x.clothes + x.towels + x.piled + x.hung + x.drum + w.h.line.out }
    given('早上十點，衣服都在洗衣機裡', () => { expect(w.h.wash.drum).toBe(WASH_ALL); expect(all()).toBe(WASH_ALL) })
    when('玩家點一下，它馬上開始洗', () => { expect(press(w.t, 'washer', { ...w.a, drum: true }).did).toBe('start'); expect(w.t.spin).toBeGreaterThan(0) })
    then('洗好會響', () => { expect(go({ ...w.t }, { ...w.a, drum: true }, SPIN + 1)).toContain('washed') })
    and('下雨天沒得曬，有人把衣服拿到籃子裡', () => { w.t.spin = SPIN; expect(w.till(() => w.h.wash.drum === 0 && w.h.wash.clothes > 0, 90)).toBe(true); expect(w.did).toContain('unload') })
    and('後來摺好、晾好，一直都是九件', () => { for (let k = 0; k < 120; k++) { w.step(1); expect(all()).toBeLessThanOrEqual(WASH_ALL) } })
  })

  scenario('垃圾桶滿了，有人綁起來拿下樓，再空手回來', ({ given, when, then, and }) => {
    const w = lived(at(15))
    given('垃圾滿了', () => { w.t.bin = 0.95 })
    when('點一下垃圾桶', () => { const p = press(w.t, 'bin', w.a); expect(p.act).toBe('rubbish'); askFor(w.h, p.act!, w.ctx) })
    then('有人提著垃圾袋走', () => { expect(w.till(() => [...w.h.who.values()].some((p) => p.hold === 'bag'), 90)).toBe(true); expect(w.t.bin).toBeLessThan(0.01) })
    and('拿下樓以後，空手回到房間', () => { expect(w.till(() => ![...w.h.who.values()].some((p) => p.hold === 'bag' || p.act === 'rubbish'), 60)).toBe(true); expect(w.h.who.size).toBe(3) })
  })

  scenario('大家都在忙的時候點，說了「等一下就去」，就真的會去', ({ given, when, then }) => {
    const tries = [4, 9, 11, 14, 25, 26].map((seed) => ({ seed, w: lived(at(seed % 2 ? 15 : 11, 30), {}, seed), who: 'a' as string | null }))
    given('三個人各做各的', () => { for (const { w, seed } of tries) w.step(30 + seed * 3) })
    when('請 c 來看看他的架子', () => { for (const x of tries) x.who = askFor(x.w.h, 'own', x.w.ctx, 'c'); expect(tries.some((x) => x.who === '')).toBe(true) })
    then('有空的馬上來，正在忙的兩分鐘內也來了', () => { for (const { w, seed } of tries) expect([seed, w.till(() => w.h.who.get('c')?.act === 'own', 130)]).toEqual([seed, true]) })
  })

  scenario('燈的拉繩三段：亮、小夜燈、關；暗的時候沒人看書', ({ given, when, then, and }) => {
    const { t, a } = room(at(3), { dark: true })
    given('晚上有人在，燈是亮的', () => { expect(t.lamp).toBe(2) })
    when('拉一下', () => { expect(press(t, 'lamp', a).did).toBe('small'); expect(lampK(t)).toBeGreaterThan(0.1); expect(lampK(t)).toBeLessThan(0.5) })
    then('小夜燈的時候不看書、不寫日記，還是會聊天', () => { expect(lean(t, 'book', 'a', a)).toBe(0); expect(lean(t, 'diary', 'a', a)).toBe(0); expect(lean(t, 'chat', 'a', a)).toBeGreaterThan(0) })
    and('全關時有人會去開小夜燈', () => { const p = press(t, 'lamp', a); expect(p.did).toBe('out'); expect(p.act).toBe('lampLow'); expect(lampK(t)).toBe(0) })
    and('玩家拉過的燈，當晚不會自己變回去', () => { deed(t, 'low', 'a', a); go(t, a, 30); expect(t.lamp).toBe(1) })
    and('隔天晚上又照平常的來', () => { passTime(t, { ...a, now: at(3) + 1440 }); expect(t.lamp).toBe(2) })
    and('晚上大家都在樓下上班，樓上留著小夜燈', () => { const n = room(at(20), { dark: true, up: 0, here: [], abed: 0 }); expect(n.t.lamp).toBe(1); go(n.t, n.a, 60); expect(n.t.lamp).toBe(1) })
    and('大家都睡了，剩小夜燈', () => { const n = room(at(3), { dark: true }); go(n.t, Object.assign(n.a, { up: 0, abed: 3 }), 2); expect(n.t.lamp).toBe(1) })
  })

  scenario('隔簾：平常收在兩邊，看得到睡著的人；玩家拉上，裡面的人睡得沉', ({ given, when, then, and }) => {
    const { t, a } = room(at(3), { dark: true })
    given('大家都睡了，簾子還收在兩邊', () => { go(t, Object.assign(a, { up: 0, abed: 3 }), 30); expect(t.curtain).toBe(false) })
    when('玩家拉上', () => { expect(press(t, 'curtain', a).did).toBe('drawn') })
    then('整晚都是拉上的，早上還有人在睡也一樣', () => { go(t, a, 60); passTime(t, { ...a, now: at(3) + 421, abed: 1, up: 2 }); expect(t.curtain).toBe(true) })
    and('都起來了才收回去', () => { passTime(t, { ...a, now: at(3) + 424, abed: 0, up: 3 }); expect(t.curtain).toBe(false) })
    and('在簾子後面睡過的人，恢復得快的時間加倍', () => { expect(rested(undefined, 'nap', 100, BEHIND_CURTAIN).nap! - 100).toBe(2 * (rested(undefined, 'nap', 100).nap! - 100)) })
  })

  scenario('洗澡水：按下去放水，滿了會唱歌，放入浴劑的那晚睡得更好', ({ given, when, then, and }) => {
    const { t, a } = room(at(14))
    given('浴缸是空的', () => { expect(t.tub).toBe(0) })
    when('按下面板', () => { expect(press(t, 'tub', a).did).toBe('run') })
    then('水慢慢漲，十幾分鐘後滿了', () => { go(t, a, 5); expect(t.tub).toBeGreaterThan(0.2); expect(t.tub).toBeLessThan(0.8); expect(go(t, a, 14)).toContain('filled'); expect(t.tub).toBe(1) })
    and('滿了再點是加入浴劑，換著味道', () => { const s = Array.from({ length: SALTS }, () => { press(t, 'tub', a); return t.salts }); expect(new Set(s).size).toBe(SALTS); expect(restGain({ bath: a.now + 300 }, a.now)).toBeGreaterThan(1.1) })
    and('輪到第一個人洗之前，沒人放就自己放', () => { const n = room(at(2, 30), { bathIn: 200 }); n.t.tub = 0; n.t.pour = false; n.a.bathIn = 10; go(n.t, n.a, 1); expect(n.t.pour).toBe(true) })
  })

  scenario('零食和泡麵會變少，吃完了有人補，隔天早上又是滿的', ({ given, when, then, and }) => {
    const { t, a } = room(at(23))
    given('籃子是滿的', () => { expect(t.snacks).toBe(SNACKS) })
    when('大家一口一口吃完', () => { for (let k = 0; k < SNACKS + 2; k++) deed(t, 'snack', 'a', a); deed(t, 'cup', 'b', a) })
    then('籃子空了，泡麵少一碗', () => { expect(t.snacks).toBe(0); expect(t.noodles).toBe(NOODLES - 1) })
    and('再點籃子，有人去拿新的來', () => { expect(press(t, 'snacks', a).act).toBe('refill'); deed(t, 'refill', 'b', a); expect(t.snacks).toBe(SNACKS) })
    and('隔天早上十點，泡麵也補回來', () => { passTime(t, { ...a, now: a.now + 720 }); expect(t.noodles).toBe(NOODLES) })
  })

  scenario('盆栽久了沒水會垂下來，有人澆；一直有人照顧會開花', ({ given, when, then, and }) => {
    const { t, a } = room(at(12))
    given('兩天沒澆水', () => { t.dry = 0.75 })
    when('有人在樓上', () => { Object.assign(t, { bin: 0, cups: 0, cleaned: true, seen: true, aired: true, teas: 1, next: 0 }); expect(roomDue(t, a)?.act).toBe('water') })
    then('澆完就站起來', () => { deed(t, 'watered', 'a', a); expect(t.dry).toBe(0) })
    and('連續照顧幾天就開花', () => { for (let d = 1; d < 5; d++) { t.dry = 0; passTime(t, { ...a, now: a.now + d * 1440 }) } expect(t.bloom).toBeGreaterThanOrEqual(3) })
  })

  scenario('樓上沒有人的時候，老闆自己動手也做得到', ({ given, when, then, and }) => {
    const alone = () => room(at(20), { up: 0, here: [] }), name = (x: string) => x
    const { t, a } = alone()
    given('大家都在樓下上班，盆栽乾了、垃圾半滿、杯子沒洗、零食吃完', () => { Object.assign(t, { dry: 0.8, bin: 0.6, cups: 2, snacks: 0 }) })
    when('每一樣各點一下', () => { for (const id of ['plant', 'bin', 'sink', 'snacks'] as const) { const p = press(t, id, a); expect([id, !!p.hand]).toEqual([id, true]); for (const l of LANGS) expect(pressTip(id, p, t, a, null, l, name).hint).toMatch(/\S/) } })
    then('當場就做好了', () => { expect([t.dry, t.bin, t.cups, t.snacks]).toEqual([0, 0, 0, SNACKS]) })
    and('要有人在才做得到的（吃布丁、看書），就說現在樓上沒有人，布丁不會少', () => {
      const n = t.puddings.length
      for (const id of ['pudding', 'books'] as const) { const p = press(t, id, a); expect(p.hand).toBeUndefined(); expect(pressTip(id, p, t, a, null, 'zh', name).hint).toContain('沒有人') }
      expect(t.puddings).toHaveLength(n)
    })
  })

  scenario('點床位：請他去躺一下，再點一下就起來；睡著的人不吵', ({ given, when, then, and }) => {
    const { t, a } = room(at(14), { here: ['a', 'b'] }), name = (x: string) => x
    given('下午兩個人在樓上', () => { expect(thingTip('bed0', t, a, 0, 'zh', name).title).toBe('a的床位') })
    when('點 a 的床位', () => { expect(press(t, 'bed0', a)).toMatchObject({ did: 'nap', nap: 'a' }) })
    then('躺著的時候再點，是叫起床', () => { expect(press(t, 'bed0', { ...a, naps: ['a'] })).toMatchObject({ did: 'wake', nap: 'a' }) })
    and('躺過以後恢復得快一點', () => { expect(restGain({ nap: a.now + 30 }, a.now)).toBeGreaterThan(1) })
    and('不在樓上的人叫不到，晚上睡著的人不吵', () => { expect(press(t, 'bed2', a).did).toBe('away'); expect(thingTip('bed1', t, a, 0, 'zh', name, ['b']).hint).not.toContain('點') })
  })

  scenario('空床位：樓上只住一個人時是老闆的床；別的時候說清楚老闆睡樓下', ({ given, then, and }) => {
    const name = (x: string) => x
    given('一個人住樓上', () => {})
    then('空的那床叫老闆的床位，點了就去睡到隔天', () => { const { t, a } = room(at(3), { living: ['a'], up: 1 }); expect(thingTip('bed1', t, a, 0, 'zh', name).title).toBe('老闆的床位'); expect(thingTip('bed1', t, a, 0, 'zh', name).hint).toContain('隔天') })
    and('兩個人住樓上，空床位不說是老闆的', () => { const { t, a } = room(at(3), { living: ['a', 'b'], up: 2 }); const tip = thingTip('bed2', t, a, 0, 'zh', name); expect(tip.title).toBe('空床位'); expect(tip.hint).toContain('樓下') })
    and('還沒收店，說收店後才能睡', () => { const { t, a } = room(at(20), { living: ['a'], up: 1 }); expect(thingTip('bed1', t, a, 0, 'zh', name, [], false).hint).toContain('收店後') })
  })

  scenario('他們說的話跟剛做的事對得上，三種語言都有', ({ given, then, and }) => {
    const words = Object.keys(ROOM_WORDS) as (keyof typeof ROOM_WORDS)[]
    given('七種會說話的時候', () => { expect(words).toHaveLength(7) })
    then('每一種中、日、英句數一樣多，一句不超過一行', () => { for (const w of words) for (const l of LANGS) { expect(ROOM_WORDS[w][l]).toHaveLength(ROOM_WORDS[w].zh.length); for (const s of ROOM_WORDS[w][l]) expect(s.length, s).toBeLessThan(l === 'en' ? 40 : 20) } })
    and('一個人在樓上時不會對著空氣說「茶泡好了，來喝」', () => { const { t, a } = room(at(23), { up: 1 }); for (const d of ['poured', 'tied', 'run'] as const) expect(deed(t, d, 'a', a)).toBeNull() })
  })

  scenario('平常一個晚上，不用點也看得到好幾種', ({ given, when, then, and }) => {
    const nights = [7, 8, 9].map((seed) => ({ w: lived(at(2, 20), { dark: true, season: 'cold', bathIn: 42 }, seed), seen: new Set<string>() }))
    given('三個晚上，下班回到樓上：燈還沒開、垃圾快滿、杯子沒洗、盆栽乾了', () => { for (const { w } of nights) Object.assign(w.t, { lamp: 0, bin: 0.85, cups: 3, dry: 0.7, seen: true, tub: 0 }) })
    when('到大家去睡以前，九十五分鐘', () => { for (const { w, seen } of nights) for (let k = 0; k < 95 * 4; k++) { w.step(0.25); w.a.bathIn = 42 - k / 4; for (const p of w.h.who.values()) if (p.act && !p.way && (ROOM_ACTS as readonly string[]).includes(p.act)) seen.add(p.act) } })
    then('每個晚上都有六種以上新的東西有人用', () => { for (const { seen } of nights) expect(seen.size, [...seen].join()).toBeGreaterThanOrEqual(6) })
    and('三個晚上加起來有九種以上', () => { expect(new Set(nights.flatMap((n) => [...n.seen])).size).toBeGreaterThanOrEqual(9) })
    and('燈開了、洗澡水放好了、垃圾倒了；三個晚上至少兩晚有人泡了茶', () => { for (const { w } of nights) expect([w.t.lamp, w.t.tub, w.t.bin < 0.4]).toEqual([2, 1, true]); expect(nights.filter(({ w }) => w.did.includes('poured')).length).toBeGreaterThanOrEqual(2) })
  })

  scenario('存檔讀回來一樣，壞掉的存檔不會壞掉房間', ({ given, when, then, and }) => {
    const { t, a } = room(at(23))
    let back = newThings()
    given('改過幾樣東西', () => { press(t, 'window', a); press(t, 'radio', a); t.puddings = ['b']; t.dry = 0.4 })
    when('存起來再讀回來', () => { back = readThings(thingsText(t)) })
    then('跟原本一樣', () => { expect(back).toEqual(t) })
    and('讀到亂寫的內容就當新的', () => { for (const bad of [null, '', 'x', '{"window":9,"heat":"hot","puddings":[1,{}],"dry":null,"gone":{"who":3}}', '[]']) { const n = readThings(bad); expect(n.window).toBe(0); expect(Number.isFinite(n.heat)).toBe(true); expect(n.puddings).toEqual([]); expect(n.gone).toBeNull() } })
  })

  scenario('新的活動不會擠掉原本的：每個時段都還是原本的事做得多', ({ given, then }) => {
    const now = (minute: number): HomeNow => ({ minute, watching: 0, chores: 0, tvOff: false, taken: new Set(), last: [], table: true, done: {}, asleep: false })
    given('早上、下午、深夜', () => { expect(Object.keys(SPOTS).length).toBeGreaterThan(20) })
    then('原本的活動合起來仍占多數', () => {
      for (const m of [12 * 60, 15 * 60, 60 * 3]) {
        const w = (l: readonly HomeAct[]) => l.reduce((s, x) => s + weightOf(x, { worn: false }, now(m)), 0), mine = SOLO_ACTS.filter((x) => (ROOM_ACTS as readonly string[]).includes(x)), old = SOLO_ACTS.filter((x) => !mine.includes(x))
        expect(w(old)).toBeGreaterThan(w(mine))
      }
    })
  })
})

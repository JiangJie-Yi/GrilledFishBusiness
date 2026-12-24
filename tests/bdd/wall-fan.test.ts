import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FAN_GUEST_OFF, FAN_GUEST_ON, FAN_OWNER_OFF, FAN_OWNER_ON, FAN_OWNER_SHUT, FAN_THANKS } from '@/data/fanLines'
import { tipIn } from '@/data/tipText'
import { drawOf, energyOver, LOADS, wasteNow, type Conditions } from '@/game/money/utilities'
import { dateAt } from '@/game/world/clock'
import { CLOSE_AT, OPEN_AT } from '@/game/world/hours'
import {
  FAN_SPIN, FOLK_MOST, HAND_REST, OWNER_AFTER, SHUT_AFTER, SHUT_LAST, SWING_TURN, TUG, blowAt, blurOf, fanByFolk, fanByHand, fanHolds, fanJob, guestWould, heatOut, newFanDuty, newTug, nextSpeed,
  ownersJob, pullsTo, readFan, speedFor, spinStep, stepWarm, swingStep, swingYaw, tugLen, tugLet, tugPose, warmTo, whyOn, writeFan, type FanDuty, type FanJob, type FanSpeed, type RoomNow,
} from '@/game/world/wallFan'

// (item 1884, the owner's, 2026-12-24: 「紅圈部份增加一台吊扇，可以切換與旋轉，它沒有鐵鏽，老闆或客人都會主動觸發。」)
/** how full the shop is through the night (of its stools), an ordinary one: the first round at seven to nine, a lull, the second about midnight, few after */
const CROWD: [number, number][] = [[16.5, 0], [17.5, 0.25], [19, 0.55], [21, 0.6], [22, 0.4], [23.5, 0.55], [24.5, 0.5], [25.5, 0.25], [27, 0.12], [28.5, 0]]
const crowdAt = (h: number, most = 1) => {
  const i = CROWD.findIndex(([x]) => x > h)
  if (i <= 0) return i < 0 ? 0 : CROWD[0][1]
  const [a, u] = CROWD[i - 1], [b, v] = CROWD[i]
  return most * (u + ((v - u) * (h - a)) / (b - a))
}
type Did = { job: FanJob; hour: number; to: FanSpeed }
/** a night at the shop, minute by minute: whoever's wanted sees to it two minutes on (a customer as it's wanted if any would, else the owner once it's his) */
function night(day: number, o: { guests?: boolean; most?: number; smoke?: number; hands?: (h: number, s: { speed: FanSpeed; d: FanDuty }) => void } = {}) {
  const d = newFanDuty(), s = { speed: 0 as FanSpeed, d }, did: Did[] = []
  let warm = 0.3, room: RoomNow = { fire: false, crowd: 0, heat: 0, smoke: 0 }, since = 0
  const step = (m: number, open: boolean, closing: boolean) => {
    const h = m / 60, abs = day * 1440 + m
    room = { fire: open, crowd: open ? crowdAt(h, o.most) : 0, heat: heatOut(day + Math.floor(m / 1440), m % 1440, 'clear', 0), smoke: open ? o.smoke ?? 0.08 : 0 }
    warm = stepWarm(warm, 1, warmTo(room))
    o.hands?.(h, s)
    const job = fanJob(d, { open, closing, speed: s.speed, warm, minute: abs })
    since = job ? since + 1 : 0
    if (job === 'late') { did.push({ job, hour: h, to: 0 }); s.speed = 0; fanByFolk(d); return }
    if (job && since >= 2 && (ownersJob(d) || (o.guests !== false && job !== 'shut'))) {
      const to = speedFor(job, warm)
      did.push({ job, hour: h, to })
      s.speed = to
      fanByFolk(d)
      since = 0
    }
  }
  for (let m = OPEN_AT - 60; m < OPEN_AT; m++) step(m, false, false)
  for (let m = OPEN_AT; m < CLOSE_AT + 1440; m++) step(m, true, m >= CLOSE_AT + 1440 - 20)
  for (let m = CLOSE_AT + 1440; m < CLOSE_AT + 1440 + 200; m++) step(m, false, false)
  return { did, speed: s.speed, d }
}
/** a day of the shop's in this month (its calendar begins in December) */
const dayIn = (month: number) => { for (let day = 1; day < 400; day++) { const t = dateAt({ day, minute: 720 }); if (t.getMonth() + 1 === month && t.getDate() === 15) return day } return 1 }

feature('牆上的風扇：老闆和客人自己會去開（第 1884 項）', () => {
  scenario('平常的一晚看得到一兩次，不會一直切', ({ given, when, then, and }) => {
    given('一月到十二月各一天，人潮跟平常一樣', (w) => { w.nights = Array.from({ length: 12 }, (_, i) => night(dayIn(i + 1))) })
    when('從開店過到收店', () => {})
    then('每一晚都有人開過風扇', (w) => { for (const n of w.nights) expect(n.did.some((x: Did) => x.job === 'on')).toBe(true) })
    and('營業中最多動三次，兩次之間至少隔一小時', (w) => {
      for (const n of w.nights) {
        const open = n.did.filter((x: Did) => x.job === 'on' || x.job === 'cold')
        expect(open.length).toBeLessThanOrEqual(FOLK_MOST)
        for (let i = 1; i < open.length; i++) expect(open[i].hour - open[i - 1].hour).toBeGreaterThanOrEqual(1)
      }
    })
    and('收店後都關掉了', (w) => { for (const n of w.nights) expect(n.speed).toBe(0) })
  })
  scenario('冬天：人多悶了才開，半夜人少、涼了就有人關', ({ given, then, and }) => {
    given('十二月平常的一晚（第一天就是十二月四日）', (w) => { w.n = night(1) })
    then('七點到十點之間有人開，開的是弱風或中風', (w) => {
      const on = w.n.did[0]
      expect(on.job).toBe('on'); expect(on.hour).toBeGreaterThan(18); expect(on.hour).toBeLessThan(22); expect(on.to).toBeLessThanOrEqual(2)
    })
    and('夜深人少，覺得冷的人把它關掉', (w) => { const off = w.n.did.find((x: Did) => x.job === 'cold'); expect(off).toBeTruthy(); expect(off.hour).toBeGreaterThan(22) })
  })
  scenario('夏天：開店不久就開，一路吹到打烊由老闆關', ({ given, then, and }) => {
    given('七月的一晚', (w) => { w.n = night(dayIn(7)) })
    then('開店一小時內就開了', (w) => { expect(w.n.did[0].job).toBe('on'); expect(w.n.did[0].hour).toBeLessThan(OPEN_AT / 60 + 1) })
    and('半夜沒有人嫌冷', (w) => expect(w.n.did.some((x: Did) => x.job === 'cold')).toBe(false))
    and('收店後老闆去關', (w) => expect(w.n.did.at(-1).job).toBe('shut'))
  })
  scenario('沒有客人去開，老闆等一下就自己去', ({ given, then }) => {
    given('一晚都沒有人想起身', (w) => { w.a = night(1); w.b = night(1, { guests: false }) })
    then('還是有人開，比客人自己去晚一點', (w) => {
      expect(w.b.did[0].job).toBe('on')
      const late = (w.b.did[0].hour - w.a.did[0].hour) * 60
      expect(late).toBeGreaterThanOrEqual(OWNER_AFTER - 3); expect(late).toBeLessThan(OWNER_AFTER + 5)
    })
  })
  scenario('店裡煙大、客滿、天氣熱：說的理由不一樣，開的風速也不一樣', ({ then, and }) => {
    then('煙大就說煙，熱天就說熱，其餘說人多', () => {
      expect(whyOn({ fire: true, crowd: 0.9, heat: 1, smoke: 0.5 })).toBe('smoke')
      expect(whyOn({ fire: true, crowd: 0.9, heat: 0.9, smoke: 0.1 })).toBe('hot')
      expect(whyOn({ fire: true, crowd: 0.9, heat: 0.1, smoke: 0.1 })).toBe('crowd')
    })
    and('越熱開越強；冷了、打烊了就是關', () => {
      expect([0.58, 0.7, 0.9].map((t) => speedFor('on', t))).toEqual([1, 2, 3])
      expect(speedFor('cold', 0.3)).toBe(0); expect(speedFor('shut', 0.9)).toBe(0)
    })
    and('每樣理由三種語言都有話說', () => {
      const all = [...Object.values(FAN_GUEST_ON), ...Object.values(FAN_OWNER_ON), FAN_GUEST_OFF, FAN_OWNER_OFF, FAN_OWNER_SHUT, FAN_THANKS]
      for (const l of all) for (const k of ['zh', 'ja', 'en'] as const) { expect(l[k].length).toBeGreaterThanOrEqual(2); for (const t of l[k]) expect(t.trim().length).toBeGreaterThan(3) }
    })
  })
  scenario('玩家的手優先：他關掉的，沒有人馬上又去開', ({ given, then, and }) => {
    given('七月的一晚，玩家七點把風扇關掉', (w) => { w.n = night(dayIn(7), { hands: (h, s) => { if (Math.abs(h - 19) < 1e-6) { s.speed = 0; fanByHand(s.d) } } }) })
    then('兩小時內沒有人去動它', (w) => { for (const x of w.n.did as Did[]) expect(x.hour > 19 && x.hour < 19 + HAND_REST / 60).toBe(false) })
    and('收店後玩家自己打開的，也留著給他關', (w) => {
      const d = newFanDuty()
      fanJob(d, { open: false, closing: false, speed: 0, warm: 0.3, minute: 0 }); fanByHand(d)
      w.jobs = Array.from({ length: SHUT_LAST + 30 }, (_, m) => fanJob(d, { open: false, closing: false, speed: 2, warm: 0.3, minute: m + 1 }))
      expect(w.jobs.every((j: FanJob | null) => j === null)).toBe(true)
    })
  })
  scenario('打烊時還開著：老闆去關掉才上樓；真的去不了，它自己停', ({ given, when, then, and }) => {
    given('收店時風扇還在轉', (w) => { w.d = newFanDuty(); fanJob(w.d, { open: true, closing: false, speed: 2, warm: 0.6, minute: 100 }) })
    when('店關了', (w) => { w.jobs = Array.from({ length: SHUT_LAST + 5 }, (_, m) => { const j = fanJob(w.d, { open: false, closing: false, speed: 2, warm: 0.4, minute: 101 + m }); return { j, holds: fanHolds(w.d, 2) } }) })
    then('幾分鐘後就該他去，在那之前他不上樓', (w) => { expect(w.jobs[SHUT_AFTER + 1].j).toBe('shut'); expect(w.jobs[SHUT_AFTER + 1].holds).toBe(true) })
    and('一直沒去，到最後自己停，不再攔著他', (w) => { expect(w.jobs.at(-1)).toEqual({ j: 'late', holds: false }) })
  })
  scenario('小朋友搆不到繩子', ({ then }) => {
    then('個子小的不會去，大人有的會、有的不會', () => { expect(guestWould(0, 0.75)).toBe(false); expect(guestWould(0.1, 1)).toBe(true); expect(guestWould(0.95, 1)).toBe(false) })
  })
})

feature('牆上的風扇：怎麼轉、怎麼拉（第 1884 項）', () => {
  scenario('拉一下換一段：弱、中、強、關', ({ then, and }) => {
    then('四下回到原處', () => { let s: FanSpeed = 0; const seen = []; for (let i = 0; i < 4; i++) { s = nextSpeed(s); seen.push(s) } expect(seen).toEqual([1, 2, 3, 0]) })
    and('從中風要關掉得再拉兩下', () => { expect(pullsTo(2, 0)).toBe(2); expect(pullsTo(0, 1)).toBe(1); expect(pullsTo(1, 1)).toBe(0) })
  })
  scenario('加速快、停下來慢，不會一下子停住', ({ given, then, and }) => {
    given('從停著開到強風，再關掉', (w) => {
      let s = 0; w.up = 0; while (s < 0.95 && w.up < 60) { s = spinStep(s, 3, 1 / 60); w.up += 1 / 60 }
      s = 1; w.down = 0; const near: number[] = []; while (s > 0 && w.down < 60) { const v = spinStep(s, 0, 1 / 60); near.push(s - v); s = v; w.down += 1 / 60 }
      w.drop = Math.max(...near)
    })
    then('幾秒內加上去，慢慢滑行才停', (w) => { expect(w.up).toBeGreaterThan(1.5); expect(w.up).toBeLessThan(5); expect(w.down).toBeGreaterThan(6); expect(w.down).toBeLessThan(14) })
    and('一格之內掉不到百分之一，最後真的停住', (w) => expect(w.drop).toBeLessThan(0.01))
    and('最慢的一段也已經轉成模糊的圓，停著時看得到四片葉', () => { expect(blurOf(FAN_SPIN[1])).toBe(1); expect(blurOf(0)).toBe(0) })
  })
  scenario('左右擺頭，不會撞牆，停住就停在那裡', ({ given, then, and }) => {
    given('擺頭一分鐘', (w) => { let p = 0; w.y = []; for (let i = 0; i < 3600; i++) { p = swingStep(p, 1, 1, 1 / 60); w.y.push(swingYaw(p)) } w.p = p })
    then('左右都擺到底，不超過', (w) => { expect(Math.max(...w.y)).toBeCloseTo(SWING_TURN, 2); expect(Math.min(...w.y)).toBeCloseTo(-SWING_TURN, 2) })
    and('不擺頭或沒在轉時，角度不變', (w) => { expect(swingStep(w.p, 1, 0, 1)).toBe(w.p); expect(swingStep(w.p, 0, 1, 1)).toBe(w.p) })
  })
  scenario('正對著才吹得到，越遠越弱', ({ then, and }) => {
    then('正前方最強，轉開就沒有', () => { expect(blowAt(1, 0, 1)).toBeGreaterThan(blowAt(1, 0, 4)); expect(blowAt(1, 1.1, 1)).toBe(0); expect(blowAt(0, 0, 1)).toBe(0); expect(blowAt(1, 0, 1)).toBeGreaterThan(blowAt(0.5, 0, 1)) })
    and('玄關的暖簾在側邊 75 度：轉到底才吹到一點，轉開就停', () => { const at = (75 * Math.PI) / 180; expect(blowAt(1, at - SWING_TURN, 2)).toBeGreaterThan(0.15); expect(blowAt(1, at, 2)).toBe(0); expect(blowAt(1, at + SWING_TURN, 2)).toBe(0) })
  })
  scenario('伸手拉繩：碰到才往下拉，拉到底才喀一聲，放開才收手', ({ given, then, and }) => {
    given('拉三下的動作', (w) => { w.p = Array.from({ length: Math.ceil(tugLen(3) * 100) + 2 }, (_, i) => ({ t: i / 100, ...tugPose(i / 100, 3, newTug()) })) })
    then('喀了三下，每一下都在繩子拉到底的時候', (w) => {
      let was = 0, n = 0
      for (const p of w.p) { if (p.clicks > was) { expect(p.drawn).toBeGreaterThan(0.9); expect(p.clicks).toBe(was + 1); was = p.clicks; n++ } }
      expect(n).toBe(3)
    })
    and('手沒碰到繩子前繩子不動，放開後手才收回來', (w) => { for (const p of w.p) { if (p.t < TUG.reach) expect(p.drawn).toBe(0); if (p.drawn > 0) expect(p.held).toBe(true); if (p.t > TUG.reach && p.t < tugLet(3)) expect(p.up).toBeCloseTo(1, 5) } expect(w.p.at(-1).done).toBe(true) })
  })
  scenario('開著算進電費，按風速算；舊存檔讀得進來', ({ then, and }) => {
    const c: Conditions = { open: true, lights: true, fire: true, music: false, freezerSet: -20, freezerOpen: false, fridgeOpen: false }, load = LOADS.find((l) => l.id === 'wallfan')!
    then('關著不耗電，越強越耗電，電錶清單多一項', () => {
      const w = ([0, 1, 2, 3] as const).map((fan) => drawOf(load, { ...c, fan }))
      expect(w[0]).toBe(0); expect(w[1]).toBeLessThan(w[2]); expect(w[2]).toBeLessThan(w[3]); expect(drawOf(load, c)).toBe(0)
      expect(energyOver(3600, { ...c, fan: 2 }).wallfan).toBeCloseTo(0.08, 5); expect('wallfan' in energyOver(3600, c)).toBe(false)
    })
    and('店關了還在轉，電錶面板會提醒', () => { const t = { sink: false, m: false, f: false }; expect(wasteNow({ ...c, open: false, fan: 1 }, t).some((x) => x.id === 'wallfan')).toBe(true); expect(wasteNow({ ...c, fan: 1 }, t).some((x) => x.id === 'wallfan')).toBe(false) })
    and('存檔讀回來一樣；沒存過、壞掉的當關著', () => {
      expect(readFan(writeFan({ speed: 2, swing: false }))).toEqual({ speed: 2, swing: false })
      for (const bad of [null, '', '{', 'null', '{"speed":9}', '{"speed":"3"}']) expect(readFan(bad)).toEqual({ speed: 0, swing: true })
    })
    and('指到時的名稱與提示三種語言都有', () => {
      for (const t of ['壁扇', '壁扇的擺頭', '停著｜點一下：弱風', '弱風｜點一下：中風', '中風｜點一下：強風', '強風｜點一下：關掉', '左右擺頭｜點一下：停住', '固定一個方向｜點一下：左右擺頭'])
        for (const l of ['ja', 'en'] as const) for (const part of tipIn(t, l).split('｜')) expect(t.split('｜')).not.toContain(part)
    })
  })
})

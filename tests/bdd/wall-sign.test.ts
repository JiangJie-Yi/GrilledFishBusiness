// (item 2034) How a piece for the wall by the way in is come by: written at the customer's own place and handed to the owner, hung by him once the shop's shut.
import { expect } from 'vitest'
import { CREW_THANKS, FAME_ASK, FAME_HUNG, FAME_THANKS, howOf, NOTE_SAYS, NOTE_THANKS, WALL_FAME, type FameHow } from '@/data/wallFame'
import { LINES, newBeat, newPen, penAt, pressAt, printed, signBeat, signGoesTo, signPlan, WAITS, WRITES } from '@/game/guests/signing'
import { HANG, hangBeat, hangOver, HOP_MOST, hopFor, hungAt, newHang, pinBeat, swayAt, SWAYS } from '@/game/play/wallHang'
import { gained, readWall, wallText } from '@/game/play/wallFame'
import { feature, scenario } from './bdd'

const HOWS = Object.keys(WRITES) as FameHow[], at = (how: FameHow, t: number) => signBeat(signPlan(how), t, newBeat())
const times = (end: number, step = 0.05) => Array.from({ length: Math.floor(end / step) + 1 }, (_, i) => i * step)

feature('簽名在座位上寫、打烊後老闆掛上（第 2034 項）', () => {
  scenario('名人的簽名：老闆拿出空白色紙，請對方簽', ({ given, then, and }) => {
    const p = signPlan('board')
    given('一位名人吃完擦了嘴', () => { expect(p.asked).toBe(true) })
    then('板子先從老闆那一側遞上來，再到客人面前，不是客人自己帶來的', () => {
      expect(at('board', 0.1).a).toBe('under')
      expect(at('board', p.down - 0.1)).toMatchObject({ b: 'rail', k: 1 })
      expect(at('board', p.from)).toMatchObject({ a: 'rail', b: 'desk', k: 1 })
    })
    and('遞上來的時候是空白的，寫的時候才一點一點出現字', () => {
      expect(at('board', p.from).write).toBe(0)
      const half = at('board', (p.from + p.to) / 2)
      expect(half.write).toBeCloseTo(0.5, 5)
      expect(half.pen).toBe(1)
      expect(at('board', p.to).write).toBe(1)
    })
    and('寫了好幾秒，不是一下子就有', () => { expect(p.to - p.from).toBeGreaterThanOrEqual(3) })
    and('寫完放下筆，兩手拿著遞回去，抬頭說一句再欠身', () => {
      const says = at('board', p.says + 0.1)
      expect(says).toMatchObject({ b: 'out', k: 1, left: 1, right: 1, pen: 0, held: true })
      expect(says.face).toBeGreaterThan(0.9)
      expect(Math.max(...times(p.over).map((t) => at('board', t).bow))).toBeGreaterThan(0.95)
    })
    and('說完了才放到台上，手收回來，老闆再拿走', () => {
      expect(p.lays).toBeGreaterThan(p.says + 1)
      expect(at('board', p.over)).toMatchObject({ b: 'rail', k: 1, held: false, left: 0, right: 0 })
      expect(at('board', p.gone)).toMatchObject({ b: 'under', k: 1, big: 0 })
    })
    and('不會久到佔著座位', () => { expect(p.over).toBeLessThan(13) })
  })

  scenario('一般客人的紙條是自己寫的，不用老闆開口', ({ given, then, and }) => {
    const p = signPlan('note')
    given('一位常客想留張紙條', () => { expect(p.asked).toBe(false) })
    then('紙是從自己身上拿出來的', () => { expect(at('note', 0).a).toBe('lap') })
    and('一樣在座位上寫完才遞出來', () => {
      expect(p.to - p.from).toBeGreaterThanOrEqual(3)
      expect(p.out).toBeGreaterThan(p.to)
    })
  })

  scenario('拍立得、木牌這類禮物拿出來就遞過去，不假裝在寫', ({ given, then }) => {
    given('一位客人帶了禮物來', () => { expect(WRITES.give).toBe(0) })
    then('從頭到尾沒有停在桌上寫字', () => { for (const t of times(signPlan('give').gone)) { const b = at('give', t); expect(b.pen).toBe(0); expect(b.write).toBe(1); expect([b.a, b.b]).not.toContain('desk') } })
  })

  scenario('力士是把手掌按在板子上', ({ given, when, then }) => {
    given('手掌還沒放下去，板子上沒有手印', () => { expect(pressAt(0)).toBe(0); expect(printed(0.3)).toBe(false) })
    when('手掌整個貼在板子上', () => { expect(pressAt(0.5)).toBe(1) })
    then('手抬起來才看得到手印', () => { expect(printed(0.6)).toBe(false); expect(printed(1)).toBe(true); expect(pressAt(1)).toBe(0) })
  })

  scenario('老闆不在火邊，紙不會自己動，也不由他開口', ({ given, when, then, and }) => {
    const p = signPlan('board'), dt = 1 / 60
    /** `away` from when to when he's off his fire: when it's held out, when it's down off the rail */
    const run = (away: (t: number) => boolean) => {
      let was = 0, waited = 0, out = -1, took = -1
      for (let t = 0; t < 200 && took < 0; t += dt) {
        const want = was + dt, to = signGoesTo(p, want, was, !away(t), waited), b = signBeat(p, to, newBeat())
        waited += want - to; was = to
        if (out < 0 && b.b === 'out' && b.k > 0) out = t
        if (b.a === 'rail' && b.b === 'under' && b.k > 0) took = t
      }
      return { out, took }
    }
    const here = run(() => false)
    given('老闆在火邊時，寫完就遞、放上台他就收走', () => { expect(here.out).toBeCloseTo(p.out, 1); expect(here.took).toBeCloseTo(p.gone - 0.55, 1) })
    when('他寫到一半老闆離開，幾秒後回來：等他回來才遞出去', () => { const r = run((t) => t > 4 && t < p.out + 6); expect(r.out).toBeCloseTo(p.out + 6, 1) })
    then('等太久就先放到台上，紙留在那裡，老闆回來才收', () => {
      const r = run((t) => t > 4 && t < 60)
      expect(r.out).toBeCloseTo(p.out + WAITS, 1); expect(r.took).toBeCloseTo(60, 1)
    })
    and('那時候由外場的人道謝，三種語言都有', () => { for (const l of ['zh', 'ja', 'en'] as const) expect(CREW_THANKS[l].length).toBeGreaterThan(1) })
  })

  scenario('筆尖一直在紙上，一行寫完才換下一行', ({ given, then, and }) => {
    const ways = HOWS.filter((h) => WRITES[h] > 0 && h !== 'press').map((h) => ({ h, at: Array.from({ length: 201 }, (_, i) => penAt(h, i / 200, newPen())) }))
    given('色紙、照片、紙條各寫一次', () => { expect(ways.length).toBe(3) })
    then('筆尖沒有寫到紙外面', () => { for (const w of ways) for (const q of w.at) { expect(q.u).toBeGreaterThanOrEqual(0); expect(q.u).toBeLessThanOrEqual(1); expect(q.v).toBeGreaterThanOrEqual(0); expect(q.v).toBeLessThanOrEqual(1) } })
    and('一行接一行，不會跳回前一行', () => { for (const w of ways) { for (let i = 1; i < w.at.length; i++) expect(w.at[i].line).toBeGreaterThanOrEqual(w.at[i - 1].line); expect(w.at[200].line).toBe(LINES[w.h].n - 1) } })
    and('寫的時候筆尖一點一點移動，換行的時候筆是抬起來的', () => {
      for (const w of ways) for (let i = 1; i < w.at.length; i++) {
        const a = w.at[i - 1], b = w.at[i], far = Math.hypot(b.u - a.u, b.v - a.v)
        if (far > 0.075) expect(Math.max(a.up, b.up), `${w.h} ${i}`).toBeGreaterThan(0.2)
      }
    })
  })

  scenario('說的話跟人、跟事情合得上，三種語言都有', ({ given, then, and }) => {
    const names = WALL_FAME.filter((f) => f.whose === 'famous' && f.who)
    given('會到店裡來的名人', () => { expect(names.length).toBeGreaterThanOrEqual(6) })
    then('每一位進門坐下，店員都有一句小聲說的話，說得出是誰', () => { for (const f of names) { expect(f.spot, f.id).toHaveLength(3); for (const s of f.spot!) expect(s.length, f.id).toBeGreaterThan(3) } })
    and('名人是老闆開口請的：色紙、手印、照片各有各的問法', () => { for (const f of names) { const how = howOf(f); expect(signPlan(how).asked, f.id).toBe(true); expect(FAME_ASK[how as keyof typeof FAME_ASK], f.id).toBeTruthy() } })
    and('一般客人的東西，老闆不會開口要', () => { for (const f of WALL_FAME.filter((x) => x.whose === 'guest')) expect(signPlan(howOf(f)).asked, f.id).toBe(false) })
    and('每一組話中文、日文、英文一樣多句', () => { for (const l of [NOTE_SAYS, NOTE_THANKS, FAME_THANKS, FAME_HUNG, ...Object.values(FAME_ASK)]) { expect(l.ja).toHaveLength(l.zh.length); expect(l.en).toHaveLength(l.zh.length) } })
  })

  scenario('打烊後老闆自己掛，搆不到的跳起來掛', ({ given, when, then, and, but }) => {
    const hop = hopFor(1.05, 0.63)
    given('上排的簽名比他舉起來的手還高', () => { expect(hop).toBeCloseTo(0.42, 5) })
    when('他先舉過頭、蹲一下再跳', () => {
      expect(hangBeat(HANG.raise, hop, newHang())).toMatchObject({ up: 1, on: 0, air: 0, hung: false })
      expect(hangBeat(HANG.raise + HANG.crouch / 2, hop, newHang()).down).toBeGreaterThan(0.6)
    })
    then('跳到最高的那一刻，東西正好在牆上', () => {
      const top = hangBeat(hungAt(hop), hop, newHang())
      expect(top.on).toBe(1); expect(top.air).toBeCloseTo(hop, 5); expect(top.hung).toBe(true)
    })
    and('落地後抬頭看一眼才走', () => {
      const looks = hangBeat(hangOver(hop) - HANG.look / 2, hop, newHang())
      expect(looks.air).toBe(0); expect(looks.look).toBe(1); expect(looks.over).toBe(false)
      expect(hangBeat(hangOver(hop), hop, newHang()).over).toBe(true)
    })
    but('搆得到的不跳，站著掛上去', () => {
      expect(hopFor(0.6, 0.63)).toBe(0)
      // (the top row: no higher than anybody jumps, the rest of the way it's tossed)
      expect(hopFor(1.5, 0.63)).toBe(HOP_MOST)
      for (const t of times(hangOver(0))) expect(hangBeat(t, 0, newHang()).air).toBe(0)
    })
  })

  scenario('員工自己寫的紙條，下班路上自己貼', ({ given, when, then, and }) => {
    const walk = 0.9, hop = 0.3, hang = newHang(), at = (t: number) => ({ ...pinBeat(t, walk, hop, { by: 0, back: false, over: false }, hang), ...hang }), end = 2 * walk + hangOver(hop) - 0.45
    given('留言板離他下班走的路有一小段', () => { expect(at(0)).toMatchObject({ by: 0, up: 0, hung: false, over: false }) })
    when('他先走到板子前，紙條才舉起來', () => {
      expect(at(walk)).toMatchObject({ by: 1, up: 0, air: 0 })
      expect(at(walk + HANG.raise).up).toBe(1)
    })
    then('手搆不到，跟老闆掛簽名一樣跳起來，最高的那一刻貼上', () => {
      const top = at(walk + hungAt(hop))
      expect(top.on).toBe(1); expect(top.hung).toBe(true); expect(top.air).toBeCloseTo(hop, 5)
    })
    and('貼好、落地以後才走回原本的路', () => {
      for (const t of times(end)) { const b = at(t); if (b.back) { expect(b.hung).toBe(true); expect(b.air).toBe(0) } else if (t > walk) expect(b.by).toBe(1) }
      expect(at(end)).toMatchObject({ by: 0, over: true })
    })
    and('不耽誤下班：五秒以內', () => { expect(end).toBeLessThan(5) })
  })

  scenario('掛上後輕輕晃兩下就停，最後是正的', ({ given, then, and }) => {
    const all = times(SWAYS + 0.5, 0.01).map(swayAt)
    given('剛掛上去', () => { expect(swayAt(0)).toBe(0) })
    then('來回兩次', () => { let n = 0; for (let i = 2; i < all.length; i++) if (all[i - 1] !== 0 && all[i] * all[i - 1] < 0) n++; expect(n).toBe(3) })
    and('晃得很小，不超過五度', () => { expect(Math.max(...all.map(Math.abs))).toBeLessThan((5 * Math.PI) / 180) })
    and('停下來時角度是零', () => { expect(swayAt(SWAYS)).toBe(0) })
  })

  scenario('還沒掛就關掉頁面，下次打開已經在牆上', ({ given, when, then }) => {
    let wall = gained({}, 'sign-card1', 12, 'uncle'), back: ReturnType<typeof readWall> = null
    given('收到一張簽名，還在老闆手上', () => { expect(wall['sign-card1']?.up).toBe(false) })
    when('這時存檔、關掉、再打開', () => { back = readWall(wallText(wall)); wall = back ?? {} })
    then('它掛在牆上，日子也對', () => { expect(wall['sign-card1']).toEqual({ day: 12, by: 'uncle', up: true }) })
  })
})

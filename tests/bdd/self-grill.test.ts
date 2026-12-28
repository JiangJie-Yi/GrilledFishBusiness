import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GRILL_AGAIN, GRILL_DAYS, GRILL_FROM, GRILL_LAST, GRILL_MOST, GRILL_SLIP, grillDue, grillFish, grillHad, grillOffAt, grillPlanAt,
  type GrillPlan } from '@/game/kitchen/selfGrill'
import { FULL_LAST } from '@/game/kitchen/hearthPrep'
import { shutAct, type ShutNow } from '@/game/staff/bossChores'
import { GRILL_LINES, grillLineText } from '@/data/bossLines'

const DAY = 1440
/** the game's minutes on day `d` at hh:mm */
const at = (d: number, hh: number, mm = 0) => d * DAY + hh * 60 + mm

feature('閉店時老闆偶爾自己烤一條魚試吃（第 1360 項）', () => {
  scenario('多數的日子中午會烤一條當午餐', ({ given, then, and }) => {
    let plan: GrillPlan
    given('一天開始時排好今天的計畫：會烤的那幾天', () => { plan = grillPlanAt(undefined, at(3, 10), 0.1, 0.5) })
    then('開始的時間在 10:30 到 11:00 之間，時間還沒到不烤', () => {
      expect(plan.next).toBeGreaterThanOrEqual(at(3, 0) + GRILL_FROM[0])
      expect(plan.next).toBeLessThanOrEqual(at(3, 0) + GRILL_FROM[1])
      expect(grillDue(plan, plan.next - 1)).toBe(false)
      expect(grillDue(plan, plan.next)).toBe(true)
    })
    and('過了最後開始的時間（12:00）就不烤了：烤一條連吃完約一小時，整理爐子的九步還做得完（第 2025 項）', () => {
      expect(GRILL_FROM[1]).toBeLessThanOrEqual(GRILL_LAST)
      expect(GRILL_LAST + 60).toBeLessThanOrEqual(FULL_LAST)
      expect(grillDue(plan, at(3, 0) + GRILL_LAST)).toBe(true)
      expect(grillDue(plan, at(3, 0) + GRILL_LAST + 1)).toBe(false)
      expect(grillDue(plan, at(3, 20))).toBe(false)
    })
    and('不烤的那幾天整個下午都不會烤', () => {
      const off = grillPlanAt(undefined, at(3, 10), GRILL_DAYS + 0.01, 0.5)
      for (let m = at(3, 12); m <= at(3, 16, 30); m += 5) expect(grillDue(off, m)).toBe(false)
    })
  })
  scenario('烤得好一天只烤一條；烤得普通或難吃，再烤一條，最多兩條', ({ given, when, then, and }) => {
    let plan: GrillPlan
    given('今天會烤，時間到了', () => { plan = grillPlanAt(undefined, at(5, 10), 0, 0) })
    when('第一條烤得好', () => { plan = grillHad(plan, plan.next, 'good') })
    then('今天就不再烤', () => {
      expect(grillDue(plan, plan.next)).toBe(false)
      expect(grillDue(plan, at(5, 15))).toBe(false)
    })
    and('第一條烤得普通：過一會兒再烤一條', () => {
      const p = grillHad(grillPlanAt(undefined, at(5, 10), 0, 0), at(5, 11, 30), 'meh')
      expect(grillDue(p, at(5, 11, 30) + GRILL_AGAIN - 1)).toBe(false)
      expect(grillDue(p, at(5, 11, 30) + GRILL_AGAIN)).toBe(true)
    })
    and('最早開始的那天，第一條烤一小時、烤壞了，還來得及再烤一條才去整理爐子（第 2025 項）', () => {
      const p = grillPlanAt(undefined, at(5, 10), 0, 0)
      expect(grillDue(grillHad(p, p.next + 60, 'bad'), p.next + 60 + GRILL_AGAIN)).toBe(true)
    })
    and('兩條都烤壞了也不會烤第三條', () => {
      let p = grillHad(grillPlanAt(undefined, at(5, 10), 0, 0), at(5, 12), 'bad')
      p = grillHad(p, p.next, 'bad')
      expect(p.had).toBe(GRILL_MOST)
      expect(grillDue(p, p.next)).toBe(false)
    })
  })
  scenario('過了收店的 02:30 是新的一天，重新排', ({ given, then }) => {
    let plan: GrillPlan
    given('昨天烤過了', () => { plan = grillHad(grillPlanAt(undefined, at(6, 10), 0, 0), at(6, 13), 'good') })
    then('今天又能烤，計畫是新的', () => {
      const next = grillPlanAt(plan, at(7, 5), 0, 0)
      expect(next.night).toBe(plan.night + 1)
      expect(next.had).toBe(0)
      expect(grillDue(next, next.next)).toBe(true)
      expect(grillPlanAt(next, at(7, 14), 0.9, 0.9)).toBe(next)
    })
  })
  scenario('烤哪條魚：庫存裡最多的那種魚；只有串燒、蔬菜就不烤', ({ then, and }) => {
    then('秋刀魚 6 條、鯖魚 3 條：拿秋刀魚', () => {
      expect(grillFish({ Saury: 6, Mackerel: 3, Yakitori: 20, Onion: 9 }, 0.5)).toBe('Saury')
    })
    and('一樣多時隨機挑一條，都拿得到', () => {
      const picked = new Set([0, 0.3, 0.6, 0.99].map((u) => grillFish({ Saury: 4, Mackerel: 4 }, u)))
      expect([...picked].sort()).toEqual(['Mackerel', 'Saury'])
    })
    and('沒有魚（只有雞肉串與洋蔥，或魚都用完了）就不烤', () => {
      expect(grillFish({ Yakitori: 20, Onion: 9 }, 0.5)).toBeNull()
      expect(grillFish({ Saury: 0, Mackerel: 0 }, 0.5)).toBeNull()
    })
    and('一尾一萬多的喜知次是要賣的：一樣多、或只剩牠，他都不拿來自己烤', () => {
      for (const u of [0, 0.5, 0.99]) expect(grillFish({ Saury: 1, Kinki: 1 }, u)).toBe('Saury')
      expect(grillFish({ Kinki: 2, Yakitori: 5 }, 0.5)).toBeNull()
    })
    and('掛出來賣的特殊魚不會被他拿去自己吃（第 2032 項）', () => {
      expect(grillFish({ Sakuradai: 5, Saury: 1 }, 0.5)).toBe('Saury')
      expect(grillFish({ Kue: 6 }, 0.5)).toBeNull()
    })
  })
  scenario('大多烤得剛好，偶爾講電話烤過頭', ({ then, and }) => {
    then('多數時候比剛熟多一點才取下（最好吃的地方）', () => {
      for (let u = GRILL_SLIP; u <= 1; u += 0.05) {
        expect(grillOffAt(u)).toBeGreaterThanOrEqual(1.15)
        expect(grillOffAt(u)).toBeLessThanOrEqual(1.3 + 1e-9)
      }
    })
    and('偶爾（約一成五）忘了，放到快焦才取下', () => {
      for (let u = 0; u < GRILL_SLIP; u += 0.02) {
        expect(grillOffAt(u)).toBeGreaterThanOrEqual(1.8)
        expect(grillOffAt(u)).toBeLessThanOrEqual(2.4)
      }
    })
  })
})

feature('老闆自己烤魚時，眼睛一直在火上（第 1360 項）', () => {
  scenario('魚在燒著的炭上：每一拍都是夾子或扇子，不翻帳本、不滑手機', ({ given, then, and }) => {
    let now: ShutNow
    given('閉店、店裡只有老闆、他自己的魚在火上', () => {
      now = { alone: true, closing: false, lit: true, onFire: 1, canWipe: true, dirty: true, round: 2, cooking: true }
    })
    then('夾子那一拍拿夾子，扇子那一拍搧火', () => {
      expect(shutAct('tongs', now)).toBe('tongs')
      expect(shutAct('fan', now)).toBe('fan')
    })
    and('原本是招手、站著、滑手機的那幾拍，也都顧著火', () => {
      for (const beat of ['wave', 'idle', 'phone'] as const) expect(shutAct(beat, now)).toBe('tongs')
    })
    and('魚還在砧板上（還沒上火）時照平常：翻帳本', () => {
      expect(shutAct('idle', { ...now, onFire: 0 })).toBe('book')
    })
  })
})

feature('老闆烤魚時說的話把魚名放進去（第 1360 項）', () => {
  scenario('開始、再一條、烤過頭、燒焦：三種語言都說得出完整的一句', ({ then, and }) => {
    const saury = { zh: '秋刀魚', ja: '秋刀魚', en: 'Saury' }
    then('開始烤的那句有魚名，沒有留下沒換掉的記號', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) for (const r of [0, 0.5, 0.99]) {
        const s = grillLineText('go', saury, r, lang)
        expect(s).toContain(lang === 'en' ? 'Saury' : '秋刀魚')
        expect(s).not.toContain('{f}')
      }
    })
    and('每一種都有話可說，每一句都不是空的', () => {
      for (const kind of Object.keys(GRILL_LINES) as (keyof typeof GRILL_LINES)[]) for (const lang of ['zh', 'ja', 'en'] as const) {
        expect(grillLineText(kind, saury, 0.3, lang).length).toBeGreaterThan(4)
        expect(grillLineText(kind, saury, 0.3, lang)).not.toContain('{f}')
      }
    })
  })
})

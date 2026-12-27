import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CREW_CHAT_MOMENT, CREW_PRAISED, CREW_THANKS, CREW_WELCOME } from '@/data/crewLines'
import { LINES } from '@/data/lines'
import {
  ASK_CARRIER, CARRIER_NO, CARRIER_YES, ITADAKI, KANPAI, OFF_BENCH, ON_BENCH, ORDER, PAIR_MORE, PAY_GO, PAY_THANKS, SEE_OFF, SEE_OFF_SHORT, SERVE, SIDE_BOTH, SIDE_DISH, SIDE_RICE, SIDE_SOUP, VERDICT,
  type Said, type SaidPool,
} from '@/data/talkLines'
import { fill, fits, FRESH_MIN, heard, pickSaid, talkDish, textOf, WET_AT } from '@/game/guests/talkPick'
import { pickPair } from '@/game/guests/pairTalk'

const NIGHT = { hour: 20 }
/** said `n` times in a row at a minute apart, each kept as said: how many different, the most any was said */
function night(pool: readonly Said[], n: number, c: Parameters<typeof pickSaid>[1] = NIGHT, seed = 1) {
  const recent = new Map<string, number>(), said: string[] = []
  let r = seed
  for (let m = 0; m < n; m++) {
    r = (r * 9301 + 49297) % 233280
    const t = pickSaid(pool, c, recent, 1000 + m, r / 233280)
    heard(recent, t, 1000 + m)
    said.push(t)
  }
  const count = new Map<string, number>()
  for (const t of said) count.set(t, (count.get(t) ?? 0) + 1)
  return { said, different: count.size, most: Math.max(...count.values()) }
}
const POOLS: [string, SaidPool][] = [['點菜', ORDER], ['排隊', ON_BENCH], ['等不到走了', OFF_BENCH], ['要結帳', PAY_GO], ['結帳道謝', PAY_THANKS], ['開動', ITADAKI],
  ['乾杯', KANPAI], ['有載具', CARRIER_YES], ['沒載具', CARRIER_NO], ['上菜', SERVE], ['端白飯', SIDE_RICE], ['端味噌湯', SIDE_SOUP], ['端飯和湯', SIDE_BOTH], ['端小菜', SIDE_DISH], ['問載具', ASK_CARRIER], ['送客', SEE_OFF], ['後面有人等的送客', SEE_OFF_SHORT],
  ...([1, 2, 3, 4, 5] as const).map((s): [string, SaidPool] => [`${s} 星評語`, VERDICT[s]])]

feature('對話更豐富：同一句不一直重說，也看當下的情況', () => {
  scenario('一句話說過以後，一段時間內不會再說', ({ given, when, then, and }) => {
    given('五星評語的句子', (w) => { w.pool = VERDICT[5].zh })
    when('一個晚上連續有 12 位客人說五星評語，每分鐘一位', (w) => { w.r = night(w.pool, 12) })
    then('合用的句子每一句都輪到過，同一句最多說兩次（以前兩句輪流，各說六次）', (w) => {
      const plain = (w.pool as Said[]).filter((s) => typeof s === 'string').length
      expect(w.r.different).toBe(plain)
      expect(w.r.most).toBeLessThanOrEqual(2)
      expect(new Set(w.r.said.slice(0, plain)).size).toBe(plain)
    })
    and(`${FRESH_MIN} 分鐘後才可能再說同一句`, (w) => {
      const recent = new Map([[textOf(w.pool[0]), 1000]])
      const plain = (w.pool as Said[]).filter((s) => typeof s === 'string')
      for (let i = 0; i < 40; i++) expect(pickSaid([plain[0], plain[1]], NIGHT, recent, 1000 + FRESH_MIN - 1, i / 40)).toBe(textOf(plain[1]))
    })
  })

  scenario('池子裡的句子都剛說過時，挑最久以前說的那一句，不會沒話說', ({ given, then }) => {
    given('兩句都剛說過', (w) => { w.recent = new Map([['甲', 100], ['乙', 110]]) })
    then('挑比較早說的「甲」', (w) => expect(pickSaid(['甲', '乙'], NIGHT, w.recent, 120, 0.9)).toBe('甲'))
  })

  scenario('下雨、深夜、忙的時候，說的話跟著換', ({ given, when, then, and }) => {
    given('送客的句子', (w) => { w.pool = SEE_OFF.zh })
    when('外面在下雨時送 20 位客人', (w) => { w.wet = night(w.pool, 20, { hour: 21, wet: true }) })
    then('會說到提醒下雨的話', (w) => expect(w.wet.said.some((t: string) => t.includes('雨'))).toBe(true))
    and('沒下雨時不會提到下雨', (w) => expect(night(w.pool, 40, { hour: 21 }).said.some((t: string) => t.includes('雨'))).toBe(false))
    and('半夜送客會提醒路上小心，傍晚不會', (w) => {
      expect(night(w.pool, 20, { hour: 2 }).said.some((t: string) => t.includes('晚了'))).toBe(true)
      expect(night(w.pool, 40, { hour: 18 }).said.some((t: string) => t.includes('晚了'))).toBe(false)
    })
  })

  scenario('評語看吃的是什麼：魚說魚皮，肉說肉汁', ({ then, and }) => {
    then('秋刀魚是魚，五花是肉，玉米是蔬菜', () => {
      expect(talkDish('Saury')).toBe('fish')
      expect(talkDish('PorkBelly')).toBe('meat')
      expect(talkDish('GrilledCorn')).toBe('veg')
    })
    and('吃肉的客人不會說到魚皮', () => {
      const said = night(VERDICT[4].zh, 30, { hour: 20, dish: 'meat' }).said
      expect(said.some((t) => t.includes('魚'))).toBe(false)
      expect(said.some((t) => t.includes('肉'))).toBe(true)
    })
  })

  scenario('端上桌時說的話對得上端來的是什麼', ({ then, and }) => {
    then('端肉、端蔬菜時不會說烤魚來了，端魚才說', () => {
      for (const dish of ['meat', 'veg', undefined]) expect(night(SERVE.zh, 60, { hour: 20, dish }).said.some((t) => t.includes('魚')), String(dish)).toBe(false)
      expect(night(SERVE.zh, 60, { hour: 20, dish: 'fish' }).said.some((t) => t.includes('烤魚來了'))).toBe(true)
    })
    and('爐灶、炸台與小菜各有自己的說法，每一句都叫得出菜名，不會說成味噌湯', () => {
      expect([talkDish('Tamagoyaki'), talkDish('EggDropSoup'), talkDish('Fries'), talkDish('Edamame'), talkDish('HandRoll')]).toEqual(['hot', 'hot', 'fried', 'cold', undefined])
      for (const lang of ['zh', 'ja', 'en'] as const) for (const s of SIDE_DISH[lang]) { expect(fill(textOf(s), { l: 'X' })).toContain('X'); expect(textOf(s)).not.toMatch(/味噌|miso/i) }
    })
    and('冷豆腐不會說小心燙，薯條會說趁熱', () => {
      expect(night(SIDE_DISH.zh, 40, { hour: 20, dish: 'cold' }).said.some((t) => t.includes('燙') || t.includes('炸'))).toBe(false)
      expect(night(SIDE_DISH.zh, 40, { hour: 20, dish: 'fried' }).said.some((t) => t.includes('剛炸好'))).toBe(true)
    })
  })

  scenario('條件：深夜是零點到五點，忙是工作量 0.55 以上', ({ then }) => {
    then('各條件照當下判斷', () => {
      expect(fits({ late: true }, { hour: 1 })).toBe(true)
      expect(fits({ late: true }, { hour: 23 })).toBe(false)
      expect(fits({ busy: true }, { hour: 20, busy: 0.6 })).toBe(true)
      expect(fits({ calm: true }, { hour: 20, busy: 0.6 })).toBe(false)
      expect(fits({ storm: true }, { hour: 20, wet: true })).toBe(false)
      expect(fits({ wet: true }, { hour: 20, storm: true })).toBe(true)
    })
  })

  // (item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」: one said it was pouring in a drizzle, and that it had stopped while it rained)
  scenario('說到雨的話跟雨量對得上：豪雨才說雨好大，雨小才說趁雨小，停了才說雨停了', ({ given, then, and }) => {
    const at = (rain: number, cleared = false) => ({ hour: 21, rain, wet: rain >= WET_AT, cleared })
    given('送客、要結帳、等不到位子的句子', (w) => { w.said = (c: ReturnType<typeof at>) => [SEE_OFF, PAY_GO, OFF_BENCH, ORDER, KANPAI].flatMap((p) => night(p.zh, 40, c).said).join('｜') })
    then('毛毛雨（10%）不會說雨很大、大雨', (w) => { for (const t of ['雨很大', '雨好大', '大雨', '雨停', '雨剛停']) expect(w.said(at(0.1))).not.toContain(t) })
    and('豪雨（90%）會說雨很大，不會說雨小', (w) => { expect(w.said(at(0.9))).toContain('雨很大'); expect(w.said(at(0.9))).not.toContain('雨小') })
    and('小雨（30%）會說趁雨小一點', (w) => expect(w.said(at(0.3))).toContain('趁雨小一點'))
    and('剛停的那一個鐘頭才會說雨停了；一直沒下雨就不提', (w) => { expect(w.said(at(0, true))).toContain('雨停了'); expect(w.said(at(0))).not.toContain('雨') })
  })

  scenario('兩人聊天也看情況：沒下雨不會聊傘，聊過的別桌一段時間內不會再聊', ({ given, then, and }) => {
    given('原本的加上新的兩人對話', (w) => { w.lines = [...LINES.zh.pairTalk, ...PAIR_MORE.zh] })
    then('沒下雨時挑不到說雨的那幾句', (w) => {
      const dry = (l: (typeof w.lines)[number]) => fits(l.when, { hour: 20 })
      for (let i = 0; i < 50; i++) {
        const k = pickPair(w.lines, false, false, -1, i / 50, dry)
        expect(w.lines[k].a.includes('雨')).toBe(false)
      }
    })
    and('剛被聊過的那句，別的一對不會馬上又聊', (w) => {
      const said = new Set([w.lines[0].a])
      for (let i = 0; i < 50; i++) expect(pickPair(w.lines, false, false, -1, i / 50, (l) => !said.has(l.a))).not.toBe(0)
    })
    and('有些是三句來回：先說的人最後再補一句', () => expect(PAIR_MORE.zh.filter((l) => l.c).length).toBeGreaterThanOrEqual(6))
  })

  scenario('每個場合都有足夠的句子，中日英一樣多', ({ then, and }) => {
    then('每個場合每種語言至少 6 句', () => {
      for (const [name, pool] of POOLS) for (const lang of ['zh', 'ja', 'en'] as const) expect(pool[lang].length, `${name} ${lang}`).toBeGreaterThanOrEqual(6)
    })
    and('中日英的句數、條件一一對應', () => {
      for (const [name, pool] of POOLS) {
        const shape = (l: readonly Said[]) => l.map((s) => JSON.stringify(typeof s === 'string' ? null : s.when))
        expect(shape(pool.ja), name).toEqual(shape(pool.zh))
        expect(shape(pool.en), name).toEqual(shape(pool.zh))
      }
      for (const p of [CREW_WELCOME, CREW_THANKS, CREW_PRAISED]) { expect(p.ja.length).toBe(p.zh.length); expect(p.en.length).toBe(p.zh.length) }
      expect(PAIR_MORE.ja.map((l) => [l.kind, l.eat, !!l.c, JSON.stringify(l.when)])).toEqual(PAIR_MORE.zh.map((l) => [l.kind, l.eat, !!l.c, JSON.stringify(l.when)]))
      expect(CREW_CHAT_MOMENT.en.map((l) => JSON.stringify(l.when))).toEqual(CREW_CHAT_MOMENT.zh.map((l) => JSON.stringify(l.when)))
    })
    and('同一個場合裡沒有重複的句子', () => {
      for (const [name, pool] of POOLS) for (const lang of ['zh', 'ja', 'en'] as const) {
        const t = pool[lang].map(textOf)
        expect(new Set(t).size, `${name} ${lang}`).toBe(t.length)
      }
    })
    and('點菜的句子都留了放菜名的位置', () => {
      for (const lang of ['zh', 'ja', 'en'] as const) for (const s of ORDER[lang]) expect(fill(textOf(s), { l: 'X' })).toContain('X')
    })
  })
})

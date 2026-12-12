import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { comesAt, CURFEW, KINDS, kindOf, pastHour, WITH_CHILD, type GuestKind } from '@/data/guests'
import { shoeOf } from '@/game/guests/shoes'
import { hasCarrier } from '@/game/money/invoice'

const at = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
/** the kinds as they were before the Taiwanese grandmother: her weight the old lady's, her place gone */
const BEFORE = KINDS.filter((k) => k.kind !== 'ama').map((k) => ({ ...k, weight: k.kind === 'grandma' ? k.weight + KINDS.find((x) => x.kind === 'ama')!.weight : k.weight }))
/** a number's kind by that list (data/guests' kindOf's own walk) */
function kindBefore(id: number): GuestKind {
  const total = BEFORE.reduce((n, k) => n + k.weight, 0)
  let h = Math.imul(id ^ (id >>> 16) ^ 0x2c1b3c6d, 0x45d9f3b)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  let n = ((h ^ (h >>> 16)) >>> 0) % total
  for (const k of BEFORE) {
    if (n < k.weight) return k.kind
    n -= k.weight
  }
  return BEFORE[0].kind
}
const IDS = Array.from({ length: 20000 }, (_, i) => i + 1)
const amas = IDS.filter((id) => kindOf(id).kind === 'ama')

feature('阿嬤：燙著阿嬤頭、穿花襯衫、提茄芷袋的客人（第 1567 項）', () => {
  scenario('加了阿嬤，其他客人的種類都沒變：熟客還是原本那個人', ({ then, and }) => {
    then('不是老奶奶也不是阿嬤的，每一位都跟以前一樣', () => {
      for (const id of IDS) { const k = kindOf(id).kind; if (k !== 'ama' && k !== 'grandma') expect(k).toBe(kindBefore(id)) }
    })
    and('阿嬤都是以前的老奶奶分出來的，兩位加起來跟以前一樣多', () => {
      for (const id of amas) expect(kindBefore(id)).toBe('grandma')
      const now = IDS.filter((id) => ['ama', 'grandma'].includes(kindOf(id).kind)).length
      expect(now).toBe(IDS.filter((id) => kindBefore(id) === 'grandma').length)
    })
    and('阿嬤跟老奶奶差不多一樣多', () => {
      const old = IDS.filter((id) => kindOf(id).kind === 'grandma').length
      expect(amas.length / old).toBeGreaterThan(0.8)
      expect(amas.length / old).toBeLessThan(1.25)
    })
  })

  scenario('阿嬤傍晚買完菜、晚餐時間來，九點半以後不進門', ({ then, and }) => {
    then('放學後與晚餐時間都有阿嬤進來', () => {
      for (const t of ['17:00', '19:30']) expect(amas.some((id) => comesAt(id, at(t)))).toBe(true)
    })
    and('九點半以後一位都不進來，一直到隔天下午', () => {
      expect(CURFEW.ama).toBe(at('21:30'))
      for (const t of ['21:30', '23:00', '02:00', '04:00']) expect(amas.some((id) => comesAt(id, at(t)))).toBe(false)
      expect(pastHour(amas[0], at('21:29'))).toBe(false)
      expect(pastHour(amas[0], at('21:31'))).toBe(true)
    })
  })

  scenario('阿嬤會帶孫子來、穿平底的拖鞋、發票多半印紙本', ({ then, and }) => {
    then('傍晚有時帶著孫子', () => { expect(WITH_CHILD.has('ama')).toBe(true) })
    and('鞋子是平底的那種', () => { for (const id of amas.slice(0, 20)) expect(shoeOf(id).kind).toBe('zori') })
    and('用手機載具的五個裡大約一個', () => {
      const n = amas.filter(hasCarrier).length / amas.length
      expect(n).toBeGreaterThan(0.12)
      expect(n).toBeLessThan(0.28)
    })
  })
})

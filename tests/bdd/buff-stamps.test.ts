import { stampLine, stampWords } from '@/ui/hud/crowdWords'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CROWD_BUFFS, MENU_FOR, STARS_FOR, crowdHas, crowdMask, type CrowdIn } from '@/game/guests/crowdCap'
import { EVERYDAY, EVERY_TIME, LUCK_LOOKS, NO_STAMPS, SPECIAL_MASK, buffStamps, luckLook, queueAt, type SpecialBuff, type Stamp, type StampBook } from '@/game/guests/buffStamps'

/** (item 1775) 一個平常的晚上：沒評價、沒達標、沒供酒、沒音樂、人手不齊、菜單少；晚上八點（尖峰）、沒下雨、平常日 */
const plain: CrowdIn = { stars: null, streak: 0, blessed: false, music: false, crewFull: false, menu: MENU_FOR - 1, minute: 20 * 60, rain: false, flow: 'steady' }
/** 照順序告訴它好幾次（每次：哪個營業日、店開著沒、店的樣子），收集每次出的卡 */
function tell(book: StampBook, ...steps: { day: number; open?: boolean; shop: CrowdIn }[]) {
  const out: Stamp[][] = []
  for (const s of steps) {
    const r = buffStamps(book, crowdMask(s.shop), s.day, s.open ?? true, s.shop.flow)
    book = r.book
    out.push(r.stamps)
  }
  return { book, out }
}

feature('增益卡：特殊增益生效時，像「大入」一樣蓋一張卡', () => {
  scenario('天天都有的尖峰時段、天氣好不算特殊增益，其他七種都算', ({ then }) => {
    then('特殊增益的位元：除了 peak、dry 以外的全部', () => {
      expect([...EVERYDAY].sort()).toEqual(['dry', 'peak'])
      const special = CROWD_BUFFS.filter((b, i) => (SPECIAL_MASK & (1 << i)) !== 0).map((b) => b.id)
      expect(special).toEqual(['stars', 'streak', 'blessed', 'music', 'crew', 'menu', 'busyDay'])
    })
  })

  scenario('開店那一刻已經有好幾個特殊增益：合成一張「開運」卡，不連蓋好幾張', ({ given, when, then, and }) => {
    given('四星以上的評價、昨天達標、人手齊全、菜單夠多，又在尖峰、沒下雨', (w) => {
      w.shop = { ...plain, stars: STARS_FOR + 0.3, streak: 2, crewFull: true, menu: MENU_FOR }
    })
    when('第 5 個營業日開店，第一次告訴它', (w) => { w.r = tell(NO_STAMPS, { day: 5, shop: w.shop }) })
    then('只出一張開運卡，列出四個特殊增益（照增益的順序），不含尖峰與天氣好', (w) => {
      expect(w.r.out[0]).toEqual([{ kind: 'luck', buffs: ['stars', 'streak', 'crew', 'menu'], look: 'tai' }])
    })
    and('同樣的樣子再告訴一次：不再出卡', (w) => {
      expect(tell(w.r.book, { day: 5, shop: w.shop }).out[0]).toEqual([])
    })
  })

  scenario('開店時只有一個特殊增益：蓋它自己的卡；一個都沒有：不出卡', ({ then, and }) => {
    then('只有人手齊全：出「人手齊全」那張', () => {
      expect(tell(NO_STAMPS, { day: 1, shop: { ...plain, crewFull: true } }).out[0]).toEqual([{ kind: 'buff', buff: 'crew', flow: 'steady' }])
    })
    and('只有尖峰時段與天氣好：什麼卡都不出', () => {
      const shop = { ...plain }
      expect(crowdHas(crowdMask(shop), 'peak') && crowdHas(crowdMask(shop), 'dry')).toBe(true)
      expect(tell(NO_STAMPS, { day: 1, shop }).out[0]).toEqual([])
    })
  })

  scenario('營業中供酒：每供一次、生效就蓋一張「加護」', ({ given, when, then, and }) => {
    given('開店時什麼特殊增益都沒有', (w) => { w.r = tell(NO_STAMPS, { day: 3, shop: plain }) })
    when('供酒（神明保佑生效），三分鐘後結束，再供一次', (w) => {
      w.r = tell(w.r.book, { day: 3, shop: { ...plain, blessed: true } }, { day: 3, shop: plain }, { day: 3, shop: { ...plain, blessed: true } })
    })
    then('第一次供酒出一張加護卡', (w) => { expect(w.r.out[0]).toEqual([{ kind: 'buff', buff: 'blessed', flow: 'steady' }]) })
    and('結束時不出卡', (w) => { expect(w.r.out[1]).toEqual([]) })
    and('再供一次又出一張（神明保佑每次都算）', (w) => {
      expect(EVERY_TIME).toContain('blessed')
      expect(w.r.out[2]).toEqual([{ kind: 'buff', buff: 'blessed', flow: 'steady' }])
    })
  })

  scenario('營業中打開音樂只出一次：關掉再開不再出，隔天營業再開才又出', ({ given, when, then, and }) => {
    given('開店時沒放音樂', (w) => { w.r = tell(NO_STAMPS, { day: 8, shop: plain }) })
    when('打開、關掉、再打開', (w) => {
      w.r = tell(w.r.book, { day: 8, shop: { ...plain, music: true } }, { day: 8, shop: plain }, { day: 8, shop: { ...plain, music: true } })
    })
    then('第一次打開出一張「店內音樂」', (w) => { expect(w.r.out[0]).toEqual([{ kind: 'buff', buff: 'music', flow: 'steady' }]) })
    and('關掉、再打開都不出', (w) => { expect(w.r.out[1]).toEqual([]); expect(w.r.out[2]).toEqual([]) })
    and('隔天開店時沒放，營業中打開：又出一張', (w) => {
      const next = tell(w.r.book, { day: 9, shop: plain }, { day: 9, shop: { ...plain, music: true } })
      expect(next.out).toEqual([[], [{ kind: 'buff', buff: 'music', flow: 'steady' }]])
    })
  })

  scenario('熱鬧日子的卡帶著當天是哪一種（祭典、觀光團、下班人潮）', ({ then }) => {
    then('祭典日開店、只有熱鬧日子：卡上記著 festival', () => {
      expect(tell(NO_STAMPS, { day: 2, shop: { ...plain, flow: 'festival' } }).out[0]).toEqual([{ kind: 'buff', buff: 'busyDay', flow: 'festival' }])
    })
  })

  scenario('店沒開（那個營業日還沒算開店）：不蓋卡，也不記下', ({ given, when, then }) => {
    given('上一天營業過、收了店', (w) => { w.r = tell(NO_STAMPS, { day: 4, shop: plain }) })
    when('收店時供了酒、開了音樂（店沒開）', (w) => { w.closed = tell(w.r.book, { day: 4, open: false, shop: { ...plain, blessed: true, music: true } }) })
    then('不出卡；隔天一開店，兩個一起算進開運卡', (w) => {
      expect(w.closed.out[0]).toEqual([])
      expect(w.closed.book).toBe(w.r.book)
      expect(tell(w.closed.book, { day: 5, shop: { ...plain, blessed: true, music: true } }).out[0]).toEqual([{ kind: 'luck', buffs: ['blessed', 'music'], look: 'tai' }])
    })
  })

  scenario('營業中兩個一起生效：各蓋一張（開運卡只在開店那一刻）', ({ given, when, then }) => {
    given('開店時什麼都沒有', (w) => { w.r = tell(NO_STAMPS, { day: 6, shop: plain }) })
    when('同一刻人手補齊、菜單也上滿', (w) => { w.r = tell(w.r.book, { day: 6, shop: { ...plain, crewFull: true, menu: MENU_FOR } }) })
    then('兩張，照增益的順序', (w) => {
      expect(w.r.out[0]).toEqual([{ kind: 'buff', buff: 'crew', flow: 'steady' }, { kind: 'buff', buff: 'menu', flow: 'steady' }])
    })
  })

  scenario('同一時間畫面上只一張卡：大入排在等著的增益卡前面，但不蓋掉正在顯示的那張', ({ given, then, and }) => {
    given('正在顯示一張加護卡，後面還等著音樂卡', (w) => {
      w.queue = [{ kind: 'buff', buff: 'blessed', flow: 'steady' }, { kind: 'buff', buff: 'music', flow: 'steady' }]
    })
    then('增益卡排到最後', (w) => { expect(queueAt(w.queue, { kind: 'buff', buff: 'crew', flow: 'steady' })).toBe(2) })
    and('大入插在正在顯示的那張後面、音樂卡前面', (w) => { expect(queueAt(w.queue, { kind: 'house' })).toBe(1) })
    and('已經有一張大入在等：新的大入排在它後面', (w) => {
      expect(queueAt([w.queue[0], { kind: 'house' }, w.queue[1]], { kind: 'house' })).toBe(2)
    })
    and('畫面上沒有卡：大入直接出', () => { expect(queueAt([], { kind: 'house' })).toBe(0) })
  })
  scenario('開運卡背後的圖照來由換（第 1875 項，店主：「開運可換樣式」）：同樣的增益一天換一種，同一天不變', ({ given, then, and, but }) => {
    given('每天開店都是達標、評價好、菜單豐富', (w) => { w.buffs = ['stars', 'streak', 'menu'] satisfies SpecialBuff[] })
    then('連續四天是四種：日出、鯛魚、達磨、富士，第五天回到第一種', (w) => {
      const five = [4, 5, 6, 7, 8].map((d) => luckLook(w.buffs, d))
      expect(five).toEqual([...LUCK_LOOKS, LUCK_LOOKS[0]])
    })
    and('同一天問幾次都一樣', (w) => { expect(luckLook(w.buffs, 6)).toBe(luckLook(w.buffs, 6)) })
    but('沒有達標、也不是熱鬧日子：不會出現達磨', () => {
      for (let d = 1; d <= 12; d++) expect(luckLook(['crew', 'menu'], d)).not.toBe('daruma')
    })
    and('任兩個特殊增益一起，隔天一定換一種', () => {
      const all = CROWD_BUFFS.map((b) => b.id).filter((id) => !EVERYDAY.includes(id)) as SpecialBuff[]
      for (const a of all) for (const b of all) if (a !== b) for (let d = 1; d < 9; d++) expect(luckLook([a, b], d)).not.toBe(luckLook([a, b], d + 1))
    })
  })
  scenario('供完御神酒是惠比壽的祝福（第 1812 項，店主：「太陽春了，可以多變一點」）：三種輪流出現，字、魚、說的話都不一樣', ({ given, then, and }) => {
    given('連續供了四次酒，每次出一張', (w) => { w.cards = [0, 1, 2, 3].map((nth) => ({ kind: 'buff', buff: 'blessed', flow: 'steady', nth })) })
    then('大漁、福来、繁盛輪流，第四次回到大漁', (w) => { expect(w.cards.map((c: any) => stampWords(c, 'zh').big)).toEqual(['大漁', '福来', '繁盛', '大漁']) })
    and('牌子腳下的小印都寫惠比壽的祝福，三種語言都有', (w) => {
      expect(new Set(w.cards.map((c: any) => stampWords(c, 'zh').small))).toEqual(new Set(['惠比壽的祝福']))
      expect(stampWords(w.cards[0], 'ja').small).toContain('恵比寿')
      expect(stampWords(w.cards[0], 'en').small).toContain('Ebisu')
    })
    and('老闆說的話每張不同，都提到惠比壽', (w) => {
      for (const lang of ['zh', 'ja', 'en'] as const) {
        const said = w.cards.slice(0, 3).map((c: any) => stampLine(c, lang))
        expect(new Set(said).size).toBe(3)
        for (const s of said) expect(s).toMatch(/惠比壽|恵比寿|Ebisu/)
      }
    })
  })
})

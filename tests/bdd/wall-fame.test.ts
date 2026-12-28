// (item 2034) The wall by the way in: a new shop has only its opening-day photo; the names, the customers' keepsakes and the notes come one at a time.
import { expect } from 'vitest'
import { kindOf, KINDS, type GuestKind } from '@/data/guests'
import { FAME_BY, FAME_THANKS, WALL_FAME, type FameId } from '@/data/wallFame'
import { TIP_TEXT, tipIn } from '@/data/tipText'
import { caughtUp, comesItself, gained, hung, inHand, isUp, leftBy, mayLeave, PACE, readWall, waited, wallText, type Night, type Wall } from '@/game/play/wallFame'
import { CORK_NOTES, WALL_PIECES } from '@/shops/grill/decor/wallPhotos'
import { feature, scenario } from './bdd'

const night = (day: number, stars: number | null = 4.5, quiet = false): Night => ({ day, stars, quiet })
/** a shop's evenings one after another: so many customers a night, each their own sort, seven in ten of them pleased; what came, day by day */
function evenings(days: number, stars = 4.4, seed = 1, without: readonly GuestKind[] = []) {
  let wall: Wall = {}, id = seed * 1000
  const came: { day: number; id: FameId; by?: GuestKind }[] = []
  const put = (day: number, x: FameId | null, by?: GuestKind) => { if (x) { wall = gained(wall, x, day, by); came.push({ day, id: x, by }) } }
  for (let day = 1; day <= days; day++) {
    const tonight = night(day, day < 3 ? null : stars, day % 6 === 0), crowd = Math.min(50, 14 + day * 2)
    put(day, comesItself('open', wall, tonight))
    for (let k = 0; k < crowd; k++) {
      id++
      const { kind } = kindOf(id)
      if (!without.includes(kind)) put(day, leftBy({ kind, stars: id % 10 < 7 ? 4.3 : 3 }, wall, tonight), kind)
    }
    put(day, comesItself('close', wall, tonight))
    wall = hung(wall)
  }
  return { wall, came }
}
const signs = (came: { id: FameId }[]) => came.filter((c) => FAME_BY[c.id].on === 'sign')

feature('門口的簽名牆一件一件來（第 2034 項）', () => {
  scenario('新店第一天牆上什麼簽名都沒有', ({ given, then, and }) => {
    let wall: Wall = {}
    given('剛開的店，第一天的晚上，客人都吃得很滿意', () => { ({ wall } = evenings(1)) })
    then('沒有簽名、沒有紙條', () => { expect(Object.keys(wall)).toEqual([]) })
    and('層架與軟木板還在：板子本身不用等人送', () => {
      expect(isUp(wall, 'sign-cork')).toBe(true)
      expect(isUp(wall, 'cork-title')).toBe(true)
      expect(isUp(wall, 'sign-card1')).toBe(false)
    })
  })

  scenario('一晚最多一件，前十天大約隔天一件簽名，之後兩三天一件', ({ given, then, and }) => {
    const runs = [1, 2, 3, 4, 5].map((s) => evenings(60, 4.5, s))
    given('五家評價 4.5 的店，各開六十天', () => { expect(runs.length).toBe(5) })
    then('沒有一晚來兩件', () => {
      for (const { came } of runs) expect(new Set(came.map((c) => c.day)).size).toBe(came.length)
    })
    and('第一件簽名不早於第三天，兩件簽名至少隔兩天', () => {
      for (const { came } of runs) {
        const d = signs(came).map((c) => c.day)
        expect(d[0]).toBeGreaterThanOrEqual(3)
        for (let i = 1; i < d.length; i++) expect(d[i] - d[i - 1]).toBeGreaterThanOrEqual(PACE.gap)
      }
    })
    and('前十天有兩到四件簽名、三到五張紙條，加起來至少六件，看得到牆一點一點滿起來', () => {
      for (const { came } of runs) {
        const ten = came.filter((c) => c.day <= 10), n = signs(ten).length
        expect(ten.length).toBeGreaterThanOrEqual(6); expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(4)
        expect(ten.length - n).toBeGreaterThanOrEqual(3); expect(ten.length - n).toBeLessThanOrEqual(5)
      }
    })
    and('六十天內，除了客滿、旅遊、開店百日，全都來齊', () => {
      for (const { wall } of runs) expect(WALL_FAME.filter((f) => !f.once && !(f.id in wall)).map((f) => f.id)).toEqual([])
    })
  })

  scenario('留下東西的客人，樣子要對得上', ({ then, and }) => {
    then('力士的手形一定是相撲力士留的，17 號一定是棒球選手，Marco 與 Tom 一定是外國客人，歌手合照一定是樂手', () => {
      for (const s of [1, 2, 3, 4, 5, 6]) {
        const { wall } = evenings(60, 4.5, s)
        expect(wall['sign-tegata']?.by).toBe('wrestler')
        expect(wall['sign-player']?.by).toBe('ballPlayer')
        expect(wall['sign-mat']?.by).toBe('foreignTourist')
        expect(wall['cork-english']?.by).toBe('foreignTourist')
        expect(wall['sign-photo0']?.by).toBe('bandman')
      }
    })
    and('沒來過力士，就沒有力士的手形，別的照樣來', () => {
      const { wall } = evenings(60, 4.5, 2, ['wrestler'])
      expect('sign-tegata' in wall).toBe(false)
      expect('sign-player' in wall && 'sign-card2' in wall && 'sign-photo0' in wall).toBe(true)
    })
    and('該來的那幾種客人好幾天沒出現，別種合適的客人也可以，不會卡住', () => {
      const w = gained({}, 'cork-fish', 2)
      expect(mayLeave('nurse', w, night(3))).toBe(null)
      expect(waited('sign', w, night(5))).toBe(PACE.late)
      expect(mayLeave('nurse', w, night(5))).toBe('sign-card4')
      const { wall } = evenings(60, 4.5, 3, ['officeLady', 'gyaru', 'florist'])
      expect(wall['sign-card4']).toBeTruthy()
    })
    and('短冊要下雨或安靜的晚上；一直等不到，就不挑晚上了', () => {
      const w = Object.fromEntries((['sign-card4', 'sign-card5', 'sign-mat', 'sign-cartoon', 'sign-card6'] as const).map((id, i) => [id, { day: 3 + i * 2, up: true }])) as Wall
      expect(mayLeave('monk', w, night(14, 4.5, false))).not.toBe('sign-card7')
      expect(mayLeave('monk', w, night(14, 4.5, true))).toBe('sign-card7')
      expect(mayLeave('monk', w, night(17, 4.5, false))).toBe('sign-card7')
    })
  })

  scenario('吃得不滿意不會簽，評價不到不會有雜誌和電視', ({ then, and }) => {
    then('三顆星的客人什麼都不留', () => { expect(leftBy({ kind: 'officeLady', stars: 3 }, {}, night(3))).toBe(null) })
    and('四顆星以上的才簽', () => { expect(leftBy({ kind: 'officeLady', stars: 4.2 }, {}, night(3))).toBe('sign-card4') })
    and('評價 3.8 的店開六十天，也沒有《巷食》、沒有黒川、沒有節目貼紙，其他的還是會來', () => {
      const { wall } = evenings(60, 3.8, 1)
      for (const id of ['sign-page', 'sign-card1', 'sign-sticker'] as const) expect(id in wall, id).toBe(false)
      expect('sign-tegata' in wall && 'sign-card2' in wall).toBe(true)
    })
  })

  scenario('開店百日那天，健與結衣的黑卡一定到', ({ then, and }) => {
    then('第九十九天還沒有，第一百天到，不管這幾天有沒有別的', () => {
      expect(comesItself('open', {}, night(99))).not.toBe('sign-card3')
      expect(comesItself('open', gained({}, 'cork-fish', 100), night(100))).toBe('sign-card3')
    })
    and('大入袋、旅行後的小張開幕照不會自己跑出來', () => {
      const { wall } = evenings(60)
      expect('sign-pouch' in wall || 'sign-photo1' in wall).toBe(false)
    })
  })

  scenario('收到的先收好，打烊後才掛上', ({ given, when, then }) => {
    let wall: Wall = {}
    given('今晚收到一張拍立得', () => { wall = gained({}, 'sign-card4', 3, 'officeLady') })
    then('還沒打烊，牆上看不到', () => { expect(isUp(wall, 'sign-card4')).toBe(false); expect(inHand(wall)).toEqual(['sign-card4']) })
    when('打烊後掛上', () => { wall = hung(wall, 'sign-card4') })
    then('看得到了，手上沒有剩的', () => { expect(isUp(wall, 'sign-card4')).toBe(true); expect(inHand(wall)).toEqual([]) })
  })

  scenario('以前就開著的店，早該有的直接補上', ({ then, and }) => {
    then('開到第 42 天、4.4 顆星：十七天前的都在，日期各不相同、都在開店之後', () => {
      const w = caughtUp({ day: 42, stars: 4.4, trip: false }), days = Object.values(w).map((p) => p!.day!)
      expect(Object.values(w).every((p) => p!.up)).toBe(true)
      expect(Math.max(...days)).toBeLessThanOrEqual(42)
      expect(new Set(days).size).toBe(days.length)
      for (const id of ['sign-tegata', 'sign-card1', 'sign-sticker', 'cork-wanted'] as const) expect(id in w, id).toBe(true)
    })
    and('黑卡要到第一百天；沒旅遊過，沒有小張開幕照；沒客滿過，沒有大入袋', () => {
      const w = caughtUp({ day: 42, stars: 4.4, trip: false })
      for (const id of ['sign-card3', 'sign-photo1', 'sign-pouch'] as const) expect(id in w, id).toBe(false)
    })
    and('旅遊過的，小張開幕照掛上來，寫的是第一天；大入袋寫的是第一次客滿那天', () => {
      const w = caughtUp({ day: 42, stars: 4.4, trip: true, house: 6 })
      expect(w['sign-photo1']?.day).toBe(1)
      expect(w['sign-pouch']?.day).toBe(6)
      expect(caughtUp({ day: 120, stars: null, trip: false })['sign-card3']?.day).toBe(100)
    })
    and('評價低的店，寄來的雜誌與電視貼紙先沒有；當面簽的都還在，不會因為評價低就被拿下來', () => {
      const w = caughtUp({ day: 42, stars: 2.1, trip: false }), gone = WALL_FAME.filter((f) => !f.once && f.from <= 42 && !(f.id in w)).map((f) => f.id)
      expect(gone).toEqual(['sign-page', 'sign-sticker'])
      expect(w['sign-card1']?.up).toBe(true)
    })
    and('剛開的店什麼都沒有', () => { expect(caughtUp({ day: 0, stars: null, trip: false })).toEqual({}) })
    and('補完接著開，還會慢慢來新的', () => {
      const w = caughtUp({ day: 20, stars: 4.4, trip: false })
      expect(waited('sign', w, night(21))).toBeLessThan(0)
      expect(waited('sign', w, night(23))).toBeGreaterThanOrEqual(0)
    })
  })

  scenario('存檔寫出去讀回來一樣，壞掉的就照天數重補', ({ then, and }) => {
    then('讀回來每一件的日子與客人都在；還沒掛的算掛好，不會不見', () => {
      const w = gained(caughtUp({ day: 9, stars: null, trip: false }), 'sign-card6', 12, 'yukataLady')
      expect(readWall(wallText(w))).toEqual(hung(w))
    })
    and('空的、亂碼、陣列都讀不出來', () => {
      for (const raw of [null, '', '{', '[]', '3']) expect(readWall(raw)).toBe(null)
      expect(readWall('{}')).toEqual({})
      expect(readWall('{"sign-card4":{"day":"x"},"nobody":{"day":3}}')).toEqual({ 'sign-card4': { day: null, up: true } })
    })
  })

  scenario('每一件都對得到牆上的東西，話都有三種語言', ({ then, and }) => {
    then('資料裡的每一件都在牆上，牆上的每一件都有來歷（板子與標題除外）', () => {
      const on = [...WALL_PIECES.filter((p) => !p.wall).map((p) => p.id), ...CORK_NOTES.map((n) => n.id).filter((id) => id !== 'cork-title')]
      expect(on.sort()).toEqual(WALL_FAME.map((f) => f.id).sort())
    })
    and('是什麼、誰的、說的話，三種語言都有；名人都有人認得出來', () => {
      for (const f of WALL_FAME) {
        for (const s of [f.what, f.spot, f.say]) if (s) for (const line of s) expect(line.trim().length, f.id).toBeGreaterThan(0)
        if (f.whose === 'famous') { expect(f.spot, f.id).toBeTruthy(); expect(f.say, f.id).toBeTruthy() }
        for (const k of [...(f.who ?? []), ...(f.wide ?? [])]) expect(KINDS.some((x) => x.kind === k), k).toBe(true)
      }
      expect(FAME_THANKS.zh.length === FAME_THANKS.ja.length && FAME_THANKS.ja.length === FAME_THANKS.en.length).toBe(true)
    })
    and('客人送的寫明是客人送的，老闆自己的寫明是老闆的，不叫名人', () => {
      const tip = (id: string) => WALL_PIECES.find((p) => p.id === id)!.tip![1]
      for (const id of ['sign-card4', 'sign-card5', 'sign-mat']) expect(tip(id)).toMatch(/送的/)
      for (const id of ['sign-gyotaku', 'sign-pouch', 'sign-photo1']) expect(tip(id)).toMatch(/老闆/)
    })
    and('指著看得到是第幾天，日文、英文也是；沒有一件說「一周年」', () => {
      expect(tipIn('第 12 天', 'ja')).toBe('12 日目')
      expect(tipIn('第 12 天', 'en')).toBe('Day 12')
      for (const p of WALL_PIECES) for (const s of p.tip ?? []) { expect(s).not.toMatch(/周年/); expect(TIP_TEXT[s]?.every(Boolean), s).toBe(true) }
    })
  })
})

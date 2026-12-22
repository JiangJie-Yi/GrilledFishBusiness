import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { pickOrders } from '@/game/kitchen/orderPick'
import { BACK_SPARE_S, BOARD_MOST, BOARD_MOST_RAIN, BOARD_SETTLE_S, HEAD_BACK_AT, MINE_PACKED_LEAST, READ_LEAST_S, RIDER_LEAST, SPOT_LEFT, SPOT_MID, SPOT_RIGHT, STAGE_LEAST, boardChoice,
  boardEye, boardMost, boardPull, boardSpot, boardStay, looksAtBoard, readLength, READ_LONG_S, READ_SHORT_S, turnLeast, type BoardAsk } from '@/game/guests/menuRead'

// (item 1781, the owner's 「門口外排的客人，會參考菜單。」)
/** a seeded random (mulberry32) */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const MENU = ['秋刀魚', '鯖魚', '香魚', '烤飯糰']
/** `n` customers each picking `want` dishes off MENU (all alike drawn), those who read the board with `eye` caught there; how often each
 * place in their order was `eye` */
function orders(n: number, want: number, eye: string | null, seed = 1781) {
  const rand = seeded(seed), hits = Array.from({ length: want }, () => 0)
  for (let i = 0; i < n; i++) {
    const got: string[] = []
    const base = () => 1
    const pull = eye ? boardPull(base, (d: string) => d === eye, () => got.length === 0) : base
    for (const d of pickOrders(MENU, want, (d) => { got.push(d); return true }, rand, pull)) void d
    got.forEach((d, j) => { if (d === eye || (!eye && d === '香魚')) hits[j]++ })
  }
  return hits.map((h) => h / n)
}
/** one waiting out before the door, their turn far off, a place free before the board, stood there a while */
const ask = (o: Partial<BoardAsk> = {}): BoardAsk => ({ least: turnLeast('cooking', 'cooking'), there: 1.6, back: 1.6, rider: false, angry: false, hurry: false,
  readers: 0, most: BOARD_MOST, reads: 0, since: 0, glanced: false, stood: BOARD_SETTLE_S + 1, ...o })

feature('門口外等的客人會看門口的菜單看板（第 1781 項）', () => {
  scenario('看過門口菜單的客人，第一份比較常點看板上的菜', ({ given, when, then, but }) => {
    given('菜單上四道菜，每道一樣受歡迎；看過看板的客人看中了香魚', (w) => { w.eye = '香魚' })
    when('一萬位看過看板的、一萬位沒看過的各點一份', (w) => {
      w.seen = orders(10000, 1, w.eye)[0]
      w.not = orders(10000, 1, null, 4242)[0]
    })
    then('看過的點香魚的比例明顯比沒看過的高', (w) => {
      expect(w.not).toBeGreaterThan(0.22)
      expect(w.not).toBeLessThan(0.28)
      expect(w.seen).toBeGreaterThan(w.not + 0.1)
    })
    but('不是一定點香魚：還是有一半以上點了別的', (w) => { expect(w.seen).toBeLessThan(0.5) })
  })
  scenario('看板只影響第一份，第二份起照舊', ({ given, when, then }) => {
    given('看過看板、看中香魚的客人', (w) => { w.eye = '香魚' })
    when('一萬位各點兩份', (w) => { w.share = orders(10000, 2, w.eye) })
    then('第二份點香魚的比例跟沒看過的一樣，約四分之一', (w) => {
      expect(w.share[0]).toBeGreaterThan(0.35)
      expect(w.share[1]).toBeGreaterThan(0.22)
      expect(w.share[1]).toBeLessThan(0.28)
    })
  })
  scenario('看中哪一道：看板上每一道機會一樣，空的看板沒有', ({ when, then, and }) => {
    when('骰子落在四道菜的各處', () => {})
    then('落在哪一段就是哪一道', () => {
      expect(boardEye(MENU, 0)).toBe('秋刀魚')
      expect(boardEye(MENU, 0.3)).toBe('鯖魚')
      expect(boardEye(MENU, 0.99)).toBe('烤飯糰')
    })
    and('看板上沒有菜，就沒有看中的', () => { expect(boardEye([], 0.5)).toBeNull() })
    and('走進來的客人約三分之一會順便看一眼', () => {
      const rand = seeded(7)
      let n = 0
      for (let i = 0; i < 10000; i++) if (looksAtBoard(rand())) n++
      expect(n / 10000).toBeGreaterThan(0.3)
      expect(n / 10000).toBeLessThan(0.4)
    })
  })
  scenario('在門外等很久的外帶客人，會走過去看菜單', ({ given, then, and }) => {
    given('前面那位的外帶還在烤，自己的也還在烤，看板前沒人，已經站了一下', (w) => { w.a = ask() })
    then('他走過去看', (w) => { expect(boardChoice(w.a)).toBe('read') })
    and('剛站好的那一下先看著門，不馬上走過去', () => { expect(boardChoice(ask({ stood: BOARD_SETTLE_S / 2 }))).toBe('none') })
    and('看的時間因人而異，在七到十一秒之間', () => {
      expect(readLength(0)).toBe(READ_SHORT_S)
      expect(readLength(1)).toBe(READ_LONG_S)
      expect(readLength(0.5)).toBeGreaterThan(READ_SHORT_S)
    })
  })
  scenario('等很短的只轉頭看一眼', ({ given, then, and, but }) => {
    given('前面那位已經被叫到收銀台（再十幾秒就輪到他）', (w) => { w.a = ask({ least: turnLeast('up', 'cooking') }) })
    then('他不走過去，只轉頭看一眼', (w) => { expect(boardChoice(w.a)).toBe('glance') })
    and('看過一眼就不再一直轉頭', (w) => { expect(boardChoice({ ...w.a, glanced: true })).toBe('none') })
    and('自己的外帶包好了、前面那位的還在烤（隨時會被叫進去先拿）也一樣', () => { expect(boardChoice(ask({ least: turnLeast('cooking', 'packed') }))).toBe('glance') })
    but('自己的包好了、前面那位的也包好了（不會被叫進去插隊，要等前面那位走），照樣走過去看', () => {
      expect(boardChoice(ask({ least: turnLeast('packed', 'packed') }))).toBe('read')
    })
    and('前面那位的外帶包好了、人還沒被叫過去，還有時間，照樣走過去看', () => { expect(boardChoice(ask({ least: turnLeast('packed', 'cooking') }))).toBe('read') })
  })
  scenario('輪到他時不會因為在看菜單而多等', ({ given, when, then, and }) => {
    given('一位在看板前看菜單的外帶客人，走回原位要 2.7 秒（看板在台階另一邊，約 2.3 步遠）', (w) => { w.back = 2.7 })
    when('前面那位的外帶還在烤', (w) => { w.stay = boardStay(turnLeast('cooking', 'cooking'), w.back, false, false) })
    then('他繼續看', (w) => { expect(w.stay).toBe(true) })
    when('前面那位的外帶包好了，還在送出來', (w) => { w.stay = boardStay(turnLeast('packed', 'cooking'), w.back, false, false) })
    then('他還是繼續看', (w) => { expect(w.stay).toBe(true) })
    when('前面那位被叫到收銀台', (w) => { w.least = turnLeast('up', 'cooking'); w.stay = boardStay(w.least, w.back, false, false) })
    then('他馬上走回去', (w) => { expect(w.stay).toBe(false) })
    and('走回去再留一秒，也比被叫到收銀台到輪到他最快的時間短：再快他都已經回到原位', (w) => { expect(w.back + BACK_SPARE_S).toBeLessThanOrEqual(w.least) })
    and('會走過去的人都是這樣', (w) => { expect(boardChoice(ask({ there: 3, back: w.back }))).toBe('read') })
    and('自己的外帶包好、要被叫進去時也一樣先回去', (w) => { expect(boardStay(turnLeast('cooking', 'packed'), w.back, false, false)).toBe(false) })
    and('走回去要比那最快的時間還久的人，一開始就不走過去，只轉頭看', () => {
      expect(boardChoice(ask({ there: 3, back: HEAD_BACK_AT - BACK_SPARE_S + 0.1 }))).toBe('glance')
    })
    and('走過去、看最少三秒，還來得及在前面那位被叫過去以前，才走過去', () => {
      expect(boardChoice(ask({ least: HEAD_BACK_AT + 1.6 + READ_LEAST_S - 0.1 }))).toBe('glance')
      expect(boardChoice(ask({ least: HEAD_BACK_AT + 1.6 + READ_LEAST_S + 0.1 }))).toBe('read')
    })
  })
  scenario('等候時間照店裡量到的抓保守的一半', ({ given, then, and }) => {
    given('忙的晚上 ×2 量了三次：外帶包好到輪到下一位最快 42 秒，被叫到收銀台到輪到下一位最快 16 秒，走出角落就輪到', (w) => {
      w.packed = 41.64; w.up = 16.31
    })
    then('包好、被叫過去的最少時間都不超過量到的一半', (w) => {
      expect(STAGE_LEAST.packed).toBeLessThanOrEqual(w.packed / 2)
      expect(STAGE_LEAST.up).toBeLessThanOrEqual(w.up / 2)
      expect(STAGE_LEAST.out).toBe(0)
    })
    and('還在烤的不會比包好的更快輪到；自己包好的隨時可能被叫進去', () => {
      expect(STAGE_LEAST.cooking).toBeGreaterThanOrEqual(STAGE_LEAST.packed)
      expect(STAGE_LEAST.packed).toBeGreaterThan(STAGE_LEAST.up)
      expect(MINE_PACKED_LEAST).toBe(0)
      expect(turnLeast('cooking', 'packed')).toBe(0)
      expect(turnLeast('packed', 'packed')).toBe(STAGE_LEAST.packed)
      expect(turnLeast('up', 'packed')).toBe(STAGE_LEAST.up)
    })
  })
  scenario('前面是外送員時，他的外帶一包好就回原位（外送員拿了就走）', ({ given, when, then, and }) => {
    given('一位在看板前看菜單的外帶客人，走回原位要 2.7 秒；前面在收銀台邊等的是外送員', (w) => { w.back = 2.7 })
    when('外送員的外帶還在烤', (w) => { w.stay = boardStay(turnLeast('cooking', 'cooking', true), w.back, false, false) })
    then('他繼續看', (w) => { expect(w.stay).toBe(true) })
    and('還站在門外的那時也會走過去看（走到看板正前方約 3.2 秒，再看 3 秒以上才需要回頭）', (w) => {
      expect(boardChoice(ask({ least: turnLeast('cooking', 'cooking', true), there: 3.2, back: w.back }))).toBe('read')
    })
    when('外送員的外帶包好了', (w) => { w.least = turnLeast('packed', 'cooking', true); w.stay = boardStay(w.least, w.back, false, false) })
    then('他馬上走回去（外送員一被叫到收銀台，兩三秒就拿了走人，那時才走回去會來不及）', (w) => { expect(w.stay).toBe(false) })
    and('走回去再留一秒也來得及：從外送員的外帶包好到輪到他最快 30 秒', (w) => {
      expect(w.back + BACK_SPARE_S).toBeLessThanOrEqual(w.least)
      expect(RIDER_LEAST.packed).toBeLessThanOrEqual(29.72 / 2)
    })
    and('外送員已經被叫到收銀台時不走過去，只轉頭看一眼', () => {
      expect(boardChoice(ask({ least: turnLeast('up', 'cooking', true) }))).toBe('glance')
      expect(RIDER_LEAST.up).toBeLessThanOrEqual(2.28 / 2)
    })
    and('外送員的外帶包好了、還沒被叫過去，也不走過去', () => {
      expect(boardChoice(ask({ least: turnLeast('packed', 'cooking', true) }))).toBe('glance')
    })
  })
  scenario('看板前最多兩位，下雨天一位', ({ given, then, and }) => {
    given('看板前左、右、正中三個位置（左右兩個隔得夠開，兩人並排不會疊在一起）', (w) => { w.dist = [1.9, 1.5, 1.7] })
    then('一個人來，站看板正前方', (w) => { expect(boardSpot([false, false, false], w.dist, BOARD_MOST)).toBe(SPOT_MID) })
    and('已經有人在看，第二位站旁邊離自己近的那一邊', (w) => {
      expect(boardSpot([false, false, true], w.dist, BOARD_MOST)).toBe(SPOT_RIGHT)
      expect(boardSpot([false, true, false], w.dist, BOARD_MOST)).toBe(SPOT_LEFT)
    })
    and('兩位都在看，就不過去（只轉頭看）', (w) => {
      expect(boardSpot([false, true, true], w.dist, BOARD_MOST)).toBe(-1)
      expect(boardChoice(ask({ readers: 2 }))).toBe('glance')
    })
    and('下雨天撐著傘，一次只站一位', (w) => {
      expect(boardSpot([false, false, true], w.dist, BOARD_MOST_RAIN)).toBe(-1)
      expect(boardChoice(ask({ readers: 1, most: BOARD_MOST_RAIN }))).toBe('glance')
    })
    // (item 1821: by how hard it rains: two of them under 15 % before, their umbrellas in each other)
    and('毛毛雨就有人撐傘，所以毛毛雨起一次一位；豪雨沒有人站在雨裡看，只轉頭看一眼', (w) => {
      expect([0, 0.1, 0.5, 0.75].map(boardMost)).toEqual([BOARD_MOST, BOARD_MOST_RAIN, BOARD_MOST_RAIN, BOARD_MOST_RAIN])
      expect(boardMost(0.9)).toBe(0)
      expect(boardSpot([false, false, false], w.dist, boardMost(0.9))).toBe(-1)
      expect(boardChoice(ask({ most: boardMost(0.9) }))).toBe('glance')
    })
  })
  scenario('外送員、等到放棄的、打烊被請走的不看', ({ then, and }) => {
    then('外送員不看', () => { expect(boardChoice(ask({ rider: true }))).toBe('none') })
    and('等到放棄的不看，正在看的也走開', () => {
      expect(boardChoice(ask({ angry: true }))).toBe('none')
      expect(boardStay(turnLeast('cooking', 'cooking'), 1.6, true, false)).toBe(false)
    })
    and('打烊被請走的不看，正在看的也走開', () => {
      expect(boardChoice(ask({ hurry: true }))).toBe('none')
      expect(boardStay(turnLeast('cooking', 'cooking'), 1.6, false, true)).toBe(false)
    })
  })
  scenario('看過一次，隔一陣子還在等才會再去看，一次最多兩回', ({ then, and }) => {
    then('剛看完回來，不會馬上又走過去', () => { expect(boardChoice(ask({ reads: 1, since: 5, glanced: true }))).toBe('none') })
    and('過了一陣子還在等，再去看一次', () => { expect(boardChoice(ask({ reads: 1, since: 20, glanced: true }))).toBe('read') })
    and('看過兩回就不再去', () => { expect(boardChoice(ask({ reads: 2, since: 60, glanced: true }))).toBe('none') })
  })
})

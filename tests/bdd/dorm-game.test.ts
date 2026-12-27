// (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲(新增一台PS5主機)」) the game console upstairs: a match from its title to who's won it, the picture, the players' hands and what they
// say all by the same one; and the player's click on it.
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GAMES, GAME_NAMES } from '@/data/dormGames'
import { HOME_BOSS, HOME_TALK } from '@/data/homeTalk'
import { OPENING, RESULT, gameOf, matchAt, newMatch, winnerOf } from '@/game/staff/dormGame'
import { OWNER_AT_HOME, anotherGame, askToGame, askToPractise, endGame, enterHome, gameAlone, gamePair, newDay, newHome, setAct, stepHome, wantsTv, type Home, type HomeCtx } from '@/game/staff/dormHome'
import { homeWords } from '@/game/staff/homeWords'

const DT = 1 / 30, LEN = 60
const ctxOf = (): HomeCtx => ({ minute: 13 * 60, of: () => ({ nature: 'sunny', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false })
function room(seed: number, ids: string[], ctx: HomeCtx): Home {
  const h = newHome(seed)
  newDay(h, 1, ctx.minute)
  ids.forEach((id, k) => enterHome(h, id, k, null, ctx))
  for (const id of ids) setAct(h, id, 'tea', null, ctx)
  return h
}
const go = (h: Home, ctx: HomeCtx, seconds: number, each: () => boolean | void = () => {}) => { for (let t = 0; t < seconds; t += DT) { stepHome(h, DT, ctx); if (each()) return t } return seconds }

feature('二樓的遊戲主機', () => {
  scenario('一場比賽從片頭、倒數到分出勝負，每一款都一樣', ({ then, and }) => {
    const m = newMatch()
    then('先是片頭，再開始，最後公布結果', () => {
      for (const g of GAMES) {
        expect(matchAt(g, 0.3, 0.5, LEN, m).phase).toBe('title')
        expect(matchAt(g, 0.3, OPENING + 1, LEN, m).phase).toBe('play')
        expect(matchAt(g, 0.3, LEN - RESULT + 0.1, LEN, m).phase).toBe('result')
      }
    })
    and('賽車最後在前面的贏，格鬥輸的人血條見底，一起闖關打倒大王才算過', () => {
      const won = { race: [0, 0], fight: [0, 0], coop: [0, 0] }
      for (let k = 0; k < 60; k++) {
        const seed = (k + 0.5) / 60, end = LEN - RESULT - 0.01
        const r = winnerOf('race', seed), lead = matchAt('race', seed, end, LEN, m).lead
        expect(lead > 0 ? 0 : 1).toBe(r)
        won.race[r]++
        const f = winnerOf('fight', seed) as 0 | 1
        matchAt('fight', seed, end, LEN, m)
        expect(m.hp[1 - f]).toBe(0); expect(m.hp[f]).toBeGreaterThan(0.05)
        won.fight[f]++
        const c = winnerOf('coop', seed)
        matchAt('coop', seed, end, LEN, m)
        if (c === 2) { expect(m.boss).toBe(0); expect(m.hearts).toBeGreaterThan(0) } else { expect(m.boss).toBeGreaterThan(0); expect(m.hearts).toBe(0) }
        won.coop[c === 2 ? 0 : 1]++
      }
      // (no side of it, left or right, wins more than two times in three; the level's got through more often than not)
      for (const g of ['race', 'fight'] as const) expect(Math.max(...won[g])).toBeLessThan(40)
      expect(won.coop[0]).toBeGreaterThan(won.coop[1])
    })
    and('打的時候身體跟著轉，愈到最後愈緊張', () => {
      let lean = 0
      for (let t = OPENING + 1; t < LEN - RESULT; t += 0.1) lean = Math.max(lean, Math.abs(matchAt('race', 0.41, t, LEN, m).steer[0]))
      expect(lean).toBeGreaterThan(0.5)
      const early = matchAt('coop', 0.41, OPENING + 5, LEN, m).tense[0]
      expect(matchAt('coop', 0.41, LEN - RESULT - 2, LEN, m).tense[0]).toBeGreaterThan(early)
    })
  })

  scenario('店主點主機：兩個人放下手邊的事過去坐好，一起打一場', ({ given, when, then, and }) => {
    given('兩個人各在喝茶', (w) => { w.ctx = ctxOf(); w.h = room(4, ['a', 'b'], w.ctx) })
    when('點一下主機', (w) => { w.ids = askToGame(w.h); w.wait = go(w.h, w.ctx, 60, () => !!gamePair(w.h)?.on) })
    then('不用半分鐘，兩個人都拿著手把坐在電視前', (w) => {
      expect([...w.ids].sort()).toEqual(['a', 'b'])
      expect(w.wait).toBeLessThan(30)
      for (const p of w.h.who.values()) { expect(p.hold).toBe('pad'); expect(p.act).toBe('game'); expect(wantsTv(p)).toBe(true) }
    })
    and('再點一次是同一場，不會另外開一場', (w) => { const p = gamePair(w.h); askToGame(w.h); expect(gamePair(w.h)).toBe(p) })
    and('右鍵換一款，從頭開始', (w) => {
      go(w.h, w.ctx, 12)
      const p = gamePair(w.h)!, next = GAMES.find((g) => g !== p.game)!
      anotherGame(w.h, next)
      expect(p.game).toBe(next); expect(p.t).toBe(0)
    })
    and('叫他們收起來：這一場結束，把手把放回去', (w) => {
      go(w.h, w.ctx, 10)
      endGame(w.h)
      const p = gamePair(w.h)!
      expect(p.t).toBeGreaterThanOrEqual(p.len - RESULT)
      go(w.h, w.ctx, RESULT + 12, () => [...(w.h as Home).who.values()].every((x) => x.act !== 'game'))
      for (const x of (w.h as Home).who.values()) expect(x.hold).not.toBe('pad')
    })
  })

  scenario('有人坐著看電視、在聊天，也叫得過來；只有一個人就自己練習', ({ given, when, then, and }) => {
    given('兩個人在聊天', (w) => { w.ctx = ctxOf(); w.h = room(9, ['a', 'b'], w.ctx); setAct(w.h, 'a', 'chat', 'b', w.ctx) })
    when('點一下主機', (w) => { askToGame(w.h); w.wait = go(w.h, w.ctx, 60, () => !!gamePair(w.h)?.on) })
    then('聊到一半就過去打', (w) => { expect(w.wait).toBeLessThan(30) })
    and('二樓只有一個人時，自己拿一支手把練', () => {
      const ctx = ctxOf(), h = room(2, ['a'], ctx)
      expect(askToGame(h)).toBeNull()
      expect(askToPractise(h)).toBe('a')
      expect(go(h, ctx, 40, () => !!gameAlone(h))).toBeLessThan(25)
      expect(h.who.get('a')!.hold).toBe('pad')
    })
    and('店主把電視關掉，就不會有人想打', () => {
      const ctx = { ...ctxOf(), tvOff: true }, h = room(3, ['a', 'b'], ctx)
      let seen = false
      go(h, ctx, 240, () => { for (const p of h.who.values()) if (p.act === 'game' || p.act === 'practice') seen = true })
      expect(seen).toBe(false)
    })
  })

  scenario('邊打邊說的話，跟那一場對得上', ({ given, when, then, and }) => {
    given('一個員工跟老闆一起打', (w) => { w.ctx = ctxOf(); w.h = room(6, ['a', OWNER_AT_HOME], w.ctx); setAct(w.h, 'a', 'game', OWNER_AT_HOME, w.ctx) })
    when('比賽分出勝負', (w) => {
      const p = gamePair(w.h)!
      p.game = 'fight'
      p.t = OPENING + 5
      w.during = homeWords(w.h)[0]
      p.t = p.len - 1
      w.after = homeWords(w.h)[0]
      // (whoever sits on the left's the first on the screen)
      const left = p.seats[0] === 1 ? p.ids[1] : p.ids[0], right = p.seats[0] === 1 ? p.ids[0] : p.ids[1]
      w.winner = winnerOf('fight', p.seed) === 0 ? left : right
    })
    then('打的時候說的是正在打的這一款', (w) => { expect(w.during.topic).toBe('game'); expect(w.during.game).toBe('fight') })
    and('打完由贏的人先開口', (w) => { expect(w.after.topic).toBe('won'); expect(w.after.a).toBe(w.winner) })
    and('每一款都有自己的話可以說，三種語言都有名字', () => {
      for (const g of GAMES) {
        for (const list of [HOME_TALK.game, HOME_BOSS.game]) expect(list.some((l) => l.on === g), g).toBe(true)
        for (const l of ['zh', 'ja', 'en'] as const) expect(GAME_NAMES[g][l]).toBeTruthy()
      }
    })
    and('挑哪一款是隨機的，三款都會出現', () => { expect(new Set(Array.from({ length: 40 }, (_, k) => gameOf(k / 40))).size).toBe(3) })
  })
})

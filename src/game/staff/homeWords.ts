/**
 * (item 1960, the owner's 「若有兩個人時會聊聊天，有時會跟老闆或是其他員工一起打遊戲…整體很生活化」) What there's a word to be had about upstairs just now, over what they're at together: a chat, a late
 * bite, the television, the game, one of them at the housework. Pure rules over the people game/staff/dormHome has in the room; the lines are data/homeTalk's (and what stands between the two of
 * them, data/dormTalk's), said by app/domains/dormTalk.
 */
import type { GameId } from '@/data/dormGames'
import type { HomeTopic } from '@/data/homeTalk'
import { CHORES, isScene } from './dormActs'
import { OPENING, RESULT, gameOf, winnerOf } from './dormGame'
import type { Home, HomePerson } from './dormHome'

/** what might be said, and between whom; `private`: how it stands between the two of them (data/dormTalk); how long they've been at it (s); over which of the games */
export type HomeSay = { topic: HomeTopic | 'private'; a: string; b: string; t: number; game?: GameId }
/** a moment at it first, before anything's said (s) */
export const FIRST_S = 1.4
/** how long (s) after two of them have said something of a kind before more of it */
export const SAY_GAP: Readonly<Record<HomeSay['topic'], number>> = { private: 8, idle: 9, supper: 10, tv: 24, game: 13, won: 6, both: 6, lost: 6, chore: 90 }
/** down where they do it and in the middle of it */
export const atIt = (p: HomePerson) => !p.way && p.low >= 1 && !!p.beats[p.n]?.main
/** what they'd not look up from (nor wake for) to say anything to someone at the housework */
const WRAPPED = new Set(['nap', 'game', 'chat', 'supper'])

/** what there is to say up there just now: what two of them are at together first */
export function homeWords(h: Home): HomeSay[] {
  const out: HomeSay[] = [], watching: HomePerson[] = []
  for (const p of h.who.values()) {
    if (p.pair?.on && p.side === 0) {
      const [a, b] = p.pair.ids, act = p.pair.act
      const t = p.pair.t
      if (act === 'chat') out.push({ topic: 'private', a, b, t }, { topic: 'idle', a, b, t })
      else if (act === 'game') {
        // (over the match as it goes, not its title; and once it's over, by who's won it: the winner first)
        const end = t - (p.pair.len - RESULT), game = p.pair.game ?? gameOf(p.pair.seed), won = winnerOf(game, p.pair.seed)
        // (the first on the screen's whoever sits on the left: the third cushion)
        const [left, right] = p.pair.seats[0] === 1 ? [b, a] : [a, b]
        if (end >= 0) out.push({ topic: won === 2 ? 'both' : won < 0 ? 'lost' : 'won', a: won === 1 ? right : left, b: won === 1 ? left : right, t: end + FIRST_S, game })
        else if (t > OPENING) out.push({ topic: 'game', a, b, t: t - OPENING, game })
        // (what they're seen at by how it stands between them has words of its own: sceneWords)
      } else if (!isScene(act)) out.push({ topic: act, a, b, t })
    }
    if (p.act === 'tv' && atIt(p)) watching.push(p)
  }
  for (let i = 0; i + 1 < watching.length; i += 2) out.push({ topic: 'tv', a: watching[i].id, b: watching[i + 1].id, t: Math.min(watching[i].t, watching[i + 1].t) })
  for (const p of h.who.values()) {
    if (!p.act || !CHORES.has(p.act as never) || !atIt(p)) continue
    // (whoever's nearest them, not deep in something of their own)
    let near: HomePerson | null = null, d = Infinity
    for (const q of h.who.values()) {
      if (q === p || !atIt(q) || (q.act && (WRAPPED.has(q.act) || CHORES.has(q.act as never)))) continue
      const e = Math.hypot(q.x - p.x, q.z - p.z)
      if (e < d) { d = e; near = q }
    }
    if (near) out.push({ topic: 'chore', a: near.id, b: p.id, t: p.t })
  }
  return out
}
/** the part of the day a line's for (data/homeTalk's `at`): before work, or after it (null: neither, the evening) */
export const partOf = (minute: number): 'day' | 'late' | null => { const m = ((minute % 1440) + 1440) % 1440; return m < 7 * 60 || m >= 22 * 60 ? 'late' : m >= 10 * 60 && m < 17 * 60 ? 'day' : null }

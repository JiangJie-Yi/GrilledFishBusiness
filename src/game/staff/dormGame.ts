// (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲(新增一台PS5主機)」) A match on the game console upstairs: which of the three games, how it goes from the title
// to the result, and what that has the two of them doing. All of it worked out from the match's own number and how far into it they are, so the picture on the
// television (shops/grill/rooms/dorm/gamePics), their fingers, the way they lean and who throws their hands up at the end go by the same match. Pure numbers.
import { GAMES, type GameId } from '@/data/dormGames'

/** the title and the count before they're off (s), the result up at the end (s); a blow in the fight, a thing to jump in the level, each so often (s); the boss at the
 * level's end (s) */
export const OPENING = 3.4, RESULT = 4.8, BLOW_S = 1.35, JUMP_S = 1.9, BOSS_S = 11
/** the blows it takes to beat the boss */
export const BOSS_BLOWS = 6

/** a number 0..1 of the match's own, the same each time */
export function own(seed: number, k: number): number {
  const s = Math.sin(seed * 9127.13 + k * 78.233 + 4.17) * 43758.5453
  return s - Math.floor(s)
}
/** something wandering between -1 and 1 as the seconds go by */
const wander = (seed: number, k: number, t: number, f: number) => 0.6 * Math.sin(t * f + own(seed, k) * 6.283) + 0.4 * Math.sin(t * f * 1.83 + own(seed, k + 1) * 6.283)
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const smooth = (v: number, a: number, b: number) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }

/** which it is: the one asked for (the console's switched to it), else by the match's own number */
export const gameOf = (seed: number, asked: GameId | null = null): GameId => asked ?? GAMES[Math.floor(own(seed, 1) * GAMES.length) % GAMES.length]

/** a blow in the fight: who strikes, how, whether it lands (0 blocked), how far through it they are (0..1) */
export type Blow = { by: 0 | 1; how: 'jab' | 'sweep' | 'leap'; lands: boolean; u: number }
export type Match = {
  game: GameId; seed: number; len: number
  phase: 'title' | 'play' | 'result'
  /** s into the phase; how far through the play (0..1) */
  t: number; k: number
  /** who wins it: one of them, both (2: the level got through), neither (-1: the boss got them) */
  won: 0 | 1 | 2 | -1
  /** each one's: how they steer (-1..1), how tense it is (0..1), how it ended for them */
  steer: [number, number]; tense: [number, number]; end: [-1 | 0 | 1, -1 | 0 | 1]
  /** (race) how far the first is ahead of the second (m), the road's bend here (-1..1), how far they've gone (m), how fast (km/h); each one's place across it (-1..1) */
  lead: number; bend: number; gone: number; kph: number; side: [number, number]
  /** (fight) what each has left (0..1), the blow just now, the seconds left on the clock */
  hp: [number, number]; blow: Blow; clock: number
  /** (level) each one's leap just now (0..1 of its height), how many skewers they've picked up, hearts left, what the boss has left (1 none yet .. 0 beaten), whether it's come,
   * how lately it was hit (s) */
  leap: [number, number]; picked: number; hearts: number; boss: number; bossOn: number; hitFor: number
}
export const newMatch = (): Match => ({ game: 'race', seed: 0, len: 60, phase: 'title', t: 0, k: 0, won: 0, steer: [0, 0], tense: [0, 0], end: [0, 0], lead: 0, bend: 0, gone: 0, kph: 0, side: [0, 0], hp: [1, 1],
  blow: { by: 0, how: 'jab', lands: true, u: 0 }, clock: 60, leap: [0, 0], picked: 0, hearts: 3, boss: 1, bossOn: 0, hitFor: 9 })

/** who wins: the race and the fight one or the other; the level both, three times in four */
export const winnerOf = (game: GameId, seed: number): Match['won'] => (game === 'coop' ? (own(seed, 2) < 0.75 ? 2 : -1) : own(seed, 2) < 0.5 ? 0 : 1)

/** the match `seed` as it is `t` seconds in, `len` all of it from its title to the end of its result */
export function matchAt(game: GameId, seed: number, t: number, len: number, m: Match): Match {
  const play = Math.max(8, len - OPENING - RESULT), won = winnerOf(game, seed)
  m.game = game; m.seed = seed; m.len = len; m.won = won
  m.phase = t < OPENING ? 'title' : t < OPENING + play ? 'play' : 'result'
  const p = clamp(t - OPENING, 0, play)
  m.t = m.phase === 'title' ? t : m.phase === 'play' ? p : t - OPENING - play
  m.k = p / play
  const over = m.phase === 'result', going = m.phase === 'play' ? 1 : 0
  for (const i of [0, 1] as const) m.end[i] = !over ? 0 : won === 2 || won === i ? 1 : -1
  if (game === 'race') race(m, p, play, going)
  else if (game === 'fight') fight(m, p, play, going)
  else level(m, p, play, going)
  if (m.phase === 'title') { m.steer[0] = m.steer[1] = 0; m.tense[0] = m.tense[1] = 0.25 * smooth(m.t, OPENING - 1.8, OPENING) }
  else if (over) { m.steer[0] = m.steer[1] = 0; m.tense[0] = m.tense[1] = 0 }
  return m
}

function race(m: Match, p: number, play: number, going: number) {
  const s = m.seed, last = smooth(p, play - 7, play - 0.6), loser = m.won === 0 ? 1 : 0
  // (neck and neck, first one ahead then the other; the last few seconds settle it)
  m.lead = 7 * wander(s, 10, p, 0.31) * smooth(p, 0, 6) * (1 - last) + (m.won === 0 ? 4.5 : -4.5) * last
  m.bend = wander(s, 14, p, 0.42) * smooth(p, 1, 4)
  m.gone = p * 38 - 30 * (1 - Math.exp(-p / 1.6))
  m.kph = Math.round((going ? 1 : 0) * (165 * (1 - Math.exp(-p / 1.6)) + 14 * wander(s, 18, p, 0.9)))
  const close = 1 - Math.min(1, Math.abs(m.lead) / 6)
  for (const i of [0, 1] as const) {
    // (in to the bend before it, out of it late; each their own way across the road, the one behind out to pass)
    const mine = wander(s, 20 + i * 4, p, 1.15)
    m.steer[i] = clamp(0.85 * wander(s, 14, p + 0.35, 0.42) + 0.4 * mine, -1, 1) * going
    m.side[i] = clamp((i ? 0.42 : -0.42) + 0.3 * wander(s, 30 + i * 4, p, 0.5) + 0.12 * m.steer[i], -0.8, 0.8)
    m.tense[i] = clamp(0.35 + 0.35 * close + 0.4 * smooth(p, play - 9, play - 3) + (i === loser ? 0.1 : 0), 0, 1) * going
  }
}
const HOWS: readonly Blow['how'][] = ['jab', 'jab', 'sweep', 'leap']
function fight(m: Match, p: number, play: number, going: number) {
  const s = m.seed, n = Math.max(4, Math.floor(play / BLOW_S)), win = m.won === 0 ? 0 : 1, lose = 1 - win, hurt = [0, 0], all = [0, 0], now = Math.min(n - 1, Math.floor(p / BLOW_S)), u = Math.min(1, p / BLOW_S - now)
  for (let j = 0; j < n; j++) {
    const end = j === n - 1, by = (end ? win : own(s, 40 + j * 3) < 0.5 ? 0 : 1) as 0 | 1, lands = end || own(s, 41 + j * 3) < 0.68, how = end ? 'leap' : HOWS[Math.floor(own(s, 42 + j * 3) * HOWS.length)]
    const d = lands ? (how === 'jab' ? 1 : how === 'sweep' ? 1.4 : 1.9) : 0.12, on = 1 - by
    all[on] += d
    if (j < now || (j === now && u > 0.42)) hurt[on] += d
    if (j === now) { m.blow.by = by; m.blow.how = how; m.blow.lands = lands; m.blow.u = u }
  }
  // (whoever's to lose has nothing left at the last blow; the other's close to it)
  m.hp[lose] = clamp(1 - hurt[lose] / all[lose], 0, 1)
  m.hp[win] = clamp(1 - (hurt[win] / Math.max(0.1, all[win])) * (0.45 + 0.42 * own(s, 3)), 0, 1)
  m.clock = Math.max(0, Math.ceil(play - p))
  const b = m.blow, strike = Math.sin(Math.PI * clamp((u - 0.18) / 0.42, 0, 1)), jolt = b.lands ? Math.sin(Math.PI * clamp((u - 0.4) / 0.45, 0, 1)) : 0
  for (const i of [0, 1] as const) {
    // (the first's on the left of the screen: at the other's to the right)
    const to = i === 0 ? 1 : -1
    m.steer[i] = clamp(i === b.by ? to * 0.75 * strike : -to * 0.9 * jolt, -1, 1) * going
    m.tense[i] = clamp(0.4 + 0.6 * (1 - Math.min(m.hp[0], m.hp[1])), 0, 1) * going
  }
}
function level(m: Match, p: number, play: number, going: number) {
  const s = m.seed, run = Math.max(4, play - BOSS_S), at = Math.min(p, run), n = Math.floor(at / JUMP_S)
  m.gone = at * 62
  m.bossOn = smooth(p, run - 0.6, run + 0.8)
  let picked = 0, lost = 0
  for (let j = 0; j <= n; j++) {
    const when = (j + 0.55) * JUMP_S
    if (at > when) { picked += 1 + Math.floor(own(s, 80 + j) * 3); if (own(s, 90 + j) < 0.08 && lost < 1) lost++ }
  }
  m.picked = picked
  const beat = m.won === 2, b = p - run, each = (BOSS_S - 2) / BOSS_BLOWS, blows = b > 0 ? Math.min(BOSS_BLOWS, Math.floor(b / each)) : 0
  // (it takes six; got the better of, they've landed four)
  m.boss = 1 - Math.min(blows, beat ? BOSS_BLOWS : BOSS_BLOWS - 2) / BOSS_BLOWS
  m.hitFor = b > 0 && blows > 0 && (beat || blows <= BOSS_BLOWS - 2) ? b - blows * each : 9
  m.hearts = 3 - lost - (beat ? 0 : Math.min(3 - lost, Math.floor(clamp(b / BOSS_S, 0, 1) * 3.99)))
  for (const i of [0, 1] as const) {
    // (a leap over each thing in the way, the second a moment after the first; at the boss, up at it in turn)
    let up = 0
    if (b <= 0) { const u = (p - i * 0.24) / JUMP_S, f = u - Math.floor(u); up = Math.sin(Math.PI * clamp((f - 0.34) / 0.42, 0, 1)) } else { const u = b / each + i * 0.5, f = u - Math.floor(u); up = Math.sin(Math.PI * clamp((f - 0.45) / 0.55, 0, 1)) }
    m.leap[i] = up * (going || m.phase === 'result' ? 1 : 0)
    m.steer[i] = (0.22 * wander(s, 60 + i * 4, p, 1.4) + 0.3 * up * (i ? -1 : 1) * m.bossOn) * going
    m.tense[i] = clamp(0.3 + 0.25 * up + 0.45 * m.bossOn, 0, 1) * going
  }
}

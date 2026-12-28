// The pictures on the TV over the way in (item 1598): what's on (game/world/doorTv's programmes) drawn into its 512 x 288 canvas, a frame each
// quarter of a second (doorTv.tsx asks), what moves on it moving in poses as limited animation does (the pitch: the set, the leg up, the stride,
// the ball away, at the plate, what came of it); the backgrounds painted once each and laid down whole. The news' ticker on a strip of its own
// (two screens wide, slid along under the picture by doorTv.tsx; as a screen's worth goes by, the next is written in behind it).
import { TV_TEAMS, TV_WORDS, type TvPicture, type TvTeam } from '@/data/doorTvText'
import type { Lang } from '@/data/i18n'
import { unit2 } from '@/game/staff/commute'
import {
  LINE_SCORE, PITCH_S, TV_TIMES, pitchOf, type Pitch, ballGame, clockText, forecastFor, forecastOf, forecastWords, gameAt, headlineOn, headlinesAt, newsOf, scoreWords, showName,
  type ForecastSky, type GameNow, type Headline, type TvShow,
} from '@/game/world/doorTv'
import { businessDay, sessionMinute } from '@/game/world/weather'
import { FACE, NUM, PIC_H, PIC_W, PIX, box, diamond, dot, limb, oval, painted, poly, rr, say, type G } from './tvBrush'
import { drawCoded, drawCooking, drawOcean } from './tvMoreShows'

/** the ticker: its strip's rows at the picture's foot, its own picture's width (two screens' worth, a screen's shown at a time), how much of
 * the strip at its left is its label's (drawn on the picture, still), and how fast its words go by (the picture's dots a second) */
export const TICK_ROWS = 36, TICK_W = 1024, TICK_LABEL = 0.15, TICK_SPEED = 64
const W = PIC_W, H = PIC_H

/** the channel's own mark, top right: a ring with a wave in it and its number (a made-up channel) */
function mark(g: G) {
  g.save()
  g.globalAlpha = 0.82
  g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = 'round'
  g.beginPath(); g.arc(468, 22, 10, 0, Math.PI * 2); g.stroke()
  g.beginPath(); g.moveTo(461, 24); g.quadraticCurveTo(464.5, 17, 468, 23); g.quadraticCurveTo(471.5, 29, 475, 22); g.stroke()
  g.font = `700 15px ${NUM}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'
  g.fillText('28', 482, 23)
  g.restore()
}
/** (item 1921) its sound off: a speaker struck through and the word for it, under the channel's mark, as a set says it over whatever's on */
export function mutedMark(g: G, lang: Lang) {
  box(g, 404, 42, 98, 26, 5, 'rgba(10,14,24,0.82)')
  g.save()
  g.fillStyle = '#8df0a0'; g.strokeStyle = '#8df0a0'; g.lineWidth = 2.4; g.lineCap = 'round'
  g.beginPath(); g.moveTo(413, 51.5); g.lineTo(417, 51.5); g.lineTo(422.5, 47); g.lineTo(422.5, 63); g.lineTo(417, 58.5); g.lineTo(413, 58.5); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(427, 51); g.lineTo(434, 59); g.moveTo(434, 51); g.lineTo(427, 59); g.stroke()
  g.restore()
  say(g, TV_WORDS[lang].muted, 469, 55.5, { lang, px: 15, max: 58, align: 'center', color: '#8df0a0' })
}
/** the red tag of a programme going out as it happens */
function liveTag(g: G, lang: Lang) {
  box(g, 372, 12, 78, 22, 4, '#c8262c')
  say(g, TV_WORDS[lang].live, 411, 23.5, { lang, px: 13, max: 70, align: 'center' })
}

// ------------------------------------------------------------------------------------------------ the ball game
const SKIN = '#e9b48c', PANTS = '#f1efe6', SHOE = '#1c1e24', GEAR = '#2b303b', MITT = '#8a5a2b', BAT = '#d8b26a', UMP = '#1e2738'
const CROWD = ['#3b4256', '#58607a', '#7a4a4a', '#2f4f6f', '#8a7a5a', '#4a5a4a', '#6a6f80', '#a0a6b8', '#1f6fb0', '#c24a3a', '#d8d2c0']
/** the center field camera's view: the stands behind home, the backstop's boards, the mown grass, home's dirt and boxes, the mound */
function paintField(g: G) {
  g.fillStyle = '#141a28'; g.fillRect(0, 0, W, 68)
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 66; i++) {
      const r = unit2(row * 131 + 7, i)
      g.fillStyle = CROWD[Math.floor(r * CROWD.length)]
      g.fillRect(i * 8 - 4 + (row % 2) * 4 + Math.floor(r * 3), 3 + row * 9, 5, 6)
    }
  }
  g.fillStyle = '#1b4434'; g.fillRect(0, 68, W, 30)
  g.fillStyle = '#2b5f4a'; g.fillRect(0, 68, W, 3)
  // (the boards along the backstop: plain colours, no names)
  const boards = ['#e9e4d6', '#1f5fa8', '#d9a326', '#e9e4d6', '#a8322c', '#1f5fa8', '#e9e4d6', '#d9a326']
  for (let i = 0; i < 8; i++) {
    g.fillStyle = boards[i]; g.fillRect(i * 64 + 4, 76, 56, 14)
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(i * 64 + 12, 81, 40, 4)
  }
  for (let k = 0; k < 9; k++) {
    const y0 = 98 + 190 * (k / 9) ** 1.4, y1 = 98 + 190 * ((k + 1) / 9) ** 1.4
    g.fillStyle = k % 2 ? '#3e8a3b' : '#46973f'
    g.fillRect(0, Math.floor(y0), W, Math.ceil(y1 - y0) + 1)
  }
  oval(g, 256, 128, 122, 31, '#b8824f')
  oval(g, 256, 129, 108, 25, '#c08a56')
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.6
  g.beginPath(); g.moveTo(246, 139); g.lineTo(0, 216); g.moveTo(266, 139); g.lineTo(W, 216); g.stroke()
  g.strokeRect(214, 119, 26, 19); g.strokeRect(272, 119, 26, 19)
  poly(g, [249, 132, 263, 132, 263, 135, 256, 139, 249, 135], '#f6f6f2')
  oval(g, 226, 270, 134, 32, '#b8824f')
  oval(g, 226, 268, 112, 24, '#c08a56')
  g.fillStyle = '#f2f2ee'; g.fillRect(214, 257, 24, 3)
}

/** a pitch's speed (km/h): the same each time it's asked */
const speedOf = (n: number) => (unit2(n, 42) < 0.68 ? 138 + Math.floor(unit2(n, 43) * 15) : 112 + Math.floor(unit2(n, 43) * 18))
/** a pitch in frames of the picture (4 a second) */
const PITCH_F = PITCH_S * 4
/** the count (balls, strikes) as pitch `n` comes, counted from the last of every 64 (a batter's turn ends on a ball put in play, the fourth
 * ball or the third strike) */
const COUNT = { b: 0, s: 0, ended: false }
function countBefore(n: number) {
  let b = 0, s = 0
  for (let k = n - (((n % 64) + 64) % 64); k < n; k++) {
    const p = pitchOf(k)
    if (p === 'play') { b = 0; s = 0; continue }
    if (p === 'ball') b++
    else if (p === 'foul') { if (s < 2) s++ }
    else s++
    if (b >= 4 || s >= 3) { b = 0; s = 0 }
  }
  COUNT.b = b; COUNT.s = s
  const p = pitchOf(n)
  COUNT.ended = p === 'play' || (p === 'ball' && b === 3) || ((p === 'strike' || p === 'swing') && s === 2)
  return COUNT
}

/** the pitcher, his back to us, in one of five poses: set, leg up, the stride (arm back), the ball away, the follow through */
function pitcher(g: G, pose: number, c: string, trim: string) {
  const x = 226
  const legs: number[][] = [
    [x - 6, 226, x - 9, 260, x + 6, 226, x + 9, 260],
    [x - 5, 226, x - 18, 214, x + 6, 226, x + 8, 260],
    [x - 6, 228, x - 14, 240, x + 6, 228, x + 15, 260],
    [x - 5, 230, x - 15, 242, x + 7, 230, x + 19, 254],
    [x - 5, 232, x - 15, 246, x + 7, 232, x + 22, 236],
  ]
  const l = legs[pose]
  limb(g, l[0], l[1], l[2], l[3], 10, PANTS)
  if (pose === 1) limb(g, l[2], l[3], x - 14, 234, 9, PANTS)
  limb(g, l[4], l[5], l[6], l[7], 10, PANTS)
  dot(g, pose === 1 ? x - 14 : l[2], pose === 1 ? 237 : l[3] + 2, 5, SHOE)
  dot(g, l[6], l[7] + 2, 5, SHOE)
  // (the body bends on as he throws)
  const lean = [0, 1, 2, 4, 4][pose], drop = [0, 0, 2, 6, 14][pose], top = 186 + drop
  box(g, x - 16 + lean, top, 32, 42 - drop / 2, 7, c)
  say(g, '18', x + lean, top + 18, { lang: 'en', px: 15, max: 26, align: 'center', color: trim, num: true })
  // (the arms: the glove's (our left), the ball's)
  const glove = [[x - 15, top + 6, x - 12, top + 28], [x - 14, top + 6, x - 4, top + 18], [x - 14, top + 6, x - 25, top - 2], [x - 14, top + 6, x - 13, top + 26], [x - 14, top + 6, x - 9, top + 28]][pose]
  const ball = [[x + 15, top + 6, x + 12, top + 28], [x + 14, top + 6, x + 4, top + 18], [x + 15, top + 6, x + 30, top - 22], [x + 15, top + 6, x + 12, top - 26], [x + 15, top + 6, x - 14, top + 32]][pose]
  limb(g, glove[0], glove[1], glove[2], glove[3], 7, c)
  limb(g, ball[0], ball[1], ball[2], ball[3], 7, c)
  if (pose === 2) dot(g, glove[2] - 2, glove[3] - 1, 4.5, MITT)
  dot(g, ball[2], ball[3], 2.6, SKIN)
  // (his neck, his cap from behind)
  g.fillStyle = SKIN; g.fillRect(x - 4 + lean, top - 6, 8, 7)
  dot(g, x + lean, top - 12, 9, c)
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 8 + lean, top - 8, 16, 2)
}
/** the batter (right-handed: on our right of the plate), standing in, the bat waggled; swinging; following through; running to first */
function batter(g: G, pose: 'stand' | 'waggle' | 'swing' | 'after' | 'run', c: string, run = 0, step = 0) {
  const x = pose === 'run' ? 286 - run : 286
  if (pose === 'run') {
    limb(g, x, 121, x - 6 + step * 8, 138, 5, PANTS)
    limb(g, x, 121, x + 6 - step * 8, 137, 5, PANTS)
  } else {
    limb(g, x, 121, pose === 'swing' ? x - 10 : x - 6, 138, 5, PANTS)
    limb(g, x, 121, x + 7, 138, 5, PANTS)
  }
  box(g, x - 7, 101, 14, 21, 4, c)
  if (pose === 'stand' || pose === 'waggle') {
    limb(g, x - 3, 105, x - 5, 106, 4, c)
    limb(g, x - 5, 105, x + 9, pose === 'stand' ? 82 : 84, 3, BAT)
  } else if (pose === 'swing') {
    limb(g, x - 4, 107, x - 12, 112, 4, c)
    limb(g, x - 12, 112, x - 42, 116, 3, BAT)
  } else if (pose === 'after') {
    limb(g, x + 2, 105, x + 8, 102, 4, c)
    limb(g, x + 8, 102, x + 22, 92, 3, BAT)
  } else {
    limb(g, x - 4, 106, x - 10 + step * 6, 114, 4, c)
  }
  dot(g, x, 95, 6, c)
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 7, 96, 14, 2)
}
function catcher(g: G, c: string, held: boolean) {
  box(g, 246, 110, 20, 18, 6, GEAR)
  box(g, 249, 112, 14, 13, 3, c)
  dot(g, 256, 106, 6, '#3a3f4a')
  dot(g, 260, 117, 4.5, MITT)
  if (held) dot(g, 260, 117, 1.8, '#ffffff')
}
function umpire(g: G, call: boolean) {
  box(g, 244, 98, 24, 15, 5, UMP)
  dot(g, 256, 93, 5, UMP)
  if (call) limb(g, 266, 101, 276, 82, 4, UMP)
}

/** the score's box, top left: each side's colour, name and runs (the side at bat marked), the inning, the runners, the outs, the count */
function scoreBox(g: G, now: GameNow, away: TvTeam, home: TvTeam, lang: Lang, count: { b: number; s: number } | null) {
  const words = scoreWords(now, { home, away, runs: [], halves: 18 }, lang)
  box(g, 8, 8, 226, 50, 5, 'rgba(10,14,24,0.86)')
  const rows: [TvTeam, string, number, boolean][] = [[away, words.away, now.away, now.top], [home, words.home, now.home, !now.top]]
  rows.forEach(([t, name, runs, up], i) => {
    const y = 20 + i * 24
    g.fillStyle = TV_TEAMS[t].colour; g.fillRect(14, y - 9, 6, 18)
    say(g, name, 26, y, { lang, px: 16, max: 64 })
    say(g, String(runs), 116, y, { lang, px: 18, max: 26, align: 'right', num: true })
    if (up && now.phase === 'live') poly(g, [10, y - 4, 13, y, 10, y + 4], '#f2c230')
  })
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(124, 12, 1, 42)
  say(g, words.inning, 179, 20, { lang, px: 14, max: 100, align: 'center', color: '#f2c230' })
  // (the bases: first at the right of the three, as they stand to the one at the plate)
  const on = now.bases
  for (const [k, bx, by] of [[0, 160, 44], [1, 151, 36], [2, 142, 44]] as const) {
    diamond(g, bx, by, 5)
    if (on[k]) { g.fillStyle = '#f2c230'; g.fill() } else { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2; g.stroke() }
  }
  for (let k = 0; k < 2; k++) {
    g.beginPath(); g.arc(176 + k * 10, 41, 3.4, 0, Math.PI * 2)
    if (k < now.outs) { g.fillStyle = '#e8473f'; g.fill() } else { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2; g.stroke() }
  }
  if (count) say(g, `${count.b}-${count.s}`, 226, 41, { lang: 'en', px: 14, max: 30, align: 'right', num: true })
}

/** the line score between halves (and as it ends): each side's runs inning by inning, and in all */
function lineScore(g: G, day: number, halves: number, title: string, lang: Lang) {
  const game = ballGame(day)
  box(g, 52, 66, 408, 150, 8, 'rgba(8,12,22,0.9)')
  say(g, title, 256, 86, { lang, px: 17, max: 380, align: 'center', color: '#f2c230' })
  for (let i = 0; i < 9; i++) say(g, String(i + 1), 170 + i * 25, 112, { lang: 'en', px: 13, max: 20, align: 'center', color: '#9fb0c8', num: true })
  say(g, 'R', 428, 112, { lang: 'en', px: 13, max: 20, align: 'center', color: '#9fb0c8', num: true })
  const sides: [TvTeam, number][] = [[game.away, 0], [game.home, 1]]
  for (const [t, side] of sides) {
    const y = 140 + side * 34
    g.fillStyle = TV_TEAMS[t].colour; g.fillRect(64, y - 12, 8, 24)
    say(g, TV_TEAMS[t].short[lang], 80, y, { lang, px: 17, max: 74 })
    let all = 0
    for (let i = 0; i < 9; i++) {
      const h = i * 2 + side
      // (not played yet: blank; over, the home side's ninth not needed: an X, as the board has it)
      if (h >= halves) { if (halves === game.halves && i === 8) say(g, 'X', 170 + i * 25, y, { lang: 'en', px: 15, max: 20, align: 'center', color: '#9fb0c8', num: true }); continue }
      all += game.runs[h]
      say(g, String(game.runs[h]), 170 + i * 25, y, { lang: 'en', px: 16, max: 20, align: 'center', num: true })
    }
    say(g, String(all), 428, y, { lang: 'en', px: 18, max: 28, align: 'center', color: '#f2c230', num: true })
  }
  say(g, TV_WORDS[lang].park, 256, 200, { lang, px: 13, max: 380, align: 'center', color: '#9fb0c8' })
}

function drawGame(g: G, day: number, minute: number, t: number, lang: Lang) {
  const game = ballGame(day), now = gameAt(day, minute)
  const into = sessionMinute(minute) - TV_TIMES.firstPitch, half = TV_TIMES.inning / 2
  const h = Math.floor(into / half), u = (into - h * half) / half
  g.drawImage(painted('field', paintField), 0, 0, W, H)
  // (the crowd's few flashes and waves: another few each frame)
  const f = Math.floor(t * 4)
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,0.75)' : '#f2c230'; g.fillRect(Math.floor(unit2(f, i) * W), 4 + Math.floor(unit2(f, i + 40) * 58), 3, 3) }
  const fielding = now.top ? game.home : game.away, batting = now.top ? game.away : game.home
  const fc = TV_TEAMS[fielding].colour, ft = TV_TEAMS[fielding].trim, bc = TV_TEAMS[batting].colour
  if (now.phase === 'final' || u < LINE_SCORE) {
    // (between halves, and once it's over: the line score over the field)
    const title = now.phase === 'final' ? TV_WORDS[lang].final : scoreWords(now, game, lang).inning
    lineScore(g, day, now.phase === 'final' ? game.halves : h, title, lang)
    scoreBox(g, now, game.away, game.home, lang, null)
    liveTag(g, lang)
    mark(g)
    return
  }
  // ---- the pitch, in poses: n the pitch, k its frame (0..23)
  const n = Math.floor(t / PITCH_S), k = f - n * PITCH_F
  const p = pitchOf(n), c = countBefore(n)
  const swung = p === 'swing' || p === 'foul' || p === 'play'
  umpire(g, (p === 'strike' || p === 'swing') && k >= 12 && k < 17)
  catcher(g, fc, k >= 11 && k < 18 && p !== 'foul' && p !== 'play')
  if (p === 'play' && k >= 12 && k < 20) batter(g, 'run', bc, (k - 11) * 11, k % 2)
  else if (swung && k === 11) batter(g, 'swing', bc)
  else if (swung && k >= 12 && k < 16) batter(g, 'after', bc)
  else if (p === 'play' && k >= 20) { /* (gone to first) */ }
  else batter(g, (k >> 1) % 2 && k < 8 ? 'waggle' : 'stand', bc)
  const pose = k < 6 ? 0 : k < 8 ? 1 : k < 9 ? 2 : k < 10 ? 3 : k < 16 ? 4 : 0
  pitcher(g, pose, fc, ft)
  // (the ball: from the hand, smaller as it goes to the plate (in the catcher's mitt, he has it); struck, up and back (a foul) or out toward us
  // (in play))
  if (k === 9) dot(g, 238, 162, 2.6, '#ffffff')
  else if (k === 10) dot(g, 248, 140, 2.2, '#ffffff')
  else if (p === 'foul' && k >= 11 && k < 14) dot(g, 262 + (k - 11) * 14, 112 - (k - 11) * 34, 2, '#ffffff')
  else if (p === 'play' && k >= 11 && k < 15) dot(g, 252 - (k - 11) * 46, 128 + (k - 11) * 40, 2.2 + (k - 11) * 0.9, '#ffffff')
  // (its speed, as the radar had it, once it's away)
  if (k >= 10 && k < 21) {
    box(g, 404, 246, 96, 28, 5, 'rgba(10,14,24,0.86)')
    say(g, `${speedOf(n)} km/h`, 452, 260.5, { lang: 'en', px: 17, max: 86, align: 'center', num: true })
  }
  // (the count as the pitch comes; after it, its new count (a batter's turn ended on it: the count as it stood, till the next comes up))
  scoreBox(g, now, game.away, game.home, lang, k >= 12 && !c.ended ? countAfter(p, c) : c)
  liveTag(g, lang)
  mark(g)
}
const AFTER = { b: 0, s: 0 }
function countAfter(p: Pitch, c: { b: number; s: number }) {
  AFTER.b = c.b + (p === 'ball' ? 1 : 0)
  AFTER.s = p === 'strike' || p === 'swing' ? c.s + 1 : p === 'foul' ? Math.min(2, c.s + 1) : c.s
  return AFTER
}

// ------------------------------------------------------------------------------------------------ before the first pitch
function paintStadium(g: G) {
  const sky = g.createLinearGradient(0, 0, 0, 130)
  sky.addColorStop(0, '#2b3a6b'); sky.addColorStop(0.6, '#c9787a'); sky.addColorStop(1, '#f0b06a')
  g.fillStyle = sky; g.fillRect(0, 0, W, 130)
  g.fillStyle = '#20263a'
  g.beginPath(); g.moveTo(0, 100); g.quadraticCurveTo(256, 54, W, 100); g.lineTo(W, 158); g.lineTo(0, 158); g.closePath(); g.fill()
  for (let i = 0; i < 520; i++) {
    const x = unit2(i, 61) * W, rim = 100 - 23 * (1 - ((x - 256) / 256) ** 2)
    g.fillStyle = CROWD[Math.floor(unit2(i, 63) * CROWD.length)]
    g.fillRect(x, rim + 4 + unit2(i, 62) * (150 - rim), 3, 3)
  }
  g.fillStyle = '#3f8f3c'; g.fillRect(0, 158, W, H - 158)
  for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 158 + k * 22, W, 11) }
  poly(g, [256, 286, 380, 222, 256, 170, 132, 222], '#b8824f')
  poly(g, [256, 268, 348, 222, 256, 184, 164, 222], '#46973f')
  dot(g, 256, 224, 11, '#b8824f')
  for (const [x, y] of [[372, 222], [256, 174], [140, 222]]) { g.fillStyle = '#f6f6f2'; g.fillRect(x - 3, y - 3, 6, 6) }
  poly(g, [251, 279, 261, 279, 261, 282, 256, 285, 251, 282], '#f6f6f2')
  // (the light towers on the stands' rim, their heads bright)
  for (const [x, y] of [[38, 74], [150, 46], [362, 46], [474, 74]]) {
    g.fillStyle = '#2c3348'; g.fillRect(x - 2, y, 4, 40)
    const glow = g.createRadialGradient(x, y - 6, 2, x, y - 6, 30)
    glow.addColorStop(0, 'rgba(255,250,220,0.9)'); glow.addColorStop(1, 'rgba(255,250,220,0)')
    g.fillStyle = glow; g.fillRect(x - 30, y - 36, 60, 60)
    box(g, x - 12, y - 12, 24, 10, 2, '#fffbe6')
  }
}
/** where the two playing catch stand (their feet): on the grass between the stands' foot (158) and the card's top (188), their caps clear
 * of the dark stands */
const CATCH: readonly (readonly [number, number])[] = [[150, 182], [206, 179]]
function drawPregame(g: G, day: number, t: number, lang: Lang) {
  const game = ballGame(day), w = TV_WORDS[lang]
  g.drawImage(painted('stadium', paintStadium), 0, 0, W, H)
  // (two of them playing catch on the grass in front of the stands, over the night's card: the ball looping from one's hand to the other's)
  const f = Math.floor(t * 4) % 12, u = f < 6 ? f / 6 : (12 - f) / 6, c = TV_TEAMS[game.home].colour
  for (const [x, y] of CATCH) { limb(g, x, y - 4, x, y + 6, 4, PANTS); box(g, x - 4, y - 16, 8, 12, 3, c); dot(g, x, y - 20, 3.4, c) }
  const [a, b] = CATCH, x0 = a[0] + 6, y0 = a[1] - 13, x1 = b[0] - 6, y1 = b[1] - 13
  dot(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 18 * Math.sin(Math.PI * u), 2, '#ffffff')
  // (the night's game: the two sides in their colours, where and when)
  box(g, 34, 188, 444, 76, 8, 'rgba(8,12,22,0.86)')
  for (const [t2, x] of [[game.away, 44], [game.home, 298]] as const) {
    box(g, x, 196, 170, 34, 5, TV_TEAMS[t2].colour)
    say(g, TV_TEAMS[t2].long[lang], x + 85, 213.5, { lang, px: 20, max: 156, align: 'center', color: TV_TEAMS[t2].trim })
  }
  say(g, 'VS', 256, 213.5, { lang: 'en', px: 20, max: 60, align: 'center', color: '#f2c230', num: true })
  say(g, `${w.park}  ${w.firstPitch(clockText(TV_TIMES.firstPitch))}`, 256, 247, { lang, px: 15, max: 420, align: 'center', color: '#dfe6f2' })
  box(g, 14, 12, 120, 22, 4, 'rgba(10,14,24,0.7)')
  say(g, w.shows.pregame, 74, 23.5, { lang, px: 13, max: 110, align: 'center' })
  liveTag(g, lang)
  mark(g)
}

// ------------------------------------------------------------------------------------------------ the news
type Studio = 'late' | 'morning' | 'midday' | 'evening' | 'sports'
const STUDIO: Record<Studio, { top: string; foot: string; panel: string; bar: string; suit: string; hair: string; long: boolean }> = {
  late: { top: '#0a1430', foot: '#1a3768', panel: 'rgba(90,140,230,0.16)', bar: '#b3202a', suit: '#1d2433', hair: '#1a1410', long: false },
  morning: { top: '#2f6aa6', foot: '#a9cdea', panel: 'rgba(255,255,255,0.2)', bar: '#1d5fae', suit: '#e8e2d6', hair: '#2a1c14', long: true },
  midday: { top: '#4b2a22', foot: '#b8743f', panel: 'rgba(255,220,180,0.16)', bar: '#1d5fae', suit: '#a8282e', hair: '#1e1612', long: true },
  evening: { top: '#1d2f52', foot: '#5b7fae', panel: 'rgba(190,215,255,0.16)', bar: '#b3202a', suit: '#2c4a72', hair: '#20160f', long: true },
  sports: { top: '#0c2622', foot: '#1e5e4e', panel: 'rgba(120,220,180,0.14)', bar: '#18805a', suit: '#24493f', hair: '#14100c', long: false },
}
function paintStudio(g: G, k: Studio) {
  const s = STUDIO[k], sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, s.top); sky.addColorStop(1, s.foot)
  g.fillStyle = sky; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 9; i++) { g.fillStyle = s.panel; g.fillRect(i * 62 + 10, 0, 22, H) }
  if (k === 'late') {
    // (the city at night on the wall behind: its towers, their lit windows)
    for (let i = 0; i < 16; i++) {
      const x = i * 33, h = 40 + unit2(i, 71) * 70
      g.fillStyle = 'rgba(20,30,60,0.85)'; g.fillRect(x, 176 - h, 30, h)
      for (let j = 0; j < 12; j++) if (unit2(i * 17 + j, 72) < 0.45) { g.fillStyle = 'rgba(255,220,140,0.55)'; g.fillRect(x + 4 + (j % 3) * 8, 182 - h + Math.floor(j / 3) * 10, 4, 4) }
    }
  }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 236, W, 16)
}
/** the one reading the news: their shoulders, face and hair; the mouth open or shut as they speak, a blink now and then. Sat high enough
 * that their shoulders and chest show over the lower third (`RISE` dots up from where the face was first drawn: only the head showed over it) */
const RISE = 24
function anchor(g: G, k: Studio, f: number) {
  const s = STUDIO[k], x = 140
  g.save()
  g.translate(0, -RISE)
  if (s.long) { g.fillStyle = s.hair; rr(g, x - 27, 122, 54, 84, 18); g.fill() }
  g.fillStyle = s.suit
  g.beginPath(); g.moveTo(x - 72, H + RISE); g.lineTo(x - 58, 206); g.quadraticCurveTo(x, 186, x + 58, 206); g.lineTo(x + 72, H + RISE); g.closePath(); g.fill()
  poly(g, [x - 12, 196, x + 12, 196, x, 222], '#f4f2ee')
  if (!s.long) poly(g, [x - 3, 200, x + 3, 200, x + 4, 222, x, 228, x - 4, 222], k === 'sports' ? '#f2c230' : '#a8282e')
  g.fillStyle = SKIN; g.fillRect(x - 8, 172, 16, 26)
  oval(g, x, 152, 22, 26, SKIN)
  g.fillStyle = s.hair
  g.beginPath(); g.ellipse(x, 140, 23, 17, 0, Math.PI, Math.PI * 2); g.fill()
  if (!s.long) { g.fillRect(x - 23, 136, 5, 14); g.fillRect(x + 18, 136, 5, 14) }
  const blink = f % 13 === 0
  if (blink) { limb(g, x - 11, 152, x - 5, 152, 2, '#3a2a22'); limb(g, x + 5, 152, x + 11, 152, 2, '#3a2a22') }
  else { oval(g, x - 8, 152, 2.4, 3, '#2a1e18'); oval(g, x + 8, 152, 2.4, 3, '#2a1e18') }
  limb(g, x - 12, 145, x - 5, 144, 2, s.hair); limb(g, x + 5, 144, x + 12, 145, 2, s.hair)
  if (unit2(f, 5) < 0.55) oval(g, x, 167, 4.5, 2.8, '#7a3a34')
  else limb(g, x - 5, 167, x + 5, 167, 2, '#7a3a34')
  g.restore()
}

const PIC = { w: 224, h: 126 }
function paintPicture(g: G, pic: TvPicture, sky: ForecastSky) {
  const { w, h } = PIC
  const grad = (a: string, b: string, y1 = h) => { const s = g.createLinearGradient(0, 0, 0, y1); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, w, y1) }
  if (pic === 'harbour') {
    grad('#f2b6a0', '#9cc8e8', 70)
    g.fillStyle = '#2e6f9e'; g.fillRect(0, 70, w, h - 70)
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(14 + i * 36, 86 + (i % 2) * 14, 22, 2) }
    for (const [x, c] of [[40, '#f4f4f0'], [110, '#2f5fa8'], [170, '#c23a2c']] as const) {
      poly(g, [x - 26, 66, x + 26, 66, x + 18, 80, x - 18, 80], c)
      box(g, x - 8, 52, 18, 14, 2, '#f4f4f0')
      g.fillStyle = '#3a3a3a'; g.fillRect(x + 12, 30, 2, 36)
    }
    for (const [x, y] of [[60, 24], [150, 18], [180, 32]]) { g.strokeStyle = '#3a3a48'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 5, y - 2); g.lineTo(x, y + 1); g.lineTo(x + 5, y - 2); g.stroke() }
  } else if (pic === 'market') {
    grad('#120f26', '#2a2040')
    for (let i = 0; i < 18; i++) dot(g, 6 + i * 13, 22 + 6 * Math.sin(i * 0.9), 2.4, '#ffd67a')
    g.strokeStyle = 'rgba(255,214,122,0.4)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 18; i++) g.lineTo(6 + i * 13, 22 + 6 * Math.sin(i * 0.9)); g.stroke()
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 56
      for (let j = 0; j < 5; j++) { g.fillStyle = j % 2 ? '#f4efe4' : ['#c23a2c', '#d9a326', '#2f7f5a', '#c23a2c'][i]; g.fillRect(x + j * 10, 50, 10, 14) }
      g.fillStyle = '#5a3a24'; g.fillRect(x, 64, 50, 34)
      box(g, x + 6, 70, 38, 12, 3, '#ffcf6a')
    }
    for (let i = 0; i < 7; i++) { const x = 14 + i * 31; oval(g, x, 108, 8, 14, '#0c0a18'); dot(g, x, 92, 6, '#0c0a18') }
  } else if (pic === 'rubbish') {
    grad('#e9a36a', '#7a8fb0', 80)
    g.fillStyle = '#5a5e66'; g.fillRect(0, 80, w, h - 80)
    g.fillStyle = '#e8e4d8'; for (let i = 0; i < 6; i++) g.fillRect(i * 40 + 6, 100, 22, 3)
    box(g, 40, 40, 110, 46, 5, '#eef2f2')
    box(g, 150, 52, 42, 34, 5, '#5fa8c8')
    g.fillStyle = '#3a4a5a'; g.fillRect(158, 58, 26, 12)
    g.fillStyle = '#2f5fa8'; g.fillRect(40, 64, 110, 5)
    for (const x of [62, 128, 172]) { dot(g, x, 88, 9, '#1c1e24'); dot(g, x, 88, 4, '#8a8e96') }
    dot(g, 22, 70, 5, '#2a2a30'); box(g, 17, 75, 10, 18, 3, '#4a6a9a'); box(g, 24, 80, 10, 10, 2, '#e8e4d8')
  } else if (pic === 'road') {
    grad('#0e1426', '#1e2a44', 60)
    poly(g, [90, 60, 134, 60, w, h, 0, h], '#3a3d44')
    g.fillStyle = '#e8e4d8'; for (let i = 0; i < 5; i++) { const y = 66 + i * 12 + i * i * 2; g.fillRect(111 - i, y, 2 + i * 0.6, 6 + i * 2) }
    for (const [x, y, s] of [[60, 100, 1], [160, 100, 1], [84, 78, 0.6], [140, 78, 0.6]]) poly(g, [x - 7 * s, y, x + 7 * s, y, x + 2 * s, y - 20 * s, x - 2 * s, y - 20 * s], '#ee7a22')
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f4f4f0' : '#c8262c'; g.fillRect(70 + i * 14, 104, 14, 7) }
    for (const [x, c] of [[104, '#ffeeb0'], [118, '#ffeeb0'], [96, '#ff5a4a']] as const) dot(g, x, 64, 2, c)
  } else if (pic === 'train') {
    grad('#7fb4e6', '#d8e8f4', 90)
    for (let i = 0; i < 9; i++) { const hh = 26 + unit2(i, 81) * 40; g.fillStyle = '#a9b8c8'; g.fillRect(i * 26, 90 - hh, 22, hh) }
    g.fillStyle = '#8a8e96'; g.fillRect(0, 88, w, 8)
    for (const x of [30, 120, 200]) g.fillRect(x, 96, 10, 30)
    box(g, 10, 54, 204, 32, 8, '#f4f4f0')
    g.fillStyle = '#c8332c'; g.fillRect(10, 76, 204, 5)
    for (let i = 0; i < 9; i++) box(g, 20 + i * 21, 60, 14, 11, 2, '#3a4a5a')
  } else if (pic === 'temple') {
    grad('#9cc8e8', '#e8f0f4', 80)
    for (const [x, r] of [[16, 30], [52, 24], [176, 26], [210, 32]] as const) dot(g, x, 66, r, '#4f8a56')
    // (the hall behind: its copper roof swept out at the eaves, the crossed finials on its ridge, white walls)
    g.fillStyle = '#efe6d2'; g.fillRect(74, 66, 76, 40)
    g.fillStyle = '#6a3a26'; for (const x of [74, 98, 122, 146]) g.fillRect(x, 66, 4, 40)
    g.fillStyle = '#5f9484'
    g.beginPath(); g.moveTo(56, 70); g.quadraticCurveTo(78, 62, 90, 42); g.lineTo(134, 42); g.quadraticCurveTo(146, 62, 168, 70); g.closePath(); g.fill()
    limb(g, 88, 34, 96, 44, 3, '#d9a326'); limb(g, 96, 34, 88, 44, 3, '#d9a326'); limb(g, 128, 34, 136, 44, 3, '#d9a326'); limb(g, 136, 34, 128, 44, 3, '#d9a326')
    g.fillStyle = '#b4ab98'; g.fillRect(0, 106, w, h - 106)
    poly(g, [98, 106, 126, 106, 146, h, 78, h], '#d8d0be')
    // (the gate, and the fair's lanterns either side)
    poly(g, [52, 50, 58, 50, 56, h - 6, 48, h - 6], '#d8402c'); poly(g, [166, 50, 172, 50, 176, h - 6, 168, h - 6], '#d8402c')
    g.fillStyle = '#d8402c'; g.fillRect(44, 58, 136, 7)
    g.beginPath(); g.moveTo(30, 38); g.quadraticCurveTo(112, 50, 194, 38); g.lineTo(191, 49); g.quadraticCurveTo(112, 59, 33, 49); g.closePath(); g.fill()
    g.strokeStyle = '#2a2430'; g.lineWidth = 3; g.beginPath(); g.moveTo(29, 38); g.quadraticCurveTo(112, 50, 195, 38); g.stroke()
    for (const x of [12, 30, 194, 212]) { oval(g, x, 86, 7, 9, '#f4f0e6'); g.fillStyle = '#d8262c'; g.fillRect(x - 7, 84, 14, 4); g.fillStyle = '#2a2430'; g.fillRect(x - 4, 76, 8, 2); g.fillRect(x - 4, 94, 8, 2) }
  } else if (pic === 'bento') {
    grad('#d8c8a8', '#b8a888')
    box(g, 32, 12, 160, 102, 8, '#1c1c20')
    box(g, 38, 18, 148, 90, 6, '#9c2a22')
    box(g, 44, 24, 62, 78, 5, '#f4f2ea')
    dot(g, 74, 62, 5, '#c8262c')
    poly(g, [112, 40, 176, 32, 180, 62, 118, 70], '#c8783a')
    g.strokeStyle = '#6a3a1a'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(124 + i * 14, 38 - i); g.lineTo(130 + i * 14, 66 - i); g.stroke() }
    box(g, 114, 76, 30, 24, 3, '#f2c94a')
    oval(g, 164, 88, 16, 11, '#4a9a3a')
  } else if (pic === 'ballpark') {
    g.drawImage(painted('stadium', paintStadium), 0, 0, W * PIX, H * PIX, 0, 0, w, h)
  } else {
    grad('#4a8ad0', '#9cc8f0')
    skyIcon(g, sky, w / 2, h / 2, 40, 0)
  }
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3)
}

function drawNews(g: G, day: number, minute: number, t: number, lang: Lang, show: TvShow) {
  const k: Studio = show === 'sports' ? 'sports' : newsOf(minute)
  const f = Math.floor(t * 4), s = STUDIO[k], w = TV_WORDS[lang]
  g.drawImage(painted(`studio-${k}`, (c) => paintStudio(c, k)), 0, 0, W, H)
  anchor(g, k, f)
  // (what it's about: the sports news the night's result; the news its headlines one after another, the ball game's and the weather among them)
  const now = headlineOn(day, minute, lang)
  const fc = forecastFor(day, minute), sky = forecastOf(fc.day).sky
  const b = businessDay(day, minute)
  if (now.pic === 'ballpark' && gameAt(b, minute).phase === 'final') finalCard(g, b, lang)
  else g.drawImage(painted(`pic-${now.pic}-${now.pic === 'weather' ? sky : ''}`, (c) => paintPicture(c, now.pic, sky), PIC.w, PIC.h), 270, 44, PIC.w, PIC.h)
  // (the lower third: the programme's tag over the headline's bar)
  const name = showName(show, minute, lang)
  g.font = `700 14px ${FACE[lang]}`
  const tagW = Math.min(200, g.measureText(name).width + 20)
  box(g, 16, 180, tagW, 18, 3, '#f2c230')
  say(g, name, 16 + tagW / 2, 189.5, { lang, px: 14, max: tagW - 12, align: 'center', color: '#1a1a1a' })
  g.fillStyle = s.bar; g.fillRect(16, 198, 480, 34)
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(16, 198, 480, 3)
  say(g, now.text, 28, 215.5, { lang, px: 21, max: 456 })
  // (the time, top left; the ticker's strip and its label, under it all)
  box(g, 14, 12, 66, 22, 4, 'rgba(0,0,0,0.45)')
  say(g, clockText(minute), 47, 23.5, { lang: 'en', px: 15, max: 58, align: 'center', num: true })
  g.fillStyle = '#0b1630'; g.fillRect(0, H - TICK_ROWS, W, TICK_ROWS)
  g.fillStyle = '#f2c230'; g.fillRect(0, H - TICK_ROWS, Math.round(W * TICK_LABEL), TICK_ROWS)
  say(g, w.flash, (W * TICK_LABEL) / 2, H - TICK_ROWS / 2 + 0.5, { lang, px: 16, max: W * TICK_LABEL - 10, align: 'center', color: '#1a1a1a' })
  mark(g)
}
/** the night's result, over the newsreader's shoulder */
function finalCard(g: G, day: number, lang: Lang) {
  const game = ballGame(day), now = gameAt(day, 36 * 60)
  box(g, 270, 44, PIC.w, PIC.h, 6, '#0c1424')
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(271.5, 45.5, PIC.w - 3, PIC.h - 3)
  say(g, TV_WORDS[lang].final, 382, 64, { lang, px: 15, max: 200, align: 'center', color: '#f2c230' })
  for (const [t, runs, x] of [[game.away, now.away, 326], [game.home, now.home, 438]] as const) {
    box(g, x - 46, 80, 92, 26, 4, TV_TEAMS[t].colour)
    say(g, TV_TEAMS[t].short[lang], x, 93.5, { lang, px: 16, max: 84, align: 'center', color: TV_TEAMS[t].trim })
    say(g, String(runs), x, 134, { lang: 'en', px: 34, max: 80, align: 'center', num: true })
  }
  say(g, ':', 382, 132, { lang: 'en', px: 30, max: 20, align: 'center', num: true })
}

// ------------------------------------------------------------------------------------------------ the weather
// (item 2038: the shop's part of the world, Osaka and what's round it (it was Taiwan's map): the coasts by longitude and latitude, the land going on past the map's edges)
type Coast = readonly (readonly [number, number])[]
/** from the north coast round by the bay of Ise, the Kii peninsula, Osaka's own bay and on west along the Inland Sea */
const KINKI: Coast = [
  [133.6, 35.52], [134.22, 35.54], [134.42, 35.63], [134.76, 35.66], [135.02, 35.69], [135.22, 35.78], [135.29, 35.67], [135.2, 35.55], [135.33, 35.49], [135.44, 35.56],
  [135.62, 35.52], [135.74, 35.51], [135.9, 35.61], [136.06, 35.66], [135.97, 35.8], [136.0, 36.3], [137.6, 36.3], [137.6, 34.72], [136.98, 34.8], [136.85, 35.05],
  [136.65, 34.95], [136.53, 34.72], [136.62, 34.59], [136.87, 34.47], [136.9, 34.27], [136.6, 34.24], [136.26, 34.06], [136.1, 33.88], [135.98, 33.7], [135.94, 33.57],
  [135.76, 33.44], [135.5, 33.54], [135.34, 33.68], [135.36, 33.77], [135.08, 33.89], [135.17, 34.03], [135.13, 34.2], [135.06, 34.28], [135.14, 34.32], [135.32, 34.44],
  [135.45, 34.58], [135.42, 34.68], [135.2, 34.68], [135.02, 34.64], [134.82, 34.72], [134.62, 34.77], [134.38, 34.73], [134.0, 34.6], [133.6, 34.5],
]
const AWAJI: Coast = [[135.02, 34.6], [134.95, 34.5], [134.91, 34.35], [134.95, 34.27], [134.82, 34.19], [134.66, 34.24], [134.74, 34.35], [134.84, 34.46], [134.94, 34.57]]
const SHIKOKU: Coast = [[133.6, 34.24], [134.0, 34.36], [134.3, 34.3], [134.5, 34.23], [134.64, 34.23], [134.6, 34.07], [134.75, 33.83], [134.52, 33.7], [134.3, 33.53], [134.18, 33.26], [133.6, 33.5]]
const BIWA: Coast = [[136.12, 35.5], [136.25, 35.39], [136.22, 35.28], [136.07, 35.18], [135.95, 35.08], [135.89, 35.0], [135.92, 35.13], [136.02, 35.26], [136.04, 35.39]]
/** the hills: the Kii mountains', and those between the two seas */
const RIDGES: readonly Coast[] = [[[136.05, 34.42], [135.92, 34.15], [135.72, 33.88]], [[134.0, 35.28], [134.6, 35.22], [135.15, 35.24], [135.55, 35.32]]]
const mapX = (lon: number) => 12 + (lon - 134.2) * 68, mapY = (lat: number) => 46 + (35.9 - lat) * 83
const OSAKA = { x: mapX(135.5), y: mapY(34.69) }
function paintWeather(g: G) {
  const sky = g.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#1c5aa0'); sky.addColorStop(1, '#0d2f5e')
  g.fillStyle = sky; g.fillRect(0, 0, W, H)
  g.fillStyle = '#0a2244'; g.fillRect(0, 0, W, 40)
  g.fillStyle = '#f2c230'; g.fillRect(0, 40, W, 2)
  const line = (of: Coast, dx = 0, dy = 0) => of.forEach(([lon, lat], i) => (i ? g.lineTo(mapX(lon) + dx, mapY(lat) + dy) : g.moveTo(mapX(lon) + dx, mapY(lat) + dy)))
  const outline = (of: Coast, dx: number, dy: number) => { g.beginPath(); line(of, dx, dy); g.closePath() }
  // (kept to its side of the picture, the words' panel by it)
  g.save(); g.beginPath(); g.rect(0, 42, 200, H - 42); g.clip()
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const land of [KINKI, SHIKOKU, AWAJI]) { outline(land, 3, 4); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fill() }
  for (const land of [KINKI, SHIKOKU, AWAJI]) { outline(land, 0, 0); g.fillStyle = '#d6ead0'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke() }
  g.strokeStyle = 'rgba(80,130,80,0.45)'; g.lineWidth = 9
  for (const hills of RIDGES) { g.beginPath(); line(hills); g.stroke() }
  outline(BIWA, 0, 0); g.fillStyle = '#3f83bf'; g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke()
  g.restore()
  g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(206, 52, 296, 224)
}
function sun(g: G, x: number, y: number, r: number, f: number) {
  g.strokeStyle = '#ffcf3f'; g.lineWidth = Math.max(2, r * 0.12); g.lineCap = 'round'
  const a0 = (f % 2) * (Math.PI / 8)
  for (let i = 0; i < 8; i++) { const a = a0 + (i * Math.PI) / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); g.stroke() }
  dot(g, x, y, r * 0.46, '#ffcf3f')
}
function cloud(g: G, x: number, y: number, r: number, c: string) {
  dot(g, x - r * 0.42, y + r * 0.05, r * 0.36, c)
  dot(g, x + 0.02 * r, y - r * 0.16, r * 0.5, c)
  dot(g, x + r * 0.46, y + r * 0.08, r * 0.34, c)
  box(g, x - r * 0.78, y + r * 0.02, r * 1.56, r * 0.4, r * 0.2, c)
}
function drops(g: G, x: number, y: number, r: number, f: number, n: number) {
  g.strokeStyle = '#7fc4ff'; g.lineWidth = Math.max(2, r * 0.09); g.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const dx = (i - (n - 1) / 2) * r * 0.36, dy = ((f + i * 2) % 4) * r * 0.1
    g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx - r * 0.08, y + dy + r * 0.22); g.stroke()
  }
}
function skyIcon(g: G, sky: ForecastSky, x: number, y: number, r: number, f: number) {
  if (sky === 'clear') { sun(g, x, y, r, f); return }
  // (item 1686: the typhoon's mark, its two arms turning as the frames go, over a dark cloud, the rain from it blown over)
  if (sky === 'typhoon') {
    const a0 = -(f % 8) * (Math.PI / 4), cx = x + r * 0.36, cy = y - r * 0.36
    g.strokeStyle = '#ff6a5a'; g.lineWidth = Math.max(2, r * 0.12); g.lineCap = 'round'
    g.beginPath(); g.arc(cx, cy, r * 0.2, 0, Math.PI * 2); g.stroke()
    for (const k of [0, Math.PI]) { g.beginPath(); g.arc(cx, cy, r * 0.4, a0 + k, a0 + k + Math.PI * 0.5); g.stroke() }
    cloud(g, x - r * 0.08, y + r * 0.1, r, '#97a3b3')
    g.strokeStyle = '#7fc4ff'; g.lineWidth = Math.max(2, r * 0.09)
    for (let i = 0; i < 5; i++) { const dx = (i - 2) * r * 0.34, dy = ((f + i * 2) % 4) * r * 0.08; g.beginPath(); g.moveTo(x + dx, y + r * 0.6 + dy); g.lineTo(x + dx - r * 0.24, y + r * 0.82 + dy); g.stroke() }
    return
  }
  // (item 1707: a thunderstorm's: a dark cloud, a bolt from it flickering on and off with the frames, rain either side)
  if (sky === 'thunder') {
    cloud(g, x - r * 0.08, y + r * 0.1, r, '#8d98a8')
    drops(g, x - r * 0.08, y + r * 0.62, r, f, 4)
    if (f % 4 !== 3) {
      g.fillStyle = f % 4 === 0 ? '#fff3a0' : '#ffd23f'
      g.beginPath(); g.moveTo(x + r * 0.02, y + r * 0.36); g.lineTo(x - r * 0.24, y + r * 0.78); g.lineTo(x - r * 0.04, y + r * 0.76)
      g.lineTo(x - r * 0.18, y + r * 1.1); g.lineTo(x + r * 0.2, y + r * 0.62); g.lineTo(x + r * 0.0, y + r * 0.64); g.lineTo(x + r * 0.16, y + r * 0.36); g.closePath(); g.fill()
    }
    return
  }
  if (sky !== 'rain') sun(g, x + r * 0.38, y - r * 0.34, r * 0.62, f)
  cloud(g, x - r * 0.08, y + r * 0.1, r, sky === 'rain' ? '#b9c3d0' : '#eef2f7')
  if (sky === 'shower') drops(g, x - r * 0.08, y + r * 0.62, r, f, 3)
  if (sky === 'rain') drops(g, x - r * 0.08, y + r * 0.62, r, f, 5)
}
function drawWeather(g: G, day: number, minute: number, t: number, lang: Lang) {
  const at = forecastFor(day, minute), f = forecastOf(at.day), w = forecastWords(f, at.tomorrow, lang)
  const fr = Math.floor(t * 4)
  g.drawImage(painted('weather', paintWeather), 0, 0, W, H)
  say(g, w.title, 18, 21, { lang, px: 19, max: 180 })
  // (Osaka on the map: its dot, a ring going out from it; the day's sky over the bay by it)
  const ring = 4 + (fr % 4) * 3
  g.strokeStyle = `rgba(255,255,255,${(0.8 - (fr % 4) * 0.2).toFixed(2)})`; g.lineWidth = 1.5
  g.beginPath(); g.arc(OSAKA.x, OSAKA.y, ring, 0, Math.PI * 2); g.stroke()
  dot(g, OSAKA.x, OSAKA.y, 3.5, '#e8473f')
  skyIcon(g, f.sky, OSAKA.x - 34, OSAKA.y + 12, 16, fr)
  say(g, w.city, OSAKA.x + 10, OSAKA.y - 4, { lang, px: 13, max: 48, edge: 'rgba(8,24,52,0.9)' })
  // (the panel: the day, the city, the sky's picture big, the temperatures, the sky in words, the rain's chance, when a shower comes)
  say(g, `${w.when}  ${w.date}`, 218, 70, { lang, px: 24, max: 276 })
  say(g, w.city, 218, 102, { lang, px: 22, max: 120, color: '#ffe08a' })
  skyIcon(g, f.sky, 268, 166, 42, fr)
  const temp = say(g, w.temp, 330, 150, { lang: 'en', px: 38, max: 120, num: true })
  g.strokeStyle = '#ffffff'; g.lineWidth = 2.5
  g.beginPath(); g.arc(330 + temp + 7, 138, 4.5, 0, Math.PI * 2); g.stroke()
  say(g, 'C', 330 + temp + 13, 146, { lang: 'en', px: 22, max: 20, num: true })
  say(g, w.sky, 330, 192, { lang, px: 20, max: 166 })
  say(g, w.rainLabel, 218, 234, { lang, px: 17, max: 104, color: '#cfe3ff' })
  say(g, w.rain, 330, 234, { lang: 'en', px: 28, max: 100, color: '#8fd0ff', num: true })
  if (w.shower) say(g, w.shower, 218, 264, { lang, px: 16, max: 276, color: '#ffe08a' })
  mark(g)
}

// ------------------------------------------------------------------------------------------------ off, and what's on
/** off: the dark glass, the room's light lying across its upper corner */
export function drawOff(g: G) {
  g.fillStyle = '#0b0f17'; g.fillRect(0, 0, W, H)
  const s = g.createLinearGradient(0, 0, W, H)
  s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.24, 'rgba(255,255,255,0.07)'); s.addColorStop(0.38, 'rgba(255,255,255,0)')
  g.fillStyle = s; g.fillRect(0, 0, W, H)
}
/** what it's drawing just now: the programme, whether its ticker's running, and the headlines the ticker's reading */
export const ON_AIR = { show: 'news' as TvShow, ticker: false, list: null as Headline[] | null }
/** (item 1886: any channel's, on either set; `upstairs` the one up there) the picture at a moment: the business day's (its small hours the day before's), the clock's minute, the page's time (s, for the poses) */
export function drawShow(g: G, show: TvShow, day: number, minute: number, t: number, lang: Lang, upstairs = false) {
  const b = businessDay(day, minute)
  ON_AIR.show = show
  ON_AIR.ticker = show === 'news' || show === 'sports'
  ON_AIR.list = ON_AIR.ticker ? headlinesAt(day, minute, lang) : null
  if (show === 'weather') drawWeather(g, day, minute, t, lang)
  else if (show === 'cooking') drawCooking(g, minute, t, lang)
  else if (show === 'ocean') drawOcean(g, t, lang)
  else if (show === 'coded') drawCoded(g, t, lang, upstairs)
  else if (show === 'pregame') drawPregame(g, b, t, lang)
  else if (show === 'baseball') drawGame(g, b, minute, t, lang)
  else drawNews(g, day, minute, t, lang, show)
  return ON_AIR
}

// ------------------------------------------------------------------------------------------------ the ticker
export type Ticker = { canvas: HTMLCanvasElement; g: G; list: readonly Headline[] | null; lang: Lang; ends: number[]; total: number; next: number }
const GAP = 44, HALF = TICK_W / 2
export function makeTicker(): Ticker {
  const canvas = document.createElement('canvas')
  canvas.width = TICK_W * PIX; canvas.height = TICK_ROWS * PIX
  const g = canvas.getContext('2d')!
  g.scale(PIX, PIX)
  g.fillStyle = '#0b1630'; g.fillRect(0, 0, TICK_W, TICK_ROWS)
  return { canvas, g, list: null, lang: 'zh', ends: [], total: 1, next: 0 }
}
/** the stream of words from `from` (the stream's dots) written into one half of the strip (0 its left, 1 its right) */
function writeHalf(tk: Ticker, half: 0 | 1, from: number) {
  const g = tk.g, list = tk.list ?? [], x0 = half * HALF
  g.save()
  g.beginPath(); g.rect(x0, 0, HALF, TICK_ROWS); g.clip()
  g.fillStyle = '#0b1630'; g.fillRect(x0, 0, HALF, TICK_ROWS)
  if (list.length) {
    g.font = `700 19px ${FACE[tk.lang]}`
    g.textAlign = 'left'; g.textBaseline = 'middle'
    let start = from - (((from % tk.total) + tk.total) % tk.total)
    for (; start < from + HALF; start += tk.total) {
      let s = start
      for (let i = 0; i < list.length; i++) {
        const e = tk.ends[i], x = x0 + s - from
        if (x + e + GAP > x0 && x < x0 + HALF) {
          g.fillStyle = '#ffffff'; g.fillText(list[i].text, x, TICK_ROWS / 2 + 1)
          diamond(g, x + e + GAP / 2, TICK_ROWS / 2, 5); g.fillStyle = '#f2c230'; g.fill()
        }
        s += e + GAP
      }
    }
  }
  g.restore()
}
/** its words: the headlines on now (the same list, nothing done); new ones written from the strip's start (true: its picture's changed) */
export function tickerSay(tk: Ticker, list: readonly Headline[], lang: Lang) {
  if (tk.list === list && tk.lang === lang) return false
  tk.list = list; tk.lang = lang
  tk.g.font = `700 19px ${FACE[lang]}`
  tk.ends = list.map((h) => tk.g.measureText(h.text).width)
  tk.total = Math.max(1, tk.ends.reduce((a, e) => a + e + GAP, 0))
  writeHalf(tk, 0, 0)
  writeHalf(tk, 1, HALF)
  tk.next = 2 * HALF
  return true
}
/** a screen's worth gone by: the right half moved to the left, the next written into the right */
export function tickerOn(tk: Ticker) {
  tk.g.drawImage(tk.canvas, HALF * PIX, 0, HALF * PIX, TICK_ROWS * PIX, 0, 0, HALF, TICK_ROWS)
  writeHalf(tk, 1, tk.next)
  tk.next += HALF
}

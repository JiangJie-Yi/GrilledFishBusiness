// (item 1960, the owner's 「新增一台PS5主機」) The player's hand on the game console upstairs: a left click has two of those up here come and play (one alone up here, the owner asked up to be the
// other, or, if he can't come, by themselves; nobody up, the console showing itself off), or those at it put the pads away; a right click the next of its games. What it says of itself as it's
// pointed at. Rules: game/staff/dormHome; the picture: gamePics.
import { CONSOLE_NAME, GAMES, GAME_NAMES, type GameId } from '@/data/dormGames'
import { anotherGame, askToGame, askToPractise, endGame, gameAlone, gamePair } from '@/game/staff/dormHome'
import { HOME_VISIT } from '@/shops/grill/bar'
import { AT_HOME } from './homeNow'

/** which game's on, or up next */
const gameNow = (): GameId | null => AT_HOME.match?.game ?? gamePair(AT_HOME.h)?.game ?? AT_HOME.h.picked
const nextOf = (g: GameId | null): GameId => (g ? GAMES[(GAMES.indexOf(g) + 1) % GAMES.length] : GAMES[0])
/** somebody asleep up here, or their futons down where they'd sit: left off */
const quiet = () => AT_HOME.asleep || !AT_HOME.table
const upHere = () => [...AT_HOME.h.who.values()].filter((p) => !p.due).length

/** what a left click does just now */
type Does = 'stop' | 'off' | 'call' | 'owner' | 'alone' | 'show' | 'sleep'
function does(): Does {
  if (gamePair(AT_HOME.h) || gameAlone(AT_HOME.h)) return 'stop'
  if (AT_HOME.match) return 'off'
  if (quiet()) return 'sleep'
  const n = upHere()
  return n >= 2 ? 'call' : n === 0 ? 'show' : HOME_VISIT.can ? 'owner' : 'alone'
}
const SAYS: Record<Does, string> = { stop: '左鍵：叫他們收起來', off: '左鍵：關掉', call: '左鍵：叫兩個人來玩一場', owner: '左鍵：找老闆上來一起玩', alone: '左鍵：叫人來練一場', show: '左鍵：看示範畫面', sleep: '大家在睡覺，先別開' }
/** its tag, in Chinese as the room's are (data/tipText has the other two) */
export function consoleTip() {
  const d = does(), on = gameNow(), hint = [SAYS[d]]
  if (AT_HOME.match && on) hint.unshift(`正在玩：${GAME_NAMES[on].zh}`)
  if (d !== 'sleep') hint.push(`右鍵：換成${GAME_NAMES[nextOf(on)].zh}`)
  return { title: CONSOLE_NAME.zh, hint: hint.join('｜') }
}
/** the left click; `free` lets go of the player's hold on the set, if they'd had it off */
export function consoleGo(free: () => void) {
  const A = AT_HOME, now = performance.now()
  switch (does()) {
    case 'stop': endGame(A.h); return
    case 'off': A.demo.at = -1e9; return
    case 'sleep': return
    case 'call': free(); askToGame(A.h); return
    case 'owner': free(); HOME_VISIT.asked = now; HOME_VISIT.game = true; return
    case 'alone': free(); askToPractise(A.h); return
    case 'show': free(); A.demo.at = now; A.demo.game = A.h.picked ?? GAMES[Math.floor(Math.random() * GAMES.length)]; A.demo.seed = Math.random(); A.h.picked = null
  }
}
/** the right click: the next of its games, whoever's at it begun on it afresh */
export function consoleNext() {
  const A = AT_HOME, g = nextOf(gameNow())
  if (A.match && !A.players[0] && !A.players[1]) { A.demo.at = performance.now(); A.demo.game = g; A.demo.seed = Math.random() } else anotherGame(A.h, g)
}

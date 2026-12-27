// (item 1960) The games on the console upstairs, their names and what's written on the screen as they're played (shops/grill/rooms/dorm/gamePics draws them,
// game/staff/dormGame has how each match goes). Made up for the shop, as the console's own name is.
import type { Lang } from './i18n'

/** a race with charcoal carts; a fight between skewers; the two of them together through a level to its boss */
export type GameId = 'race' | 'fight' | 'coop'
export const GAMES: readonly GameId[] = ['race', 'fight', 'coop']
export const CONSOLE_NAME: Record<Lang, string> = { zh: '烤站五代', ja: 'ヤキステーション5', en: 'YakiStation 5' }
export const GAME_NAMES: Record<GameId, Record<Lang, string>> = {
  race: { zh: '炭火賽車', ja: '炭火グランプリ', en: 'Charcoal Grand Prix' },
  fight: { zh: '串串格鬥', ja: '串バトル', en: 'Skewer Showdown' },
  coop: { zh: '居酒屋大冒險', ja: '居酒屋大冒険', en: 'Izakaya Quest' },
}
/** {n}: whoever's won it */
export const GAME_WORDS = {
  press: { zh: '按手把開始', ja: 'ボタンでスタート', en: 'Press to start' },
  go: { zh: '開始！', ja: 'スタート！', en: 'GO!' },
  wins: { zh: '{n} 贏了！', ja: '{n} の勝ち！', en: '{n} wins!' },
  block: { zh: '擋住！', ja: 'ガード！', en: 'Blocked!' },
  clear: { zh: '過關！', ja: 'クリア！', en: 'Cleared!' },
  over: { zh: '再試一次', ja: 'ゲームオーバー', en: 'Game over' },
  boss: { zh: '蟑螂大王', ja: 'ゴキブリ大王', en: 'Roach King' },
  first: { zh: '第一名', ja: '1位', en: '1st' },
  second: { zh: '第二名', ja: '2位', en: '2nd' },
} as const satisfies Record<string, Record<Lang, string>>

/**
 * (item 1569, the owner's 「然後老闆睡眠時，會翻身說夢話。」) what the owner says in his sleep: his shop in his dreams, its fish, its fire, its
 * guests; trailing off, as words out of a dream are. Over his head as he mutters by day (Boss's bubble), now and then
 * (game/staff/sleepTurn). Its own file (data/lines.ts is item 1545's to change).
 */
export type SleepLine = { zh: string; ja: string; en: string }

export const SLEEP_TALK_LINES: readonly SleepLine[] = [
  { zh: '……秋刀魚……再翻一次……', ja: '……サンマ……もう一回返して……', en: '...the saury... turn it once more...' },
  { zh: '嗯……鹽……再多一點……', ja: 'ん……塩……もうちょい……', en: 'Mm... a little more salt...' },
  { zh: '……歡迎……光臨……', ja: '……いらっしゃい……ませ……', en: '...welcome... come in...' },
  { zh: '……炭……炭不夠了……', ja: '……炭……炭が足りない……', en: '...charcoal... we\'re out...' },
  { zh: '……三號桌……味噌湯……', ja: '……三番……味噌汁……', en: '...table three... miso soup...' },
  { zh: '呼……今天……又賣完了……', ja: 'ふぅ……今日も……完売……', en: 'Phew... sold out... again...' },
  { zh: '……招財貓……多招一點……', ja: '……招き猫……もっと招いて……', en: '...lucky cat... beckon harder...' },
  { zh: '……醬油……刷兩次……', ja: '……醤油……二度塗り……', en: '...the soy... brush it twice...' },
  { zh: '……要開店了……', ja: '……そろそろ……開店……', en: '...time to... open up...' },
  { zh: '……好燙……好燙……', ja: '……あちっ……あちっ……', en: '...hot... hot...' },
  { zh: '……這串……熟了……', ja: '……この串……焼けた……', en: '...this skewer\'s... done...' },
  { zh: '……下次……再來喔……', ja: '……また……どうぞ……', en: '...come again... soon...' },
]

/** the line after `was` (its index; -1 none yet), `r` (0..1) of the way through the rest: never the same twice running */
export function sleepLineAfter(was: number, r: number) {
  const n = SLEEP_TALK_LINES.length
  if (n < 2) return 0
  const k = Math.min(n - 2, Math.floor(Math.max(0, r) * (n - 1)))
  return was < 0 ? Math.min(n - 1, Math.floor(Math.max(0, r) * n)) : (was + 1 + k) % n
}

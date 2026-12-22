// What the owner says once he's switched the hood over the hearth on, the shop just open (item 1836, the owner's 「每當營業的時候，老闆會自己去開
// 抽油煙機。」: game/kitchen/hoodDuty), a line a day; nothing as he switches it off for the night
import type { Lang } from './i18n'

export const HOOD_ON_LINES: Record<Lang, readonly string[]> = {
  zh: ['抽油煙機開了，今晚放心烤！', '好，抽風順得很，開工！', '先把煙抽起來，客人才坐得舒服。', '轉起來了，烤再多也不怕嗆。'],
  ja: ['換気扇よし。これで思いきり焼けるぞ。', 'よく吸ってる。さあ、始めるか！', 'まずは換気から。煙たいとお客さんに悪いからな。', '回った回った。今夜は煙を気にせず焼けるな。'],
  en: ["Fan's on. We can grill all we like tonight!", "Good strong draw. Right, let's get to work!", 'Air first. Nobody enjoys dinner in a cloud of smoke.', 'Up and running. Grill away, no smoke to worry about.'],
}

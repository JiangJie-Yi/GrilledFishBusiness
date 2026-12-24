// (item 1914) What the staff say as the pressure gets to them, and what a steadier colleague near them says to it (game/staff/nerve)
import type { Lang } from '@/data/i18n'
type Pool = Record<Lang, readonly string[]>
export const RATTLED: Pool = {
  zh: ['一下子全來了，等一下啦！', '別催，我在做了…', '手忙腳亂的，好煩…'],
  ja: ['一度に来すぎだって、ちょっと待って！', '急かさないで、やってるから…', 'もう、手が回らない…'],
  en: ['Everyone at once? Hang on!', "Don't rush me, I'm on it...", "I can't keep up with this..."],
}
export const STEADIES: Pool = {
  zh: ['深呼吸，一桌一桌來。', '沒事，我幫你看著。', '慢慢來，客人會等的。'],
  ja: ['深呼吸して、一卓ずつね。', '大丈夫、こっちは見てるから。', '焦らないで、待ってくれるよ。'],
  en: ['Deep breath. One table at a time.', "It's all right, I've got your back.", 'Easy now, they can wait.'],
}

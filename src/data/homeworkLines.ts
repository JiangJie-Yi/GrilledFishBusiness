import type { Lang } from './i18n'

/** (item 1961) a primary pupil at their homework on the bar asks who they came with: the question, the answer, and what the child says to that (if anything) */
export type HomeworkAsk = { a: string; b: string; c?: string }
export const HOMEWORK_ASKS: Record<Lang, readonly HomeworkAsk[]> = {
  zh: [
    { a: '這題是加還是減？', b: '題目再念一次看看。', c: '啊，是減！' },
    { a: '「燒」的右邊怎麼寫？', b: '三個土，下面再一個兀。', c: '好多土喔。' },
    { a: '八乘七是多少？', b: '七八你不是背過了？', c: '五十六！' },
    { a: '這個字念什麼？', b: '「烤」，烤魚的烤。', c: '喔，菜單上有！' },
    { a: '寫完可以喝汽水嗎？', b: '先把這一頁寫完。' },
    { a: '造句可以寫烤魚嗎？', b: '可以啊，寫你今天吃的。' },
    { a: '這樣寫對嗎？', b: '這裡少一點，再看一次。', c: '真的耶。' },
  ],
  ja: [
    { a: 'これ、足し算？引き算？', b: 'もう一回、問題を読んでみて。', c: 'あ、引き算だ！' },
    { a: '「焼く」ってどう書くの？', b: '火へんだよ。右は上から順にね。', c: 'できた！' },
    { a: '8×7っていくつ？', b: '7×8と同じだよ。', c: '五十六！' },
    { a: 'この字、なんて読むの？', b: '「あぶる」。お品書きにもあるよ。', c: 'ほんとだ！' },
    { a: '終わったらサイダー飲んでいい？', b: 'このページが終わったらね。' },
    { a: '作文、焼き魚のこと書いていい？', b: 'いいよ、今日食べたのを書いたら。' },
    { a: 'これで合ってる？', b: 'ここ、点がひとつ足りないよ。', c: 'ほんとだ。' },
  ],
  en: [
    { a: 'Is this one plus or minus?', b: 'Read the question again.', c: "Oh, it's minus!" },
    { a: "How do you spell 'grilled'?", b: "Two L's.", c: 'Got it!' },
    { a: "What's eight times seven?", b: 'Same as seven times eight.', c: 'Fifty-six!' },
    { a: 'What does this word say?', b: "'Skewer', like on the menu.", c: 'Oh, these!' },
    { a: "Can I have a soda when I'm done?", b: 'Finish this page first.' },
    { a: 'Can I write about grilled fish?', b: 'Sure. Write what you had today.' },
    { a: 'Is this right?', b: "You've missed one here.", c: 'Oh, right.' },
  ],
}

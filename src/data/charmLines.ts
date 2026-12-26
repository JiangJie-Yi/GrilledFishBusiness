import type { Lang } from './i18n'

// What's said over it (item 1945): one drawn by whoever's looking after them has a dish more, and says so as they ask for it ({d}, the dish); and what they're told back. Kept as a
// customer would say it of good service, nothing of anybody's looks beyond a smile: 'her', a woman of one of the men; 'him', a man of one of the women. (Short: with a dish's name of
// eight characters in it, still on the bubble's one line, not a last character by itself on a second)
export const CHARM_ORDER: Record<'her' | 'him', Record<Lang, readonly string[]>> = {
  her: {
    zh: ['店員人真好，再來份{d}！', '聽他推薦就想吃，加{d}', '服務這麼好，忍不住加{d}', '看他那笑容，好啦，加{d}', '難怪朋友愛來，{d}再一份', '聊著聊著就餓了，再一份{d}'],
    ja: ['店員さん、感じいいなあ。{d}も追加で！', 'お兄さんのおすすめなら、{d}もください', '接客がいいと、つい頼んじゃう……{d}ひとつ', 'あの笑顔に負けた。{d}も！', '友達が通うわけだ。{d}も追加！', 'おしゃべりしてたらお腹すいちゃった。{d}も'],
    en: ["He's so nice. {d} too, please!", 'If he recommends it, {d} as well', 'Service like this, I keep ordering… {d}, please', 'That smile did it: {d} too!', 'No wonder my friends come here. {d} as well!', 'All this chatting made me hungry: {d} too'],
  },
  him: {
    zh: ['她推薦的，那就加份{d}', '服務這麼好，{d}捧個場', '聽她介紹完又餓了，再加{d}', '好啦好啦，{d}也來一份', '被她一問又想吃了，加{d}', '她都笑著問了，{d}也要'],
    ja: ['店員さんのおすすめか。じゃあ{d}も', '感じのいい店だなあ。{d}も追加で', '説明を聞いてたら腹が減った。{d}もひとつ', 'わかった、わかった。{d}も頼むよ', 'そう聞かれると何でも食べたくなるな。{d}も！', '笑顔で聞かれちゃ断れないな。{d}も'],
    en: ["If she recommends it, {d} too", 'Such good service. {d} as well, then', 'Hearing her describe it made me hungry: {d} too', 'All right, all right, {d} as well', "Now she asks, I want everything. {d} too!", "Can't say no to a smile. {d}, please"],
  },
}
/** the ones a customer may say it with: any of them; `modest` (item 1946's monk and shrine maiden, data/guests' TEETOTAL), those with nothing in them of a smile */
export const charmOrders = (who: 'her' | 'him', lang: Lang, modest: boolean) => (modest ? CHARM_ORDER[who][lang].filter((s) => !/笑|smile/i.test(s)) : CHARM_ORDER[who][lang])
export const CHARM_THANKS: Record<Lang, readonly string[]> = {
  zh: ['謝謝捧場！馬上幫您送來', '哇，謝謝您～稍等喔', '您喜歡就好，我去跟廚房說', '……謝、謝謝，馬上來', '好眼光！這道真的好吃', '多謝！馬上幫您加進單子'],
  ja: ['ありがとうございます！すぐお持ちします', 'わあ、うれしい～。少々お待ちくださいね', '気に入ってもらえてよかったです', '……あ、ありがとうございます。すぐに', 'お目が高い！本当においしいんですよ', 'どうも！すぐ伝票に足しますね'],
  en: ['Thank you! Coming right up', "Oh, thank you~ just a moment", "I'm glad you like it here", '…Th-thank you. Right away', 'Good choice! It really is delicious', "Cheers! I'll add it to your ticket"],
}
/** the word for it, the shop's name for one of them who has it (看板娘, 看板郎: the face the regulars come for), and what it does, for the labels */
export const CHARM_WORD: Record<Lang, string> = { zh: '魅力', ja: '魅力', en: 'Charm' }
export const charmName = (female: boolean): Record<Lang, string> => (female ? { zh: '看板娘', ja: '看板娘', en: 'Crowd-puller' } : { zh: '看板郎', ja: '看板息子', en: 'Crowd-puller' })
export const charmDoes = (female: boolean, seen: boolean): Record<Lang, string> => (seen
  ? female ? { zh: '當班站外場、收銀時，男客比較常來｜也比較會多點一樣（小孩不受影響）', ja: 'ホールやレジに出ている間、男性客が増える｜もう一品頼んでもらえることも（子どもは別）', en: 'On the floor or the till, more men come in | and may order one more (not children)' }
    : { zh: '當班站外場、收銀時，女客比較常來｜也比較會多點一樣（小孩不受影響）', ja: 'ホールやレジに出ている間、女性客が増える｜もう一品頼んでもらえることも（子どもは別）', en: 'On the floor or the till, more women come in | and may order one more (not children)' }
  : { zh: '內場的人客人看不到，對生意沒有影響', ja: '厨房の人はお客から見えないので、売上には関係なし', en: "Customers don't see the kitchen: it makes no difference there" })

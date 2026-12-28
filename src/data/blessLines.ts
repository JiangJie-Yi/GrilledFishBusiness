import type { Lang } from '@/data/i18n'

/**
 * (Item 2027, the owner's 「店內氣氛也會變得比較好(這也較有感)」) What the customers say of it with Ebisu's blessing on the shop (shops/grill/roasting/blessRound): as the golden light springs out at
 * the little shrine, those looking up at it; and while it stands, of how good it is to be here. `own` one there by themselves, `mate` to the one they came in with. (Nothing of what they've eaten,
 * nor of the hour: said by those still waiting too, at five in the afternoon or two in the morning)
 */
export type BlessPool = { own: Record<Lang, readonly string[]>; mate: Record<Lang, readonly string[]> }
export const BLESS_SEEN: BlessPool = {
  own: {
    zh: ['神棚在發光…真漂亮。', '惠比壽神顯靈了嗎？', '看來會有好事。', '沾沾好運。'],
    ja: ['神棚が光ってる…きれいだなあ。', '恵比寿様、見ててくれたのかな。', 'いいことがありそうだ。', 'ご利益、ご利益。'],
    en: ['The little shrine is glowing. How lovely.', 'Is Ebisu watching over us?', 'I think something good is coming.', 'I’ll take a little of that luck.'],
  },
  mate: {
    zh: ['你看神棚，在發光！', '欸，我們也拜一下。', '好亮！會有好事喔。'],
    ja: ['見て、神棚が光ってる！', 'ねえ、一緒に拝もうよ。', 'きれい！いいことあるよ。'],
    en: ['Look, the shrine is glowing!', 'Hey, let’s say a prayer too.', 'So bright! We’re in luck.'],
  },
}
export const BLESS_GLAD_SAID: BlessPool = {
  own: {
    zh: ['這裡的氣氛真好。', '坐著就覺得開心。', '心情好，再點一點吧。'],
    ja: ['いい雰囲気だなあ。', '座ってるだけで楽しくなるな。', '気分がいいから、もう少し頼もうかな。'],
    en: ['I like the mood in here.', 'Just sitting here cheers me up.', 'I feel good. Maybe I’ll order a bit more.'],
  },
  mate: {
    zh: ['這家店選對了。', '好久沒這麼開心了。', '下次再一起來。'],
    ja: ['この店にして正解だね。', 'こんなに楽しいの、久しぶり。', 'また一緒に来よう。'],
    en: ['We picked the right place.', 'I haven’t had this much fun in ages.', 'Let’s come here again.'],
  },
}

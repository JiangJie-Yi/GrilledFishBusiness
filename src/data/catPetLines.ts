// What the owner says stroking a stray cat out on the street on his round to the stone lantern (item 1680, the owner's
// 「如果老闆出門有看到貓，記得摸一下貓。」: guestbar/lanternRound)
import type { Lang } from './i18n'

type Lines = Record<Lang, readonly string[]>
/** crouched beside it, his hand on its head */
export const CAT_PET_SAY: Lines = {
  zh: ['喲，小傢伙，又來啦。', '乖乖，摸一下就好。', '今天也很可愛嘛。', '吃飽了沒呀？'],
  ja: ['おっ、また来たのか。', 'よしよし、ちょっとだけな。', '今日もかわいいな。', 'ちゃんと食べてるか？'],
  en: ['Oh, you again, little one.', 'There, there. Just a quick one.', "Looking cute today, aren't you.", 'Eating well, are you?'],
}
/** (item 1744, the owner's 「其他客人看到看到貓咪有機率會去嚕貓」) what a customer says crouched by one out on the street, on their way in or
 * out, their hand on its back (now and then: game/guests/catPet; a passer-by's words, not his: they don't know it) */
export const GUEST_CAT_PET_SAY: Lines = {
  zh: ['哇，好乖喔。', '你也來吃烤魚嗎？', '毛好軟！', '不怕人耶，好可愛。', '下次帶點心給你。'],
  ja: ['わあ、おとなしいね。', '君も焼き魚食べに来たの？', 'ふわふわだ！', '人懐っこいなあ、かわいい。', '今度おやつ持ってくるね。'],
  en: ["Aw, you're a good one.", 'Here for the grilled fish too?', "So soft!", "Not shy at all, are you? Cute.", "I'll bring you a treat next time."],
}

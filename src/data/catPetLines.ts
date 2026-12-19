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

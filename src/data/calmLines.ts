// What's said as the owner sees to a customer kept waiting, urges one of the staff on, and what customers say of the room's things as they
// sit (item 348, the owner's 「要有設計思維，一些交互跟互動要有」). Each in Chinese, Japanese and English.
import type { Lang } from './i18n'

type Pool = Record<Lang, readonly string[]>

/** the owner to the one kept waiting: a word, an apology, a child a drink from the fridge (game/calm's kinds; the small dish on the house,
 * calmSideLines). (Item 2023: said by whoever of the shop's sees to them, so what's said is what the one saying it does: he cooks, his staff go and see to it
 * in the kitchen (CALM_STAFF); what they've ordered may be anything, not always a fish) */
export const CALM_OWNER: Record<'greet' | 'sorry' | 'drink', Pool> = {
  greet: {
    zh: ['您點的馬上就好，請再稍等一下！', '快好了，再一下下喔！'],
    ja: ['ご注文の品、もうすぐできますよ！', 'もう少々お待ちください！'],
    en: ['Your order is nearly done, just a moment!', 'Almost there, hang on!'],
  },
  sorry: {
    zh: ['真的很抱歉讓您久等了！', '不好意思，今天比較忙，馬上幫您做！'],
    ja: ['大変お待たせして申し訳ありません！', 'すみません、すぐにお作りします！'],
    en: ["I'm so sorry for the wait!", "Sorry, it's a busy night, I'll get right on it!"],
  },
  // (item 1293: a child told to pick a drink from the fridge, on the house)
  drink: {
    zh: ['小朋友，等很久了吧？冰箱的飲料自己挑一瓶，叔叔請你！', '小朋友乖，去冰箱拿一瓶你喜歡的，不用錢喔！'],
    ja: ['ごめんね、待たせちゃって。冷蔵庫から好きなジュース一本どうぞ！', '冷蔵庫の飲み物、好きなの一本取っておいで。おじさんのおごりだよ！'],
    en: ["Waited a long time, kiddo? Pick a drink from the fridge, it's on me!", 'Go and get one you like from the fridge, no charge!'],
  },
}
/** (item 2023) and one of his staff */
export const CALM_STAFF: Record<'greet' | 'sorry' | 'drink', Pool> = {
  greet: {
    zh: ['您點的馬上就來，請再稍等一下！', '讓您久等了，馬上就好！'],
    ja: ['ご注文の品、すぐにお持ちします！', 'お待たせしてすみません、もう少々お待ちください！'],
    en: ['Your order is on its way, just a moment!', "Thanks for waiting, it won't be long!"],
  },
  sorry: {
    zh: ['真的很抱歉讓您久等了！', '不好意思讓您久等了，您點的廚房正在趕！'],
    ja: ['大変お待たせして申し訳ありません！', 'お待たせしてすみません、ただいま厨房で急いでおります！'],
    en: ["I'm so sorry for the wait!", "Sorry to keep you waiting, the kitchen's hurrying it along!"],
  },
  drink: {
    zh: ['小朋友，等很久了吧？冰箱的飲料自己挑一瓶，店裡請你！', '小朋友乖，去冰箱拿一瓶你喜歡的，不用錢喔！'],
    ja: ['ごめんね、待たせちゃって。冷蔵庫から好きなジュース一本どうぞ！', '冷蔵庫の飲み物、好きなの一本取っておいで。お店からのサービスだよ！'],
    en: ["Waited a long time, kiddo? Pick a drink from the fridge, it's on us!", 'Go and get one you like from the fridge, no charge!'],
  },
}
/** (item 2023) a small dish on the house promised to them, to be made and brought out: by the menu's name for it */
export const calmPromise = (dish: { zh: string; ja: string; en: string }): Pool => ({
  zh: [`讓您久等了，先招待您一份${dish.zh}，馬上做！`, `請您再稍等一下，先送您一份${dish.zh}墊墊肚子！`],
  ja: [`お待たせしてすみません。${dish.ja}をサービスします、すぐお作りしますね！`, `もう少々お待ちください、先に${dish.ja}をお出しします、お店からです！`],
  en: [`Sorry for the wait! Some ${dish.en.toLowerCase()} on the house, coming right up!`, `Just a little longer. We'll bring you some ${dish.en.toLowerCase()} first, on us!`],
})
/** and there's none left to make it of by the time the cook gets to it */
export const CALM_SOLD_OUT: Pool = {
  zh: ['不好意思，剛剛賣完了，您點的馬上就好！'],
  ja: ['すみません、ちょうど切らしてしまって…ご注文の品はすぐにお持ちします！'],
  en: ["Sorry, we've just run out. Your order won't be long!"],
}
/** (item 1582) the small dish on the house put in front of them: the one off tonight's menu (game/calmSide), by the menu's name
 * for it in each language (it was a plate of edamame, not on the menu); item 2023: said by whoever's carried it out to them, as they set it down. `when`: with nothing of their own yet (`first`),
 * something to go on with; with what they ordered before them already (`after`); or come with it on the one tray (`with`), the one line for both */
export const calmSideLines = (dish: { zh: string; ja: string; en: string }, when: 'first' | 'after' | 'with'): Pool => {
  const en = dish.en.toLowerCase()
  return when === 'first' ? {
    zh: [`這份${dish.zh}招待您，先墊墊肚子！`, `先嚐嚐${dish.zh}，這是店裡請的！`],
    ja: [`${dish.ja}、サービスです。先にどうぞ！`, `${dish.ja}、お店からのサービスです！`],
    en: [`Have some ${en} on the house while you wait!`, `${dish.en}, on us, while you wait!`],
  } : when === 'after' ? {
    zh: [`這份${dish.zh}也招待您，剛剛讓您久等了！`, `再送您一份${dish.zh}，店裡請的，慢用！`],
    ja: [`こちらの${dish.ja}もサービスです。お待たせしました！`, `${dish.ja}もどうぞ、お店からです。ごゆっくり！`],
    en: [`Some ${en} on the house too, sorry about the wait!`, `And some ${en}, on us. Enjoy!`],
  } : {
    zh: [`您點的來了，這份${dish.zh}是店裡招待的！`, `讓您久等了，${dish.zh}一起送上，店裡請的！`],
    ja: [`お待たせしました！こちらの${dish.ja}はサービスです。`, `ご注文の品です。${dish.ja}はお店からのサービスです！`],
    en: [`Here's your order, and the ${en} is on the house!`, `Sorry for the wait! Your order, and some ${en} on us!`],
  }
}
/** the customer's answer, a little mollified (or delighted at the dish, a child at the drink). (Item 2023: `told`, at the dish promised them; `side`, at it before
 * them; whoever it was said it or brought it, not 「老闆」 to a server) */
export const CALM_GUEST: Record<'greet' | 'sorry' | 'told' | 'side' | 'drink', Pool> = {
  greet: { zh: ['好，我再等一下。', '嗯，那我等等。'], ja: ['はい、もう少し待ちます。', 'うん、待ってる。'], en: ["Okay, I'll wait a bit.", 'Alright then.'] },
  sorry: { zh: ['沒關係啦，忙嘛。', '好吧，不急。'], ja: ['いえいえ、忙しそうですね。', 'まあ、いいですよ。'], en: ["It's fine, you're busy.", 'No rush, then.'] },
  told: { zh: ['真的嗎？那我再等等。', '這麼客氣，那我等。'], ja: ['いいんですか？じゃあ、待ってます。', '気を使ってもらって、じゃあ待ちます。'], en: ["Really? I'll wait, then.", "That's kind of you, I can wait."] },
  side: { zh: ['哇，謝謝招待！', '太好了，正好餓了。'], ja: ['わあ、ありがとうございます！', 'ちょうどお腹すいてた！'], en: ['Oh, thank you!', 'Perfect, I was starving.'] },
  drink: { zh: ['真的嗎？謝謝！', '好耶！我要去拿！'], ja: ['ほんと？ありがとう！', 'やったー！取ってくる！'], en: ['Really? Thank you!', "Yay! I'm getting one!"] },
}
/** (item 2023) what's shown over the head of one being seen to (guestbar/calmStrip): each step of it (game/guests/calmServe's CALM_STEPS), short; and pointed at, who's
 * at it: the one who is (their name), or whom it waits for */
export const CALM_STEP: Record<Lang, Record<'word' | 'walk' | 'bow' | 'make' | 'carry' | 'there' | 'fetch' | 'got', string>> = {
  zh: { word: '招呼', walk: '走過去', bow: '道歉', make: '製作', carry: '端過去', there: '送到', fetch: '去冰箱拿', got: '拿到了' },
  ja: { word: '声かけ', walk: '席へ', bow: 'お詫び', make: '調理', carry: '運ぶ', there: 'お届け', fetch: '冷蔵庫へ', got: '受取済み' },
  en: { word: 'A word', walk: 'Going over', bow: 'Sorry', make: 'Making', carry: 'Carrying', there: 'Served', fetch: 'To the fridge', got: 'Got it' },
}
/** and an apology's to one off their seat just now, at the fridge or the toilet: gone over to as they're back on it; the same pointed at */
export const CALM_AWAY: Record<Lang, readonly [string, string]> = {
  zh: ['等他回座', '他一回座位，就有人過去道歉'],
  ja: ['お戻り待ち', '席に戻られたら、お詫びに伺います'],
  en: ['Not at their seat', "Someone goes over as soon as they're back at their seat"],
}
export const CALM_BY: Record<Lang, Record<'word' | 'walk' | 'bow' | 'make' | 'carry' | 'there' | 'fetch' | 'got', (who: string, dish: string) => string>> = {
  zh: {
    word: (w) => `${w}正在招呼`, walk: (w) => (w ? `${w}正走過來` : '等一位有空的外場'), bow: (w) => `${w}鞠躬道歉`,
    make: (w, d) => (w ? `${w}正在做${d}` : `${d}排在最前面，等廚師手上的做完`), carry: (w, d) => (w ? `${w}端著${d}過來` : `${d}做好了，等外場來端`), there: (w, d) => `${w}送上${d}`,
    fetch: () => '自己去冰箱挑一瓶', got: () => '拿到飲料了',
  },
  ja: {
    word: (w) => `${w}が声かけ中`, walk: (w) => (w ? `${w}が席へ向かっています` : '手の空いたホール係を待っています'), bow: (w) => `${w}がお詫びしています`,
    make: (w, d) => (w ? `${w}が${d}を調理中` : `${d}は先頭の伝票、手が空き次第`), carry: (w, d) => (w ? `${w}が${d}を運んでいます` : `${d}ができました、運ぶ人を待っています`), there: (w, d) => `${w}が${d}をお出ししました`,
    fetch: () => '冷蔵庫へ取りに行きます', got: () => '飲み物を選びました',
  },
  en: {
    word: (w) => `${w} is having a word`, walk: (w) => (w ? `${w} is on the way over` : 'Waiting for a free server'), bow: (w) => `${w} is apologising`,
    make: (w, d) => (w ? `${w} is making the ${d.toLowerCase()}` : `${d} is next up in the kitchen`), carry: (w, d) => (w ? `${w} is bringing the ${d.toLowerCase()}` : `${d} is ready, waiting for a server`), there: (w, d) => `${w} served the ${d.toLowerCase()}`,
    fetch: () => 'Off to the fridge for one', got: () => 'Has their drink',
  },
}
/** the owner urging one of the staff on, and their answer */
export const URGE_OWNER: Pool = {
  zh: ['手腳快一點喔！', '客人在等了，加油！', '再快一點，拜託！'],
  ja: ['もうちょい手早く！', 'お客さん待ってるぞ、頼む！', 'ペース上げていこう！'],
  en: ['A bit quicker, please!', "Customers are waiting, let's go!", 'Pick up the pace!'],
}
export const URGE_STAFF: Pool = {
  zh: ['是！馬上！', '好的，我加快！', '了解！'],
  ja: ['はい！すぐに！', '了解です、急ぎます！', 'はいっ！'],
  en: ['Yes! Right away!', "On it, I'll speed up!", 'Got it!'],
}
/** a customer, sat, of the room's things (by the name of the `look-*` it's at) */
export const PROP_TALK: Record<'altar' | 'window' | 'fridge' | 'cat', Pool> = {
  altar: {
    zh: ['這間店還有供神明呢，好有味道。', '神棚上還有供酒耶。'],
    ja: ['神棚があるお店っていいね。', 'お神酒が供えてある。'],
    en: ['A little shrine up there, how nice.', "There's sake offered at the shrine."],
  },
  window: {
    zh: ['那扇圓窗好漂亮。', '從圓窗看出去好有氣氛。'],
    ja: ['あの丸窓、素敵だね。', '丸窓の外、いい雰囲気。'],
    en: ['That round window is lovely.', 'The view through that round window, so nice.'],
  },
  fridge: {
    zh: ['冰箱裡飲料好多種。', '等一下來拿一瓶喝的。'],
    ja: ['飲み物、いろいろあるね。', 'あとで一本もらおう。'],
    en: ["So many drinks in that fridge.", "I'll grab a drink in a bit."],
  },
  cat: {
    zh: ['收銀台的招財貓好可愛。', '那隻招財貓一直在招手耶。'],
    ja: ['レジの招き猫、かわいい。', '招き猫が手招きしてる。'],
    en: ['The beckoning cat by the till is cute.', "That lucky cat keeps waving."],
  },
}

import type { Lang } from '@/data/i18n'
// Talking with the second chef: what the owner typed, understood as a request (make this dish, try a few, what
// goes with that, how's the stock…), with the food and the seasonings picked out of it however it was put —
// 「幫我做鹽烤玉米」, 「鮭魚刷醬油烤一下」, 「玉米配什麼好？」, 「隨便試三道」, 「サーモンを塩で」 — or by kind
// (「想吃魚」, 「有什麼蔬菜？」), left to him (「你決定」, 「幫我客製化」), or just talk (天氣, 累不累, 你是誰…).
// (Item 2028, its second part) And the menu itself: 「上架」, 「換一個」, 「下架味噌烤銀鱈」, 「改成 1,200」, 「哪道賣最差」; a word with no dish in it is about the one they're on
// (./chefTurn, which has what he does about it).
import { FOOD_KINDS, type FoodKind } from '@/data/foodKinds'
import type { Dish } from '@/data/menu'
import { findItem, partName, SEASONINGS, MENU_MAX, MENU_MAKE, type Part, type Seasoning } from '@/data/recipes'
import { KITCHEN_IDS } from '@/data/kitchenDishes'
import { PAIRING, PAIRING_DEFAULT } from '@/game/kitchen/taste'
import type { Currency } from '@/data/currency'

/** a dish said by its name: which it is, what goes on it (null: not said), and, one that's on the menu, its key there */
export type Said = { id: string; dabs: Seasoning[] | null; key?: string }
/** a sum said: how much, and in what money (null: whichever's shown) */
export type Sum = { n: number; cur: Currency | null }

export type Intent =
  /** cook this (dabs null: the chef's choice) */
  | { kind: 'make'; id: string; dabs: Seasoning[] | null }
  /** wants something made, but the food wasn't recognised */
  | { kind: 'makeWhat' }
  /** try n dishes of the chef's choosing */
  | { kind: 'batch'; n: number }
  /** (item 2024) the house's new dishes (data/recipes' HOUSE_DISHES), those not tried yet; (item 2028) so many of them (`n`; all, not said), or only asked what new ones there are (`ask`) */
  | { kind: 'fresh'; n?: number; ask?: true }
  /** work out a whole menu at once (n dishes) and put it up */
  | { kind: 'menu'; n: number }
  /** what to do with a food (or with anything, id undefined) */
  | { kind: 'advise'; id?: string }
  /** a kind of food (魚, 肉, 蔬菜…), the shop's foods of that kind; asking about it (ask) or wanting one made */
  | { kind: 'byKind'; food: FoodKind; ids: string[]; ask: boolean }
  | { kind: 'stock' }
  /** (item 2028) another than the one they're on: wanting it (換一個), or asking what else there is (沒有其他的嗎) */
  | { kind: 'another'; ask: boolean }
  /** (item 2028) the same dish seasoned another way (再調一下), or this way (換成醬油的) */
  | { kind: 'retune'; dabs: Seasoning[] | null }
  /** (item 2028) the same once more */
  | { kind: 'again' }
  /** (item 2028) onto the menu, off it, at another price (`to` a sum, or a step dearer or cheaper), how much it is: the dish said (null: the one they're on) */
  | { kind: 'putOn'; what: Said | null }
  | { kind: 'takeOff'; what: Said | null }
  | { kind: 'price'; what: Said | null; to: Sum | null; step: -1 | 0 | 1 }
  | { kind: 'howMuch'; what: Said | null }
  /** (item 2028) which sells best, or worst */
  | { kind: 'sales'; end: 'best' | 'worst' }
  /** (item 2028) the menu's last change taken back */
  | { kind: 'undo' }
  /** small talk */
  | { kind: 'chat'; topic: Topic }
  | { kind: 'yes' }
  | { kind: 'no' }
  | { kind: 'hello' }
  | { kind: 'thanks' }
  | { kind: 'unknown' }

/** (item 2028) what there is to go by beside the words: the menu's dishes by their names, and whether he's asked something (an 「嗯」 is a yes to it then) */
export type Heard = { menu?: readonly { key: string; id: string; dabs: Seasoning[]; names: readonly string[] }[]; asked?: boolean }

export type Topic = 'weather' | 'tired' | 'praise' | 'complain' | 'who' | 'joke' | 'business' | 'bye' | 'confused'
/** what each bit of small talk sounds like (checked in this order) */
const TOPICS: [Topic, RegExp][] = [
  ['confused', /^([?？!！.。…~～@s]+|@@.*|蛤+[?？]*|啥[?？]*|什麼[?？]+|嗯+|呃+|欸+|え[?？]*)$/],
  ['complain', /難吃|不好吃|太鹹|太淡|太焦|燒焦|烤焦|很爛|まずい|しょっぱい|焦げ/],
  ['praise', /好吃|好棒|讚|厲害|很棒|不錯|太強|美味|天才|帥|うまい|美味しい|すごい|最高/],
  ['weather', /天氣|下雨|好熱|好冷|颱風|天気|暑い|寒い|雨/],
  ['tired', /累|休息|還好嗎|撐得住|疲れ|大丈夫/],
  ['who', /你是誰|你叫|名字|幾歲|哪裡人|自我介紹|來自|経歴|名前|誰/],
  ['joke', /笑話|講個|好笑|無聊|冗談|ジョーク|面白い/],
  ['business', /生意|客人|營業|賺|業績|人多|売上|お客|繁盛/],
  ['bye', /掰|再見|先這樣|下次|bye|またね|じゃあね/],
]

/** the words for each seasoning, in Chinese, Japanese and English */
const SEASON_WORDS: Record<Seasoning, string[]> = {
  salt: ['鹽', '塩', 'salt'],
  soy: ['醬油', '醬', '照燒', '醤油', '照り焼き', 'タレ', 'soy'],
  milk: ['煉乳', '練乳', '奶', 'milk'],
  peanut: ['花生', 'きな粉', 'ピーナッツ', 'peanut'],
  miso: ['味噌', 'みそ', 'miso'],
  wasabi: ['山葵', '芥末', '哇沙米', '挖撒米', 'わさび', 'wasabi'],
  shichimi: ['七味', '辣椒粉', '一味', 'とうがらし', 'shichimi'],
  yuzu: ['柚子胡椒', '柚子', 'ゆず', 'yuzu'],
  lemon: ['檸檬', '酢橘', 'すだち', 'レモン', 'lemon'],
}
/** (item 2024) what else some of them are called */
const ALSO: Record<string, string[]> = { IseEbi: ['龍蝦', '伊勢えび', 'lobster'], Kinki: ['吉次', 'キンキ', 'kinki'], OdoriAyu: ['踊串', '踊り串'], ToroIwashi: ['大肥沙丁', 'とろいわし'], EbiMaki: ['蝦捲', '海老巻'] }
const NUMBERS: Record<string, number> = { 一: 1, 兩: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }

/** what the cook can make, one by one: the grill's foods (anything else on the menu as it comes) */
export const cookable = (d: Dish) => d.roast ? d.items.filter((x) => x.id in d.roast!.times)
  : [...d.bases.filter((b) => !b.includes), ...d.items]

/** the seasonings a shop uses (none: its dishes come as they are) */
export const seasoningsOf = (d: Dish): Seasoning[] => (d.roast ? SEASONINGS : [])

const kindOf = (d: Dish) => (d.roast ? 'grill' : 'plain') as 'grill' | 'plain'

type Word = { word: string; id: string; dabs: Seasoning[] | null }
const WORDS = new WeakMap<Dish, Word[]>()
/** every way a food might be named in what's typed, longest first: its own names, and (where a seasoning makes it a
 * dish of its own) the dish's names, 鹽烤玉米 and the like */
function lexicon(d: Dish): Word[] {
  const had = WORDS.get(d)
  if (had) return had
  const out: Word[] = []
  const kind = kindOf(d)
  const seas = seasoningsOf(d)
  // (item 2028: and the dishes off the fire, 毛豆, 玉子燒, 炸雞: he makes them too, and they're on the menu to be asked after)
  for (const it of d.roast ? d.items.filter((x) => x.id in d.roast!.times || KITCHEN_IDS.has(x.id)) : cookable(d)) {
    const short = d.roast?.names[it.id] ?? it.name
    const raw = [it.name, short, it.ja, (it as { en?: string }).en?.toLowerCase(), it.name.replace(/麵團$/, ''), (it.ja ?? '').replace(/生地$/, ''), ...(ALSO[it.id] ?? [])]
    for (const w of raw) if (w && w.length > 1) out.push({ word: w, id: it.id, dabs: null })
    // (a dish off the fire has no seasoned names (items 461, 469))
    if (kind === 'plain' || KITCHEN_IDS.has(it.id)) continue
    const combos: Seasoning[][] = [[], ...seas.map((k) => [k])]
    for (const a of seas) for (const b of seas) if (seas.indexOf(a) < seas.indexOf(b)) combos.push([a, b])
    for (const dabs of combos) for (const lang of ['zh', 'ja', 'en'] as const) {
      const w = partName(it, short, it.id, dabs, lang, kind)
      if (w.length > 1) out.push({ word: w.toLowerCase(), id: it.id, dabs })
    }
  }
  // (item 2028: of the recipes one name stands for (味噌烤銀鱈, with salt or with soy), the one that ought to come out best)
  out.sort((a, b) => b.word.length - a.word.length || expectedTaste(d, b.id, b.dabs ?? []) - expectedTaste(d, a.id, a.dabs ?? []))
  WORDS.set(d, out)
  return out
}

/** what's typed, one way of writing it: small letters, the wide figures and letters narrow, 甚麼 as 什麼 (item 2028: 「有甚麼新菜」 and 「甚麼好吃」 weren't taken as 「什麼」 is) */
export const plainText = (text: string) => text.trim().toLowerCase().replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/　/g, ' ').replace(/甚麼|什么|甚么/g, '什麼').replace(/臺/g, '台')

/** a number written in Chinese (一千二, 八百, 兩百五十): null, none of it one */
export function hanNumber(s: string): number | null {
  const D: Record<string, number> = { 零: 0, 〇: 0, ...NUMBERS }, U: Record<string, number> = { 十: 10, 百: 100, 千: 1000, 萬: 10000, 万: 10000 }
  let sum = 0, digit = 0, unit = 0, any = false
  for (const c of s) {
    if (c in U) { sum += (digit || 1) * U[c]; unit = U[c]; digit = 0; any = true } else if (c in D) { digit = D[c]; if (c === '零' || c === '〇') unit = 0 } else return null
  }
  // (一千二 is 1,200, 兩百五 250: the last figure the next place down; after a 零, itself)
  return any ? sum + (unit >= 100 ? digit * (unit / 10) : digit) : null
}
/** the money named beside a sum: NT$, yen or dollars said outright; 元, 塊, a bare $ and none, whichever's shown (null) */
const CURRENCY_WORDS: [Currency, RegExp][] = [['JPY', /日圓|日元|日幣|円|¥|jpy|yen/], ['NTD', /台幣|nt\$?|ntd|twd/], ['USD', /美金|美元|us\$?|usd|ドル|dollars?|bucks/]]
/** the sum in what's typed, a price's (「40 道」 is no price): the figures, or a number in Chinese of a hundred or more */
function sumIn(s: string): Sum | null {
  const m = s.match(/(\d[\d,]*(?:\.\d+)?)(?![\d,.]*\s*(?:道|樣|個|種|品|款|份|次|天|點|皿|dish|plate|kind|%))/)
  const han = m ? null : s.match(/[一兩二三四五六七八九十百千萬零〇]{2,}/)
  const n = m ? Number(m[1].replace(/,/g, '')) : han ? hanNumber(han[0]) : null
  if (n === null || !Number.isFinite(n) || n <= 0) return null
  return { n, cur: CURRENCY_WORDS.find(([, re]) => re.test(s))?.[0] ?? null }
}

/** (item 2028) the menu's words: off it, onto it, a price; and which sells. Taken before a dish's name alone, which has it made */
const OFF = /下架|拿掉|撤掉|撤下|拿下來|移除|刪掉|(不要|別|不)(再)?賣(它|這|了)|從菜單.{0,3}(拿|撤|刪|移)|外して|(メニュー|お品書き)から(外|下|消)|取り下げ|取り消|やめに|(take|pull) (it |this |that |.{2,40} )?off|off the menu|unlist|delist|remove/
const ON = /上架|上(到)?菜單|(放|加|列|排|寫|掛)(上|進|到|入|去)(去)?菜單|擺上去|掛上去|掲載|載せ|のせて|(メニュー|お品書き)に(入れ|加え|足し|追加)|(put|get) (it |this |that |.{2,40} )?on( the menu)?$|(put|add|list) .{0,40}(on|to) (the |our |my )?menu|^list (it|this|that)|on the menu/
const DEARER = /貴一?點|貴一些|貴些|漲(一?點|價|一些)|調高|提高|(訂|定|賣)高|高一?點|加價|高くして|高めに|値上げ|(値段|価格)を上げ|dearer|raise|more expensive|bump .*up|(price|it) up/
const CHEAPER = /便宜|降(一?點|價|一些)|調低|降低|(訂|定|賣)低|低一?點|打折|算少|安くして|安めに|値下げ|(値段|価格)を下げ|cheaper|lower|knock .*off|(price|it) down/
const AT_PRICE = /改|調|訂|定|賣|設|變|漲到|降到|價|元|塊|圓|円|¥|\$|ntd|usd|jpy|ドル|yen|値段|価格|にして|price|set|make it|charge|sell/
const HOW_MUCH = /多少錢|多少元|幾塊|幾元|(賣|定|訂|價錢|價格|定價|售價)(是)?多少|價錢呢|價格呢|いくら|値段は|価格は|how much|what.{0,12}price|price of/
const SELLS = /(賣|銷).{0,4}最|賣得(比較|很|超)?(好|差|不好)|最(好賣|暢銷|熱賣|熱門|受歡迎|難賣|滯銷|冷門|賣不)|銷量|銷售|排行|賣不(好|掉|動|出去)|一番.{0,3}(売れ|人気)|売れ(筋|てる|ている|てない|ていない|ない|行き)|人気(の|は|メニュー|が)|best.?sell|worst.?sell|sell(s|ing)? (the )?(best|worst|least|most|badly|well)|most popular|least popular/
const WORST = /差|最少|不好|爛|難賣|滯銷|冷門|賣不|売れない|売れてない|売れていない|人気がない|人気のない|worst|least|badly/
const RETUNE = /(換|改)(一|個|種|一種|一個|別的|別種|其他)*(的)?(口味|調味|味道|醬|吃法|做法)|再?調(一下|整|味看|看看)|重新調|再調|味(付け)?を?(変え|調整|直し)|別の味|違う味|season(ed)? (it )?(differently|another way|again)|different seasoning|another seasoning|retune|re-?season|tweak|adjust/
const AGAIN = /再(做|烤|來|弄|試)(一|1)?(次|份|遍|回)|照剛剛(的)?(再|做)|もう一(度|回)(作|焼|お願)?|おかわり|same again|once more|make it again|again$/
const OTHER = /換(一|1)?(個|道|樣|種|掉|別|其他|吧|菜)|換一換|別的|別道|別樣|其他|其它|另外(一|的)|還有(嗎|沒有|別|哪)|再來(一|1)?(個|道|樣)|再(一|1)(個|道|樣)|下一(個|道|樣)|不喜歡|不(要|想要|想吃)(這|那)|ほか(に|の)|他(に|の)|別の|もう(一|1)(品|つ|皿)|次の|違うの|another|something else|anything else|what else|others?$|different (one|dish)|next( one)?$|not (this|that) one/
const ASKS_ELSE = /嗎|沒有|還有|\?|呢$|ありますか|ある$|ないの|ほかに|他に|anything|what else/
/** (item 2028) yes, whole: to what he's just asked, or this one (就這個, 這道可以) */
const YES = /^(好|好啊|好喔|好的|好呀|好耶|好好|嗯好|嗯嗯|恩|恩恩|可以|可以啊|可以喔|可以呀|當然|要|要啊|我要|對|對啊|對呀|行|行啊|沒錯|沒問題|做吧|來吧|試試看?|試試吧|拜託|麻煩了?|就(做|要|選|用|是)?(這|那)?(個|道|樣|它)(吧|好了|好)?|(這|那)(個|道|樣)(可以|好|不錯|行|就好)|ok|okay|okey|yes|yep|yeah|yup|sure|sure thing|please|do it|go ahead|go for it|sounds good|(this|that) one|うん|はい|ええ|いいよ|いいね|いいです|そうして|それで|これで|それにして|これにして|お願い|お願いします|頼む|頼みます|やって)(啊|喔|耶|呀|吧|啦|的|ね|よ|です)*[!~.。\s]*$/
const SWAP = /^(換|換掉|換吧|換掉吧|替換|換上去|入れ替えて|入れ替え|swap|swap (it|them))[!~.。\s]*$/
const NO = /^(先)?(不用|不要|算了|別|不了|不好|不行|不必|no$|no |nope|nah|not now|いや|いいえ|やめ|結構|いらない)/
const UNDO = /復原|還原|(取消|不算)(剛|上)|(剛剛|剛才|上一個|上個)的?(那個)?(取消|不算)|改回(來|去|原)|元に戻|^戻して|取り消し$|undo|put it back|take that back/
/** (item 2028) something new wanted: made (開發新菜), or an idea of one (有什麼新菜, 幫我想新菜) */
const NEW_DISH = /新(的)?(菜色|菜|料理|口味|品)(?!單)|新メニュー|新作|新しい(料理|一品|メニュー|もの)|new (dish|recipe|thing|idea)|something new/

/** what the owner wants, from what they typed */
export function understand(text: string, d: Dish, heard: Heard = {}): Intent {
  let s = plainText(text)
  if (!s) return { kind: 'unknown' }
  // (a word or two that is all an answer, before anything in it is read into it)
  if (YES.test(s) || (heard.asked && (SWAP.test(s) || /^(嗯+|恩+|うん+)$/.test(s)))) return { kind: 'yes' }
  // the food (a dish's own name, 鹽烤玉米, also says what goes on it); one on the menu, by its name there (a set by its own)
  const listed = (heard.menu ?? []).flatMap((e) => e.names.map((n) => ({ word: plainText(n), key: e.key, id: e.id, dabs: e.dabs }))).filter((x) => x.word.length > 1 && s.includes(x.word))
    .sort((a, b) => b.word.length - a.word.length)[0]
  const named = lexicon(d).find((x) => s.includes(x.word.toLowerCase()))
  // (the longer of the two: 味噌烤銀鱈 on the menu, not 銀鱈; and 味噌烤銀鱈佐檸檬, a dish of its own, not the menu's 味噌烤銀鱈)
  const onMenu = listed && (!named || listed.word.length >= named.word.length) ? listed : null
  const hit = named ?? null
  const word = onMenu ? onMenu.word : hit?.word.toLowerCase()
  if (word) s = s.replace(word, ' ')
  const what: Said | null = onMenu ? { id: onMenu.id, dabs: onMenu.dabs, key: onMenu.key } : hit ? { id: hit.id, dabs: hit.dabs } : null
  const seas = seasoningsOf(d)
  const said = seas.filter((k) => SEASON_WORDS[k].some((w) => s.includes(w)))
  const plain = /原味|什麼都不加|不加|不要加|素烤|白燒|白焼|そのまま|何もつけ/.test(s)
  const dabs: Seasoning[] | null = hit?.dabs?.length ? [...new Set([...hit.dabs, ...said])]
    : said.length ? said : plain || hit?.dabs ? [] : null
  // (item 2028: the menu, the prices and what sells, asked for in so many words)
  if (UNDO.test(s)) return { kind: 'undo' }
  if (SELLS.test(s) && !what) return { kind: 'sales', end: WORST.test(s) ? 'worst' : 'best' }
  const refuses = NO.test(s) && !/^(不要|別|不)(再)?賣/.test(s)
  if (!refuses) {
    if (OFF.test(s)) return { kind: 'takeOff', what }
    if (HOW_MUCH.test(s)) return { kind: 'howMuch', what }
    const sum = sumIn(s), figure = !!sum && /^[\s\d,.元塊圓円¥$台幣日美金ntjpyusdwen一兩二三四五六七八九十百千萬零〇就好吧]+$/.test(s)
    if (sum && (AT_PRICE.test(s) || figure) && !/道|品(?!牌)|dish|菜單|メニュー\s*\d/.test(s) && (what || figure || !/做|烤|試|make|cook|try/.test(s.replace(/make it/, '')))) return { kind: 'price', what, to: sum, step: 0 }
    if (DEARER.test(s)) return { kind: 'price', what, to: null, step: 1 }
    if (CHEAPER.test(s)) return { kind: 'price', what, to: null, step: -1 }
    if (ON.test(s)) return { kind: 'putOn', what }
  }
  const asks = /推薦|建議|什麼好|配什麼|加什麼|怎麼(做|烤|弄)|意見|好吃嗎|適合|搭嗎|搭不搭|呢[？?]?$|おすすめ|何が(いい|合う)|どう(する|かな)|recommend|suggest|what goes|\?|？/.test(s)
  const wants = /做|烤|試|來|弄|煮|炸|作って|焼いて|お願い|ください|頼む|make|cook|try|grill/.test(s)
  // (how many: 3 道, 3品, and in English 3 dishes, a 10-dish …, 3 at random)
  const count = s.match(/(\d+|[一兩二三四五六七八九十])\s*(道|樣|個|種|品|款)/) ?? s.match(/(\d+)(?:\s*-?\s*(?:dishes|dish|plates?|kinds?)(?![a-z])|\s+at random)/)
  if (hit) {
    if (asks && !said.length && !(hit.dabs?.length)) return { kind: 'advise', id: hit.id }
    return { kind: 'make', id: hit.id, dabs: dabs?.slice(0, 3) ?? null }
  }
  // (item 2028: about the dish they're on, no name said: seasoned another way, the same again)
  if (RETUNE.test(s)) return { kind: 'retune', dabs: said.length ? said.slice(0, 3) : null }
  if (AGAIN.test(s)) return { kind: 'again' }
  if (/庫存|材料|食材|還有多少|夠不夠|在庫|仕入れ|stock|ingredients|supplies/.test(s)) return { kind: 'stock' }
  // (item 2024) 「試做新菜」「新メニューを試作」「Try the new dishes」: the house's new ones, all of them, or as many as said
  // (item 2028: 「有什麼新菜」「幫我想新菜」, said to him and not understood: only asked about; 「新メニューを考えて」 a dish, not the whole menu)
  if (NEW_DISH.test(s)) {
    if (!/開發|研發|做|試|來|弄|炸|烤|作って|開発|試作|make|cook|develop|try/.test(s)) return { kind: 'fresh', ask: true }
    const n = count ? Number(count[1]) || NUMBERS[count[1]] : /[做來弄]個|開發|研發|作って|開発|(^|\s)an? new/.test(s) ? 1 : 0
    return n ? { kind: 'fresh', n: Math.max(1, Math.min(5, n)) } : { kind: 'fresh' }
  }
  // 「我菜單要滿」「菜單補滿」「排滿」「メニューを埋めて」「fill the menu」: as many as the menu has room for (item 1155, the owner's 「他都
  // 聽不懂」: it was taken for nothing)
  if (/菜單.{0,4}滿|(補|排|加|填|塞|上)滿|滿(菜單|為止)|メニュー.{0,4}(埋め|いっぱい|満)|fill (up )?(the |my |a )?menu|full menu/.test(s)) return { kind: 'menu', n: MENU_MAX }
  // 「一鍵生成菜單」「幫我排個菜單」「メニューを作って」
  // (item 1673: and the Japanese chip's own 「メニュー40品おまかせ」, taken for one dish left to him (おまかせ) before)
  if (/(生成|排|開|做|擬|定|弄|設計|組).{0,6}菜單|菜單.{0,3}(生成|排|做|定)|一鍵|メニュー(を|作|\s*\d+\s*品)|(^|[^a-z])menu($|[^a-z])/.test(s)) {
    const m = count
    // (item 1673: no number said, the whole menu at once (MENU_MAKE, 40); it was 10)
    return { kind: 'menu', n: Math.max(1, Math.min(MENU_MAX, (m && (Number(m[1]) || NUMBERS[m[1]])) || MENU_MAKE)) }
  }
  // (item 2028: 「換一個」「別的」「沒有其他的嗎」「再來一個」: not the one they're on, another)
  if (OTHER.test(s) && !(count && Number(count[1]) > 1)) return { kind: 'another', ask: ASKS_ELSE.test(s) }
  if (count && (wants || /隨便|你看|你決定|任せ|random|you pick|your choice/.test(s))) {
    const n = Number(count[1]) || NUMBERS[count[1]] || 3
    return { kind: 'batch', n: Math.max(1, Math.min(5, n)) }
  }
  if (/隨便|都來|各來|每樣|全部來|什麼都好|at random|surprise me/.test(s)) return { kind: 'batch', n: 3 }
  // left to him, one dish: 「你決定」「交給你」「幫我客製化」「你的拿手菜」; and his 「魚、肉還是蔬菜？」 answered 「都可」「都行」「隨你」「沒差」
  // (item 1155: only 「都可以」 was taken, 「都可」 not)
  if (/客製|你決定|你看著辦|交給你|你來配|你配|你安排|你挑|你拿手|拿手菜|招牌|都可以|隨意|自由發揮|任せ|おまかせ|up to you|you choose|your choice|you pick|speciality|specialty/.test(s)
    || /都(可|行|ok|好(?!吃|喝))|隨你|聽你的|沒差|不挑|皆可|どれでも|なんでも|any(thing)?( is|'s)? (fine|ok|good)|either|whatever/.test(s)) return { kind: 'batch', n: 1 }
  // (item 2028: what's put on the dish they're on, no food said: 「換成醬油的」「加點檸檬」「塩で」)
  if (said.length) return { kind: 'retune', dabs: said.slice(0, 3) }
  // a kind of food
  const shop = new Set(cookable(d).map((x) => x.id))
  for (const food of FOOD_KINDS) {
    if (!food.words.some((w) => s.includes(w))) continue
    const ids = food.ids.filter((id) => shop.has(id))
    return { kind: 'byKind', food, ids, ask: asks && !wants }
  }
  if (/謝|辛苦了|感恩|ありがと|お疲れ|thank/.test(s)) return { kind: 'thanks' }
  // (item 2028: 「什麼好吃」「哪個好吃」 is a question, not praise)
  if (/(什麼|哪(個|道|樣|一)?).{0,4}(好吃|好喝|美味|不錯)|何が(美味|おいし|うま)|what.?s (good|tasty)/.test(s)) return { kind: 'advise' }
  for (const [topic, re] of TOPICS) if (re.test(s)) return { kind: 'chat', topic }
  if (asks || /推薦|建議|おすすめ/.test(s)) return { kind: 'advise' }
  if (NO.test(s)) return { kind: 'no' }
  if (wants) return { kind: 'makeWhat' }
  if (/謝|辛苦|感恩|ありがと|お疲れ|thank/.test(s)) return { kind: 'thanks' }
  if (/你好|嗨|哈囉|早安|午安|晚安|こんにちは|おはよう|hello|hi\b/.test(s)) return { kind: 'hello' }
  return { kind: 'unknown' }
}

/** how good a dish ought to come out, made well: at the grill by how its seasonings suit the food (the first in
 * full, a second a little, past two overdone); anything else as it comes */
export function expectedTaste(d: Dish, id: string, dabs: Seasoning[]) {
  // (a dish off the fire as it comes (game/kitchen/research's trialIdeas): 玉子燒, 毛豆)
  if (d.roast && !KITCHEN_IDS.has(id)) {
    let t = 62
    dabs.forEach((k, i) => {
      if (k in PAIRING) {
        const p = k as keyof typeof PAIRING
        t += (PAIRING[p][id] ?? PAIRING_DEFAULT[p]) * (i === 0 ? 1 : 0.6)
      }
    })
    if (dabs.length > 2) t -= (dabs.length - 2) * 12
    return Math.round(Math.max(5, Math.min(98, t)))
  }
  return 72
}

/** the seasonings that suit a food best, best first (only those that do it good) */
export function bestDabs(d: Dish, id: string): Seasoning[] {
  // (none on a dish off the fire: it's served as it's made)
  if (KITCHEN_IDS.has(id)) return []
  return seasoningsOf(d).map((k) => ({ k, t: expectedTaste(d, id, [k]) }))
    .filter((x) => x.t > expectedTaste(d, id, []) + 4).sort((a, b) => b.t - a.t).map((x) => x.k)
}

/** the dish's name, as the chef would say it */
export const dishName = (d: Dish, id: string, dabs: Seasoning[], lang: Lang) => {
  const it = findItem(d, id)!
  return partName(it, d.roast?.names[id] ?? it.name, id, dabs, lang, kindOf(d))
}
/** (item 2028) the dish as the menu lists it: its names in both the menu's languages */
export const partOf = (d: Dish, id: string, dabs: Seasoning[]): Part => ({ id, dabs, name: dishName(d, id, dabs, 'zh'), ja: dishName(d, id, dabs, 'ja') })

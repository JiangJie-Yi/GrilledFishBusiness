// (item 2032) What's said of the owner's rides to the market and of the rare fish he brings home: his own words, and the day's log. Three languages; `{f}` the fish, `{w}` its weight,
// `{u}` how one of it's counted in Chinese (a fish 尾, a tuna's collar 塊, a pair of roe 副).
import type { Spoken } from './commuteLines'
import type { Lang } from './i18n'
import { unitOf, type SpecialFish } from './specialFish'

/** a pool with its fish written in */
export const saidOf = (pool: Spoken, { id, name }: Pick<SpecialFish, 'id' | 'name'>, weight = ''): Spoken => {
  const said: Record<Lang, string> = { zh: weight.replace(' kg', ' 公斤').replace(' g', ' 公克'), ja: weight.replace(' kg', 'キロ').replace(' g', 'グラム'), en: weight }
  const of = (w: Record<Lang, readonly string[]>, l: Lang) => w[l].map((s) => s.replace('{f}', l === 'en' ? name.en.toLowerCase() : name[l]).replace('{w}', said[l]).replace('{u}', unitOf(id)))
  const put = (w: Record<Lang, readonly string[]>) => ({ zh: of(w, 'zh'), ja: of(w, 'ja'), en: of(w, 'en') })
  return { ...put(pool), ...(pool.to ? { to: Object.fromEntries(Object.entries(pool.to).map(([k, v]) => [k, put(v)])) } : {}) }
}

/** off to it (he's by himself at that hour, as often as not) */
export const GOES_OFF: Spoken = {
  zh: ['天氣正好，我去市集一趟。', '我去市集看看魚，馬上回來！', '趁沒下雨，跑一趟市集。'],
  ja: ['いい天気だ、市場まで行ってくる。', 'ちょっと市場で魚を見てくるよ！', '雨が降らないうちに、市場へひとっ走り。'],
  en: ["Fine weather. I'm off to the market.", "Off to see what fish they've got. Back soon!", 'A run to the market while it stays dry.'],
  to: { nobody: {
    zh: ['天氣正好，去市集看看。', '聽說今天的魚不錯，走一趟。', '趁沒下雨，跑一趟市集吧。'],
    ja: ['いい天気だ、市場でものぞくか。', '今日は魚がいいらしい、行ってみよう。', '雨が降らないうちに、市場へ行くか。'],
    en: ['Fine weather. Let me see the market.', 'They say the fish is good today. Off I go.', "To the market, then, while it's dry."] } },
}
/** home again: with a rare fish; with none */
export const HOME_RARE: Spoken = {
  zh: ['看我帶了什麼回來，{w}的{f}！', '今天運氣好，遇到{w}的{f}！', '市集最後一{u}{f}，被我搶到了！'],
  ja: ['見てくれ、{w}の{f}だ！', '今日はついてる、{w}の{f}に会えた！', '市場で最後の{f}、手に入れたぞ！'],
  en: ['Look what I found: {f}, {w}!', 'My lucky day: {f}, {w}!', "The market's last {f}, and I got it!"],
  to: { nobody: {
    zh: ['{w}的{f}，今天真是走運。', '這{u}{f}，得好好想想怎麼吃。'],
    ja: ['{w}の{f}か、今日はついてるな。', 'この{f}、さてどうやって食べようか。'],
    en: ['{w} of {f}. What luck today.', 'Now, how shall I cook this {f}?'] } },
}
export const HOME_PLAIN: Spoken = {
  zh: ['我回來了，今天的貨又新鮮又便宜。', '回來了！市集的東西就是新鮮。'],
  ja: ['ただいま、今日は新しくて安かったぞ。', '戻ったぞ！やっぱり市場のものは新しい。'],
  en: ["I'm back. Fresh today, and cheap.", "Back! Nothing's as fresh as the market's."],
  to: { nobody: { zh: ['今天的貨又新鮮又便宜。', '嗯，買得划算。'], ja: ['今日は新しくて安かったな。', 'うん、いい買い物だった。'], en: ['Fresh today, and cheap.', 'Mm. A good buy.'] } },
}
/** what's to be done with it: himself, before opening or after closing; the crew, after closing; the day's special */
export const SELF_NOW: Spoken = {
  zh: ['離開店還早，先把這{u}{f}烤來吃。', '這{u}{f}，我自己先嚐嚐。'], ja: ['開店まで時間がある、この{f}を焼いて食べよう。', 'この{f}は、まず自分で味わうか。'],
  en: ["Time before we open: I'll grill this {f} for myself.", "I'll have this {f} myself."],
}
export const SELF_LATER: Spoken = {
  zh: ['這{u}{f}留著，收店後我慢慢吃。', '晚點收了店，再來好好享用這{u}{f}。'], ja: ['この{f}は取っておいて、店じまいのあとゆっくり食べよう。', '閉店したら、この{f}をじっくり味わうぞ。'],
  en: ["I'll keep this {f} for after closing.", "Once we've shut, this {f} is mine."],
}
export const TREAT_LATER: Spoken = {
  zh: ['今晚收店後，這{u}{f}烤給大家吃！', '大家加油，收店後請你們吃{f}！'], ja: ['今夜は店じまいのあと、この{f}をみんなに焼くぞ！', 'みんな頼むぞ、終わったら{f}をごちそうする！'],
  en: ["After closing, this {f}'s for all of you!", "Do your best tonight. The {f}'s on me after!"],
  to: { nobody: {
    zh: ['今晚收店後，烤{f}給大家吃吧。', '大家最近辛苦了，這{u}{f}請他們吃。'], ja: ['今夜、みんなにこの{f}を焼いてやろう。', 'みんな頑張ってるからな、この{f}をごちそうしよう。'],
    en: ["I'll grill this {f} for the crew tonight.", "They've worked hard. This {f}'s for them."] } },
}
export const TREAT_NOW: Spoken = {
  zh: ['趁還沒開店，大家先來吃{f}！', '先別忙，這{u}{f}一起吃！'], ja: ['開店前に、みんなで{f}を食べよう！', '手を休めて、この{f}をみんなで！'], en: ['Before we open, come and have some {f}!', 'Leave that a moment. Come and share this {f}!'],
}
export const PUTS_UP: Spoken = {
  zh: ['今天的限定就是{f}，賣完就沒了！', '{f}寫上去，看誰先點。'], ja: ['今日の限定は{f}、なくなり次第おしまいだ！', '{f}を書き出したぞ、誰が一番に頼むかな。'],
  en: ["Today's special is {f}, till it's gone!", "The {f}'s up on the wall. Who'll be first?"],
}
export const GONE_FAST: Spoken = {
  zh: ['{f}賣完了！', '今天的{f}到這裡為止！'], ja: ['{f}、売り切れだ！', '今日の{f}はここまで！'], en: ["That's the last of the {f}!", 'The {f} is all gone!'],
}
/** after closing, before he's grilled it: the crew called to it; nobody's said what's to be done with it, or some of the special's left over */
export const CALLS_TREAT: Spoken = {
  zh: ['大家辛苦了，先別走，我來烤{f}！', '說好的{f}，現在就烤，收好就過來坐！'], ja: ['みんなお疲れ、帰る前に{f}を焼くぞ！', '約束の{f}、今から焼くから座って待ってて！'],
  en: ["Good work, all. Don't go yet: I'm grilling the {f}!", "The {f} I promised: it's going on now. Come and sit!"],
}
/** the platter put down before them on the bar */
export const SERVES: Spoken = {
  zh: ['來，趁熱吃！', '好了，大家一起吃！'], ja: ['さあ、熱いうちに！', 'できたぞ、みんなで食べよう！'], en: ["Here, while it's hot!", "It's ready. Let's all eat!"],
}
export const CALLS_SUPPER: Spoken = {
  zh: ['這{f}不能放到明天，大家分著吃。', '還有{f}，吃了再走！'], ja: ['この{f}は明日まで置けない、みんなで分けよう。', '{f}が残ってる、食べていって！'], en: ["This {f} won't keep. Let's share it.", "There's {f} left. Have some before you go!"],
}
/** he's eaten it by himself */
export const ATE_SELF: Spoken = {
  zh: ['好吃……整個人都活過來了。', '這{u}{f}，值得跑這一趟。'], ja: ['うまい……生き返るなあ。', 'この{f}、行った甲斐があった。'], en: ['So good... I feel alive again.', 'This {f} was worth the ride.'],
}

/** the day's log, and the notice over the shop: `t` one of three languages */
export const marketSays = (lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
  return {
    /** he's off; `back` about when he's home */
    off: (back: string) => t(`老闆騎車去市集採買，${back} 左右回來`, `店主がバイクで市場へ、${back}ごろ戻り`, `The owner's off to the market, back about ${back}`),
    photo: t('老闆從市集傳來照片', '店主が市場から写真を送ってきた', 'The owner sent a picture from the market'),
    bought: (what: string, paid: string, saved: string) => t(`市集採買：${what}（${paid}，比平常省 ${saved}）`, `市場で仕入れ：${what}（${paid}、いつもより ${saved} 安い）`, `From the market: ${what} (${paid}, ${saved} under usual)`),
    rare: (fish: string, weight: string, paid: string, unit: string) => t(`還帶回一${unit}${fish}，${weight}（${paid}）`, `さらに珍しい${fish}、${weight}（${paid}）`, `And a rare ${fish.toLowerCase()}, ${weight} (${paid})`),
    none: t('老闆在市集逛了一圈，沒買東西', '店主は市場をひと回りして、何も買わなかった', 'The owner had a look round the market and bought nothing'),
    boxed: (fish: string) => t(`${fish}放進冰盒了，點冰盒決定怎麼吃`, `${fish}を氷の箱へ。箱をクリックして食べ方を選ぶ`, `The ${fish.toLowerCase()} is on ice. Click the box to choose`),
    print: (fish: string, pages: number) => t(`老闆拓了一張${fish}的魚拓（${pages}／8）`, `店主が${fish}の魚拓をとった（${pages}／8）`, `A fish print of the ${fish.toLowerCase()} for the book (${pages}/8)`),
    bigger: (fish: string, weight: string, unit: string) => t(`${weight}，是最大的一${unit}${fish}，魚拓換新的`, `${weight}、これまでで一番大きい${fish}。魚拓を新しく`, `${weight}: the biggest ${fish.toLowerCase()} yet, a new print for the book`),
    up: (dish: string, n: number, price: string) => t(`當日限定：${dish}，${n} 份，一份 ${price}`, `本日限定：${dish}、${n}食、一食 ${price}`, `Today's special: ${dish}, ${n} portions, ${price} each`),
    sold: (dish: string) => t(`當日限定${dish}賣完了`, `本日限定の${dish}は完売`, `Today's special sold out: ${dish}`),
    down: (n: number) => t(`當日限定撤下，剩 ${n} 份大家當宵夜`, `本日限定を下げた。残り${n}食はみんなの夜食に`, `The special's down; the crew have the ${n} left`),
    vigor: (fish: string, was: number, now: number) => (now > was ? t(`老闆吃了${fish}，最大精神 ${was} → ${now}`, `店主が${fish}を食べ、気力の上限 ${was} → ${now}`, `The owner had the ${fish.toLowerCase()}: most energy ${was} → ${now}`)
      : t(`老闆吃了${fish}，精神上限已經是最高的 ${now}`, `店主が${fish}を食べた。気力の上限はもう最大の ${now}`, `The owner had the ${fish.toLowerCase()}: his energy is at its most, ${now}`)),
    treat: (fish: string, n: number, v: number) => t(`老闆烤${fish}請大家吃，${n} 人好感 +${v}`, `店主が${fish}をみんなに、${n}人の好感度 +${v}`, `The owner grilled the ${fish.toLowerCase()} for the crew: ${n} fonder by ${v}`),
    supper: (fish: string, n: number, v: number) => t(`收店後一起吃了${fish}，${n} 人好感 +${v}`, `店じまいのあと${fish}をみんなで、${n}人の好感度 +${v}`, `${fish} shared after closing: ${n} fonder by ${v}`),
    full: t('八種都集滿了！魚攤老闆娘送來一面大漁旗，以後好魚先留給你', '八種そろった！魚屋のおかみさんが大漁旗をくれた。これからはいい魚を取っておいてくれる', "All eight! The fish lady sends a big-catch flag, and she'll keep the good ones for you"),
    /** wanted to open with him on the road */
    opens: t('老闆馬上回來，等他進門就開店', '店主がもうすぐ戻る。着いたら開店', "The owner's on his way back. Opening as he's in"),
  }
}

/** on the wall's strip and the board out before the door: a sign's words, not a card's */
export const specialSigns = (lang: Lang) => ({
  head: lang === 'en' ? 'Today only' : '本日限定',
  out: lang === 'ja' ? '完売' : lang === 'en' ? 'Sold out' : '完售',
  /** how many there are, on the strip: `kanji` the same, as the wall writes its figures */
  only: (n: number, kanji: string) => (lang === 'ja' ? `${kanji}食限り` : lang === 'en' ? `Only ${n}` : `限量${kanji}份`),
})

/** on its cards: the scooter's, the picture from the market, the ice box, the book of rubbings */
export const marketCards = (lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
  return {
    scooter: t('機車', 'バイク', 'Scooter'), close: t('關閉', '閉じる', 'Close'),
    go: t('現在去市集', '今から市場へ', 'To the market now'),
    self: t('好天氣他自己會去，大約隔天一次', '晴れた日は、一日おきに自分で', 'On fine days he goes by himself'),
    /** why he can't just now (game/stock/marketStalls' NoTrip); `wet`: it's raining already */
    no: (why: 'open' | 'away' | 'been' | 'rain' | 'early' | 'shut' | 'tired' | 'busy', wet: boolean, back: string) => ({
      open: t('營業中，老闆走不開', '営業中は離れられない', 'The shop’s open: he can’t leave it'),
      away: t(`老闆去市集，${back} 左右回來`, `店主は市場へ、${back}ごろ戻り`, `He’s at the market, back about ${back}`),
      been: t('今天已經去過市集了', '市場には今日もう行った', 'He’s been to the market today'),
      rain: wet ? t('下雨，今天不騎車', '雨の日は乗らない', 'It’s raining: no riding today') : t('等一下會下雨，不騎車', 'もうすぐ雨、乗らないでおく', 'Rain’s on its way: no riding'),
      early: t('市集十點才開', '市場は十時から', 'The market opens at ten'),
      shut: t('市集要收攤了，明天再去', '市場はもう店じまい、また明日', 'The stalls are packing up. Tomorrow, then'),
      tired: t('老闆累了，先讓他休息', '店主はお疲れ、まず休もう', 'He’s worn out. Let him rest first'),
      busy: t('老闆正在忙，等一下', '店主は手がふさがっている', 'He’s busy just now'),
    })[why],
    /** the scooter's own tip as he can go */
    tip: t('機車・去市集採買', 'バイク・市場へ仕入れ', 'Scooter: to the market'),
    photo: t('市集傳來的照片', '市場からの写真', 'From the market'),
    have: (n: number) => t(`店裡 ${n}`, `店に ${n}`, `${n} in`),
    off: (p: number) => t(`便宜 ${p}%`, `${p}%安い`, `${p}% off`),
    rare: t('特殊', '珍魚', 'Rare'), whole: (kg: string, n: number) => t(`${kg}・${n} 份`, `${kg}・${n}食`, `${kg}, serves ${n}`),
    take: t('買', '買う', 'Buy'), taken: t('要買', '買う', 'Buying'),
    dear: t('錢不夠，買不起', 'この魚には予算不足', 'Too dear for today'),
    crate: t('箱子', '箱', 'Crate'), least: t('少一份', '一つ減らす', 'One less'), more: t('多一份', '一つ増やす', 'One more'),
    these: t('就買這些', 'これで頼む', 'Buy these'), none: t('都不買', '買わない', 'Buy nothing'), all: t('都買', '全部', 'All of it'), his: t('讓老闆決定', 'おまかせ', 'Let him choose'),
    // ---- the ice box
    ice: t('冰盒', '氷の箱', 'Ice box'), fresh: t('今天到貨', '本日入荷', 'In today'),
    boxHint: t('點一下決定怎麼用', 'クリックで使い道を決める', 'Click to choose what it’s for'), bookHint: t('點一下看魚拓帖', 'クリックで魚拓帖を見る', 'Click for the fish prints'),
    empty: t('今天沒有特殊的魚', '今日は珍しい魚なし', 'No rare fish today'),
    use: { self: t('自己吃', '自分で食べる', 'For himself'), treat: t('犒賞員工', 'みんなに', 'For the crew'), special: t('當日限定', '本日限定', 'Today’s special') },
    does: {
      self: (was: number, now: number) => (now > was ? t(`最大精神 ${was} → ${now}`, `気力上限 ${was} → ${now}`, `Most energy ${was} → ${now}`) : t(`最大精神已滿 ${now}`, `気力上限は最大 ${now}`, `Most energy: ${now}`)),
      treat: (bond: number, pair: number) => t(`好感 +${bond}，彼此 +${pair}`, `好感度 +${bond}、互いに +${pair}`, `Bond +${bond}, crew +${pair}`),
      special: (n: number, price: string) => t(`${n} 份，一份 ${price}`, `${n}食、一食 ${price}`, `${n} at ${price} each`),
    },
    when: { now: t('現在烤', '今焼く', 'Now'), after: t('收店後烤', '閉店後に', 'After closing'), wall: t('馬上掛出去', 'すぐ掲示', 'Up at once') },
    not: { open: t('營業中不能掛', '営業中は出せない', 'Not while open'), selling: t('正在賣', '販売中', 'On sale'), treated: t('今天請過了', '今日はもう', 'Once a day'), gone: t('已經拿去烤了', 'もう焼いている', 'On the fire'), chosen: t('選了別的', '別のに決定', 'Another chosen') },
    set: t('決定了', '決まり', 'Chosen'), left: (n: number) => t(`剩 ${n} 份`, `残り ${n}食`, `${n} left`), out: t('完售', '完売', 'Sold out'),
    unsaid: t('沒決定的話，收店後大家分著吃', '決めなければ、閉店後にみんなで', 'Left undecided, the crew share it after closing'),
    again: t('再按一次就能改', 'もう一度押すと選び直せる', 'Press it again to change it'),
    drag: t('把魚拖過去，或按一下', '魚をドラッグ、または押す', 'Drag the fish over, or press'),
    // ---- the book of rubbings
    book: t('魚拓帖', '魚拓帖', 'Fish prints'), page: (d: number) => t(`第 ${d} 天`, `${d}日目`, `Day ${d}`), times: (n: number) => t(`遇到 ${n} 次`, `${n}回`, `${n} so far`),
    how: { self: t('自己吃', '自分で', 'His own supper'), treat: t('犒賞員工', 'みんなに', 'For the crew'), special: t('當日限定', '本日限定', 'Day’s special'), crew: t('收店後分著吃', '閉店後みんなで', 'Shared at closing') },
    flag: t('八種都集滿了：大漁旗插在冰盒邊，好魚先留給你', '八種そろった記念の大漁旗。いい魚は取っておいてくれる', 'All eight: the big-catch flag is yours, and the best fish kept for you'),
    goal: t('集滿八種，市集的老闆娘有禮物', '八種そろうと、おかみさんから贈り物', 'All eight, and the fish lady has a gift'),
  }
}

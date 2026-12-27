// (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情…三角關係…處不來，爭執的問題，就有可能中途搬離」) What's said of all that goes on between them: the day's log's line at each turn of it (game/staff/
// heartDay's news), and the relations chart's names for how far it's gone and its one line of how things stand. {a}, {b}, {x}, {by}, {other}: their names (the owner's, as the log calls him);
// {over} what the words were over; {why} why it's so (WHY_SAYS). Only what can be seen upstairs or read off the chart; nothing of the kind of anyone under twenty (game/staff/courtship's mayCourt).
export type Said = { zh: string; ja: string; en: string }

/** the owner, in the lines */
export const HEART_OWNER: Said = { zh: '老闆', ja: '店主', en: 'the boss' }
/** (item 2007) what one of the staff is to the owner, in a word, and a line on it: hers, his */
export const OWNER_TIES = {
  dating: { f: { zh: '女朋友', ja: '彼女', en: 'Girlfriend' }, m: { zh: '男朋友', ja: '彼氏', en: 'Boyfriend' }, says: { zh: '跟老闆交往中', ja: '店主と交際中', en: 'Going out with you' } },
  married: { f: { zh: '太太', ja: '妻', en: 'Wife' }, m: { zh: '先生', ja: '夫', en: 'Husband' }, says: { zh: '跟老闆結婚了', ja: '店主と結婚している', en: 'Married to you' } },
} as const satisfies Record<'dating' | 'married', { f: Said; m: Said; says: Said }>
/** what two under one roof have words over */
export const ROW_NAMES: Readonly<Record<'dishes' | 'light' | 'snore' | 'bath' | 'tv' | 'snack', Said>> = {
  dishes: { zh: '誰洗碗', ja: '皿洗いの当番', en: "whose turn it's to wash up" }, light: { zh: '關燈', ja: '消灯', en: 'the light' }, snore: { zh: '打呼', ja: 'いびき', en: 'snoring' },
  bath: { zh: '佔著浴室', ja: '風呂の順番', en: 'the bathroom' }, tv: { zh: '搶遙控器', ja: 'リモコン', en: 'the remote' }, snack: { zh: '被吃掉的布丁', ja: '消えたプリン', en: 'a missing pudding' },
}

/** how far it's gone between two of them, by name: nothing of it, at ease with each other, teasing, something between them, going out; at odds, going out still; his companion */
export const STEP_NAMES: readonly Said[] = [
  { zh: '同事', ja: '同僚', en: 'Colleagues' }, { zh: '熟悉', ja: '打ち解けた', en: 'At ease' }, { zh: '打情罵俏', ja: 'じゃれ合い', en: 'Teasing' }, { zh: '曖昧', ja: 'いい感じ', en: 'Something there' }, { zh: '交往', ja: '交際', en: 'Going out' },
]
export const STATE_NAMES = {
  spat: { zh: '鬧彆扭', ja: 'けんか中', en: 'Not speaking' }, ex: { zh: '分手了', ja: '別れた', en: 'Broken up' }, three: { zh: '三角關係', ja: '三角関係', en: 'A triangle' },
  row: { zh: '處不來', ja: '不仲', en: "Don't get on" }, omen: { zh: '快要搬走', ja: '出て行きそう', en: 'About to move out' }, cold: { zh: '冷淡', ja: '冷めた', en: 'Cool' },
  good: { zh: '好朋友', ja: '仲良し', en: 'Good friends' },
} as const satisfies Record<string, Said>

/** why it's gone as far as it has (game/staff/courtship's whyOf). {c}: the more winning of the two */
export const WHY_SAYS: Readonly<Record<'alone' | 'said' | 'charm' | 'home' | 'fit' | 'roof' | 'work', Said>> = {
  alone: { zh: '目前只有{by}動了心', ja: '今のところ{by}の片思い', en: 'only {by} feels it so far' },
  said: { zh: '話說開以後，兩個人都認了', ja: '話し合って、お互い認めた', en: "it's been said out loud, and both own up to it" },
  charm: { zh: '{c}很有魅力，讓人很快就動心', ja: '{c}は魅力があって、すぐ惹かれた', en: '{c} is hard not to fall for' },
  home: { zh: '在二樓常一起打電動、吃宵夜', ja: '二階でよく一緒に遊んでいる', en: 'they do everything together upstairs' },
  fit: { zh: '個性本來就合得來', ja: 'もともと気が合う', en: "they've always got on" },
  roof: { zh: '住在同一層樓，天天見面', ja: '同じ二階で毎日顔を合わせる', en: 'under one roof, every day' },
  work: { zh: '常常一起上班', ja: 'よく同じ日に働く', en: 'always on the same nights' },
}

/** the chart's one line of how two of them stand. {why} the above; {n} days */
export const STAND_SAYS = {
  1: { zh: '{a}和{b}越來越有話聊：{why}。', ja: '{a}と{b}はよく話すようになった。{why}。', en: '{a} and {b} have more and more to say to each other: {why}.' },
  2: { zh: '{a}和{b}一見面就鬥嘴、互相捉弄：{why}。', ja: '{a}と{b}は会えばじゃれ合ってばかり。{why}。', en: "{a} and {b} can't stop teasing each other: {why}." },
  3: { zh: '{a}和{b}眼神對到就臉紅，誰都還沒說破：{why}。', ja: '{a}と{b}は目が合うと赤くなる。まだどちらも言わない。{why}。', en: '{a} and {b} blush when their eyes meet, and neither says so: {why}.' },
  alone: { zh: '{by}對{other}有意思，{other}好像還沒發現。', ja: '{by}は{other}が気になっている。{other}はまだ気づいていない。', en: "{by} is sweet on {other}, who hasn't noticed yet." },
  dating: { zh: '{a}和{b}在一起第 {n} 天了。', ja: '{a}と{b}は付き合って {n} 日目。', en: "{a} and {b}: day {n} of going out." },
  companion: { zh: '{a}是老闆的伴，閉店時陪在他身邊。', ja: '{a}は店主のそばにいる人。閉店中も一緒。', en: "{a} is the boss's companion, by his side while the shop's shut." },
  spat: { zh: '{a}和{b}在鬧彆扭，這兩天不太講話。', ja: '{a}と{b}はけんか中。ここ二日ほとんど口をきいていない。', en: "{a} and {b} are at odds; they've barely spoken in days." },
  ex: { zh: '{a}和{b}分手了，見面還有點尷尬。', ja: '{a}と{b}は別れたばかり。まだ少し気まずい。', en: "{a} and {b} have broken up. It's still awkward." },
  row: { zh: '{a}和{b}為了{over}吵過架，氣還沒消。', ja: '{a}と{b}は{over}でもめて、まだ怒っている。', en: '{a} and {b} had words over {over}, and are still sore.' },
  omen: { zh: '{a}和{b}吵太多次了，有人開始打包，再吵就會搬走。', ja: '{a}と{b}はもめすぎた。荷造りが始まっている。次は出て行く。', en: "{a} and {b} have rowed once too often: someone's packing. Once more and they're gone." },
  good: { zh: '{a}和{b}感情很好。', ja: '{a}と{b}は仲がいい。', en: '{a} and {b} are good friends.' },
  cold: { zh: '{a}和{b}互相看不順眼。', ja: '{a}と{b}はそりが合わない。', en: "{a} and {b} rub each other the wrong way." },
  same: { zh: '{a}和{b}：普通同事。', ja: '{a}と{b}：ふつうの同僚。', en: '{a} and {b}: colleagues, no more.' },
  jealous: { zh: '{a}和{b}都喜歡{x}，正在互相吃醋。', ja: '{a}と{b}はどちらも{x}が好き。やきもちを焼いている。', en: '{a} and {b} both like {x}, and are jealous of each other.' },
  vying: { zh: '{a}和{b}搶著對{x}好，誰也不讓誰。', ja: '{a}と{b}が{x}の世話を取り合っている。', en: '{a} and {b} are outdoing each other to please {x}.' },
  coldwar: { zh: '{a}和{b}為了{x}冷戰中，一句話都不講。', ja: '{a}と{b}は{x}のことで冷戦中。ひと言も話さない。', en: '{a} and {b} are not on speaking terms over {x}.' },
  showdown: { zh: '{a}和{b}要{x}說清楚：到底喜歡誰？', ja: '{a}と{b}が{x}に迫った。どちらが好きなのか、と。', en: '{a} and {b} have put it to {x}: which of them is it?' },
} as const satisfies Record<string | number, Said>

/** the day's log's. (`tease` and `spark` have one for when only one of them feels it) */
export const HEART_NEWS = {
  tease: { zh: '{a}和{b}最近一見面就鬥嘴，笑成一團。（打情罵俏：{why}）', ja: '{a}と{b}は最近、会えばじゃれ合って笑っている。（じゃれ合い：{why}）', en: "{a} and {b} can't pass each other without a joke these days. (Teasing: {why})" },
  teaseAlone: { zh: '{by}最近特別愛找{other}講話，{other}好像還沒發現。', ja: '{by}は最近やたらと{other}に話しかける。{other}はまだ気づいていない。', en: '{by} keeps finding reasons to talk to {other}, who seems not to have noticed.' },
  spark: { zh: '{a}和{b}眼神一對到就臉紅，誰都沒說破。（曖昧：{why}）', ja: '{a}と{b}は目が合うと赤くなる。どちらも何も言わない。（いい感じ：{why}）', en: '{a} and {b} blush when their eyes meet, and neither says a thing. (Something there: {why})' },
  cooled: { zh: '{a}和{b}之間淡了，又變回普通同事。', ja: '{a}と{b}の仲は冷めて、ふつうの同僚に戻った。', en: 'It has cooled between {a} and {b}: colleagues again.' },
  jealous: { zh: '{a}和{b}都喜歡{x}，兩個人開始暗暗吃醋。', ja: '{a}と{b}はどちらも{x}が好き。静かなやきもちが始まった。', en: '{a} and {b} both like {x}. The jealousy has begun.' },
  showdown: { zh: '{a}和{b}把話攤開來問{x}：「你到底喜歡誰？」', ja: '{a}と{b}が{x}に詰め寄った。「結局、どっちが好きなの？」', en: '{a} and {b} have it out with {x}: "Which of us is it?"' },
  chosen: { zh: '{x}選了{a}。{b}紅著眼眶說：「……祝你們幸福。」', ja: '{x}は{a}を選んだ。{b}は目を赤くして言った。「……お幸せに。」', en: '{x} chose {a}. {b}, eyes red: "...Be happy, you two."' },
  neither: { zh: '{x}誰都沒選。{a}和{b}都很受傷。', ja: '{x}はどちらも選ばなかった。{a}も{b}も傷ついた。', en: '{x} chose neither. {a} and {b} are both hurt.' },
  bowed: { zh: '{b}想通了，退出成全{a}和{x}。', ja: '{b}は身を引いて、{a}と{x}を応援することにした。', en: '{b} has stepped aside for {a} and {x}.' },
  eased: { zh: '{a}和{b}為了{over}吵起來，{by}在旁邊勸開了。', ja: '{a}と{b}が{over}でもめたが、{by}が間に入って収めた。', en: '{a} and {b} started over {over}; {by} talked them down.' },
  omen: { zh: '{a}和{b}又為了{over}大吵。二樓多了一個打包的紙箱，再吵下去會有人搬走。', ja: '{a}と{b}がまた{over}で大げんか。二階に荷造りの箱が出てきた。このままだと誰かが出て行く。', en: "{a} and {b} have had another row over {over}. There's a packing box upstairs now: once more and someone's gone." },
  madeup: { zh: '{a}和{b}互相道歉，和好了。', ja: '{a}と{b}はお互いに謝って仲直りした。', en: '{a} and {b} have said sorry and made up.' },
  moves: { zh: '{a}受不了{b}，提著行李搬出二樓：「我還是自己租房子好了。」', ja: '{a}は{b}に耐えられず、荷物を持って二階を出た。「やっぱり自分で部屋を借ります。」', en: "{a} has had enough of {b}, and moves out, bags in hand: \"I'll find my own place.\"" },
  quits: { zh: '{a}受不了{b}，連工作都辭了：「謝謝照顧，我做到今天。」', ja: '{a}は{b}に耐えられず、店も辞めた。「お世話になりました。今日までにします。」', en: '{a} has had enough of {b}, and of the job: "Thanks for everything. Today\'s my last."' },
  talkedWell: { zh: '老闆把{a}和{b}找來坐下，一人倒一杯茶，把{over}的事說開了。兩個人都低頭道歉。', ja: '店主が{a}と{b}を座らせ、お茶を淹れて{over}の件を話し合った。二人とも頭を下げた。', en: 'The boss sat {a} and {b} down over a cup of tea, and {over} got talked through. Both said sorry.' },
  talkedPoor: { zh: '老闆找{a}和{b}談{over}的事，兩個人嘴上說好，還是不看對方。明天可以再試一次。', ja: '店主が{a}と{b}に{over}の件で話をした。返事はしたが、まだ目を合わせない。明日また話せる。', en: 'The boss had a word with {a} and {b} over {over}. They said yes, and still won\'t look at each other. Try again tomorrow.' },
} as const satisfies Record<string, Said>
/** the first words two of them have over a thing: each its own */
export const ROW_NEWS: Readonly<Record<keyof typeof ROW_NAMES, readonly Said[]>> = {
  dishes: [{ zh: '二樓的碗放了兩天沒人洗，{a}和{b}為了該誰洗吵了起來。', ja: '二階の皿が二日も放置。どちらの当番かで{a}と{b}がけんかになった。', en: "Two days of dishes upstairs, and {a} and {b} have had words over whose turn it is." }],
  light: [{ zh: '{a}要看書，{b}要睡覺，兩個人為了關不關燈吵了起來。', ja: '{a}は本を読みたい、{b}は寝たい。消灯をめぐって言い合いになった。', en: '{a} wants to read, {b} wants to sleep: words over the light.' }],
  snore: [{ zh: '{a}說{b}打呼吵得人睡不著，{b}說自己才不會打呼。', ja: '{a}は{b}のいびきで眠れないと言い、{b}はかいていないと言う。', en: "{a} says {b}'s snoring keeps everyone up. {b} says there's no such thing." }],
  bath: [{ zh: '{a}泡澡泡了一個鐘頭，{b}在門口等到發火。', ja: '{a}が一時間も風呂を占領し、待っていた{b}が怒った。', en: '{a} was in the bath an hour. {b}, waiting outside, lost patience.' }],
  tv: [{ zh: '{a}和{b}搶遙控器，誰也不讓誰。', ja: '{a}と{b}がリモコンを取り合って譲らない。', en: '{a} and {b} fell out over the remote, neither giving way.' }],
  snack: [{ zh: '{a}冰著的布丁不見了，{b}說不知道，嘴邊還有焦糖。', ja: '{a}のプリンが消えた。{b}は知らないと言うが、口の端にカラメルが。', en: "{a}'s pudding is gone. {b} knows nothing about it, with caramel on their chin." }],
}

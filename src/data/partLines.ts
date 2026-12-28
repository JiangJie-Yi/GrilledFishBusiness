/**
 * (Item 2029, the owner's 「因為是工讀生多半是打雜(打掃、洗碗、搬貨)，較全能一些…一般會希望能供住」) What the part-timers say: young, polite, a little breathless, glad to be of use. At the
 * job in hand as they set about it (`PART_WORK`); to themselves, by what they are the rest of the day (`PART_OWN`: a student, one writing a thesis, one on a working holiday; `when` it's so),
 * in the week of their exams (`PART_EXAM`), with their shift nearly done (`PART_SOON`), with their room up the stair (`PART_UPSTAIRS`); praised, and told off. What they say coming in is with
 * the rest's (data/commuteLines' `part`), what's said upstairs too (data/homeTalk's `by`). No line promises what they don't then do; no school's name in any, nor a brand's.
 */
import type { Lang } from './i18n'
import type { PartKindId } from './people'

export type PartPool = Readonly<Record<Lang, readonly string[]>>

/** setting about a job: a place cleared, the sink, the broom, what's ready carried out for the floor, off to the boxes at the door, and there, one of them taken up (`lift`); what the stock keeper would
 * see to with none in */
export const PART_WORK: Readonly<Record<'clear' | 'sink' | 'sweep' | 'food' | 'boxes' | 'lift' | 'stock', PartPool>> = {
  clear: {
    zh: ['這個位子我來收！', '我來，我來！', '收乾淨，下一位就能坐了。', '好，碗盤交給我～'],
    ja: ['ここ、片付けます！', '自分、行きます！', 'きれいにして、次の方をお通しできますね。', 'はい、お皿は任せてください～'],
    en: ["I'll clear this one!", "Me, I've got it!", 'Clean it up, and the next one can sit down.', 'Right, leave the plates to me~'],
  },
  sink: {
    zh: ['水槽的碗，我來洗！', '袖子捲起來，開洗！', '洗碗我最拿手了。', '泡泡多一點，洗得比較快。'],
    ja: ['流しのお皿、洗います！', '袖まくって、洗うぞー！', '皿洗いなら任せてください。', '泡を多めに、手早くいこう。'],
    en: ["I'll wash what's in the sink!", 'Sleeves up, and off we go!', 'Dishes are what I do best.', 'More suds, less scrubbing.'],
  },
  sweep: {
    zh: ['趁現在沒人走，掃一下。', '角落也要掃到～', '走道掃乾淨，客人才好走。'],
    ja: ['今のうちに、ささっと掃いちゃおう。', '隅っこまで、ちゃんとね。', '通路はきれいにしておかないと。'],
    en: ["Quick sweep while nobody's coming.", 'Into the corners too~', 'A clean way through for everyone.'],
  },
  food: {
    zh: ['外場忙不過來吧？這個我端！', '這個我來，小心燙～', '我端得動，放心！'],
    ja: ['ホール、手が足りませんよね？これ運びます！', 'これ、自分が。熱いので気をつけて～', '持てます、大丈夫です！'],
    en: ["Floor's stretched? I'll take this!", "This one's mine. Hot, coming through~", "I can carry it, don't worry!"],
  },
  boxes: {
    zh: ['貨到了，我來搬！', '門口的貨，我去搬進來！', '有貨！等我一下，馬上回來。'],
    ja: ['荷物、来ましたね。運びます！', '表の荷物、中に入れてきます！', '荷物だ！ちょっと行ってきます。'],
    en: ["Delivery's in. I'll carry it!", "I'll bring the boxes in from the front!", 'Boxes! Back in a moment.'],
  },
  lift: {
    zh: ['一、二、三……起！', '這箱好重……沒問題！', '用腿的力氣，腰才不會痛。'],
    ja: ['せーの、よいしょ！', '重っ……いけます！', '腰じゃなくて、足で持ち上げる、と。'],
    en: ['One, two, three... up!', "Heavy... no, I've got it!", 'Lift with the legs, not the back.'],
  },
  stock: {
    zh: ['今天沒有倉儲，後面我去弄。', '補貨我也會，我去！', '我去看看哪裡缺什麼。'],
    ja: ['今日は仕入れの人がいないので、裏は自分が。', '補充もできます、行ってきます！', '足りないもの、見てきます。'],
    en: ["No stock keeper tonight, so the back's mine.", 'I can restock too. On it!', "I'll see what's running short."],
  },
}

/** `today`, a day they've been in class (`eve`, one with class tomorrow) */
export type PartWord = { zh: string; ja: string; en: string; when?: 'today' | 'eve' }
export const PART_OWN: Readonly<Record<PartKindId, readonly PartWord[]>> = {
  student: [
    { zh: '明天早八……沒關係，撐得住。', ja: '明日一限か……まあ、いける。', en: "First class at eight tomorrow... I'll live.", when: 'eve' },
    { zh: '下課直接過來，背包好重。', ja: '授業のあと直行だから、かばんが重い。', en: 'Straight here from class. My bag weighs a ton.', when: 'today' },
    { zh: '報告還差兩頁。', ja: 'レポート、あと二ページ。', en: 'Two more pages of that essay.' },
    { zh: '這個月的生活費有著落了。', ja: '今月の生活費、なんとかなりそう。', en: "That's this month's money sorted." },
    { zh: '社團的人說想來吃烤魚。', ja: 'サークルのみんなが焼き魚食べたいって。', en: 'My club wants to come for grilled fish.' },
  ],
  grad: [
    { zh: '論文第三章……回去再說。', ja: '論文の第三章……帰ってから考えよう。', en: 'Chapter three... later.' },
    { zh: '實驗室的機器還在跑，希望沒當掉。', ja: '研究室の装置、止まってませんように。', en: 'I hope the lab machine is still running.', when: 'today' },
    { zh: '指導教授應該不會來這裡吃飯吧。', ja: '先生、ここには食べに来ないよな……。', en: "My supervisor wouldn't eat here, would he?" },
    { zh: '站著工作，腦袋反而清楚。', ja: '立って働くと、かえって頭がすっきりする。', en: 'On my feet, my head clears.' },
  ],
  away: [
    { zh: '下次放假，想去看海。', ja: '次の休みは、海を見に行こう。', en: 'The sea, on my next day off.' },
    { zh: '這裡的晚上，比我老家熱鬧。', ja: 'ここの夜は、地元よりにぎやかだな。', en: 'Nights here are livelier than back home.' },
    { zh: '魚的名字，又多記了一個。', ja: '魚の名前、また一つ覚えた。', en: "That's one more fish I know by name." },
    { zh: '下一站的機票，快存到了。', ja: '次の航空券まで、あと少し。', en: 'Nearly enough for the next ticket.' },
  ],
}
/** a student's, the week before their exams and through them (game/guests/pastime's examsNear) */
export const PART_EXAM: PartPool = {
  zh: ['考試週……單字卡放在圍裙口袋。', '這禮拜考兩科，洗碗當背書。', '考完這週，我要睡一整天。'],
  ja: ['試験週間……単語カードはエプロンのポケットに。', '今週は二科目。洗い物しながら暗記だ。', '試験が終わったら、一日寝てやる。'],
  en: ['Exam week... flash cards in my apron pocket.', 'Two papers this week. I revise as I wash.', "When it's over I'm sleeping a whole day."],
}
/** the last half hour of their shift */
export const PART_SOON: PartPool = {
  zh: ['快下班了，加油！', '手邊的先做完，再下班。', '再一下下就下班了。'],
  ja: ['もうすぐ上がりだ、がんばろう！', '手元のを片付けてから、上がろう。', 'あとちょっとで上がりだ。'],
  en: ['Nearly done, keep going!', 'Finish this first, then home.', "Just a bit longer and that's me."],
}
/** with a room upstairs */
export const PART_UPSTAIRS: PartPool = {
  zh: ['住樓上真好，下班走樓梯就到。', '房租省下來，可以存錢了。', '樓上的棉被……先工作，先工作。'],
  ja: ['上に住めるの、最高だな。階段上がるだけだもん。', '家賃が浮いた分、貯金できる。', '上の布団が……いや、まず仕事。'],
  en: ['Living upstairs is the best. Home is one stair away.', 'No rent to pay. I can save at last.', 'That quilt upstairs... no, work first.'],
}
/** praised by the owner; told off by him */
export const PART_PRAISED: PartPool = {
  zh: ['真的嗎？那碗盤都交給我！', '謝謝老闆！我要跟我媽說！', '嘿嘿，我會更努力的！'],
  ja: ['ほんとですか？じゃあ、お皿は全部任せてください！', 'ありがとうございます！母に報告します！', 'えへへ、もっとがんばります！'],
  en: ['Really? Then leave every last plate to me!', "Thanks, boss! I'm telling my mum!", "Heh. I'll work even harder!"],
}
export const PART_SCOLDED: PartPool = {
  zh: ['對、對不起！我馬上去！', '啊……對不起，我剛剛恍神了。', '抱歉老闆，我記住了。'],
  ja: ['す、すみません！すぐ行きます！', 'あっ……すみません、ぼーっとしてました。', 'すみません店長、覚えておきます。'],
  en: ['S-sorry! On it now!', 'Oh... sorry, I drifted off.', "Sorry, boss. I'll remember."],
}

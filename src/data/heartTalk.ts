// (item 1960, the owner's 「打情罵俏->曖昧->發展出戀情」, 「三角關係」, 「處不來，爭執的問題」) What's said upstairs at what they're seen at by how it stands between them (game/staff/heartScenes): each scene's
// words with the moment of it they go with (game/staff/heartPoses: the poke, the look back, the bow), so a line's never said over something else. Over their heads only: the day's log has the turns
// it takes (data/heartNews), not these. {n}: the one spoken to, by the name they call them.
import type { Lang } from './i18n'

/** who says it. Two of them: A the one it falls to first (who dries the other's hair, who comes up behind), B the other; three: A and B the two after the one, X that one (or the owner between two) */
export type HeartWho = 'A' | 'B' | 'X'
export type HeartLine = readonly [at: number, who: HeartWho, zh: string, ja: string, en: string]
export const HEART_LANG: Readonly<Record<Lang, 2 | 3 | 4>> = { zh: 2, ja: 3, en: 4 }
/** `boss`: which of them the owner may be (`-`: none of them; not said: only that); `on`: only before work, or only after it */
export type HeartScript = { boss?: string; on?: 'day' | 'late'; lines: readonly HeartLine[] }

export const FLIRT_TALK: readonly HeartScript[] = [
  { lines: [
    [1, 'A', '臉頰好軟喔。', 'ほっぺ、やわらかい。', 'Your cheeks are so soft.'], [3.2, 'B', '幹嘛啦！', 'もう、なに！', 'Hey! What was that for?'],
    [6, 'A', '生氣了？', '怒った？', 'Are you mad?'], [7.7, 'B', '才沒有。', '怒ってないし。', "I'm not."],
    [10, 'B', '換我了。', '今度はこっちの番。', 'My turn.'], [12.3, 'A', '喂，很癢！', 'ちょ、くすぐったい！', 'Stop, that tickles!'], [15, 'B', '誰叫你先弄我。', '先にやったの、そっち。', 'You started it.'],
    [19, 'A', '你笑起來比較好看。', '笑ってるほうがいいよ。', 'You look better laughing.'], [21.4, 'B', '你對誰都這樣講吧？', 'みんなに言ってるんでしょ。', 'You say that to everyone.'],
    [24.2, 'A', '哪有，只有你。', '{n}にだけだよ。', 'Nope. Only you.'],
  ] },
  { on: 'late', lines: [
    [1, 'A', '你今天一直在看我。', '今日ずっと見てたでしょ。', 'You kept looking at me today.'], [3.2, 'B', '誰看你啊！', '見てないって！', 'I did not!'],
    [6, 'A', '耳朵紅了喔。', '耳、赤いよ。', 'Your ears are red.'], [7.7, 'B', '那是太熱了。', '暑いだけ。', "It's just hot in here."],
    [10, 'B', '你沒看我，怎麼知道？', '見てなきゃ、わかんないよね？', 'How would you know, unless you looked?'], [12.3, 'A', '我、我是在看鍋子！', 'な、鍋を見てたの！', 'I was watching the pot!'],
    [15, 'B', '嗯……鍋子喔。', 'ふーん、鍋ねえ。', 'Mm-hm. The pot.'], [19, 'A', '好啦，被你抓到了。', 'はいはい、負けました。', 'Fine, you got me.'],
    [21.4, 'B', '早點承認嘛。', '最初から認めればいいのに。', 'You could have just said so.'],
  ] },
  { on: 'day', lines: [
    [1, 'A', '你頭髮翹起來了。', '寝ぐせついてる。', "Your hair's sticking up."], [3.2, 'B', '不要弄啦！', 'さわらないで！', "Don't touch it!"],
    [6, 'A', '很可愛啊。', 'かわいいのに。', "It's cute, though."], [7.7, 'B', '……你很煩耶。', '……もう、うるさい。', "...You're so annoying."],
    [10, 'B', '你自己也翹啊。', 'そっちもついてるよ。', 'Yours is worse.'], [12.3, 'A', '哪裡？這裡？', 'え、どこ？ここ？', 'Where? Here?'], [15, 'B', '騙你的。', 'うそだよ。', 'Made you look.'],
    [19, 'A', '你等一下不要跑。', 'あとで覚えてて。', 'Just you wait.'], [21.4, 'B', '來啊來啊。', 'できるもんならね。', 'Try me.'],
  ] },
  { boss: 'A', lines: [
    [1, 'A', '頭髮上黏了一顆飯粒。', '髪にごはん粒ついてるぞ。', "There's rice in your hair."], [3.2, 'B', '老闆你騙人！', '店長、うそでしょ！', "Boss, you're making that up!"],
    [6, 'A', '生氣啦？', '怒ったか？', 'Cross with me?'], [7.7, 'B', '才沒有。', '怒ってません。', "I'm not."],
    [10, 'B', '換我了，老闆。', '今度はこっちの番ですよ。', 'My turn, boss.'], [12.3, 'A', '喂喂，很癢啦。', 'おいおい、くすぐったいって。', 'Hey, hey, that tickles.'],
    [15, 'B', '原來老闆怕癢。', '店長、くすぐり弱いんだ。', 'So the boss is ticklish.'], [19, 'A', '別跟其他人講喔。', 'みんなには内緒だぞ。', "Don't tell the others."],
    [21.4, 'B', '看老闆的表現。', 'それは店長しだいです。', 'Depends how nice you are.'],
  ] },
  { boss: 'B', lines: [
    [1, 'A', '老闆，臉上有炭。', '店長、顔に炭ついてます。', "Boss, there's charcoal on your face."], [3.2, 'B', '又騙我！', 'またか！', 'Not again!'],
    [6, 'A', '老闆很好騙耶。', '店長、すぐ信じますよね。', 'You always fall for it.'], [7.7, 'B', '你喔。', 'まったく。', "You're something else."],
    [10, 'B', '這次是真的，這裡。', '今度はほんとだ、ほらここ。', 'No, really. Right here.'], [12.3, 'A', '老闆很煩耶！', 'もう、店長！', 'Boss, stop it!'],
    [15, 'B', '一比一。', 'これで一対一。', "Now we're even."], [19, 'A', '那下次再比一次。', 'じゃあ、また今度勝負です。', 'Rematch next time, then.'], [21.4, 'B', '好，我等你。', 'おう、待ってる。', "You're on."],
  ] },
]
export const NEAR_TALK: readonly HeartScript[] = [
  { lines: [
    [9, 'B', '……你剛剛在看我嗎？', '……今、見てた？', '...Were you looking at me?'], [11.4, 'A', '沒有啊，在發呆。', 'ううん、ぼーっとしてた。', 'No. Just daydreaming.'],
    [18.4, 'B', '你的手好冰。', '手、冷たいね。', "Your hand's cold."], [20.6, 'A', '等一下就暖了。', 'すぐあったまるよ。', "It'll warm up."],
  ] },
  { lines: [
    [1.8, 'A', '今天好安靜喔。', '今日、静かだね。', "It's so quiet today."], [4.9, 'B', '嗯，這樣也不錯。', 'うん。こういうのも、いいね。', 'Mm. This is nice, too.'],
    [18.4, 'A', '再坐一下好不好？', 'もう少し、こうしてていい？', 'Can we stay a bit longer?'], [20.6, 'B', '……嗯。', '……うん。', '...Mm.'],
  ] },
  { on: 'late', lines: [
    [1.8, 'A', '你手上的繭又多了。', '手のまめ、増えたね。', "You've got more calluses."], [4.9, 'B', '你怎麼知道的？', 'なんで知ってるの？', 'How do you know that?'],
    [9, 'A', '……剛好看到。', '……たまたま見えただけ。', '...I just happened to see.'], [18.4, 'B', '很粗的手，對吧。', 'ごつごつしてるでしょ。', 'Rough hands, right?'], [20.6, 'A', '我喜歡。', '好きだよ、この手。', 'I like them.'],
  ] },
  { boss: 'A', lines: [
    [1.8, 'A', '坐在這裡好舒服。', 'ここは落ち着くなあ。', "It's comfortable up here."], [4.9, 'B', '老闆可以常來啊。', '店長、もっと来てくださいよ。', 'You should come up more, boss.'],
    [9, 'A', '……我是你老闆耶。', '……一応、店長だからな。', "...I'm your boss, you know."], [18.4, 'B', '現在不是。', '今は、ちがいます。', 'Not right now.'], [20.6, 'A', '……說得也是。', '……そうだな。', '...Fair enough.'],
  ] },
  { boss: 'B', lines: [
    [1.8, 'A', '老闆，累了嗎？', '店長、疲れてますか。', 'Tired, boss?'], [4.9, 'B', '坐一下就好。', '少し座れば大丈夫だ。', 'I just need to sit a while.'],
    [9, 'A', '那就多坐一下。', 'じゃあ、ゆっくりしてください。', 'Then sit as long as you like.'], [18.4, 'B', '你的手好冰。', '手、冷たいな。', "Your hand's cold."], [20.6, 'A', '老闆的很暖。', '店長のは、あったかいです。', 'Yours is warm.'],
  ] },
]
/** by the way they're sweet on each other (game/staff/heartScenes' SweetId) */
export const SWEET_TALK: Readonly<Record<'hands' | 'lean' | 'feed' | 'dryer' | 'hug' | 'brow', readonly HeartScript[]>> = {
  hands: [
    { lines: [
      [2.8, 'A', '放假要不要去逛緣日？', '休みの日、縁日行かない？', 'The shrine fair on our day off?'], [5.2, 'B', '好啊，你請客。', '行く行く。おごりね。', 'Sure. Your treat.'],
      [8.2, 'A', '又是我請？', 'またおごり？', 'My treat again?'], [10.4, 'B', '誰叫你牽著我不放。', '手、離してくれないから。', "You won't let go of my hand."], [12.8, 'A', '哈哈，說不過你。', 'あはは、かなわないな。', "Ha, I can't win."],
    ] },
    { lines: [
      [2.8, 'A', '你的手好暖。', '手、あったかいね。', "Your hand's warm."], [5.2, 'B', '剛剛抱著茶杯啊。', 'さっき湯のみ持ってたから。', 'I just had a mug of tea.'],
      [8.2, 'A', '那我以後當你的茶杯。', 'じゃあ、これからは湯のみの代わり。', "Then I'll be your mug."], [10.4, 'B', '什麼啦。', 'なにそれ。', 'What does that even mean?'],
    ] },
    { boss: 'A', lines: [
      [2.8, 'A', '下次公休，去看海？', '次の定休日、海でも見に行くか。', 'Next day off, shall we see the sea?'], [5.2, 'B', '好啊！老闆開車？', '行きたい！店長の運転で？', "Yes! You're driving?"],
      [8.2, 'A', '那當然。', 'もちろん。', 'Of course.'], [10.4, 'B', '那我帶便當。', 'じゃあ、お弁当つくります。', "Then I'll pack lunch."],
    ] },
    { boss: 'B', lines: [
      [2.8, 'A', '老闆的手都是炭的味道。', '店長の手、炭の匂いがする。', 'Your hands smell of charcoal, boss.'], [5.2, 'B', '洗不掉啊，職業病。', '職業病だ、落ちないんだ。', 'Comes with the job.'],
      [8.2, 'A', '我喜歡這個味道。', 'この匂い、好きですよ。', 'I like it.'], [10.4, 'B', '……害我不好意思。', '……照れるだろ。', "...You'll make me blush."],
    ] },
  ],
  lean: [
    { lines: [
      [4.2, 'B', '累了？', '疲れた？', 'Tired?'], [6.4, 'A', '一下下就好。', 'ちょっとだけ。', 'Just for a minute.'], [12, 'B', '你睡著啦？', '寝ちゃった？', 'Are you asleep?'],
      [14.4, 'A', '沒有，在聽你的心跳。', 'ううん、心臓の音聞いてた。', 'No. Listening to your heart.'], [17.6, 'B', '……很吵嗎？', '……うるさい？', '...Is it loud?'], [20, 'A', '剛剛好。', 'ちょうどいい。', 'Just right.'],
    ] },
    { lines: [
      [4.2, 'B', '肩膀借你。', '肩、貸してあげる。', 'You can have my shoulder.'], [6.4, 'A', '不收錢？', 'タダで？', 'For free?'], [9, 'B', '一杯奶茶。', 'ミルクティー一杯。', 'One milk tea.'], [11.4, 'A', '成交。', 'のった。', 'Deal.'],
    ] },
    { boss: 'A', lines: [
      [4.2, 'B', '老闆最近很累喔。', '店長、お疲れですね。', "You've been tired lately, boss."], [6.4, 'A', '讓我靠五分鐘。', '五分だけ貸してくれ。', 'Let me lean here five minutes.'], [10, 'B', '十分鐘也可以。', '十分でもいいですよ。', "Ten's fine, too."],
    ] },
    { boss: 'B', lines: [
      [4.2, 'B', '怎麼啦？', 'どうした？', 'What is it?'], [6.4, 'A', '沒事，想靠一下。', 'なんでもないです。こうしたくて。', 'Nothing. I just wanted to.'], [10, 'B', '好，我不動。', 'わかった、動かない。', "All right. I won't move."],
    ] },
  ],
  feed: [
    { lines: [
      [0.7, 'A', '來，啊……', 'はい、あーん。', 'Say ahh.'], [3, 'B', '好好吃！', 'おいしい！', 'Mm, so good!'], [6.3, 'B', '換你，啊……', '次はそっち、あーん。', 'Your turn. Ahh.'],
      [8.6, 'A', '你餵的比較甜。', '食べさせてもらうと甘いね。', "It's sweeter from you."], [11.9, 'A', '再一顆？', 'もう一個いく？', 'One more?'], [14.2, 'B', '太幸福了。', 'しあわせ。', 'This is bliss.'],
      [17.5, 'B', '再一顆給你。', 'もう一個、あげる。', 'Another one for you.'],
    ] },
    { boss: 'A', lines: [
      [0.7, 'A', '新口味，幫我試試。', '新しい味だ、味見してくれ。', 'New flavour. Try it for me.'], [3, 'B', '好吃！可以賣了！', 'おいしい！お店に出せますよ！', "It's good! Put it on the menu!"],
      [6.3, 'B', '老闆也吃，啊……', '店長も、あーん。', 'You too, boss. Ahh.'], [8.6, 'A', '嗯，你餵的特別好吃。', 'うん、こりゃ格別だ。', "Mm. It's better from you."], [11.9, 'A', '再來一顆。', 'もう一個どうだ。', 'Have another.'],
    ] },
    { boss: 'B', lines: [
      [0.7, 'A', '老闆，啊……', '店長、あーん。', 'Boss, say ahh.'], [3, 'B', '我自己會吃……好吃。', '自分で食べるって……うまい。', 'I can feed myself... Mm, good.'],
      [6.3, 'B', '來，換你。', 'ほら、お返し。', 'Here, your turn.'], [8.6, 'A', '好甜！', 'あまーい！', 'So sweet!'], [11.9, 'A', '老闆，再一顆。', '店長、もう一個。', 'One more, boss.'],
    ] },
  ],
  dryer: [
    { lines: [
      [2.2, 'A', '會不會太燙？', '熱くない？', 'Too hot?'], [4.6, 'B', '剛剛好。', 'ちょうどいい。', 'Just right.'], [9, 'A', '你頭髮好細喔。', '髪、細いね。', "Your hair's so fine."],
      [14.8, 'B', '明天換我幫你吹。', '明日は交代ね。', "I'll do yours tomorrow."], [17.2, 'A', '說好了喔。', '約束だよ。', "It's a promise."],
    ] },
    { boss: 'A', lines: [
      [2.2, 'A', '會太燙嗎？', '熱くないか？', 'Too hot?'], [4.6, 'B', '不會。老闆好會吹。', '大丈夫です。店長、上手ですね。', "No. You're good at this, boss."],
      [9, 'A', '扇炭火練出來的。', '炭火で鍛えたからな。', 'Years of fanning charcoal.'], [14.8, 'B', '我又不是烤魚！', '焼き魚じゃないですよ！', "I'm not a grilled fish!"],
    ] },
    { boss: 'B', lines: [
      [2.2, 'A', '老闆，頭低一點。', '店長、ちょっと下向いて。', 'Head down a bit, boss.'], [4.6, 'B', '這樣？', 'こうか？', 'Like this?'],
      [9, 'A', '白頭髮又多一根。', '白髪、また一本増えました。', 'One more grey hair.'], [14.8, 'B', '那根是你害的。', 'それは誰かさんのせいだ。', "That one's your fault."],
    ] },
  ],
  hug: [
    { lines: [
      [2.4, 'B', '哇，嚇我一跳！', 'わ、びっくりした！', 'You startled me!'], [4.8, 'A', '充電一下。', '充電中。', 'Recharging.'], [7.6, 'B', '充到幾趴了？', '何パーセントになった？', 'How full are you?'], [10, 'A', '還早得很。', 'まだまだ。', 'Not even close.'],
    ] },
    { lines: [
      [2.4, 'B', '怎麼突然？', '急にどうしたの？', "What's this for?"], [4.8, 'A', '沒事，想抱一下。', 'なんでもない。こうしたかっただけ。', 'Nothing. I just wanted to.'], [8.4, 'B', '……那再一下下。', '……じゃあ、もうちょっと。', '...A little longer, then.'],
    ] },
    { boss: 'A', lines: [
      [2.4, 'B', '老闆！嚇我一跳。', '店長！びっくりした。', 'Boss! You startled me.'], [4.8, 'A', '謝謝你一直都在。', 'いつもいてくれて、ありがとう。', 'Thanks for always being here.'], [8.4, 'B', '……這句話很犯規。', '……それ、ずるいです。', "...That's not fair."],
    ] },
    { boss: 'B', lines: [
      [2.4, 'B', '喔，是你啊。', 'おっ、びっくりした。', "Oh, it's you."], [4.8, 'A', '老闆的背好大喔。', '店長の背中、大きい。', 'Such a broad back, boss.'], [8.4, 'B', '搬炭搬出來的。', '炭運びで鍛えたからな。', "That's from hauling charcoal."],
    ] },
  ],
  brow: [
    { lines: [[3.4, 'A', '沒有發燒吧？', '熱はないね。', 'No fever, then.'], [8, 'B', '有也是你害的。', 'あったら、そっちのせい。', "If there were, it'd be you."]] },
    { on: 'late', lines: [[3.4, 'A', '今天也辛苦了。', '今日もおつかれさま。', 'You worked hard today.'], [8, 'B', '你也是。', 'そっちもね。', 'So did you.']] },
    { on: 'day', lines: [[3.4, 'A', '今天也一起加油。', '今日もがんばろうね。', "Let's have a good day."], [8, 'B', '嗯，充滿電了。', 'うん、充電できた。', 'Mm. All charged up.']] },
    { boss: 'A', lines: [[3.4, 'A', '有你在真好。', 'いてくれてよかった。', "I'm glad you're here."], [8, 'B', '我也是，老闆。', 'こちらこそです、店長。', 'So am I, boss.']] },
    { boss: 'B', lines: [[3.4, 'A', '老闆，不要太拚了。', '店長、無理しないでくださいね。', "Don't overdo it, boss."], [8, 'B', '好，聽你的。', 'わかった、そうする。', 'All right. Whatever you say.']] },
  ],
}

/** what the words are over (game/staff/romance's RowOver): each side's, by turns, four seconds each; good for any hour of the day (the night they're about is the last one) */
export type RowKind = 'dishes' | 'light' | 'snore' | 'bath' | 'tv' | 'snack'
export const ROW_TALK: Readonly<Record<RowKind, readonly HeartScript[]>> = {
  dishes: [
    { lines: [
      [0.2, 'A', '碗又放著不洗！', 'またお皿出しっぱなし！', 'You left the dishes again!'], [4.2, 'B', '我等一下就要洗了啊！', 'あとで洗うつもりだったの！', 'I was about to do them!'],
      [8.2, 'A', '你每次都說等一下！', 'いつも「あとで」でしょ！', 'You always say that!'], [12.2, 'B', '那你自己洗啊！', 'じゃあ自分で洗えば！', 'Then do them yourself!'],
    ] },
    { lines: [
      [0.2, 'A', '這個杯子放三天了吧。', 'このコップ、三日はあるよね。', "This cup's been here three days."], [4.2, 'B', '那個又不是我的。', 'それ、違う人のでしょ。', "That one's not mine."],
      [8.2, 'A', '上面寫你的名字耶。', '名前、書いてあるけど。', "It's got your name on it."], [12.2, 'B', '……那又怎樣！', '……だから何！', '...So what!'],
    ] },
  ],
  light: [
    { lines: [
      [0.2, 'A', '昨天燈又開到天亮！', '昨日も朝まで電気つけてた！', 'The light was on till dawn again!'], [4.2, 'B', '我書看到一半啊。', '本がいいところだったの。', 'I was at the good part!'],
      [8.2, 'A', '我都不用睡了是嗎！', 'こっちは寝られないの！', "I couldn't sleep at all!"], [12.2, 'B', '你不會戴眼罩喔！', 'アイマスクすればいいでしょ！', 'Then wear a mask!'],
    ] },
    { lines: [
      [0.2, 'A', '睡覺可以關燈嗎？', '寝る時くらい電気消してよ。', "Can't you turn the lamp off?"], [4.2, 'B', '全黑我睡不著。', '真っ暗だと眠れないの。', "I can't sleep in the dark."],
      [8.2, 'A', '全亮我睡不著！', '明るいと眠れないの！', "I can't sleep in the light!"], [12.2, 'B', '那就都不要睡啊！', 'じゃあ二人とも起きてれば！', "Then let's both stay up!"],
    ] },
  ],
  snore: [
    { lines: [
      [0.2, 'A', '你打呼跟卡車一樣。', 'いびき、トラックみたいだった。', 'You snore like a truck.'], [4.2, 'B', '我哪有打呼！', 'いびきなんてかいてない！', 'I do not snore!'],
      [8.2, 'A', '我錄下來了，要聽嗎？', '録音したけど、聞く？', 'I recorded it. Want to hear?'], [12.2, 'B', '你錄我幹嘛啦！', 'なんで録るの！', 'Why would you record me!'],
    ] },
    { lines: [
      [0.2, 'A', '我昨天又整晚沒睡。', '昨日も一睡もできなかった。', "I didn't sleep a wink last night."], [4.2, 'B', '這也要怪我？', 'それもこっちのせい？', "And that's my fault?"],
      [8.2, 'A', '不然打呼的是誰？', 'いびきかいてたの、誰？', 'Who was snoring, then?'], [12.2, 'B', '你自己也會磨牙好嗎！', 'そっちだって歯ぎしりするくせに！', 'You grind your teeth, you know!'],
    ] },
  ],
  bath: [
    { lines: [
      [0.2, 'A', '你洗澡洗一個小時！', 'お風呂、一時間も入ってた！', 'You were in there an hour!'], [4.2, 'B', '我才進去一下子。', 'ちょっとしか入ってないよ。', 'It was ten minutes!'],
      [8.2, 'A', '熱水都被你用光了！', 'お湯、なくなったんだけど！', 'You used all the hot water!'], [12.2, 'B', '你不會早點洗喔！', '先に入ればよかったでしょ！', 'Then go first next time!'],
    ] },
    { lines: [
      [0.2, 'A', '浴室地上都是頭髮。', 'お風呂場、髪の毛だらけ。', "There's hair all over the bathroom."], [4.2, 'B', '怎麼知道是我的？', '誰のかわからないでしょ。', "How d'you know it's mine?"],
      [8.2, 'A', '樓上才幾個人啊！', 'ここ、何人もいないよ！', "There's only a few of us here!"], [12.2, 'B', '我掃就是了，兇什麼！', '掃除すればいいんでしょ！', "Fine, I'll clean it! Stop shouting!"],
    ] },
  ],
  tv: [
    { lines: [
      [0.2, 'A', '我在看，你轉什麼台！', '見てたのに、なんで変えるの！', 'I was watching that!'], [4.2, 'B', '你明明在滑手機！', 'スマホいじってたでしょ！', 'You were on your phone!'],
      [8.2, 'A', '我有在聽！', '聞いてたの！', 'I was listening!'], [12.2, 'B', '那你聽收音機就好啦！', 'じゃあラジオでいいでしょ！', 'Then get a radio!'],
    ] },
    { lines: [
      [0.2, 'A', '電動可以小聲一點嗎？', 'ゲームの音、下げてくれない？', 'Could you turn that game down?'], [4.2, 'B', '已經很小聲了。', 'もう十分小さいよ。', "It's already down."],
      [8.2, 'A', '樓下都聽得到！', '下まで聞こえてる！', 'They can hear it downstairs!'], [12.2, 'B', '是你耳朵太好！', '耳がよすぎるんじゃない？', 'Your ears are too good!'],
    ] },
  ],
  snack: [
    { lines: [
      [0.2, 'A', '我的布丁呢？', 'プリンどこ？', "Where's my pudding?"], [4.2, 'B', '什麼布丁？', 'プリンって？', 'What pudding?'],
      [8.2, 'A', '上面有寫我的名字！', '名前書いてあったでしょ！', 'It had my name on it!'], [12.2, 'B', '……那個很好吃。', '……おいしかったよ。', '...It was very good.'],
    ] },
    { lines: [
      [0.2, 'A', '整包洋芋片剩這一片？', 'ポテチ、これ一枚だけ？', 'One crisp left in the whole bag?'], [4.2, 'B', '我有留給你啊。', '残しといたよ。', 'I saved it for you.'],
      [8.2, 'A', '一片！', '一枚だけ！', 'One!'], [12.2, 'B', '有留就不錯了！', '残しただけいいでしょ！', 'Better than none!'],
    ] },
  ],
}
export const HUFF_TALK: readonly HeartScript[] = [
  { lines: [[10.9, 'A', '看什麼看。', '何見てるの。', 'What are you looking at?'], [12.8, 'B', '誰看你了。', '見てないし。', "I'm not."]] },
  { boss: '-AB', lines: [[12.2, 'A', '……好尷尬。', '……気まずい。', '...This is awkward.']] },
  { boss: '-AB', lines: [[4, 'A', '（還在生氣啊……）', '（まだ怒ってる……）', '(Still cross...)'], [7, 'B', '（幹嘛一直看我……）', '（さっきから何……）', '(Why the look...)']] },
]
export const AMENDS_TALK: readonly HeartScript[] = [
  { lines: [
    [1.9, 'A', '對不起！', 'ごめん！', "I'm sorry!"], [1.9, 'B', '對不起！', 'ごめん！', "I'm sorry!"], [3.4, 'B', '好痛……', 'いたた……', 'Ow...'],
    [6, 'A', '我講話太衝了。', '言い過ぎた。', 'I was too harsh.'], [7.6, 'B', '我也是。', 'こっちこそ。', 'So was I.'],
  ] },
  { lines: [
    [1.9, 'A', '對不起！', 'ごめん！', "I'm sorry!"], [1.9, 'B', '對不起！', 'ごめん！', "I'm sorry!"], [3.4, 'A', '你頭好硬！', '石頭だね！', "Your head's like a rock!"],
    [6, 'A', '下一餐我請。', '次のごはん、おごる。', "Next meal's on me."], [7.6, 'B', '那我要加大。', 'じゃあ大盛りで。', 'Make mine a large.'],
  ] },
]
export const VIE_TALK: readonly HeartScript[] = [
  { boss: '-AB', lines: [
    [0.6, 'A', '{n}，吃丸子嗎？', '{n}、お団子どう？', '{n}, want some dango?'], [4, 'B', '先擦擦汗吧。', '先に汗ふいて。', 'Here, wipe your face first.'],
    [7.4, 'A', '我特地去買的耶！', 'わざわざ買ってきたのに！', 'I went out just for these!'], [10.8, 'B', '這條是剛曬好的！', 'これ、干したてなのに！', "It's fresh off the line!"],
    [14.3, 'X', '呃……兩個都謝謝。', 'えっと……二人とも、ありがと。', 'Um... thanks, both of you.'], [17.7, 'B', '先拿我的！', 'こっちが先！', 'Mine first!'],
  ] },
  { lines: [
    [0.6, 'A', '辛苦了，吃點甜的。', 'おつかれさま、甘いのどうぞ。', 'Here, have something sweet.'], [4, 'B', '吃之前先擦手。', '食べる前に手をふいて。', 'Wipe your hands before you eat.'],
    [7.4, 'A', '我餵就不用擦了。', '食べさせてあげれば平気。', 'Not if I feed you.'], [10.8, 'B', '那我幫你擦。', 'じゃあ、ふいてあげる。', "Then I'll wipe them for you."],
    [14.3, 'X', '我、我自己來……', 'じ、自分でやるから……', 'I, I can manage...'],
  ] },
  { boss: 'X', lines: [
    [0.6, 'A', '老闆，吃丸子！', '店長、お団子どうぞ！', 'Boss, have some dango!'], [4, 'B', '老闆，先擦擦汗。', '店長、先に汗ふいてください。', 'Wipe your face first, boss.'],
    [7.4, 'A', '我特地去買的耶！', 'わざわざ買ってきたんです！', 'I went out just for these!'], [10.8, 'B', '這條是剛曬好的！', 'これ、干したてなんです！', "It's fresh off the line!"],
    [14.3, 'X', '啊……兩個都謝謝啊。', 'お、おう……二人ともありがとな。', 'Ah... thanks, both of you.'], [17.7, 'B', '老闆先拿我的！', '店長、こっちが先です！', 'Take mine first, boss!'],
  ] },
]
export const SHOWDOWN_TALK: readonly HeartScript[] = [
  { boss: '-AB', lines: [
    [0.4, 'A', '你到底喜歡誰？', '結局、誰が好きなの？', 'So who is it you like?'], [3.6, 'A', '我一直都是認真的。', 'ずっと本気だったよ。', "I've always meant it."],
    [7.6, 'B', '我也是。今天講清楚。', 'こっちだって本気。今日決めて。', 'So have I. Tell us today.'], [11.9, 'X', '我……', 'その……', 'I...'],
    [15.6, 'X', '對不起，再給我一點時間。', 'ごめん。少し時間をください。', "I'm sorry. I need a little time."], [20.2, 'B', '……好，我等你。', '……わかった、待ってる。', "...Fine. I'll wait."],
  ] },
  { lines: [
    [0.4, 'B', '我們兩個都在這裡了。', '二人ともここにいるよ。', "We're both here now."], [3.6, 'A', '是我先喜歡你的。', '先に好きになったのは、こっち。', 'I liked you first.'],
    [7.6, 'B', '喜歡又不是排隊。', '順番の問題じゃないでしょ。', "It's not a queue."], [11.9, 'X', '你們不要吵……', 'けんかしないで……', "Please don't fight..."],
    [15.6, 'X', '對不起，是我不好。', 'ごめん。はっきりしなくて。', "I'm sorry. This is my fault."], [20.2, 'A', '……我們等你。', '……待ってるから。', "...We'll wait."],
  ] },
  { boss: 'X', lines: [
    [0.4, 'A', '老闆，今天要講清楚。', '店長、今日こそはっきりしてください。', 'Boss, we need an answer.'], [3.6, 'A', '我不是在開玩笑的。', '冗談じゃないんです。', "I'm not joking about this."],
    [7.6, 'B', '我也是認真的。', 'こっちも本気です。', 'And I mean it, too.'], [11.9, 'X', '這個嘛……', 'それはだな……', 'Well, you see...'],
    [15.6, 'X', '抱歉，讓我想一想。', 'すまん、考えさせてくれ。', "I'm sorry. Let me think."], [20.2, 'B', '……不要讓我們等太久。', '……あまり待たせないでくださいね。', "...Don't keep us waiting."],
  ] },
]
/** the owner between two of them: his word to start with, each one's side of it and what he settles (by what it's over), and how they take it (`well`, or not) */
export const MEDIATE_TALK: { open: readonly HeartLine[]; over: Readonly<Record<RowKind, readonly HeartLine[]>>; well: readonly HeartLine[]; poor: readonly HeartLine[] } = {
  open: [[0.3, 'X', '好了好了，先別吵。', 'まあまあ、落ち着いて。', 'All right, easy now.']],
  over: {
    dishes: [[3.3, 'A', '碗每次都是我在洗！', 'お皿洗い、いつもこっちなんです！', "I'm always the one washing up!"], [8.3, 'B', '我只是晚一點洗啊。', 'あとでやるつもりだったんです。', 'I was going to do it later.'],
      [13.2, 'X', '那就輪流，一人一天。', 'じゃあ当番だ、一日交代。', 'Then take turns. A day each.']],
    light: [[3.3, 'A', '燈開到天亮，怎麼睡？', '朝まで明るくて、眠れません。', 'How can I sleep with the light on?'], [8.3, 'B', '全暗我睡不著……', '真っ暗だと眠れないんです……', "I can't sleep in the dark..."],
      [13.2, 'X', '我買個小夜燈上來。', '小さい常夜灯を買ってくる。', "I'll get a small night light."]],
    snore: [[3.3, 'A', '打呼打到牆壁在震！', 'いびきで壁が揺れてます！', 'The snoring shakes the walls!'], [8.3, 'B', '我睡著了怎麼知道。', '寝てるんだから、わかりませんよ。', "I'm asleep! How would I know?"],
      [13.2, 'X', '耳塞我買，床位分開。', '耳栓は買う。布団も離そう。', 'Earplugs on me. Futons apart.']],
    bath: [[3.3, 'A', '熱水都被用光了！', 'お湯、全部使われたんです！', "There's never any hot water left!"], [8.3, 'B', '我才洗二十分鐘。', '二十分しか入ってません。', 'I was only twenty minutes.'],
      [13.2, 'X', '一人十五分鐘，門口貼表。', '一人十五分。順番はドアに貼る。', 'Fifteen minutes each, on a list.']],
    tv: [[3.3, 'A', '看到一半就被轉台！', '途中で変えられたんです！', 'They changed it halfway through!'], [8.3, 'B', '明明在滑手機啊。', 'スマホ見てたじゃないですか。', 'You were on your phone.'],
      [13.2, 'X', '遙控器一人管一天。', 'リモコンは一日交代だ。', 'The remote: a day each.']],
    snack: [[3.3, 'A', '我的布丁又不見了！', 'プリンがまた消えたんです！', "My pudding's gone again!"], [8.3, 'B', '……我以為是大家的。', '……みんなのかと思って。', '...I thought it was for everyone.'],
      [13.2, 'X', '自己的寫名字，其他我買。', '自分のは名前を書け。残りは買う。', 'Name your own. I buy the rest.']],
  },
  well: [[16.6, 'A', '對不起，我太兇了。', 'ごめん、言い過ぎた。', 'Sorry. I was too hard on you.'], [18.4, 'B', '我也有不對。', 'こっちも悪かった。', 'I was wrong, too.'], [20.6, 'X', '這樣才對嘛。', 'それでいい。', "That's more like it."]],
  poor: [[16.6, 'A', '……好啦。', '……わかりましたよ。', '...Fine.'], [18.4, 'B', '……隨便。', '……別に。', '...Whatever.'], [20.6, 'X', '唉，改天再談吧。', 'はあ……また今度だな。', "We'll try again another day."]],
}

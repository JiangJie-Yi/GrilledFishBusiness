// (item 1684) What two who live upstairs say to each other in private, at night in the room (game/staff/dormChat's topics): each a word and
// its answer, the first said by one of them, the second by the other. {n}: the one spoken to, by the name they call them (game/staff/
// closedTalk's callName). Taiwanese staff in a Japanese-style shop in Taiwan: the Chinese plain spoken Taiwanese Mandarin.
/** what two of them talk of (game/staff/dormChat's dormTopic picks it) */
export type DormTopic = 'spat' | 'newlove' | 'dating' | 'crush' | 'close' | 'ok' | 'cold' | 'tired' | 'praised' | 'busy' | 'rain'

type Pair = readonly [string, string]
export const DORM_TALK: Record<DormTopic, { zh: readonly Pair[]; ja: readonly Pair[]; en: readonly Pair[] }> = {
  spat: {
    zh: [['……遙控器給我。', '自己拿。'], ['你還在生氣喔？', '沒有。（明明就有）'], ['{n}，昨天那件事……', '我現在不想講。'], ['今天的湯是你煮的？', '……嗯。很鹹嗎？隨便你。']],
    ja: [['……リモコン取って。', '自分で取れば。'], ['まだ怒ってる？', '別に。（怒ってる）'], ['{n}、昨日のことだけど……', '今は話したくない。'], ['今日の味噌汁、作ったの？', '……うん。しょっぱい？好きにして。']],
    en: [['...Pass the remote.', 'Get it yourself.'], ['Still cross?', 'No. (Clearly yes.)'], ['{n}, about yesterday...', "I don't want to talk about it now."], ['Did you make the soup today?', '...Yeah. Too salty? Whatever.']],
  },
  newlove: {
    zh: [['欸……所以我們現在算是在一起了？', '嗯。不要跟老闆講喔。'], ['今天上班一直想偷看你。', '我有發現啦，笨蛋。'], ['明天休假要不要去看電影？', '好啊，你請客。']],
    ja: [['ねえ……じゃあ私たち、付き合ってるってこと？', 'うん。店長にはまだ内緒ね。'], ['今日、仕事中ずっと見ちゃってた。', '気づいてたよ、ばか。'], ['明日休みなら映画行かない？', 'いいよ。おごりね。']],
    en: [['So... are we, like, together now?', "Yeah. Don't tell the boss yet."], ['I kept sneaking looks at you at work today.', 'I noticed, dummy.'], ['Movie on our day off?', "Sure. You're paying."]],
  },
  dating: {
    zh: [['{n}，肩膀給我靠一下。', '只能五分鐘喔。'], ['今天客人說你烤的魚很香。', '那你呢？你覺得呢？'], ['下次放假去神戶港好不好？', '好，去吃牛肉可樂餅。'], ['你手好冰。', '那你幫我握著啊。']],
    ja: [['{n}、ちょっと肩貸して。', '五分だけね。'], ['今日、お客さんが焼き魚いい匂いって。', 'で、あなたは？どう思う？'], ['今度の休み、神戸の港に行こうよ。', 'いいね、牛肉コロッケ食べよう。'], ['手、冷たいね。', 'じゃあ握っててよ。']],
    en: [['{n}, lend me your shoulder a bit.', 'Five minutes, tops.'], ['A customer said your fish smelled amazing today.', 'And you? What did you think?'], ['Next day off, Kobe harbour?', 'Deal. Beef croquettes on the pier.'], ['Your hands are freezing.', 'Then hold them.']],
  },
  crush: {
    zh: [['{n}，你有喜歡的人嗎？', '……幹嘛突然問這個。'], ['你今天頭髮不一樣耶。', '你……有注意到喔？'], ['這個布丁分你一半。', '欸，謝……謝謝。'], ['外面好冷，你被子夠不夠？', '夠啦……你自己也是。']],
    ja: [['{n}って、好きな人いるの？', '……なんで急にそんなこと。'], ['今日、髪型ちがうね。', '……気づいてくれたんだ。'], ['このプリン、半分あげる。', 'え、あ……ありがとう。'], ['外寒いね。布団足りてる？', '大丈夫……そっちこそ。']],
    en: [['{n}, is there someone you like?', '...Why ask that all of a sudden?'], ['Your hair looks different today.', '...You noticed?'], ['Half of this pudding is yours.', 'Oh, th... thanks.'], ["It's cold out. Enough blankets?", "I'm fine... you too, okay?"]],
  },
  close: {
    zh: [['來，再一局，這次我一定贏。', '你上次也這樣講。'], ['{n}，明天幫我代一下早班好不好？', '好啦，宵夜你請。'], ['有你在，二樓都比較熱鬧。', '肉麻欸你。'], ['你要不要吃泡麵？我煮兩包。', '加蛋。']],
    ja: [['よし、もう一局。今度こそ勝つ。', '前もそう言ってた。'], ['{n}、明日ちょっとシフト代わってくれない？', 'いいよ。夜食おごりね。'], ['{n}がいると二階がにぎやかでいいな。', '照れるからやめて。'], ['カップ麺食べる？二つ作るけど。', '卵入りで。']],
    en: [["One more round. I'm winning this time.", 'You said that last time.'], ['{n}, cover my early start tomorrow?', "Fine. You're buying the late snack."], ["It's livelier up here with you around.", 'Ugh, sappy.'], ['Instant noodles? Making two.', 'With an egg.']],
  },
  ok: {
    zh: [['今天幾點了？', '快四點了，早點睡吧。'], ['電視可以轉台嗎？', '可以啊，我沒在看。'], ['你明天有上班嗎？', '有，晚班。'], ['熱水還有嗎？', '應該還有，你先洗。']],
    ja: [['今何時？', 'もうすぐ四時。早く寝よう。'], ['チャンネル変えていい？', 'いいよ、見てないし。'], ['明日シフト入ってる？', 'うん、遅番。'], ['お湯まだある？', 'あると思う。先にどうぞ。']],
    en: [["What time's it?", 'Nearly four. Get some sleep.'], ['Mind if I change the channel?', "Go ahead, I'm not watching."], ['You on tomorrow?', 'Yeah, the late one.'], ['Any hot water left?', 'Should be. You go first.']],
  },
  cold: {
    zh: [['……你可以小聲一點嗎？', '我已經很小聲了。'], ['我的飲料是不是你喝的？', '我哪知道。'], ['燈可以關了嗎？', '……隨便。']],
    ja: [['……もう少し静かにしてくれない？', 'もう十分静かだけど。'], ['私のジュース飲んだ？', '知らない。'], ['電気消していい？', '……どうぞ。']],
    en: [['...Could you keep it down?', 'I am keeping it down.'], ['Did you drink my soda?', 'How would I know.'], ['Lights off?', '...Whatever.']],
  },
  tired: {
    zh: [['腳好痠……今天站了快十個鐘頭。', '來，痠痛貼布給你。'], ['{n}，我今天真的快累死了。', '看得出來，你先去躺一下。'], ['明天可以不要上班嗎……', '可以啊，你去跟老闆講。']],
    ja: [['足がパンパン……今日十時間近く立ってた。', 'ほら、湿布あげる。'], ['{n}、今日はもうへとへと。', '見ればわかるよ。先に横になりな。'], ['明日仕事行きたくない……', '店長に言えば？']],
    en: [['My feet... nearly ten hours standing today.', "Here, take a pain patch."], ['{n}, I am completely wiped out.', 'I can tell. Go lie down.'], ["I don't want to go in tomorrow...", 'Go tell the boss, then.']],
  },
  praised: {
    zh: [['老闆今天有誇我欸！', '真假？難怪你一直在笑。'], ['{n}，老闆今天稱讚我耶。', '不錯喔，那飲料你請。']],
    ja: [['今日店長に褒められた！', 'ほんと？だからずっとニヤニヤしてたんだ。'], ['{n}、今日店長に褒められちゃった。', 'やるじゃん。ジュースおごってね。']],
    en: [['The boss praised me today!', "Really? That's why you've been grinning."], ['{n}, the boss actually praised me today.', "Nice. Drinks are on you, then."]],
  },
  busy: {
    zh: [['今天客人也太多了吧。', '對啊，我盤子洗到手軟。'], ['今天是不是破紀錄？', '應該喔，門口一直有人在等。'], ['{n}，你今天跑了幾趟？', '數不清了啦。']],
    ja: [['今日お客さん多すぎ。', 'ほんと。皿洗いで手がふやけた。'], ['今日って記録更新じゃない？', 'たぶんね。ずっと外で待ってる人いたし。'], ['{n}、今日何往復した？', 'もう数えてないよ。']],
    en: [['So many customers tonight.', 'Right? My hands are pruney from the dishes.'], ['Was that a record tonight?', 'Probably. There was a queue the whole time.'], ['{n}, how many trips did you make?', 'Lost count.']],
  },
  rain: {
    zh: [['外面在下雨耶。', '還好我們住樓上，不用騎車回家。'], ['明天還會下雨嗎？', '不知道，記得把傘拿進來。']],
    ja: [['外、雨だね。', '上に住んでてよかった。帰らなくていいし。'], ['明日も雨かな。', 'どうだろ。傘しまっといてね。']],
    en: [["It's raining out.", "Lucky we live upstairs. No ride home in that."], ['Rain again tomorrow?', 'No idea. Bring the umbrellas in.']],
  },
}

/** the day's log, as something comes of it between two of them (game/staff/romance's news): {a} and {b} their names, {v} their bond */
export const TIE_NEWS = {
  date: {
    zh: '{a}和{b}開始交往了（好感 {v}）。兩人同班時做事快一點。', ja: '{a}と{b}が付き合い始めた（好感度 {v}）。同じ日に出勤すると少し手際が良くなる。',
    en: '{a} and {b} are going out now (bond {v}). On the same day, they work a little quicker.',
  },
  spat: {
    zh: '{a}和{b}吵架了，今天互相不太講話。', ja: '{a}と{b}がけんかした。今日はあまり口をきかない。', en: "{a} and {b} have had a spat. They're barely speaking.",
  },
  makeup: {
    zh: '{a}和{b}和好了（好感 {v}）。', ja: '{a}と{b}が仲直りした（好感度 {v}）。', en: '{a} and {b} have made up (bond {v}).',
  },
  break: {
    zh: '{a}和{b}分手了（好感 {v}）。', ja: '{a}と{b}が別れた（好感度 {v}）。', en: '{a} and {b} have broken up (bond {v}).',
  },
} as const

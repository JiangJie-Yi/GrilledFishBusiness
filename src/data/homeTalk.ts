// (item 1960, the owner's 「若有兩個人時會聊聊天…整體很生活化」) What those upstairs say over what they're doing together: at the television, over a late bite, at the game, while one of them's at the
// housework. A word and its answer, the first said by one of them, the second by the other; {n}: the one spoken to, by the name they call them. Said over their heads
// only, never in the day's log (what stands between them goes there: data/dormTalk). `at`: only by day (between getting up and work) or only late (after it, before bed);
// `on`: only over that one of the console's games (data/dormGames); `by`: the first of the two a part-timer (item 2029).
import type { GameId } from './dormGames'
import type { Lang } from './i18n'

type Pair = readonly [string, string]
/** `gameA`/`gameB`: over the game while it's on; `won`: the winner first, then the one who lost; `both`: got through it together; `lost`: neither did */
export type HomeTopic = 'tv' | 'supper' | 'game' | 'won' | 'both' | 'lost' | 'chore' | 'idle'
export type HomeLine = Readonly<Record<Lang, Pair>> & { at?: 'day' | 'late'; on?: GameId; by?: 'part' }
export const HOME_TALK: Readonly<Record<HomeTopic, readonly HomeLine[]>> = {
  tv: [
    { zh: ['這個主持人上次不是這個髮型吧？', '你看電視都在看這個喔。'], ja: ['この司会の人、前と髪型ちがわない？', 'そこ見てるの？'], en: ["Didn't that host have different hair last time?", "That's what you're watching?"] },
    { zh: ['欸欸，剛剛那個有看到嗎？', '有啦，你不要擋到我。'], ja: ['ねえ、今の見た？', '見た見た。ちょっと、かぶってる。'], en: ['Hey, did you see that?', "I did. You're in the way, though."] },
    { zh: ['這集我是不是看過了？', '重播啦，都播第三次了。'], ja: ['これ、前に見たような……', '再放送だよ。もう三回目。'], en: ['Have I seen this one?', "It's a rerun. Third time now."] },
    { zh: ['轉小聲一點，樓下會聽到。', '這樣可以嗎？'], ja: ['ちょっと音下げて。下に聞こえる。', 'これくらい？'], en: ["Turn it down a bit, they'll hear it downstairs.", 'Better?'] },
    { zh: ['看這個會肚子餓。', '你什麼時候不餓？'], ja: ['これ見てるとお腹すくなあ。', 'いつもすいてるでしょ。'], en: ['This show makes me hungry.', "When aren't you hungry?"] },
    { zh: ['明天的天氣怎麼樣？', '等一下，還沒播到。'], ja: ['明日の天気、どうだって？', '待って、まだやってない。'], en: ["What's the weather tomorrow?", "Hang on, they haven't got to it yet."] },
  ],
  supper: [
    { zh: ['泡麵就是要半夜吃。', '你昨天也這樣講。'], ja: ['カップ麺は夜中に限る。', '昨日も言ってたよ、それ。'], en: ["Noodles taste best at this hour.", 'You said that yesterday.'], at: 'late' },
    { zh: ['分我一口湯。', '一口喔，說好的。'], ja: ['スープ一口ちょうだい。', '一口だけね。約束。'], en: ['One sip of the soup?', 'One. I mean it.'] },
    { zh: ['你這個飯糰是什麼口味？', '鮪魚的，要不要換？'], ja: ['そのおにぎり、何味？', 'ツナ。交換する？'], en: ["What's in that rice ball?", 'Tuna. Want to swap?'] },
    { zh: ['晚上吃這麼多，明天臉會腫。', '那你手上那個是什麼？'], ja: ['夜こんなに食べたら、明日むくむよ。', 'じゃあ手に持ってるそれは何？'], en: ["We'll be all puffy tomorrow.", "And what's that in your hand?"], at: 'late' },
    { zh: ['燙燙燙！', '吹一下啊，又沒有人跟你搶。'], ja: ['あちっ！', 'ふーふーしなよ。誰も取らないから。'], en: ['Hot, hot, hot!', "Blow on it. Nobody's taking it."] },
    { zh: ['起床第一餐就吃這個？', '有得吃就很好了。'], ja: ['起きて最初のごはんがこれ？', 'あるだけいいでしょ。'], en: ['This is breakfast?', "It's food. I'm not complaining."], at: 'day' },
  ],
  game: [
    { zh: ['等一下，你偷跑！', '哪有，是你按太慢。'], ja: ['ちょっと、フライング！', 'してないよ。そっちが遅いだけ。'], en: ['Hey, you jumped the start!', "Did not. You're just slow."], on: 'race' },
    { zh: ['不要一直撞我啦！', '啊就路太小了嘛。'], ja: ['ぶつかってこないでよ！', '道が狭いんだもん。'], en: ['Stop bumping me!', "The road's too narrow!"], on: 'race' },
    { zh: ['跳！快跳！', '我知道啦，不要叫！'], ja: ['跳んで、早く跳んで！', 'わかってるって、急かさないで！'], en: ['Jump! Jump now!', 'I know, stop yelling!'], on: 'coop' },
    { zh: ['前面那個酒桶我來跳。', '你跳你的，不要踩我頭。'], ja: ['あの酒樽、先に跳ぶね。', 'いいけど、頭踏まないでよ。'], en: ["I'll take that cask first.", 'Fine. Just not off my head.'], on: 'coop' },
    { zh: ['這支手把是不是怪怪的？', '每次要輸了就怪手把。'], ja: ['このコントローラー、変じゃない？', '負けそうになるといつもそれ。'], en: ['Is this controller broken?', 'You only say that when you are losing.'] },
    { zh: ['你剛剛那招怎麼按的？', '秘密。'], ja: ['今のどうやったの？', 'ひみつ。'], en: ['How did you do that move?', 'Trade secret.'], on: 'fight' },
    { zh: ['不要一直用同一招啦！', '有用就好啊。'], ja: ['同じ技ばっかり、ずるい！', '効くんだからいいでしょ。'], en: ['Stop using the same move!', 'If it works, it works.'], on: 'fight' },
  ],
  won: [
    { zh: ['贏了！碗給你洗。', '再一次！剛剛不算！'], ja: ['勝った！お皿洗いよろしく。', 'もう一回！今のなし！'], en: ['I win! Dishes are yours.', "Again! That one didn't count!"] },
    { zh: ['我就說我很強吧。', '好啦好啦，你最強。'], ja: ['だから強いって言ったでしょ。', 'はいはい、強い強い。'], en: ['Told you I was good.', 'Yes, yes, you are the greatest.'] },
    { zh: ['哈哈，差一點點而已。', '啊，好不甘心！'], ja: ['あはは、惜しかったね。', 'くやしいー！'], en: ['Ha, so close.', 'Argh, I had it!'] },
  ],
  both: [
    { zh: ['過了！終於過了！', '我們超有默契的耶。'], ja: ['クリア！やっとクリアだ！', '息ぴったりじゃん、私たち。'], en: ['We did it! Finally!', 'We make a good team.'] },
    { zh: ['蟑螂大王也不過如此。', '拜託，剛剛都是我在打。'], ja: ['ゴキブリ大王も大したことないね。', 'ほとんど私が倒したんだけど。'], en: ['The Roach King was nothing.', 'Please, I did all the hitting.'] },
  ],
  lost: [
    { zh: ['啊，就差那一下！', '沒關係，下次先打他的觸角。'], ja: ['あー、あと一発だったのに！', '次は触角から狙おう。'], en: ['Argh, one more hit!', "Next time, go for the feelers."] },
    { zh: ['你怎麼沒救我？', '我自己也快死了啊。'], ja: ['なんで助けてくれないの？', 'こっちも死にかけてたんだって。'], en: ["Why didn't you save me?", 'I was dying too!'] },
  ],
  // (the first of these the one not at it, the second the one who is)
  chore: [
    { zh: ['要不要幫忙？', '不用，快好了。你腳抬一下。'], ja: ['手伝おうか？', '大丈夫、もう終わる。ちょっと足上げて。'], en: ['Need a hand?', "Nearly done. Mind your feet."] },
    { zh: ['謝謝啦，下次換我。', '你上次也說下次。'], ja: ['ありがと。次は私がやるね。', '前も次って言ってたよ。'], en: ["Thanks. I'll do it next time.", 'You said that last time.'] },
    { zh: ['哇，這裡好乾淨。', '你不要又把零食掉在地上。'], ja: ['わ、きれいになってる。', 'もうお菓子こぼさないでよ。'], en: ['Wow, it looks great in here.', 'So no crumbs on the floor, please.'] },
  ],
  idle: [
    { zh: ['今天要備什麼料？', '看老闆，大概又是一堆蔥。'], ja: ['今日の仕込み、何だっけ？', '店長次第。たぶんまたネギの山。'], en: ["What's to prep today?", 'Up to the boss. Mountains of leeks, probably.'], at: 'day' },
    { zh: ['還有幾分鐘要下樓？', '還早，再坐一下。'], ja: ['下りるまであと何分？', 'まだ早いよ。もう少し座ってよう。'], en: ['How long till we go down?', "There's time. Sit a bit longer."], at: 'day' },
    { zh: ['終於可以坐下來了。', '我的腳已經不是我的了。'], ja: ['やっと座れた。', '足がもう自分の足じゃない。'], en: ['Finally, a seat.', 'My feet are no longer mine.'], at: 'late' },
    { zh: ['你的坐墊是不是比較厚？', '哪有，是你每天都坐同一個。'], ja: ['そっちの座布団、厚くない？', '自分のをぺたんこにしただけでしょ。'], en: ['Is your cushion thicker than mine?', "You've just sat yours flat."] },
    { zh: ['你有聽過老闆唱歌嗎？', '有，在浴室。一直卡在同一句。'], ja: ['店長の歌、聞いたことある？', 'お風呂でね。ずっと同じところで止まるの。'], en: ['Ever heard the boss sing?', 'In the bath. He only knows the one line.'] },
    { zh: ['充電線借我一下。', '等我充完，剩百分之五了。'], ja: ['充電ケーブル貸して。', '待って、こっちもあと5パーセント。'], en: ['Can I borrow the charger?', "When I'm done. I'm on five percent."] },
    { zh: ['早……啊，已經這麼晚了？', '去洗把臉，你頭髮翹起來了。'], ja: ['おはようございま……え、もうこんな時間？', '顔洗っておいで。寝ぐせ、すごいよ。'], en: ['Morning... wait, is that the time?', "Go and wash your face. Your hair's standing up."], at: 'day', by: 'part' },
    { zh: ['下樓就是上班，真的好方便。', '所以你更不能遲到喔。'], ja: ['階段下りたら職場って、ほんと便利ですね。', 'だから遅刻はなしだよ。'], en: ['One flight of stairs to work. So handy.', 'So no excuse for being late.'], at: 'day', by: 'part' },
    { zh: ['這裡好像學校宿舍喔。', '宿舍的飯沒有這裡好吃啦。'], ja: ['なんか、学校の寮みたいですね。', 'ごはんは、ここのほうがずっとおいしいけどね。'], en: ['It feels like a school dorm up here.', "The food's a lot better here, though."], by: 'part' },
    { zh: ['手上都是洗碗精的味道。', '擦點護手霜啦。'], ja: ['手がずっと洗剤のにおい。', 'ハンドクリーム、塗りなよ。'], en: ['My hands still smell of dish soap.', 'Put some hand cream on.'], at: 'late', by: 'part' },
    { zh: ['今天洗了幾個盤子，數到一半就忘了。', '下次畫正字記。'], ja: ['今日お皿何枚洗ったか、途中で数えるの忘れました。', '次は正の字で書いときな。'], en: ['I lost count of the plates halfway tonight.', 'Keep a tally next time.'], at: 'late', by: 'part' },
    { zh: ['你先洗還是我先洗？', '你先，我再坐一下。'], ja: ['お風呂、先に入る？', 'お先にどうぞ。もうちょっと座ってる。'], en: ['You first in the bath, or me?', 'You go. I will sit a while.'], at: 'late' },
  ],
}
/** said to nobody, now and then, over a comic: a laugh got out of them */
export const HOME_LAUGH: Readonly<Record<Lang, readonly string[]>> = { zh: ['噗。', '噗哈哈！', '也太好笑。'], ja: ['ぷっ。', 'あはは！', 'なにこれ。'], en: ['Pfft.', 'Haha!', 'Oh, come on.'] }

/** (item 2015) off to fetch the washing in off the balcony, the rain on it */
export const HOME_RAIN: Readonly<Record<Lang, readonly string[]>> = { zh: ['下雨了，衣服！', '啊，衣服還在外面！', '下雨了，快收衣服！'], ja: ['雨だ、洗濯物！', 'あ、洗濯物まだ外！', '降ってきた、取り込まなきゃ！'], en: ['Rain! The washing!', "Oh no, the washing's still out!", "It's raining, get the washing in!"] }

/** (item 2031) over what they've just done to one of the room's things (game/staff/dormThings' RoomWord): the light back on as it's been put out over their heads, the window shut on the rain, or
 * opened, tea for everybody, their pudding gone from the fridge, off down the stair with the rubbish, the bath being run (those said to the others there) */
export type RoomWord = 'dark' | 'rain' | 'air' | 'tea' | 'pudding' | 'bag' | 'bath'
export const ROOM_WORDS: Readonly<Record<RoomWord, Readonly<Record<Lang, readonly string[]>>>> = {
  dark: { zh: ['咦，怎麼暗了？', '我還沒要睡耶。', '燈怎麼關了？'], ja: ['あれ、真っ暗？', 'まだ寝ないよー。', '電気、なんで消えた？'], en: ['Hey, who hit the light?', "I'm not in bed yet!", 'Why is it dark?'] },
  rain: { zh: ['雨潑進來了！', '窗戶沒關！', '啊，地板濕了。'], ja: ['雨、入ってきてる！', '窓、開けっぱなし！', 'あ、床がぬれてる。'], en: ["The rain's coming in!", 'The window was open!', "Oh no, the floor's wet."] },
  air: { zh: ['開窗透透氣。', '換一下空氣。'], ja: ['ちょっと換気。', '空気、入れかえよう。'], en: ["Let's get some air in.", 'A bit of fresh air.'] },
  tea: { zh: ['茶泡好了，來喝。', '我泡了茶，一人一杯。', '喝茶嗎？剛泡好。'], ja: ['お茶、入ったよ。', 'お茶いれたよ、どうぞ。', 'お茶飲む？いれたて。'], en: ["Tea's ready.", 'I made tea for everyone.', 'Tea? Freshly made.'] },
  pudding: { zh: ['我的布丁呢？', '誰吃了我的布丁！', '蓋子上有我的名字耶。'], ja: ['私のプリンは？', '誰かプリン食べた？', 'ふたに名前書いたのに。'], en: ["Where's my pudding?", 'Who ate my pudding?', 'It had my name on the lid.'] },
  bag: { zh: ['垃圾滿了，我拿下去倒。', '我去倒一下垃圾。'], ja: ['ゴミ、いっぱいだね。出してくる。', 'ちょっとゴミ出してくるね。'], en: ["The bin's full. I'll take it down.", 'Just taking the rubbish down.'] },
  bath: { zh: ['我在放洗澡水囉。', '等一下可以泡澡。'], ja: ['お風呂、入れてるよ。', 'もうすぐお風呂わくよ。'], en: ["I'm running a bath.", 'Bath in a few minutes.'] },
}

/** and at the game by themselves, as it ends */
export const HOME_ALONE: Readonly<Record<'won' | 'lost', Readonly<Record<Lang, readonly string[]>>>> = {
  won: { zh: ['好耶！', '新紀錄！', '等一下找人來比。'], ja: ['よっしゃ！', '新記録！', 'あとで誰か誘おう。'], en: ['Yes!', 'New record!', "I'm ready for a rival."] },
  lost: { zh: ['啊——再一次。', '剛剛手滑。', '電腦作弊吧。'], ja: ['あー、もう一回。', '今のは手がすべった。', 'コンピューター、ずるくない？'], en: ['Argh. Again.', 'My thumb slipped.', 'The computer cheats.'] },
}
/** (item 1960) of the lines two of them say in private (data/dormTalk's DORM_TALK), the ones only for late at night, after work (their places in the list), and those only for
 * the day: 「快四點了」 was said at noon */
export const DORM_LATE: Readonly<Partial<Record<string, readonly number[]>>> = { ok: [0, 3], close: [3], crush: [3], tired: [0, 1, 2], busy: [0, 1, 2], praised: [0, 1], cold: [2], newlove: [1], dating: [1] }

/** with the owner up there with them (item 1960, the owner's 「有時會跟老闆或是其他員工一起打遊戲」): to the owner, not to one of their own; `first` who says the first of the two (the one of
 * the staff, or him). `won`: said by whoever won, him or the one of them. `comes`, `goes`: as he comes up the stair, as he's off down it again */
export type BossTopic = HomeTopic | 'comes' | 'goes'
export type BossLine = HomeLine & { first: 'them' | 'owner' }
export const HOME_BOSS: Readonly<Record<BossTopic, readonly BossLine[]>> = {
  comes: [
    { first: 'owner', zh: ['大家在忙嗎？', '老闆！來，這邊坐。'], ja: ['みんな、いま平気か？', '店長！どうぞ、こっち座ってください。'], en: ['Am I interrupting?', 'Boss! Come and sit down.'] },
    { first: 'owner', zh: ['我上來休息一下。', '老闆辛苦了，要不要喝茶？'], ja: ['ちょっと一息つかせてくれ。', '店長、お疲れさまです。お茶いります？'], en: ['Just up for a breather.', 'You look like you need one, boss. Tea?'] },
    { first: 'them', zh: ['啊，老闆來了！', '幹嘛都看我，繼續啊。'], ja: ['あ、店長だ！', 'なんだよ、続けて続けて。'], en: ["Oh, it's the boss!", "Don't mind me. Carry on."] },
  ],
  goes: [
    { first: 'owner', zh: ['好，我下去準備了。', '老闆慢走！'], ja: ['さて、下りて支度するか。', 'お疲れさまです！'], en: ['Right, back down to it.', 'See you down there, boss!'], at: 'day' },
    { first: 'owner', zh: ['我先下去了，你們慢慢玩。', '好，老闆晚安。'], ja: ['先に下りるよ。ゆっくりしてな。', 'はい、店長、おやすみなさい。'], en: ["I'll head down. You carry on.", 'Good night, boss.'], at: 'late' },
    { first: 'owner', zh: ['腳都坐麻了，我下去走走。', '老闆，樓梯小心。'], ja: ['足がしびれた。下りて少し歩くよ。', '店長、階段気をつけて。'], en: ["My legs have gone to sleep. I'm off down.", 'Mind the stairs, boss.'] },
  ],
  idle: [
    { first: 'owner', zh: ['上面住得還習慣嗎？', '很好睡，就是早上都聞到烤魚味。'], ja: ['二階、もう慣れたか？', 'よく眠れます。朝から焼き魚のにおいがしますけど。'], en: ['Settled in all right up here?', 'I sleep like a log. Mornings smell of fish, though.'] },
    { first: 'owner', zh: ['有沒有好好吃飯？', '有啦，老闆你自己呢？'], ja: ['ちゃんと食べてるか？', '食べてますよ。店長こそ。'], en: ['Are you eating properly?', 'I am. Are you, boss?'] },
    { first: 'owner', zh: ['洗澡水不要放太滿啊。', '我都放八分，真的。'], ja: ['風呂の湯、入れすぎるなよ。', 'ちゃんと八分目ですって。'], en: ["Don't fill the tub to the brim.", "Never past eighty percent, boss."] },
    { first: 'owner', zh: ['下次放假要去哪裡？', '哪裡都不去，在這裡睡一整天。'], ja: ['次の休みはどこか行くのか？', 'どこにも。ここで一日寝てます。'], en: ['Any plans for your day off?', 'Sleeping. Right here.'] },
    { first: 'them', zh: ['老闆，你以前也住二樓嗎？', '以前這裡堆的都是炭。'], ja: ['店長も昔、二階に住んでたんですか？', '昔ここは炭置き場だったよ。'], en: ['Did you live up here once, boss?', 'Back then it was all charcoal.'] },
  ],
  tv: [
    { first: 'owner', zh: ['這個人以前很紅的。', '老闆，那時候我還沒出生。'], ja: ['この人、昔はすごい人気でな。', '店長、それ私が生まれる前です。'], en: ['This one was huge back in the day.', "That's before I was born, boss."] },
    { first: 'them', zh: ['老闆，遙控器在你那邊嗎？', '在……啊，被我坐到了。'], ja: ['店長、リモコンそっちにあります？', 'ここに……あ、座ってた。'], en: ['Boss, is the remote over there?', "It's... oh. I'm sitting on it."] },
  ],
  supper: [
    { first: 'owner', zh: ['不要老是吃這些。', '老闆，你自己也在吃啊。'], ja: ['こういうのばかり食うなよ。', '店長も食べてるじゃないですか。'], en: ["You shouldn't live on this stuff.", "You're eating it too, boss."] },
    { first: 'owner', zh: ['要不要我下去烤條魚？', '老闆你坐著啦，這樣就很好了。'], ja: ['魚でも焼いてこようか？', '店長は座っててください。これで十分です。'], en: ['Shall I go and grill us a fish?', 'Sit down, boss. This is fine.'] },
  ],
  game: [
    { first: 'them', zh: ['老闆，手把拿反了。', '……我知道，我在看後面有沒有寫字。'], ja: ['店長、コントローラー逆です。', '……わかってる。裏に何か書いてないか見てたんだ。'], en: ["Boss, that's upside down.", '...I know. I was reading the back.'] },
    { first: 'owner', zh: ['現在要按哪一顆？', '全部！全部都按！'], ja: ['いま、どれを押すんだ？', '全部です！全部押して！'], en: ['Which button do I press?', 'All of them! Press all of them!'] },
    { first: 'them', zh: ['老闆，身體不用跟著歪啦。', '歪了才會轉過去啊！'], ja: ['店長、体まで傾けなくていいんですよ。', '傾けないと曲がらんだろ！'], en: ["You don't have to lean with it, boss.", 'How else does it turn?'], on: 'race' },
    { first: 'owner', zh: ['為什麼是烤魚跟串燒在打架？', '老闆，那是主角啦。'], ja: ['なんで焼き魚と串が戦ってるんだ？', '店長、それが主役なんです。'], en: ['Why is a grilled fish fighting a skewer?', "They're the heroes, boss."], on: 'fight' },
    { first: 'owner', zh: ['這隻蟑螂也太大了吧！', '老闆，打牠啊，不要看！'], ja: ['このゴキブリ、でかすぎないか！', '店長、見てないで叩いて！'], en: ['That is one enormous roach!', "Don't stare, boss, hit it!"], on: 'coop' },
  ],
  won: [
    { first: 'owner', zh: ['看到沒？薑是老的辣！', '老闆，再一場！'], ja: ['見たか、年の功だ！', '店長、もう一回！'], en: ['See that? Experience!', 'Rematch, boss!'] },
    { first: 'owner', zh: ['咦，我贏了？', '老闆，你剛剛都在亂按吧。'], ja: ['お、勝ったのか？', '店長、いま適当に押してましたよね。'], en: ['Wait, did I win?', 'You were just mashing buttons, boss.'] },
    { first: 'them', zh: ['老闆，承讓承讓。', '……這支手把怪怪的。'], ja: ['店長、いただきました。', '……このコントローラー、変だな。'], en: ['My win, boss.', "...There's something wrong with this pad."] },
    { first: 'them', zh: ['贏了！老闆，薪水不會扣吧？', '會喔。騙你的。'], ja: ['勝った！店長、給料減りませんよね？', '減るぞ。……冗談だ。'], en: ["I win! You won't dock my pay, boss?", 'I will. ...Joking.'] },
  ],
  both: [
    { first: 'them', zh: ['老闆，過關了！', '好！跟開店一樣，靠合作！'], ja: ['店長、クリアです！', 'よし！店と同じだ、チームワーク！'], en: ['Boss, we cleared it!', 'Same as the shop. Teamwork!'] },
  ],
  lost: [
    { first: 'them', zh: ['老闆，你怎麼一直在撿串燒？', '掉在地上，浪費啊……'], ja: ['店長、ずっと串ばっかり拾ってませんでした？', 'もったいなくて、つい、な……'], en: ['Boss, were you just picking up skewers?', "I couldn't leave them lying there..."] },
  ],
  chore: [
    { first: 'owner', zh: ['這裡每天都這麼乾淨？', '是聽到老闆上樓才開始掃的。'], ja: ['いつもこんなにきれいなのか？', '店長の足音が聞こえたので、慌てて……'], en: ['Is it always this tidy up here?', 'Only since we heard you on the stairs.'] },
    { first: 'owner', zh: ['放著吧，我來也可以。', '老闆你坐著，你來會更亂。'], ja: ['置いといてくれ、俺がやるよ。', '店長は座っててください。余計散らかるので。'], en: ['Leave it, I can do that.', "Sit down, boss. You'll only make it worse."] },
  ],
}

// What the crew talk of with nothing to do (item 1959, the owner's 「場內員工沒事做的時候，也會滑滑手機、閒聊或聊聊時事、看看電視、討論電視內容。」): a few words between two, the first's, the
// second's, the first's again. Of nothing in particular; of what's going round (all of it made up: no real people, parties or companies); of what's on the shop's TV that moment, each
// of its programmes its own (game/world/doorTv: the ball, the weather, the news, the cooking, the sea). Said by whoever's there, so nothing in them of who's a man or a woman, of the
// hour, the weather outside, how busy it is or how the game stands. game/staff/idleActs picks one not said for the longest, in turn: nothing twice before the rest have been.
//
// TO ADD ONE: a row under its topic, two to four lines, each in Chinese, Japanese and English.
import type { NatureId } from './natures'

export type Say3 = readonly [zh: string, ja: string, en: string]
export type IdleTalk = readonly Say3[]
export const IDLE_TOPICS = ['small', 'affairs', 'ball', 'weather', 'news', 'cooking', 'ocean'] as const
export type IdleTopic = (typeof IDLE_TOPICS)[number]

export const IDLE_TALK: Readonly<Record<IdleTopic, readonly IdleTalk[]>> = {
  small: [
    [['你這顆頭在哪剪的？', 'その髪、どこで切ったの？', 'Where did you get your hair cut?'], ['巷口那間，三百塊。', '角の店、千円。', 'The place on the corner. Cheap.'], ['看起來像五百的。', '二千円に見えるよ。', 'It looks twice the price.']],
    [['我昨天夢到我在端盤子。', '昨日、料理を運ぶ夢を見た。', 'I dreamt I was carrying plates.'], ['那要算加班嗎？', 'それ、残業代出る？', 'Do you get overtime for that?'], ['夢裡還打破兩個。', '夢で二枚割った。', 'I broke two of them, too.']],
    [['腳好痠喔。', '足がぱんぱん。', 'My feet are killing me.'], ['換厚一點的鞋墊有差。', '中敷き、厚いのにすると違うよ。', 'Thicker insoles really help.'], ['好，明天就去買。', 'よし、明日買ってくる。', "Right, I'm getting some tomorrow."]],
    [['放假你都在幹嘛？', '休みの日って何してる？', 'What do you do on your days off?'], ['睡到自然醒，然後繼續睡。', '目が覚めるまで寝て、また寝る。', 'Sleep till I wake up, then sleep again.'], ['聽起來好讚。', '最高じゃん。', 'Sounds perfect.']],
    [['我媽又問我什麼時候結婚。', '母さんに、また結婚はって聞かれた。', 'Mum asked when I am getting married. Again.'], ['你怎麼回？', 'なんて答えたの？', 'What did you say?'], ['我說等店裡打烊。', '店が閉まったらって。', 'When the shop closes.']],
    [['你宵夜都吃什麼？', '夜食って何食べる？', 'What do you eat after work?'], ['鹹酥雞，再加一杯半糖。', '唐揚げと、甘さ控えめのお茶。', 'Fried chicken and a half-sweet tea.'], ['不要講，我餓了。', '言わないで、お腹すいた。', "Stop, now I'm hungry."]],
    [['我最近在學吉他。', '最近ギター始めたんだ。', "I've taken up the guitar."], ['彈一首來聽聽？', '一曲聴かせてよ。', 'Play us something?'], ['目前只會一個和弦。', '今んとこ、コード一個だけ。', 'I know one chord so far.']],
    [['巷子那隻橘貓你看過嗎？', '路地の茶トラ、見たことある？', 'Have you seen that ginger cat in the lane?'], ['看過，走路超有架子。', 'ある、歩き方が偉そう。', 'Yes. Walks like it owns the place.'], ['我覺得牠才是房東。', 'あの子が大家さんだと思う。', 'I think it does own the place.']],
    [['我想養一盆多肉。', '多肉植物を育てたいな。', 'I want to grow a succulent.'], ['你那盆仙人掌呢？', 'あのサボテンは？', 'What about your cactus?'], ['……不要提它。', '……その話はやめよう。', "...We don't talk about it."]],
    [['你覺得我染頭髮好看嗎？', '髪染めたら似合うと思う？', 'Would I look good with dyed hair?'], ['老闆看到會先愣三秒。', '大将が三秒固まるね。', 'The boss would freeze for three seconds.'], ['那就染低調一點的。', 'じゃあ控えめの色で。', 'Something subtle, then.']],
    [['領薪水想買什麼？', '給料日、何買う？', 'What will you buy on payday?'], ['先把上個月的洞補起來。', 'まず先月の穴を埋める。', "First I'll fill last month's hole."], ['大人都這樣。', '大人ってそうだよね。', "That's being grown up."]],
    [['我手機又滿了。', 'スマホの容量、またいっぱい。', "My phone's full again."], ['照片都是貓吧？', '猫の写真ばっかりでしょ。', 'All cat pictures, I bet.'], ['有一半是魚。', '半分は魚。', 'Half of them are fish.']],
    [['你會包餃子嗎？', '餃子って包める？', 'Can you fold dumplings?'], ['會，可是長得像小籠包。', '包めるけど、小籠包みたいになる。', 'Yes, but they come out like soup buns.'], ['能吃就好。', '食べられればいいよ。', "If it's edible, it's fine."]],
    [['昨天追劇追到三點。', '昨日、三時までドラマ見てた。', 'I watched a series till three last night.'], ['結局怎麼樣？', '最後どうなった？', 'How did it end?'], ['睡著了，不知道。', '寝ちゃって知らない。', 'I fell asleep. No idea.']],
    [['我鄰居半夜在練鼓。', '隣の人が夜中にドラムの練習してる。', 'My neighbour drums in the middle of the night.'], ['打得好嗎？', '上手いの？', 'Any good?'], ['可惜，打得還不錯。', '悔しいけど、上手い。', 'Sadly, yes.']],
    [['你怕鬼嗎？', 'お化け、怖い？', 'Are you scared of ghosts?'], ['怕，可是更怕遲到。', '怖いけど、遅刻のほうが怖い。', 'Yes, but more of being late.'], ['說得也是。', 'それもそうだ。', 'Fair enough.']],
    [['下班想吃什麼？', '上がったら何食べたい？', 'What do you want after work?'], ['熱湯麵，加顆蛋。', '温かい麺に、卵のせて。', 'Hot noodles with an egg.'], ['走，一起去。', 'よし、一緒に行こう。', "Done. Let's go together."]],
    [['中樂透你還會來上班嗎？', '宝くじ当たっても、ここ来る？', "If you won the lottery, would you still come in?"], ['會啊，坐客人的位子。', '来るよ、お客さんの席に。', "Sure. I'd sit with the customers."], ['那我要跟你收小費。', 'じゃあチップもらうからね。', "Then I'm expecting a tip."]],
  ],
  affairs: [
    [['聽說雞蛋又要漲了。', '卵、また値上がりするって。', 'Eggs are going up again, I hear.'], ['那玉子燒怎麼辦？', '玉子焼き、どうする？', 'What about the rolled omelette?'], ['切薄一點……開玩笑的。', '薄く切る……冗談だよ。', 'Slice it thinner... joking.']],
    [['動物園有隻水豚跑出去逛街耶。', '動物園のカピバラが、街を散歩してたって。', 'A capybara got out of the zoo and went for a walk.'], ['找到了嗎？', '見つかったの？', 'Did they find it?'], ['在溫泉池裡找到的。', '温泉に浸かってたらしい。', 'In a hot spring, apparently.']],
    [['聽說附近要蓋新的車站。', 'この近くに新しい駅ができるって。', "They're building a new station round here, I hear."], ['講了十年了吧。', '十年前から言ってるよね。', "They've said that for ten years."], ['這次好像是真的。', '今度は本当っぽい。', 'This time it might be true.']],
    [['有便利商店出了烤魚飯糰。', 'コンビニで焼き魚のおにぎりが出たって。', "The convenience store has grilled fish rice balls now."], ['有我們的香嗎？', 'うちのより香ばしい？', 'Does it smell as good as ours?'], ['差遠了啦。', '全然かなわないよ。', 'Not even close.']],
    [['有間店用機器人送餐耶。', 'ロボットが料理を運ぶ店があるんだって。', "There's a place where robots bring the food."], ['它會喊歡迎光臨嗎？', 'いらっしゃいませって言う？', 'Do they shout welcome?'], ['會，可是會卡在門口。', '言うけど、入口で引っかかるらしい。', 'Yes, stuck in the doorway.']],
    [['新聞說電費要調了。', '電気代、上がるらしいよ。', "Electricity's going up, they say."], ['老闆聽到會心痛。', '大将が聞いたら胸が痛むね。', "That'll hurt the boss."], ['沒人的燈先關一關。', '使ってない電気は消しとこう。', "Let's turn off what we don't use."]],
    [['聽說下禮拜有流星雨。', '来週、流星群が見えるって。', "There's a meteor shower next week."], ['那時候我們在洗碗吧。', 'その時間、皿洗ってるよね。', "We'll be washing up by then."], ['出去看一眼就好。', '一目だけ見に出よう。', "We'll sneak out for one look."]],
    [['河邊那個夜市要重開了。', '川沿いの夜市、また開くって。', 'The night market by the river is opening again.'], ['地瓜球那攤還在嗎？', 'さつまいもボールの店、まだある？', 'Is the sweet potato ball stall still there?'], ['在，聽說排到橋上。', 'あるよ、橋まで並ぶらしい。', 'Yes, and the queue reaches the bridge.']],
    [['最近大家都在跳那個扭腰舞。', '最近みんなあの腰振りダンスやってる。', 'Everyone is doing that hip dance lately.'], ['你也會跳？', '踊れるの？', 'Can you do it?'], ['會，可是不准錄我。', '踊れるけど、撮らないでよ。', 'Yes, but no filming.']],
    [['有個小鎮做了兩公尺的章魚燒。', 'どこかの町が二メートルのたこ焼き作ったって。', 'Some town made a two-metre octopus ball.'], ['裡面放幾隻章魚？', 'たこは何匹？', 'How many octopuses inside?'], ['聽說忘了放。', '入れ忘れたらしい。', 'They forgot, apparently.']],
    [['外帶的袋子以後要收錢耶。', '持ち帰りの袋、有料になるって。', "They'll charge for takeaway bags soon."], ['那我自己帶鍋子來。', 'じゃあ鍋持ってくる。', "Then I'll bring my own pot."], ['真的有客人帶過喔。', '本当に持ってきたお客さん、いたよ。', 'A customer actually did, once.']],
    [['時薪好像又要調了。', '時給、また上がるらしいよ。', 'The hourly wage is going up again, it seems.'], ['這種新聞我愛看。', 'そういうニュース、大好き。', "That's my kind of news."], ['小聲點，老闆會聽到。', 'しっ、大将に聞こえる。', 'Shh, the boss will hear.']],
    [['聽說今年米收成很好。', '今年は米が豊作なんだって。', 'A good rice harvest this year, they say.'], ['那飯可以盛滿一點了。', 'じゃあ大盛りにできるね。', 'So we can fill the bowls more.'], ['你本來就盛很滿。', 'もともと大盛りじゃん。', 'You already do.']],
    [['山上那隻熊又去偷蜂蜜了。', '山のクマ、また蜂蜜を盗んだって。', 'That bear stole honey again.'], ['牠還上新聞喔？', 'ニュースになったの？', 'It made the news?'], ['還拍到牠在揮手。', '手を振ってる映像まであった。', 'They even filmed it waving.']],
    [['有人撿到一袋錢，送去派出所。', 'お金の入った袋を拾って、交番に届けた人がいたって。', 'Someone found a bag of money and handed it in.'], ['換你你會送嗎？', '自分だったら届ける？', 'Would you?'], ['會啦……想三秒再送。', '届けるよ……三秒考えてから。', 'Yes... after three seconds.']],
    [['聽說要把那條老街翻新。', 'あの古い商店街、改装するんだって。', "They're doing up the old shopping street."], ['不要變得太漂亮啦。', 'きれいになりすぎないでほしいな。', 'I hope they leave some of it alone.'], ['對啊，舊的才有味道。', 'だよね、古いのが味なのに。', "Right? It's the old bits I like."]],
  ],
  ball: [
    [['你以前打過棒球嗎？', '野球、やってた？', 'Did you ever play baseball?'], ['打過，守板凳。', 'やってた、ベンチを守ってた。', 'Yes. I guarded the bench.'], ['那個位置也很重要。', 'そこも大事なポジションだよ。', "That's an important position too."]],
    [['吉祥物裡面一定很熱。', 'マスコットの中、絶対暑いよね。', 'It must be hot inside that mascot.'], ['聽說要輪班。', '交代制らしいよ。', 'They do it in shifts, I heard.'], ['跟我們一樣。', 'うちと同じだ。', 'Just like us.']],
    [['球場的啤酒為什麼比較好喝？', '球場のビールって、なんでうまいんだろ。', 'Why does beer taste better at the ballpark?'], ['因為比較貴。', '高いからじゃない？', 'Because it costs more.'], ['有道理。', 'なるほど。', 'Makes sense.']],
    [['我爸一看球就變教練。', 'うちの父さん、野球見ると監督になる。', 'My dad turns into the manager when a game is on.'], ['喊了有用嗎？', '言って効くの？', 'Does the shouting help?'], ['電視從來沒聽過他的。', 'テレビは一度も言うこと聞かない。', 'The TV has never once listened.']],
    [['球要是飛進店裡怎麼辦？', 'ボールが店に飛んできたらどうする？', 'What if a ball flew into the shop?'], ['烤一烤端上桌。', '焼いて出す。', 'Grill it and serve it.'], ['不要真的端出去。', '本当に出さないでよ。', "Please don't actually."]],
    [['你看得懂他們的暗號嗎？', 'あのサイン、わかる？', 'Can you read their signs?'], ['摸鼻子就是鼻子癢。', '鼻を触るのは、鼻がかゆい。', 'Touching the nose means an itchy nose.'], ['原來這麼深奧。', '奥が深いな。', 'Deep stuff.']],
    [['加油歌我一首都不會。', '応援歌、一曲も知らない。', "I don't know any of the songs."], ['跟著拍手就對了。', '手拍子しとけば大丈夫。', 'Just clap along.'], ['那這個我會。', 'それならできる。', 'That I can do.']],
    [['比賽拖好久喔。', '試合って長いよね。', 'These games go on so long.'], ['客人就會多坐一下。', 'お客さんもゆっくりしていくよ。', 'So the customers stay longer.'], ['那打到早上也可以。', 'じゃあ朝までやってほしい。', 'Then let them play till morning.']],
    [['投手丟一球要想那麼久？', 'ピッチャー、一球にあんなに考える？', 'Does a pitcher have to think that long?'], ['跟客人點餐一樣啊。', 'お客さんの注文と同じだよ。', 'Same as a customer with the menu.'], ['最後都選第一個。', '結局、最初のにするんだよね。', 'And they end up with the first one.']],
    [['球衣穿起來會變帥嗎？', 'ユニフォーム着たらかっこよくなる？', 'Would I look good in the uniform?'], ['要看臉。', '顔による。', 'Depends on the face.'], ['……你可以不用這麼誠實。', '……そんなに正直じゃなくていいよ。', "...You don't have to be that honest."]],
    [['外野站那麼遠，不無聊嗎？', '外野って遠くて、退屈じゃない？', "Isn't it dull, way out there?"], ['可以想晚餐吃什麼。', '晩ごはんのこと考えられる。', 'You can think about dinner.'], ['那我適合外野。', 'じゃあ外野向きだ。', 'Then I was born for the outfield.']],
    [['下次休假去看現場吧。', '今度の休み、球場行こうよ。', "Let's go and see one live next time we're off."], ['好啊，你負責搶票。', 'いいね、チケットは任せた。', 'Sure, you get the tickets.'], ['那你負責買炸雞。', 'じゃあ唐揚げ係はそっちね。', 'Then you get the fried chicken.']],
    [['你小時候有崇拜的球員嗎？', '子どもの頃、憧れの選手いた？', 'Did you have a hero as a kid?'], ['有，賣冰的阿伯。', 'いた、アイス売りのおじさん。', 'Yes. The ice cream man.'], ['那不是球員。', 'それ、選手じゃない。', "That's not a player."]],
  ],
  weather: [
    [['氣象主播都不會吃螺絲耶。', 'お天気の人って噛まないよね。', 'The forecaster never trips over a word.'], ['出錯的是天氣。', '外れるのは天気のほう。', "It's the weather that gets it wrong."], ['你這樣講好毒。', 'きついなあ。', 'Harsh.']],
    [['降雨機率五成是什麼意思？', '降水確率五十パーセントって、どういうこと？', 'What does a fifty percent chance of rain mean?'], ['帶傘就不下，不帶就下。', '傘を持てば降らない、持たなきゃ降る。', "Take an umbrella, it's dry. Forget it, it pours."], ['準得可怕。', '当たりすぎて怖い。', "That's scarily accurate."]],
    [['我家陽台還晾著衣服。', 'ベランダに洗濯物、干したままだ。', "My washing's still on the balcony."], ['那你祈禱吧。', '祈るしかないね。', "You'd better pray."], ['順便幫你的也祈禱。', 'ついでにそっちの分も祈っとく。', "I'll pray for yours as well."]],
    [['山上比這裡涼好多。', '山のほうは涼しいんだね。', "It's a lot cooler up in the hills."], ['放假去泡溫泉？', '休みに温泉行く？', 'Hot springs on our day off?'], ['你開車我就去。', '運転してくれるなら行く。', "If you drive, I'm in."]],
    [['他後面的雲會動耶。', '後ろの雲、動いてる。', 'The clouds behind him are moving.'], ['那是電腦做的。', 'あれはCGだよ。', "That's a computer."], ['我以為是真的風。', '本物の風かと思った。', 'I thought it was real wind.']],
    [['我的膝蓋比氣象還準。', '予報より膝のほうが当たる。', 'My knee beats the forecast.'], ['你才幾歲。', 'まだ若いでしょ。', "You're not that old."], ['膝蓋比較早熟。', '膝だけ早熟なの。', 'My knee matured early.']],
    [['這種天氣最適合吃烤魚。', 'こういう天気には焼き魚だよね。', 'This is grilled fish weather.'], ['你每種天氣都這樣說。', 'どんな天気でもそう言うじゃん。', 'You say that about every weather.'], ['因為每次都對。', '毎回正しいから。', 'And I am always right.']],
    [['濕氣重，頭髮都塌了。', '湿気で髪がぺたんこ。', 'The damp flattens my hair.'], ['去爐子前面站一下。', '焼き台の前に立ってみたら。', 'Stand by the grill a while.'], ['會變成煙燻口味。', '燻製になっちゃう。', "I'd come out smoked."]],
    [['颱風的名字是誰取的啊？', '台風の名前って誰がつけるの？', 'Who names the typhoons?'], ['各國輪流取的。', '国が順番につけるんだって。', 'The countries take turns.'], ['那我也想排一個。', 'じゃあ順番待ちしたい。', 'I want a turn too.']],
    [['他說早晚溫差大。', '朝晩の差が大きいって。', 'Big swings between morning and night, he says.'], ['我們只有晚上，沒差。', 'うちは夜しかないから関係ない。', 'We only do nights. No matter.'], ['對耶，我們沒有早上。', '確かに、朝がないもんね。', "True, we don't have mornings."]],
    [['明天穿什麼好？', '明日、何着ようかな。', 'What should I wear tomorrow?'], ['穿制服啊。', '制服でしょ。', 'Your uniform.'], ['……我是說路上。', '……行き帰りの話。', '...I meant on the way.']],
    [['氣象圖上那些圈圈看得懂嗎？', '天気図のあのぐるぐる、読める？', 'Can you read those circles on the map?'], ['看起來像章魚燒。', 'たこ焼きに見える。', 'They look like octopus balls.'], ['我現在只看得到章魚燒了。', 'もうたこ焼きにしか見えない。', "Now I can't see anything else."]],
    [['為什麼每次都把我們這裡遮住？', 'なんでいつもうちの辺り、隠れるんだろ。', 'Why does he always stand in front of our bit?'], ['主播站太前面了。', '立つ場所が前すぎるんだよ。', 'He stands too far forward.'], ['往左一步就好嘛。', '一歩左にずれてほしい。', 'One step to the left, please.']],
  ],
  news: [
    [['記者連吃麵都要採訪。', '記者さん、麺食べるのも取材なんだ。', 'They even report on eating noodles.'], ['他是來跑新聞還是吃飯？', '取材なの、ごはんなの？', 'Is that work or lunch?'], ['我也想跑這種。', 'その取材、行きたい。', "I'd take that job."]],
    [['主播的領帶每天不一樣。', 'キャスターのネクタイ、毎日違うね。', 'The newsreader has a different tie every day.'], ['你有在聽內容嗎？', '中身は聞いてる？', 'Are you listening to the news?'], ['有啊，聽領帶。', '聞いてるよ、ネクタイを。', 'Yes. To the tie.']],
    [['跑馬燈跑太快了啦。', 'テロップ、速すぎるよ。', 'That ticker goes too fast.'], ['剛剛那條在講什麼？', '今の、何の話だった？', 'What was that last one?'], ['我只看到最後兩個字。', '最後の二文字しか見えなかった。', 'I only caught the last two words.']],
    [['這條新聞是不是播過了？', 'このニュース、前にもやってなかった？', "Haven't they shown this one before?"], ['可能怕大家忘記。', 'みんなが忘れるからじゃない？', 'In case people forgot.'], ['我就是那個大家。', '忘れてたの、私です。', 'That would be me.']],
    [['我們上新聞的話標題是什麼？', 'うちがニュースになったら見出しは？', 'If we made the news, what would the headline be?'], ['「烤魚太香，鄰居失眠」。', '「焼き魚の香りで、ご近所眠れず」。', '"Fish smells so good, street cannot sleep."'], ['這個好，免費廣告。', 'いいね、ただの宣伝だ。', "I'll take it. Free advertising."]],
    [['記者訪問路人都不問我。', '街頭インタビュー、一度も声かからない。', 'They never interview me in the street.'], ['去路口站站看啊。', '交差点に立ってみたら。', 'Go and stand on a corner.'], ['站過，只有人問路。', '立ったよ、道を聞かれただけ。', 'I did. Someone asked the way.']],
    [['主播講話好快喔。', 'キャスター、早口だね。', 'She talks so fast.'], ['可能也想早點下班。', '早く帰りたいんじゃない？', 'Maybe she wants to go home too.'], ['原來大家都一樣。', 'みんな同じなんだな。', "So we're all the same."]],
    [['看新聞會越看越煩耶。', 'ニュースって見てると気が重くなる。', 'The news gets me down.'], ['要配一點貓的影片。', '猫の動画と交互に見るといいよ。', 'Mix in some cat videos.'], ['難怪你都在滑手機。', 'だからいつもスマホなのか。', "So that's why you're always on your phone."]],
    [['那個地方我去過！', 'あそこ、行ったことある！', "I've been there!"], ['真的？好玩嗎？', '本当？楽しかった？', 'Really? Was it fun?'], ['只借過廁所。', 'トイレを借りただけ。', 'I only used the toilet.']],
    [['現場連線風好大。', '中継先、風がすごいね。', "It's windy where that reporter is."], ['他的頭髮很努力了。', '髪ががんばってる。', 'His hair is doing its best.'], ['麥克風也快飛走了。', 'マイクまで飛びそう。', "The microphone's about to go too."]],
    [['有沒有開心一點的新聞？', 'もっと明るいニュースないかな。', 'Is there any happier news?'], ['等一下應該有小動物。', 'あとで動物のコーナーあるでしょ。', "There'll be an animal bit later."], ['那我可以等。', 'それなら待てる。', 'I can wait for that.']],
    [['他們拍照都不會閉眼。', 'ああいう人たち、写真で目をつぶらないよね。', 'They never blink in photos.'], ['應該有練過。', '練習してるんだよ。', 'They must practise.'], ['我每張都閉眼。', '私は全部つぶってる。', 'Mine are all eyes shut.']],
    [['那個專家在每一台都有他。', 'あの専門家、どの局にも出てるね。', 'That expert is on every channel.'], ['他什麼時候睡覺啊？', 'いつ寝てるんだろう。', 'When does he sleep?'], ['該不會有雙胞胎吧。', '双子だったりして。', 'Maybe there are two of him.']],
  ],
  cooking: [
    [['他的鍋子好亮喔。', '鍋、ぴかぴかだね。', "His pans are so shiny."], ['因為有助理洗。', '助手さんが洗うからね。', 'Someone washes them for him.'], ['我們就是那個助理。', 'うちらがその助手だ。', 'We are that someone.']],
    [['「少許」到底是多少？', '「少々」ってどれくらい？', "How much is 'a pinch'?"], ['就是手抖一下。', '手が一回震えるくらい。', 'One shake of the hand.'], ['那我一直都很大方。', 'じゃあ、いつも大盤振る舞いだ。', "Then I've always been generous."]],
    [['三分鐘就做好，騙人的吧。', '三分でできるって、嘘でしょ。', 'Done in three minutes? No way.'], ['旁邊早就放好一盤了。', '横に出来上がりが置いてあるんだよ。', "There's a finished one just out of shot."], ['我也想要那種桌子。', 'その台、うちにも欲しい。', 'I want a table like that.']],
    [['這道加七味粉一定更好吃。', 'これ、七味かけたら絶対うまい。', 'That needs seven spice.'], ['你什麼都要加七味粉。', '何にでも七味じゃん。', 'You put seven spice on everything.'], ['布丁我還沒加過。', 'プリンはまだだよ。', 'Not on pudding. Yet.']],
    [['他切洋蔥都不會流淚。', '玉ねぎ切っても泣かないんだ。', "Onions don't make him cry."], ['可能早就流乾了。', 'もう涸れたんだよ。', 'He ran out years ago.'], ['這行好辛苦。', '大変な仕事だな。', 'It is a hard trade.']],
    [['試吃每次都說好吃。', '試食って、必ずおいしいって言うよね。', "They always say it's delicious."], ['不然要說難吃嗎？', 'まずいとは言えないでしょ。', "They can't say it's bad."], ['我媽就會說。', 'うちの母さんは言う。', 'My mum would.']],
    [['擺盤那片葉子可以吃嗎？', '飾りの葉っぱって食べていいの？', 'Can you eat that leaf on the side?'], ['理論上可以。', '理屈のうえでは。', 'In theory.'], ['糟糕，我都有吃掉。', 'しまった、全部食べてた。', "Oh no. I've been eating them all."]],
    [['他甩鍋好帥喔。', '鍋の振り方、かっこいいな。', 'That pan toss is cool.'], ['你上次甩鍋，蛋飛去哪？', 'この前、卵どこまで飛んだっけ？', 'Where did your egg go last time?'], ['天花板，不要提。', '天井。その話はなし。', "The ceiling. Don't."]],
    [['這個醬汁我想偷學。', 'このたれ、盗みたい。', 'I want to steal that sauce.'], ['比例你有記嗎？', '分量、覚えた？', 'Did you get the amounts?'], ['我只記得很香。', 'うまそうなのは覚えた。', 'I got that it looked good.']],
    [['節目做完的菜誰吃啊？', '作った料理って誰が食べるの？', 'Who eats it all afterwards?'], ['工作人員吧。', 'スタッフでしょ。', 'The crew, I suppose.'], ['我要去應徵。', '応募してくる。', "I'm applying."]],
    [['他說要用小火慢慢來。', '弱火でじっくり、だって。', 'Low heat, take your time, he says.'], ['炭火急不得也慢不得。', '炭は急いでも待ってもだめ。', "Charcoal won't be rushed or kept waiting."], ['聽起來好像人生。', '人生みたいだ。', 'Sounds like life.']],
    [['糖居然放那麼多！', '砂糖、そんなに入れるの！', 'That much sugar!'], ['所以才好吃啊。', 'だからうまいんだよ。', "That's why it's good."], ['我決定當作沒看到。', '見なかったことにする。', "I'll pretend I didn't see it."]],
    [['他的圍裙都不會髒耶。', 'エプロン、全然汚れないね。', 'His apron never gets dirty.'], ['一定有準備三件。', '三枚は用意してるね。', "He's got three of them."], ['我這件一天就陣亡。', 'こっちは一日で戦死。', 'Mine dies in a day.']],
  ],
  ocean: [
    [['那條魚好像某個客人。', 'あの魚、誰かに似てるね。', 'That fish looks like one of our customers.'], ['噓，小聲一點。', 'しっ、声が大きい。', 'Shh, not so loud.'], ['我沒說是誰喔。', '誰とは言ってないよ。', "I didn't say who."]],
    [['海龜游得好慢喔。', 'ウミガメ、のんびりだね。', 'Turtles are so slow.'], ['牠又不用趕末班車。', '終電がないからね。', 'No last train to catch.'], ['好羨慕。', 'うらやましい。', 'Lucky thing.']],
    [['你看，牠在看我們。', '見て、こっち見てる。', "Look, it's watching us."], ['牠在看攝影機啦。', 'カメラを見てるんだよ。', "It's watching the camera."], ['眼神好像要點餐。', '注文したそうな目だ。', 'It looks ready to order.']],
    [['水母沒有腦袋耶。', 'クラゲって脳がないんだって。', "Jellyfish don't have brains."], ['那牠怎麼過日子？', 'どうやって生きてるの？', 'So how do they manage?'], ['看起來過得比我好。', '私より楽しそう。', 'Better than me, by the look of it.']],
    [['我看到魚就想到價錢。', '魚を見ると値段が浮かぶ。', 'I see a fish and I see a price.'], ['這是職業病。', '職業病だね。', "That's the job talking."], ['那條應該不便宜。', 'あれは安くないぞ。', "That one wouldn't be cheap."]],
    [['深海的魚都長得好兇。', '深海魚って顔が怖い。', 'Deep sea fish look so fierce.'], ['住那麼暗，心情不好吧。', 'あんなに暗いと機嫌も悪くなるよ。', "You'd be grumpy in the dark too."], ['幫牠開個燈就好了。', '電気つけてあげたい。', 'Someone turn a light on for them.']],
    [['小丑魚會換性別，你知道嗎？', 'クマノミって性別が変わるの、知ってた？', 'Did you know clownfish change sex?'], ['真的假的？', '本当に？', 'Seriously?'], ['看節目長知識。', 'テレビは勉強になるね。', 'TV is educational.']],
    [['潛水的人都不會怕嗎？', 'ダイバーって怖くないのかな。', 'Are divers never scared?'], ['怕也不能叫啊，有水。', '怖くても叫べないよ、水の中だし。', "They can't scream. There's water."], ['好有道理。', '確かに。', 'Good point.']],
    [['章魚有三顆心臟耶。', 'タコって心臓が三つあるんだって。', 'An octopus has three hearts.'], ['那牠失戀怎麼辦？', '失恋したらどうするの？', 'What if it gets dumped?'], ['痛三倍。', '三倍つらい。', 'It hurts three times as much.']],
    [['這音樂聽了好想睡。', 'この音楽、眠くなる。', 'This music makes me sleepy.'], ['不行，還沒下班。', 'だめ、まだ仕事中。', 'No. We are at work.'], ['那你跟我講講話。', 'じゃあ何かしゃべって。', 'Then keep talking to me.']],
    [['一整群魚都不會撞到。', 'あんなに群れてるのに、ぶつからないね。', 'A whole shoal and nobody bumps.'], ['比我們端盤子厲害。', '料理運ぶ時のうちらより上手い。', 'Better than us with plates.'], ['找牠們來上班。', 'バイトに来てほしい。', "Let's hire them."]],
    [['看完會捨不得吃魚。', '見終わったら魚食べられなくなりそう。', "After this I won't want to eat fish."], ['你在烤魚店說這個？', '焼き魚屋でそれ言う？', "You're saying that in a grill?"], ['我說看完，還沒看完。', '見終わったら、だよ。まだ途中。', "After it. It isn't over yet."]],
    [['鯨魚唱歌傳很遠耶。', 'クジラの歌って遠くまで届くんだって。', 'A whale can be heard from miles away.'], ['跟老闆喊餐一樣。', '大将の声と同じだ。', 'Like the boss calling an order.'], ['噗，不要讓他聽到。', 'ぷっ、聞かれたら怒られるよ。', "Pff. Don't let him hear that."]],
  ],
}

/** the last word of a few between two, now and then: one only somebody like them would say (data/natures), whatever it was of */
export const TALK_ENDS: Readonly<Record<NatureId, readonly Say3[]>> = {
  cool: [['嗯，記下來了。', 'うん、覚えておく。', 'Noted.'], ['有意思。', '面白いね。', 'Interesting.'], ['可以查一下。', '調べてみるか。', 'Worth looking up.']],
  bold: [['哈哈，好啦！', 'はは、いいね！', 'Ha, good one!'], ['痛快！', '痛快だ！', 'Love it!'], ['就這麼決定！', 'それで決まり！', "That's settled!"]],
  sunny: [['哈哈哈，笑死！', 'あはは、うける！', 'Haha, stop it!'], ['下次再講一個！', 'もう一個聞かせて！', 'Tell me another!'], ['今天最好笑的！', '今日一番おもしろい！', 'Best one tonight!']],
  gentle: [['呵呵，真的。', 'ふふ、ほんとだね。', 'Hehe, so true.'], ['你講話好有趣。', '話が上手だね。', "You're funny."], ['辛苦你了。', 'おつかれさま。', "You've had a long one."]],
  shy: [['嗯……對。', 'う、うん……', 'Mm... yes.'], ['……好好笑。', '……おもしろい。', '...That was funny.'], ['我、我也覺得。', 'わ、私もそう思う。', 'I... think so too.']],
  hasty: [['好，然後呢？', 'で、次は？', 'And then?'], ['聊完了，站好站好。', 'はい、終わり。持ち場持ち場。', "Right, that's that. Places."], ['講重點、講重點。', '要点、要点。', 'Get to the point.']],
  dreamy: [['好像一首歌。', '歌みたいだね。', 'Like a song.'], ['突然好想去旅行。', '急に旅に出たくなった。', 'Now I want to travel.'], ['晚上聊天真好。', '夜のおしゃべりっていいね。', "Night talk is the best."]],
  sharp: [['你冷不冷啊。', '寒いなあ。', 'Is it cold in here?'], ['這個笑話零分。', '今のは零点。', 'Zero out of ten.'], ['不要拖我下水。', '巻き込まないで。', 'Leave me out of it.']],
}

/** a word at one's phone, by what's on it (game/people/phoneActs' apps), as it makes them laugh or a message comes: under their breath */
export const PHONE_MUTTER: Readonly<Record<'short' | 'chat' | 'feed' | 'game' | 'news', readonly Say3[]>> = {
  short: [
    ['噗，這隻貓！', 'ぷっ、この猫！', 'Pff, this cat!'], ['再一支就好。', 'あと一本だけ。', 'Just one more.'], ['這舞好洗腦。', 'このダンス、頭から離れない。', "That dance won't leave my head."], ['他是怎麼做到的？', 'どうやってんの、これ。', 'How did they do that?'],
    ['好想吃這個……', 'これ食べたい……', 'I want to eat that...'], ['笑死，狗的表情。', '犬の顔、最高。', "The dog's face!"], ['這個我也會。', 'これなら私もできる。', 'I could do that.'], ['咦，又是這首歌。', 'あれ、またこの曲。', 'This song again.'],
    ['等等，倒回去看。', '待って、もう一回。', 'Wait, once more.'], ['好療癒喔。', '癒されるなあ。', 'So soothing.'], ['這蛋糕也太大。', 'ケーキでかすぎ。', 'That cake is huge.'], ['差點笑出聲。', '声出そうだった。', 'I nearly laughed out loud.'],
  ],
  chat: [
    ['好啦好啦，知道了。', 'はいはい、わかったよ。', 'All right, all right.'], ['又傳長輩圖來。', 'また母さんのスタンプ。', "Mum's stickers again."], ['已讀不回……', '既読スルー……', 'Left on read...'], ['下班再說喔。', 'あとで話すね。', 'Talk after work.'],
    ['哈哈，他在幹嘛。', 'はは、何やってんの。', 'Ha, what is he doing.'], ['週末？可以啊。', '週末？いいよ。', 'The weekend? Sure.'], ['貼圖好可愛。', 'スタンプかわいい。', 'Cute sticker.'], ['打錯字了。', '打ち間違えた。', 'Typo.'],
  ],
  feed: [
    ['這間看起來好好吃。', 'ここ、おいしそう。', 'That place looks good.'], ['她又出國玩喔。', 'また旅行行ってる。', 'Travelling again?'], ['按個讚。', 'いいね、っと。', "There, a like."], ['拍得比本人好。', '実物より写りがいい。', 'Better than real life.'],
    ['哇，好漂亮。', 'わあ、きれい。', 'Oh, pretty.'], ['大家都好會過生活。', 'みんな暮らし上手だなあ。', 'Everyone lives so well.'],
  ],
  game: [
    ['啊，差一格！', 'あ、あと一マス！', 'Argh, one short!'], ['好，過關。', 'よし、クリア。', 'Yes, cleared.'], ['這關是人打的嗎？', 'この面、人間に無理でしょ。', 'Is this level for humans?'], ['再一次就好。', 'もう一回だけ。', 'One more go.'],
    ['連線、連線……', 'つながれ、つながれ……', 'Come on, line up...'], ['沒體力了。', 'スタミナ切れ。', 'Out of lives.'],
  ],
  news: [
    ['又漲價了喔。', 'また値上がりか。', 'Prices up again.'], ['咦，真的假的。', 'え、本当に？', 'Huh, really?'], ['這標題好誇張。', '見出しが大げさ。', 'What a headline.'], ['原來是這樣。', 'なるほどね。', 'I see.'], ['明天再看好了。', '明日また読もう。', "I'll finish it tomorrow."],
  ],
}
/** the boss comes by as one's at it: away it goes, and a word */
export const PHONE_CAUGHT: readonly Say3[] = [
  ['啊，我在看時間！', 'あ、時間見てただけです！', 'I was checking the time!'], ['沒有沒有，在查食譜。', 'いえいえ、レシピを調べてて。', 'Just looking up a recipe!'], ['咳，我去擦桌子。', 'ゴホン、テーブル見てきます。', 'Ahem. Back to it.'], ['老、老闆辛苦了！', 'た、大将、お疲れさまです！', 'B-boss! Good work tonight!'],
  ['剛好收起來而已！', 'ちょうどしまうところです！', 'I was just putting it away!'], ['沒有在滑喔。', '見てないですよ。', "I wasn't on it."], ['我媽傳訊息啦……', '母から連絡で……', 'It was my mum...'], ['來了來了，我站好了！', 'はいっ、ちゃんと立ってます！', 'Standing up straight!'],
]
/** ... and what he says of it, now and then */
export const BOSS_SEES: readonly Say3[] = [
  ['手機先收起來喔。', 'スマホはしまっとけよ。', 'Phones away, now.'], ['在看什麼？也給我看。', '何見てる？俺にも見せろ。', "What's so good? Show me."], ['我什麼都沒看到。', '俺は何も見てないぞ。', "I didn't see a thing."], ['眼睛會壞掉喔。', '目が悪くなるぞ。', "You'll ruin your eyes."],
  ['客人來了要先看到喔。', 'お客さんが来たら先に気づけよ。', 'Mind you see the customers first.'], ['好啦，休息一下也好。', 'まあ、ちょっとは息抜きだ。', 'Well, a breather does no harm.'],
]

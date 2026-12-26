// What's said into a phone (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候。」): one side of it, short, in a little bubble by whoever's talking: hello, a few things between
// (what the other says is heard, not shown: game/people/phoneActs' callAt goes by turns), goodbye. A customer's at the bar or by the door, one of the crew's on their break (`crew`) or come in
// as they stand by at work, soon done with (`duty`), the owner's to the fish market before the night's stock runs out. All of it made up; nothing in them of the weather or of how the shop's doing. `till`: only before that hour of the night (24 on
// past midnight): nobody rings their mother at two in the morning. `who`: the name on the screen (phoneActs' CALLED).
//
// TO ADD ONE: a row in its list, each line in Chinese, Japanese and English, a dozen characters or so.
import type { Say3 } from './idleTalk'

export type CallScript = { who: 'family' | 'friend' | 'market'; till?: number; hello: Say3; says: readonly Say3[]; bye: Say3 }
export type CallOf = 'guest' | 'crew' | 'duty' | 'market'
const c = (who: CallScript['who'], hello: Say3, says: readonly Say3[], bye: Say3, till?: number): CallScript => ({ who, hello, says, bye, ...(till ? { till } : {}) })

export const PHONE_CALLS: Readonly<Record<CallOf, readonly CallScript[]>> = {
  guest: [
    c('family', ['喂？我在吃飯。', 'もしもし？今ごはん中。', "Hello? I'm eating."], [['巷子裡那間烤魚店。', '路地の焼き魚の店。', 'The grill in the lane.'], ['要幫你帶一份嗎？', '何か買って帰ろうか？', 'Shall I bring you some?'], ['好，鹽烤的。', 'うん、塩焼きね。', 'Right, salt-grilled.']], ['等等回去，掰。', 'もうすぐ帰る、じゃあね。', "I'll be home soon. Bye."]),
    c('friend', ['喂，你到哪了？', 'もしもし、今どこ？', 'Hello, where are you?'], [['門口有魚的燈籠。', '入口に魚の提灯がある。', "There's a fish lantern at the door."], ['我在吧台這邊。', 'カウンターにいるよ。', "I'm at the counter."]], ['好，等你。', 'うん、待ってる。', "OK, I'll wait."]),
    c('family', ['喂，媽？', 'もしもし、母さん？', 'Hello, Mum?'], [['有，有在吃。', 'うん、食べてるよ。', "Yes, I'm eating."], ['有吃青菜啦。', '野菜も食べてるって。', 'Yes, vegetables too.'], ['禮拜天回去。', '日曜に帰るから。', "I'll come on Sunday."]], ['好，早點睡喔。', 'うん、早く寝てね。', 'OK, get some sleep.'], 24),
    c('friend', ['喂，怎麼了？', 'もしもし、どうした？', "Hello, what's up?"], [['慢慢講，我在聽。', 'ゆっくりでいいよ、聞いてる。', "Slowly, I'm listening."], ['他真的這樣說？', '本当にそう言ったの？', 'He really said that?'], ['下次一起來吃魚。', '今度一緒に魚食べよう。', "Next time we'll have fish."]], ['好，明天再聊。', 'うん、また明日ね。', "OK, we'll talk tomorrow."]),
    c('family', ['喂，寶貝。', 'もしもし、どうしたの？', 'Hello, sweetheart.'], [['作業寫完了沒？', '宿題は終わった？', 'Is your homework done?'], ['好，帶布丁回去。', 'わかった、プリン買ってく。', "All right, I'll bring pudding."]], ['乖，先刷牙。', 'いい子、先に歯みがいてね。', 'Good. Brush your teeth.'], 23),
    c('friend', ['喂？聽得到嗎？', 'もしもし？聞こえる？', 'Hello? Can you hear me?'], [['旁邊有點吵，抱歉。', 'ちょっと賑やかで、ごめん。', "It's lively here, sorry."], ['對，就是那間。', 'そう、あの店。', 'Yes, that place.'], ['魚皮超脆的。', '皮がぱりぱりなんだよ。', 'The skin is so crisp.']], ['下次帶你來。', '今度連れてくるね。', "I'll bring you next time."]),
    c('friend', ['喂，會議資料？', 'もしもし、会議の資料？', 'Hello, the meeting papers?'], [['在共用資料夾裡。', '共有フォルダにあります。', "In the shared folder."], ['第三頁再改一下。', '三ページ目を直しておいて。', 'Page three needs a fix.']], ['好，辛苦了。', 'では、お疲れさま。', 'Thanks. Good night.']),
    c('family', ['喂，還沒睡啊？', 'もしもし、まだ起きてた？', 'Hello, still up?'], [['快吃完了。', 'もう食べ終わるよ。', "I'm nearly done."], ['門不用等我鎖。', '鍵は自分でかけるから。', "I'll lock the door myself."]], ['你先睡，晚安。', '先に寝てて、おやすみ。', 'Go to bed. Good night.']),
    c('friend', ['喂，票買到了？', 'もしもし、チケット取れた？', 'Hello, did you get the tickets?'], [['太厲害了吧！', 'すごいじゃん！', "You're brilliant!"], ['多少錢？我轉給你。', 'いくら？送るよ。', "How much? I'll send it."]], ['好，那天見！', 'うん、当日ね！', 'See you on the day!']),
    c('family', ['喂，爸。', 'もしもし、父さん。', 'Hello, Dad.'], [['電視沒畫面？', 'テレビが映らない？', 'No picture on the TV?'], ['先按左邊那顆。', '左のボタンを押してみて。', 'Press the one on the left.'], ['有了？太好了。', '映った？よかった。', "It's back? Good."]], ['好，掛囉。', 'うん、切るね。', 'All right, bye now.'], 24),
    c('friend', ['喂，生日快樂！', 'もしもし、誕生日おめでとう！', 'Hello, happy birthday!'], [['禮物在路上了。', 'プレゼント、送ったよ。', 'Your present is on its way.'], ['先不能告訴你。', '中身はまだ内緒。', "I can't tell you yet."]], ['哈哈，掰掰！', 'はは、またね！', 'Haha, bye!']),
    c('friend', ['喂，貓還好嗎？', 'もしもし、猫は元気？', "Hello, how's the cat?"], [['有吃飯就好。', '食べてるならよかった。', "As long as it's eating."], ['罐頭在上面那格。', '缶詰は上の棚ね。', 'The tins are on the top shelf.']], ['謝謝你幫忙。', '助かる、ありがとう。', 'Thanks for helping.']),
    c('family', ['喂，要買什麼？', 'もしもし、何か要る？', 'Hello, do we need anything?'], [['牛奶，還有？', '牛乳と、あと？', 'Milk, and?'], ['衛生紙，記住了。', 'トイレットペーパーね、了解。', 'Toilet paper. Got it.']], ['好，等等就回去。', 'うん、もうすぐ帰る。', 'OK, home soon.'], 25),
  ],
  crew: [
    c('family', ['喂，媽，我休息。', 'もしもし母さん、今休憩。', "Hello Mum, I'm on my break."], [['有吃，員工餐。', '食べたよ、まかない。', 'Yes, I ate. The staff meal.'], ['老闆人很好啦。', '大将、いい人だよ。', 'The boss is nice, really.'], ['下禮拜回去。', '来週帰るね。', "I'll come home next week."]], ['好，你早點睡。', 'うん、早く寝てね。', 'OK, go to bed early.'], 24),
    c('family', ['喂，爸，吃飽沒？', 'もしもし父さん、ごはん食べた？', 'Hello Dad, have you eaten?'], [['腰還會痛嗎？', '腰はまだ痛い？', 'Is your back still sore?'], ['藥要記得吃喔。', '薬、忘れないでね。', "Don't forget your pills."]], ['好，我要上工了。', 'うん、そろそろ戻る。', 'OK, back to work.'], 24),
    c('friend', ['喂，你還醒著？', 'もしもし、起きてた？', "Hello, you're awake?"], [['我在休息，沒事。', '休憩中、なんでもないよ。', "I'm on my break. It's nothing."], ['只是想聽你聲音。', '声が聞きたくてさ。', 'I just wanted to hear you.']], ['好，下班再打。', 'うん、終わったらかける。', "I'll ring after work."]),
    c('friend', ['喂，明天幾點？', 'もしもし、明日何時？', 'Hello, what time tomorrow?'], [['中午前起不來啦。', '昼前は起きられないよ。', "I can't get up before noon."], ['好，兩點，老地方。', 'じゃあ二時、いつもの所。', 'Two, then. The usual place.']], ['好，不要遲到。', 'うん、遅れないでね。', "Right. Don't be late."]),
    c('family', ['喂，姊，怎麼了？', 'もしもし姉ちゃん、どうした？', "Hello sis, what's up?"], [['媽的生日喔？', '母さんの誕生日？', "Mum's birthday?"], ['蛋糕我來訂。', 'ケーキは私が頼むよ。', "I'll order the cake."], ['一人出一半。', '半分ずつね。', "We'll split it."]], ['好，再跟你說。', 'うん、また連絡する。', "OK, I'll let you know."], 25),
    c('friend', ['喂，房東嗎？', 'もしもし、大家さん？', 'Hello, is that my landlord?'], [['水龍頭又在滴了。', '蛇口がまた漏れてて。', "The tap's dripping again."], ['禮拜一我都在。', '月曜ならいます。', "I'm in on Monday."]], ['好，麻煩您了。', 'はい、お願いします。', 'Thank you, please do.'], 23),
    c('friend', ['喂，我休息五分鐘。', 'もしもし、五分だけ休憩。', "Hello, I've got five minutes."], [['今天站到腳麻。', '今日は立ちっぱなし。', "I've been on my feet all day."], ['你講，我聽。', 'そっちの話、聞かせて。', 'You talk, I listen.'], ['哈哈，真的喔。', 'はは、本当に？', 'Haha, really?']], ['好，回去端魚了。', 'じゃ、魚運んでくる。', 'Back to the fish.']),
    c('family', ['喂，弟，功課呢？', 'もしもし、宿題やった？', 'Hello, done your homework?'], [['第三題？念給我聽。', '三番？読んでみて。', 'Number three? Read it to me.'], ['答案是七啦。', '答えは七だよ。', "The answer's seven."]], ['好，快去睡。', 'よし、もう寝な。', 'Good. Now go to bed.'], 23),
    c('friend', ['喂，樂團練習喔？', 'もしもし、バンドの練習？', 'Hello, band practice?'], [['禮拜三我休假。', '水曜なら休み。', "I'm off on Wednesday."], ['鼓我自己帶。', 'スティックは持ってく。', "I'll bring my sticks."]], ['好，到時候見。', 'うん、じゃあその時。', 'See you then.']),
    c('family', ['喂，阿嬤！', 'もしもし、おばあちゃん！', 'Hello, Gran!'], [['有聽到，不用喊。', '聞こえてるよ、大丈夫。', "I can hear you, no need to shout."], ['有，穿很暖。', 'うん、あったかくしてる。', "Yes, I'm wrapped up warm."], ['下次帶魚給你。', '今度お魚持ってくね。', "I'll bring you some fish."]], ['好，要乖乖的喔。', 'うん、元気でね。', 'OK, take care now.'], 22),
    c('friend', ['喂，你猜我在哪？', 'もしもし、どこにいると思う？', 'Hello, guess where I am?'], [['店外面吹風。', '店の外で風に当たってる。', 'Outside the shop, getting some air.'], ['身上都是炭火味。', '全身、炭の匂い。', 'I smell of charcoal all over.']], ['好啦，先掛囉。', 'じゃ、切るね。', 'OK, got to go.']),
    c('friend', ['喂，包裹到了？', 'もしもし、荷物届いた？', 'Hello, did the parcel come?'], [['放門口就好。', '玄関に置いといて。', 'Just leave it by the door.'], ['不要偷拆喔。', '勝手に開けないでよ。', "Don't you open it."]], ['謝啦，掰。', 'ありがと、じゃあね。', 'Thanks, bye.']),
  ],
  duty: [
    c('family', ['喂，媽，我在上班。', 'もしもし母さん、仕事中。', "Hello Mum, I'm at work."], [['好，下班打給你。', 'うん、終わったらかけるね。', "All right, I'll ring after work."]], ['好，掰掰。', 'うん、じゃあね。', 'OK, bye.'], 24),
    c('family', ['喂，怎麼了？', 'もしもし、どうした？', "Hello, what's wrong?"], [['鑰匙在鞋櫃上。', '鍵なら下駄箱の上。', 'The key is on the shoe cupboard.']], ['找到了？好，掰。', 'あった？よかった、じゃあ。', 'Found it? Good. Bye.'], 25),
    c('friend', ['喂，我在店裡。', 'もしもし、今お店。', "Hello, I'm at the shop."], [['等等再聊，現在上班。', 'あとでね、仕事中だから。', "Later, I'm working."]], ['好，晚點說。', 'うん、またあとで。', 'Talk later.']),
    c('family', ['喂，爸，小聲點。', 'もしもし父さん、小さい声でね。', 'Hello Dad, keep it down.'], [['有，晚餐吃了。', 'うん、ごはん食べたよ。', "Yes, I've had dinner."]], ['好，你先睡。', 'うん、先に寝てて。', 'OK, you go to bed.'], 24),
    c('friend', ['喂，明天？可以。', 'もしもし、明日？いいよ。', 'Hello, tomorrow? Sure.'], [['下午三點，老地方。', '三時、いつもの所ね。', 'Three, the usual place.']], ['好，先掛囉。', 'じゃ、切るね。', 'OK, got to go.']),
    c('friend', ['喂？打錯了喔。', 'もしもし？違いますよ。', 'Hello? Wrong number.'], [['這裡沒有陳先生。', 'ここに鈴木さんはいません。', "There's no Mr Chen here."]], ['沒關係，掰掰。', 'いえいえ、失礼します。', "That's all right. Bye."]),
    c('family', ['喂，阿嬤，沒事。', 'もしもしおばあちゃん、大丈夫。', "Hello Gran, I'm fine."], [['有穿暖，也有吃飽。', 'あったかくしてるし、食べてるよ。', "I'm warm and I'm fed."]], ['好，明天打給你。', 'うん、明日電話するね。', "OK, I'll ring tomorrow."], 22),
    c('friend', ['喂，包裹？', 'もしもし、荷物ですか？', 'Hello, a parcel?'], [['放管理室就好。', '管理人さんに預けてください。', 'Leave it with the caretaker.']], ['謝謝你，辛苦了。', 'ありがとうございます。', 'Thank you very much.'], 23),
    c('friend', ['喂，不用貸款。', 'もしもし、ローンは結構です。', 'Hello, no loan, thanks.'], [['保險也不用，謝謝。', '保険も間に合ってます。', 'No insurance either.']], ['好，祝你順利。', 'お仕事がんばって。', 'Good luck with your calls.'], 22),
    c('family', ['喂，姊，快說。', 'もしもし姉ちゃん、手短に。', 'Hello sis, make it quick.'], [['晾的衣服幫我收。', '洗濯物、取り込んどいて。', 'Bring my washing in for me.']], ['謝啦，回去請你。', 'ありがと、おごるね。', "Thanks, I owe you."], 25),
    c('friend', ['喂，票搶到了？', 'もしもし、チケット取れた？', 'Hello, you got the tickets?'], [['太好了，我休那天。', 'やった、その日休むね。', "Great, I'll take the day off."]], ['好，老闆來了，掰。', 'あ、大将が来た、じゃあ。', "The boss is coming. Bye."]),
    c('family', ['喂，弟，我在忙。', 'もしもし、今ちょっとね。', "Hello, I'm a bit busy."], [['冰箱第二格有飯。', '冷蔵庫の二段目にごはんある。', "There's rice on the second shelf."]], ['微波三分鐘，掰。', 'レンジで三分、じゃあね。', 'Three minutes in the microwave. Bye.'], 24),
  ],
  market: [
    c('market', ['喂，我火鉢啦。', 'もしもし、火鉢です。', 'Hello, Hibachi here.'], [['鯖魚留兩箱給我。', '鯖を二箱取っといて。', 'Keep me two boxes of mackerel.'], ['要肥一點的喔。', '脂ののったやつを頼む。', 'Good fat ones, please.'], ['冰多放一點。', '氷は多めに。', 'Plenty of ice.']], ['好，拜託你了。', 'じゃあ、よろしく。', 'Right, thank you.']),
    c('market', ['喂，今天有什麼？', 'もしもし、今日は何がある？', "Hello, what's good today?"], [['香魚漂亮嗎？', '鮎はきれいかい？', "How's the sweetfish?"], ['好，那來一箱。', 'よし、一箱もらうよ。', "Good, I'll take a box."]], ['老時間，麻煩了。', 'いつもの時間に頼むよ。', 'The usual time, please.']),
    c('market', ['喂，辛苦了。', 'もしもし、お疲れさん。', 'Hello, long night?'], [['竹筴魚有大尾的嗎？', '鯵の大きいのはあるかい？', 'Any big horse mackerel?'], ['小的也行，算便宜點。', '小さいのでもいい、まけてよ。', 'Small will do, if the price is right.'], ['哈哈，就這樣。', 'はは、それで決まり。', "Ha, that's a deal."]], ['好，等你的車。', 'じゃあ、車を待ってる。', "I'll look out for your van."]),
    c('market', ['喂，炭還有嗎？', 'もしもし、炭はまだある？', 'Hello, any charcoal left?'], [['備長炭，三袋。', '備長炭を三袋。', 'Binchotan, three bags.'], ['不要太碎的。', '細かいのは勘弁な。', 'No small bits, please.']], ['好，放後門就好。', '裏口に置いといて。', 'Leave it at the back door.']),
    c('market', ['喂，是我。', 'もしもし、俺だ。', "Hello, it's me."], [['白蘿蔔十條。', '大根を十本。', 'Ten white radishes.'], ['葉子不用切。', '葉っぱはつけたままで。', 'Leave the leaves on.'], ['醋橘也來一袋。', 'すだちも一袋。', 'And a bag of sudachi.']], ['好，多謝。', 'はいよ、ありがとう。', 'Right, thanks.']),
    c('market', ['喂，明天的貨。', 'もしもし、明日の分だけど。', "Hello, about tomorrow."], [['跟今天一樣就好。', '今日と同じで。', 'The same as today.'], ['花枝多兩尾。', 'イカは二杯多めに。', 'Two more squid.']], ['好，早點休息。', 'じゃあ、早く休みなよ。', 'Good. Get some rest.']),
    c('market', ['喂，魚販嗎？', 'もしもし、魚屋さん？', 'Hello, fishmonger?'], [['上次那批很漂亮。', 'この前のは見事だった。', 'That last lot was lovely.'], ['客人都有說讚。', 'お客さんにも好評でね。', 'The customers said so too.'], ['再來一樣的。', '同じのをまた頼むよ。', 'The same again, please.']], ['靠你了，掰。', '頼りにしてる、じゃあ。', "I'm counting on you. Bye."]),
    c('market', ['喂，鮭魚到了嗎？', 'もしもし、鮭は入った？', 'Hello, is the salmon in?'], [['切厚一點給我。', '厚めに切ってくれ。', 'Cut it thick for me.'], ['魚頭也留著。', '頭も取っといて。', 'Keep the heads too.']], ['好，等你電話。', 'じゃあ、連絡待ってる。', "I'll wait for your call."]),
    c('market', ['喂，好久不見。', 'もしもし、ご無沙汰。', "Hello, it's been a while."], [['你兒子出海了？', '息子さん、船に乗ったって？', 'Your boy went out on the boat?'], ['那要跟他買魚了。', 'じゃあ彼から買わないとな。', "Then I'll buy from him."], ['先訂一箱。', 'まず一箱頼むよ。', 'One box to start with.']], ['替我問聲好。', 'よろしく伝えて。', 'Give him my best.']),
    c('market', ['喂，米要叫了。', 'もしもし、米を頼みたい。', 'Hello, I need rice.'], [['新米有嗎？', '新米はあるかい？', 'Any of the new crop?'], ['兩袋，幫我扛進來。', '二袋、中まで頼むよ。', 'Two sacks, carried in, please.']], ['好，請你喝茶。', 'お茶出すよ、じゃあ。', "I'll make you tea. Bye."]),
    c('market', ['喂，海鹽剩多少？', 'もしもし、塩はどれくらいある？', 'Hello, how much salt have you got?'], [['粗的那種，兩包。', '粗いのを二袋。', 'The coarse kind, two bags.'], ['灑起來手感比較好。', 'あれが振りやすくてね。', 'It falls better from the hand.']], ['好，一起送來。', '一緒に届けて。', 'Send it all together.']),
    c('market', ['喂，今天浪大嗎？', 'もしもし、海は荒れてる？', 'Hello, is the sea rough?'], [['安全第一，慢慢來。', '安全第一、ゆっくりでいい。', 'Safety first. No hurry.'], ['有什麼就送什麼。', 'あるもので構わないよ。', "Send me what you've got."]], ['好，小心開車。', '気をつけて来いよ。', 'Mind how you drive.']),
  ],
}
/** heard out: said to it as they nod */
export const CALL_NODS: readonly Say3[] = [['嗯，嗯。', 'うん、うん。', 'Mm, mm.'], ['對。', 'そう。', 'Yes.'], ['這樣啊。', 'そっか。', 'I see.'], ['好，好。', 'はい、はい。', 'Right, right.']]
/** ... and one with more to say than that's written: said between */
export const CALL_MORE: readonly Say3[] = [['然後呢？', 'それで？', 'And then?'], ['真的喔？', '本当に？', 'Really?'], ['哈哈，好。', 'はは、いいよ。', 'Haha, OK.']]

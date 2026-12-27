// What's said into a phone (item 1951, the owner's 「客人、老闆、員工，都會有傳訊息、打電話的時候。」): one side of it, short, in a little bubble by whoever's talking: hello, a few things between
// (what the other says is heard, not shown: game/people/phoneActs' callAt goes by turns), goodbye. A customer's at the bar or over by the wall, one of the crew's on their break (`crew`) or come in
// as they stand by at work, soon done with (`duty`), or home upstairs with the day to themselves (`home`), the owner's to the fish market before the night's stock runs out. All of it made up; nothing in them of the weather or of how the shop's doing. `till`: only before that hour of the night (24 on
// past midnight), `from` only after it: nobody rings their mother at two in the morning, nor asks who's still up at five in the afternoon. `who`: the name on the screen (phoneActs' CALLED). `by`: whose it is
// to say, of the customers (game/guests/guestCalls' CALLERS): homework's asked after by someone's father or mother, a shift swapped by one who works them; none, anyone's. A customer rings
// while they wait: none says they've eaten, nor that someone's on their way here (nobody'd come). `seated`: only from a place at the bar, their order in (one waiting on the bench or for a bag to take home has
// a phone too).
//
// TO ADD ONE: a row in its list, each line in Chinese, Japanese and English, a dozen characters or so.
import type { Say3 } from './idleTalk'

/** what a caller is, for a call that's not everybody's: a father or a mother, someone with a father and a mother to ring them, one with a home to get back to, at an office, working shifts, a grandmother */
export type CallerIs = 'parent' | 'child' | 'home' | 'office' | 'shifts' | 'gran'
export type CallScript = { who: 'family' | 'friend' | 'market'; from?: number; till?: number; by?: CallerIs; seated?: true; hello: Say3; says: readonly Say3[]; bye: Say3 }
export type CallOf = 'guest' | 'crew' | 'duty' | 'home' | 'market'
type More = { from?: number; till?: number; by?: CallerIs; seated?: true }
const c = (who: CallScript['who'], hello: Say3, says: readonly Say3[], bye: Say3, more: More = {}): CallScript => ({ who, hello, says, bye, ...more })

export const PHONE_CALLS: Readonly<Record<CallOf, readonly CallScript[]>> = {
  guest: [
    c('family', ['喂？我在吃飯。', 'もしもし？今ごはん屋さん。', "Hello? I'm out for dinner."], [['巷子裡那間烤魚店。', '路地の焼き魚の店。', 'The grill in the lane.'], ['魚還在烤。', '魚は今焼いてるとこ。', 'The fish is still on the fire.']], ['吃完就回去，掰。', '食べたら帰るね、じゃあ。', "I'll be home after. Bye."], { till: 25, by: 'home', seated: true }),
    c('friend', ['喂，那間店名喔？', 'もしもし、店の名前？', 'Hello, the name of the place?'], [['火鉢，烤魚的。', '火鉢、焼き魚の店。', 'Hibachi. They grill fish.'], ['門口有魚的燈籠。', '入口に魚の提灯がある。', "There's a fish lantern at the door."]], ['你一定要來吃吃看。', '絶対食べに来てみて。', 'You really have to try it.']),
    c('family', ['喂，媽？', 'もしもし、母さん？', 'Hello, Mum?'], [['有，有在吃。', 'うん、ちゃんと食べてる。', 'Yes, I do eat.'], ['有吃青菜啦。', '野菜も食べてるって。', 'Yes, vegetables too.'], ['禮拜天回去。', '日曜に帰るから。', "I'll come on Sunday."]], ['好，早點睡喔。', 'うん、早く寝てね。', 'OK, get some sleep.'], { from: 20, till: 24, by: 'child' }),
    c('friend', ['喂，怎麼了？', 'もしもし、どうした？', "Hello, what's up?"], [['慢慢講，我在聽。', 'ゆっくりでいいよ、聞いてる。', "Slowly, I'm listening."], ['他真的這樣說？', '本当にそう言ったの？', 'He really said that?'], ['下次一起來吃魚。', '今度一緒に魚食べよう。', "Next time we'll have fish."]], ['好，明天再聊。', 'うん、また明日ね。', "OK, we'll talk tomorrow."]),
    c('family', ['喂，寶貝。', 'もしもし、どうしたの？', 'Hello, sweetheart.'], [['作業寫完了沒？', '宿題は終わった？', 'Is your homework done?'], ['好，帶布丁回去。', 'わかった、プリン買ってく。', "All right, I'll bring pudding."]], ['乖，先刷牙。', 'いい子、先に歯みがいてね。', 'Good. Brush your teeth.'], { from: 19, till: 22, by: 'parent' }),
    c('friend', ['喂？聽得到嗎？', 'もしもし？聞こえる？', 'Hello? Can you hear me?'], [['旁邊有點吵，抱歉。', 'ちょっと賑やかで、ごめん。', "It's lively here, sorry."], ['對，就是那間。', 'そう、あの店。', 'Yes, that place.'], ['魚皮超脆的。', '皮がぱりぱりなんだよ。', 'The skin is so crisp.']], ['下次帶你來。', '今度連れてくるね。', "I'll bring you next time."]),
    c('friend', ['喂，會議資料？', 'もしもし、会議の資料？', 'Hello, the meeting papers?'], [['在共用資料夾裡。', '共有フォルダにあります。', "In the shared folder."], ['第三頁再改一下。', '三ページ目を直しておいて。', 'Page three needs a fix.']], ['好，辛苦了。', 'では、お疲れさま。', 'Thanks. Good night.'], { till: 23, by: 'office' }),
    c('family', ['喂，還沒睡啊？', 'もしもし、まだ起きてた？', 'Hello, still up?'], [['在等菜上桌。', '料理を待ってるとこ。', "I'm waiting for my food."], ['門不用等我鎖。', '鍵は自分でかけるから。', "I'll lock the door myself."]], ['你先睡，晚安。', '先に寝てて、おやすみ。', 'Go to bed. Good night.'], { from: 23, by: 'home', seated: true }),
    c('friend', ['喂，票買到了？', 'もしもし、チケット取れた？', 'Hello, did you get the tickets?'], [['太厲害了吧！', 'すごいじゃん！', "You're brilliant!"], ['多少錢？我轉給你。', 'いくら？送るよ。', "How much? I'll send it."]], ['好，那天見！', 'うん、当日ね！', 'See you on the day!'], { till: 26 }),
    c('family', ['喂，爸。', 'もしもし、父さん。', 'Hello, Dad.'], [['電視沒畫面？', 'テレビが映らない？', 'No picture on the TV?'], ['先按左邊那顆。', '左のボタンを押してみて。', 'Press the one on the left.'], ['有了？太好了。', '映った？よかった。', "It's back? Good."]], ['好，掛囉。', 'うん、切るね。', 'All right, bye now.'], { till: 24, by: 'child' }),
    c('friend', ['喂，生日快樂！', 'もしもし、誕生日おめでとう！', 'Hello, happy birthday!'], [['禮物在路上了。', 'プレゼント、送ったよ。', 'Your present is on its way.'], ['先不能告訴你。', '中身はまだ内緒。', "I can't tell you yet."]], ['哈哈，掰掰！', 'はは、またね！', 'Haha, bye!'], { till: 25 }),
    c('friend', ['喂，貓還好嗎？', 'もしもし、猫は元気？', "Hello, how's the cat?"], [['有吃飯就好。', '食べてるならよかった。', "As long as it's eating."], ['罐頭在上面那格。', '缶詰は上の棚ね。', 'The tins are on the top shelf.']], ['謝謝你幫忙。', '助かる、ありがとう。', 'Thanks for helping.'], { till: 24 }),
    c('family', ['喂，要買什麼？', 'もしもし、何か要る？', 'Hello, do we need anything?'], [['牛奶，還有？', '牛乳と、あと？', 'Milk, and?'], ['衛生紙，記住了。', 'トイレットペーパーね、了解。', 'Toilet paper. Got it.']], ['好，吃完就回去。', 'うん、食べたら帰る。', "OK, I'll be home after this."], { till: 25, by: 'home' }),
    c('friend', ['喂，換班？可以。', 'もしもし、交代？いいよ。', 'Hello, swap shifts? Sure.'], [['星期四我來。', '木曜は私が入るね。', "I'll take Thursday."], ['你好好休息。', 'ゆっくり休んで。', 'You get some rest.']], ['不會，互相嘛。', 'ううん、お互いさま。', "It's nothing. We all do it."], { by: 'shifts' }),
    c('family', ['喂，乖孫啊？', 'もしもし、おばあちゃんよ。', "Hello, dear, it's Gran."], [['有穿外套沒？', '上着は着てるかい？', 'Have you got your coat on?'], ['阿嬤在等烤魚。', '今、焼き魚を待ってるの。', "I'm waiting for my grilled fish."]], ['好，聽媽媽的話。', 'お母さんの言うこと聞いてね。', 'Good. Mind your mother.'], { till: 22, by: 'gran' }),
  ],
  crew: [
    c('family', ['喂，媽，我休息。', 'もしもし母さん、今休憩。', "Hello Mum, I'm on my break."], [['有吃，員工餐。', '食べたよ、まかない。', 'Yes, I ate. The staff meal.'], ['老闆人很好啦。', '大将、いい人だよ。', 'The boss is nice, really.'], ['下禮拜回去。', '来週帰るね。', "I'll come home next week."]], ['好，你早點睡。', 'うん、早く寝てね。', 'OK, go to bed early.'], { from: 20, till: 24 }),
    c('family', ['喂，爸，吃飽沒？', 'もしもし父さん、ごはん食べた？', 'Hello Dad, have you eaten?'], [['腰還會痛嗎？', '腰はまだ痛い？', 'Is your back still sore?'], ['藥要記得吃喔。', '薬、忘れないでね。', "Don't forget your pills."]], ['好，我要上工了。', 'うん、そろそろ戻る。', 'OK, back to work.'], { till: 24 }),
    c('friend', ['喂，你還醒著？', 'もしもし、起きてた？', "Hello, you're awake?"], [['我在休息，沒事。', '休憩中、なんでもないよ。', "I'm on my break. It's nothing."], ['只是想聽你聲音。', '声が聞きたくてさ。', 'I just wanted to hear you.']], ['好，你先睡。', 'うん、先に寝てて。', 'OK, you go to sleep.'], { from: 23 }),
    c('friend', ['喂，明天幾點？', 'もしもし、明日何時？', 'Hello, what time tomorrow?'], [['中午前起不來啦。', '昼前は起きられないよ。', "I can't get up before noon."], ['好，兩點，老地方。', 'じゃあ二時、いつもの所。', 'Two, then. The usual place.']], ['好，不要遲到。', 'うん、遅れないでね。', "Right. Don't be late."]),
    c('family', ['喂，姊，怎麼了？', 'もしもし姉ちゃん、どうした？', "Hello sis, what's up?"], [['媽的生日喔？', '母さんの誕生日？', "Mum's birthday?"], ['蛋糕我來訂。', 'ケーキは私が頼むよ。', "I'll order the cake."], ['一人出一半。', '半分ずつね。', "We'll split it."]], ['好，再跟你說。', 'うん、また連絡する。', "OK, I'll let you know."], { till: 25 }),
    c('friend', ['喂，房東嗎？', 'もしもし、大家さん？', 'Hello, is that my landlord?'], [['水龍頭又在滴了。', '蛇口がまた漏れてて。', "The tap's dripping again."], ['禮拜一我都在。', '月曜ならいます。', "I'm in on Monday."]], ['好，麻煩您了。', 'はい、お願いします。', 'Thank you, please do.'], { till: 22 }),
    c('friend', ['喂，我休息五分鐘。', 'もしもし、五分だけ休憩。', "Hello, I've got five minutes."], [['今天站到腳麻。', '今日は立ちっぱなし。', "I've been on my feet all day."], ['你講，我聽。', 'そっちの話、聞かせて。', 'You talk, I listen.'], ['哈哈，真的喔。', 'はは、本当に？', 'Haha, really?']], ['好，回去端魚了。', 'じゃ、魚運んでくる。', 'Back to the fish.']),
    c('family', ['喂，弟，功課呢？', 'もしもし、宿題やった？', 'Hello, done your homework?'], [['第三題？念給我聽。', '三番？読んでみて。', 'Number three? Read it to me.'], ['答案是七啦。', '答えは七だよ。', "The answer's seven."]], ['好，快去睡。', 'よし、もう寝な。', 'Good. Now go to bed.'], { from: 19, till: 23 }),
    c('friend', ['喂，樂團練習喔？', 'もしもし、バンドの練習？', 'Hello, band practice?'], [['禮拜三我休假。', '水曜なら休み。', "I'm off on Wednesday."], ['鼓我自己帶。', 'スティックは持ってく。', "I'll bring my sticks."]], ['好，到時候見。', 'うん、じゃあその時。', 'See you then.'], { till: 26 }),
    c('family', ['喂，阿嬤！', 'もしもし、おばあちゃん！', 'Hello, Gran!'], [['有聽到，不用喊。', '聞こえてるよ、大丈夫。', "I can hear you, no need to shout."], ['有，穿很暖。', 'うん、あったかくしてる。', "Yes, I'm wrapped up warm."], ['下次帶魚給你。', '今度お魚持ってくね。', "I'll bring you some fish."]], ['好，要乖乖的喔。', 'うん、元気でね。', 'OK, take care now.'], { till: 22 }),
    c('friend', ['喂，你猜我在哪？', 'もしもし、どこにいると思う？', 'Hello, guess where I am?'], [['店外面吹風。', '店の外で風に当たってる。', 'Outside the shop, getting some air.'], ['身上都是炭火味。', '全身、炭の匂い。', 'I smell of charcoal all over.']], ['好啦，先掛囉。', 'じゃ、切るね。', 'OK, got to go.']),
    c('friend', ['喂，包裹到了？', 'もしもし、荷物届いた？', 'Hello, did the parcel come?'], [['放門口就好。', '玄関に置いといて。', 'Just leave it by the door.'], ['不要偷拆喔。', '勝手に開けないでよ。', "Don't you open it."]], ['謝啦，掰。', 'ありがと、じゃあね。', 'Thanks, bye.'], { till: 24 }),
  ],
  duty: [
    c('family', ['喂，媽，我在上班。', 'もしもし母さん、仕事中。', "Hello Mum, I'm at work."], [['好，明天打給你。', 'うん、明日かけるね。', "All right, I'll ring tomorrow."]], ['好，掰掰。', 'うん、じゃあね。', 'OK, bye.'], { till: 24 }),
    c('family', ['喂，怎麼了？', 'もしもし、どうした？', "Hello, what's wrong?"], [['鑰匙在鞋櫃上。', '鍵なら下駄箱の上。', 'The key is on the shoe cupboard.']], ['找到了？好，掰。', 'あった？よかった、じゃあ。', 'Found it? Good. Bye.'], { till: 25 }),
    c('friend', ['喂，我在店裡。', 'もしもし、今お店。', "Hello, I'm at the shop."], [['等等再聊，現在上班。', 'あとでね、仕事中だから。', "Later, I'm working."]], ['好，晚點說。', 'うん、またあとで。', 'Talk later.']),
    c('family', ['喂，爸，小聲點。', 'もしもし父さん、小さい声でね。', 'Hello Dad, keep it down.'], [['有，晚餐吃了。', 'うん、ごはん食べたよ。', "Yes, I've had dinner."]], ['好，你先睡。', 'うん、先に寝てて。', 'OK, you go to bed.'], { from: 19, till: 24 }),
    c('friend', ['喂，明天？可以。', 'もしもし、明日？いいよ。', 'Hello, tomorrow? Sure.'], [['下午三點，老地方。', '三時、いつもの所ね。', 'Three, the usual place.']], ['好，先掛囉。', 'じゃ、切るね。', 'OK, got to go.']),
    c('friend', ['喂？打錯了喔。', 'もしもし？違いますよ。', 'Hello? Wrong number.'], [['這裡沒有陳先生。', 'ここに鈴木さんはいません。', "There's no Mr Chen here."]], ['沒關係，掰掰。', 'いえいえ、失礼します。', "That's all right. Bye."], { till: 25 }),
    c('family', ['喂，阿嬤，沒事。', 'もしもしおばあちゃん、大丈夫。', "Hello Gran, I'm fine."], [['有穿暖，也有吃飽。', 'あったかくしてるし、食べてるよ。', "I'm warm and I'm fed."]], ['好，明天打給你。', 'うん、明日電話するね。', "OK, I'll ring tomorrow."], { till: 22 }),
    c('friend', ['喂，包裹？', 'もしもし、荷物ですか？', 'Hello, a parcel?'], [['放管理室就好。', '管理人さんに預けてください。', 'Leave it with the caretaker.']], ['謝謝你，辛苦了。', 'ありがとうございます。', 'Thank you very much.'], { till: 21 }),
    c('friend', ['喂，不用貸款。', 'もしもし、ローンは結構です。', 'Hello, no loan, thanks.'], [['保險也不用，謝謝。', '保険も間に合ってます。', 'No insurance either.']], ['好，祝你順利。', 'お仕事がんばって。', 'Good luck with your calls.'], { till: 21 }),
    c('family', ['喂，姊，快說。', 'もしもし姉ちゃん、手短に。', 'Hello sis, make it quick.'], [['晾的衣服幫我收。', '洗濯物、取り込んどいて。', 'Bring my washing in for me.']], ['謝啦，回去請你。', 'ありがと、おごるね。', "Thanks, I owe you."], { till: 25 }),
    c('friend', ['喂，票搶到了？', 'もしもし、チケット取れた？', 'Hello, you got the tickets?'], [['太好了，我休那天。', 'やった、その日休むね。', "Great, I'll take the day off."]], ['先回去忙，晚點說！', '仕事に戻るね、またあとで！', 'Back to work. Talk later!'], { till: 26 }),
    c('family', ['喂，弟，我在店裡。', 'もしもし、今お店だよ。', "Hello, I'm at the shop."], [['冰箱第二格有飯。', '冷蔵庫の二段目にごはんある。', "There's rice on the second shelf."]], ['微波三分鐘，掰。', 'レンジで三分、じゃあね。', 'Three minutes in the microwave. Bye.'], { till: 25 }),
  ],
  // (item 1960: off duty, sat about the room upstairs: before the shop opens, or it's shut and the sky's getting light)
  home: [
    c('family', ['喂，媽，剛睡醒。', 'もしもし母さん、今起きた。', "Hello Mum, I've just got up."], [['中午煮麵吃。', 'お昼は麺でも作る。', "I'll make noodles for lunch."], ['棉被有拿去曬。', '布団も干したよ。', "I've aired my futon."], ['房間很乾淨啦。', '部屋はきれいだって。', 'The room is tidy, honest.']], ['好，禮拜天回去。', 'うん、日曜に帰るね。', "OK, I'll be home on Sunday."], { from: 12, till: 15 }),
    c('family', ['喂，爸，怎麼了？', 'もしもし父さん、どうした？', "Hello Dad, what's up?"], [['遙控器在沙發底下。', 'リモコンならソファの下。', 'The remote is under the sofa.'], ['找到了吧？', 'ほら、あったでしょ。', 'See? There it is.']], ['好，晚點再打給你。', 'うん、またあとでかける。', "OK, I'll ring you later."], { from: 11, till: 22 }),
    c('friend', ['喂，劇看到哪了？', 'もしもし、ドラマどこまで見た？', 'Hello, how far are you in the show?'], [['等等，先別爆雷！', '待って、ネタバレ禁止！', 'Wait, no spoilers!'], ['我才看到第三集。', 'まだ三話なんだから。', "I'm only on episode three."]], ['好，看完再打給你。', '見終わったら電話する。', "I'll ring when I've seen it."]),
    c('friend', ['喂，住二樓很方便啊。', 'もしもし、二階暮らし？楽だよ。', 'Hello, living upstairs? So handy.'], [['下樓就是上班。', '階段を下りたら職場。', "Down the stairs and I'm at work."], ['有電視，還有漫畫。', 'テレビも漫画もある。', "There's a TV, and comics."]], ['下次拍照給你看。', '今度、写真送るね。', "I'll send you a photo."]),
    c('family', ['喂，阿嬤，是我啦。', 'もしもし、おばあちゃん？', "Hello Gran, it's me."], [['有，有蓋被子睡。', 'うん、ちゃんと布団かけてる。', 'Yes, I sleep under my quilt.'], ['老闆有煮給我們吃。', '大将がまかない作ってくれる。', 'The boss cooks for us.'], ['下次帶魚回去。', '今度お魚持って帰るね。', "I'll bring you some fish."]], ['好，阿嬤掰掰。', 'うん、じゃあね、おばあちゃん。', 'All right. Bye, Gran.'], { from: 11, till: 20 }),
    c('friend', ['喂，要寄東西給我？', 'もしもし、何か送ってくれるの？', "Hello, you're sending me something?"], [['地址寫火鉢二樓。', '宛名は「火鉢」の二階で。', 'Address it to Hibachi, upstairs.'], ['樓下有人會收。', '下で誰か受け取るから。', 'Somebody downstairs will take it.']], ['收到再跟你說。', '届いたら連絡するね。', "I'll tell you when it's here."], { from: 11, till: 22 }),
    c('family', ['喂，姊，教我滷肉。', 'もしもし姉ちゃん、角煮教えて。', 'Hello sis, how do I stew pork?'], [['醬油先放，記住了。', '醤油が先ね、了解。', 'Soy sauce first. Got it.'], ['要滷多久？兩小時？', 'どのくらい？二時間？', 'How long? Two hours?']], ['成功了請你吃。', 'うまくできたらごちそうする。', 'If it works, you get some.'], { from: 11, till: 21 }),
    c('friend', ['喂，剛下班，累癱。', 'もしもし、今上がった。くたくた。', "Hello, just finished. I'm worn out."], [['你也剛下班喔？', 'そっちも今終わり？', "You've just finished too?"], ['辛苦了，你我都是。', 'お互い、お疲れさま。', 'Well done, the both of us.']], ['好，各自去睡。', 'じゃ、お互い寝よう。', 'Right, bed for us both.'], { from: 28, till: 30.5 }),
    c('family', ['喂，媽？這麼早起。', 'もしもし母さん？早起きだね。', "Hello Mum? You're up early."], [['我剛下班，要睡了。', '今上がったとこ、もう寝るよ。', "I've just finished. Off to bed."], ['有吃宵夜，別擔心。', '夜食も食べた、心配しないで。', "I've eaten, don't worry."]], ['好，妳慢慢去買菜。', 'うん、買い物、気をつけて。', 'OK, mind how you go to market.'], { from: 28.5, till: 31 }),
    c('friend', ['喂，健身房？先不要。', 'もしもし、ジム？今はいいや。', 'Hello, the gym? Not now.'], [['我站一整晚了耶。', '一晩中立ちっぱなしだよ。', "I'm on my feet all night."], ['你去，我幫你加油。', '行っておいで、応援する。', "You go. I'll cheer."]], ['好啦，下次一定。', 'はいはい、次は必ず。', 'OK, next time, promise.'], { from: 11, till: 23 }),
    c('friend', ['喂，睡過頭了？', 'もしもし、寝坊した？', 'Hello, you overslept?'], [['我也剛刷完牙。', 'こっちも歯磨き終わったとこ。', "I've only just brushed my teeth."], ['慢慢來，不用跑。', 'ゆっくりでいいよ、走らないで。', 'Take your time, no running.']], ['好，等你電話。', 'じゃ、電話待ってる。', "OK, I'll wait for your call."], { from: 11, till: 14 }),
    c('family', ['喂，弟，借你漫畫？', 'もしもし、漫画貸してほしいって？', 'Hello, you want to borrow my comics?'], [['第幾集？我找找。', '何巻？探してみる。', "Which one? I'll look."], ['看完要還，別折到。', '読んだら返してね、折らないで。', 'Give it back, and no dog-ears.']], ['好，幫你留著。', 'うん、取っておくね。', "OK, I'll keep it for you."], { from: 11, till: 22 }),
  ],
  market: [
    c('market', ['喂，我火鉢啦。', 'もしもし、火鉢です。', 'Hello, Hibachi here.'], [['鯖魚留兩箱給我。', '鯖を二箱取っといて。', 'Keep me two boxes of mackerel.'], ['要肥一點的喔。', '脂ののったやつを頼む。', 'Good fat ones, please.'], ['冰多放一點。', '氷は多めに。', 'Plenty of ice.']], ['好，拜託你了。', 'じゃあ、よろしく。', 'Right, thank you.']),
    c('market', ['喂，今天有什麼？', 'もしもし、今日は何がある？', "Hello, what's good today?"], [['香魚漂亮嗎？', '鮎はきれいかい？', "How's the sweetfish?"], ['好，那來一箱。', 'よし、一箱もらうよ。', "Good, I'll take a box."]], ['老時間，麻煩了。', 'いつもの時間に頼むよ。', 'The usual time, please.']),
    c('market', ['喂，辛苦了。', 'もしもし、お疲れさん。', 'Hello, long night?'], [['竹筴魚有大尾的嗎？', '鯵の大きいのはあるかい？', 'Any big horse mackerel?'], ['小的也行，算便宜點。', '小さいのでもいい、まけてよ。', 'Small will do, if the price is right.'], ['哈哈，就這樣。', 'はは、それで決まり。', "Ha, that's a deal."]], ['好，等你的車。', 'じゃあ、車を待ってる。', "I'll look out for your van."]),
    c('market', ['喂，炭還有嗎？', 'もしもし、炭はまだある？', 'Hello, any charcoal left?'], [['備長炭，三袋。', '備長炭を三袋。', 'Binchotan, three bags.'], ['不要太碎的。', '細かいのは勘弁な。', 'No small bits, please.']], ['好，放後門就好。', '裏口に置いといて。', 'Leave it at the back door.'], { till: 23 }),
    c('market', ['喂，是我。', 'もしもし、俺だ。', "Hello, it's me."], [['白蘿蔔十條。', '大根を十本。', 'Ten white radishes.'], ['葉子不用切。', '葉っぱはつけたままで。', 'Leave the leaves on.'], ['醋橘也來一袋。', 'すだちも一袋。', 'And a bag of sudachi.']], ['好，多謝。', 'はいよ、ありがとう。', 'Right, thanks.']),
    c('market', ['喂，明天的貨。', 'もしもし、明日の分だけど。', "Hello, about tomorrow."], [['跟今天一樣就好。', '今日と同じで。', 'The same as today.'], ['花枝多兩尾。', 'イカは二杯多めに。', 'Two more squid.']], ['好，早點休息。', 'じゃあ、早く休みなよ。', 'Good. Get some rest.']),
    c('market', ['喂，魚販嗎？', 'もしもし、魚屋さん？', 'Hello, fishmonger?'], [['上次那批很漂亮。', 'この前のは見事だった。', 'That last lot was lovely.'], ['客人都有說讚。', 'お客さんにも好評でね。', 'The customers said so too.'], ['再來一樣的。', '同じのをまた頼むよ。', 'The same again, please.']], ['靠你了，掰。', '頼りにしてる、じゃあ。', "I'm counting on you. Bye."]),
    c('market', ['喂，鮭魚到了嗎？', 'もしもし、鮭は入った？', 'Hello, is the salmon in?'], [['切厚一點給我。', '厚めに切ってくれ。', 'Cut it thick for me.'], ['魚頭也留著。', '頭も取っといて。', 'Keep the heads too.']], ['好，等你電話。', 'じゃあ、連絡待ってる。', "I'll wait for your call."]),
    c('market', ['喂，好久不見。', 'もしもし、ご無沙汰。', "Hello, it's been a while."], [['你兒子出海了？', '息子さん、船に乗ったって？', 'Your boy went out on the boat?'], ['那要跟他買魚了。', 'じゃあ彼から買わないとな。', "Then I'll buy from him."], ['先訂一箱。', 'まず一箱頼むよ。', 'One box to start with.']], ['替我問聲好。', 'よろしく伝えて。', 'Give him my best.']),
    c('market', ['喂，米要叫了。', 'もしもし、米を頼みたい。', 'Hello, I need rice.'], [['新米有嗎？', '新米はあるかい？', 'Any of the new crop?'], ['兩袋，幫我扛進來。', '二袋、中まで頼むよ。', 'Two sacks, carried in, please.']], ['好，請你喝茶。', 'お茶出すよ、じゃあ。', "I'll make you tea. Bye."], { till: 23 }),
    c('market', ['喂，海鹽剩多少？', 'もしもし、塩はどれくらいある？', 'Hello, how much salt have you got?'], [['粗的那種，兩包。', '粗いのを二袋。', 'The coarse kind, two bags.'], ['灑起來手感比較好。', 'あれが振りやすくてね。', 'It falls better from the hand.']], ['好，一起送來。', '一緒に届けて。', 'Send it all together.'], { till: 23 }),
    c('market', ['喂，今天浪大嗎？', 'もしもし、海は荒れてる？', 'Hello, is the sea rough?'], [['安全第一，慢慢來。', '安全第一、ゆっくりでいい。', 'Safety first. No hurry.'], ['有什麼就送什麼。', 'あるもので構わないよ。', "Send me what you've got."]], ['好，小心開車。', '気をつけて来いよ。', 'Mind how you drive.']),
  ],
}
/** heard out: said to it as they nod */
export const CALL_NODS: readonly Say3[] = [['嗯，嗯。', 'うん、うん。', 'Mm, mm.'], ['對。', 'そう。', 'Yes.'], ['這樣啊。', 'そっか。', 'I see.'], ['好，好。', 'はい、はい。', 'Right, right.']]
/** ... and one with more to say than that's written: said between */
export const CALL_MORE: readonly Say3[] = [['然後呢？', 'それで？', 'And then?'], ['真的喔？', '本当に？', 'Really?'], ['哈哈，好。', 'はは、いいよ。', 'Haha, OK.']]
/** one at the bar whose phone's gone, up to take it out of the way */
export const CALL_OFF: readonly Say3[] = [['不好意思，接個電話。', 'すみません、ちょっと電話を。', 'Excuse me, my phone.'], ['我去旁邊接一下。', '向こうで電話してきます。', "I'll take this over there."], ['電話，我馬上回來。', '電話だ、すぐ戻ります。', "My phone. I'll be right back."]]
/** ... and one whose food's put down before them in the middle of it */
export const CALL_CUT: readonly Say3[] = [['菜來了，先掛囉。', '料理が来た、また後で。', "My food's here. Talk later."], ['先吃飯，晚點打給你。', '食べるから、また後でね。', "I'm going to eat. Later."], ['要趁熱吃，掰！', '熱いうちに食べる、じゃあ！', 'I have to eat it hot. Bye!']]

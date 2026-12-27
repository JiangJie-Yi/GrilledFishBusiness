/**
 * The game's guide (item 388, the owner's, 2026-11-20: 「左下加入一個小Icon 是有關魚遊戲說明，引導、教學、玩法，及員工、客人各種狀態說明。」): what
 * the little fish at the bottom left opens (ui/GameGuide), a booklet in six tabs: how to start (the first day's four steps, and the first day's
 * guide to see again), how a day of business runs, grilling yourself, the staff (who does what, what shows over their heads and what to do
 * about it), the customers (what shows of them, and why), and the controls; and the developer mode's (item 768, the owner's 「開發者操作也需要
 * 寫入到遊戲說明那」: its keys as edit.ts has them, the shop's editor and the back office). Each page a few short lines, a head and a sentence or two, as
 * the game is now (the numbers from where they're kept: game/hours, data/recipes' MENU_MIN and MENU_MAX, game/affinity, game/crewMood).
 * In the three languages; the pictures by each line drawn by the guide (the staff's own stickers over their heads, the game's glyphs).
 */
export type Tri = { zh: string; ja: string; en: string }
/** what's drawn by a line: one of the staff's emotes (scene/crewEmote's stickers), the customers' anger and steam, or a glyph of the game's */
export type GuideIcon =
  | 'alarm' | 'anger' | 'shy' | 'sparkle' | 'gloom' | 'sweat' | 'note' | 'doze' | 'sweet'
  | 'steam' | 'cross' | 'hop' | 'faceSmile' | 'faceFlat' | 'faceCross' | 'faceRage' | 'faceSad' | 'faceCry'
  | 'box' | 'person' | 'notes' | 'calendar' | 'refresh' | 'coin' | 'heart' | 'fast' | 'eye' | 'gamepad' | 'thumb' | 'receipt' | 'call' | 'drop' | 'bolt' | 'people' | 'list' | 'search' | 'globe' | 'tools' | 'ban' | 'undo'
export type GuideLine = { icon: GuideIcon; head: Tri; text: Tri }
export type GuidePage = { id: 'start' | 'shop' | 'grill' | 'staff' | 'guests' | 'keys' | 'dev'; tab: Tri; title: Tri; lines: GuideLine[] }

const t = (zh: string, ja: string, en: string): Tri => ({ zh, ja, en })

export const GAME_GUIDE: GuidePage[] = [
  {
    id: 'start', tab: t('開始', 'はじめに', 'Start'), title: t('第一天：四步就能開店', '初日：四つで開店', 'Day one: four steps to open'),
    lines: [
      { icon: 'box', head: t('進貨', '仕入れ', 'Stock up'),
        text: t('點冰箱，按「補滿」。食材不夠，菜單上的菜就賣不出去。', '冷蔵庫を押して「満タン」。食材がないと、その料理は出せない。', 'Click the fridge, then "Fill up". A dish with nothing in stock can\'t be sold.') },
      { icon: 'person', head: t('徵人', '採用', 'Hire'),
        text: t('點右上的錢（經營）→ 人事 →「一鍵徵人」。二廚、三廚、外場、收銀、倉儲各有各的工作。', '右上のお金（経営）→ 人事 →「おまかせ採用」。二番手、三番手、ホール、レジ、倉庫、それぞれに持ち場がある。', 'Click your money (Office), then Staff, then "Hire all". Cooks, servers, cashier and stock keeper each have their job.') },
      { icon: 'notes', head: t('菜單', '献立', 'Menu'),
        text: t('經營 → 廚房 → 料理研製，請二廚一次做好 40 道的菜單，或自己研發。菜單至少 20 道（白飯、味噌湯不算）、最多 40 道，烤魚、串燒・海鮮、烤蔬菜、飯物・小菜四類各至少 5 道。毛豆、冷豆腐、漬物這類小菜不會比主菜貴，客人等太久時老闆送的也是小菜。', '経営 → 厨房 → 料理研究で、二番手に40品の献立をまとめて頼むか、自分で考える。20品から40品まで（ご飯・味噌汁は数えない）、焼き魚・串焼き・焼き野菜・ご飯と一品の四種類を各5品以上。枝豆・冷奴・お新香などの小鉢は主菜より高くならず、待たせたお客さんに店主が出すのも小鉢。', 'Office, then Kitchen, then Recipes: have your cook make a 40-dish menu in one go, or work out your own. 20 at least (rice and miso soup not counted), 40 at most, 5 or more of each kind: fish, skewers, vegetables, rice & sides. Small plates (edamame, chilled tofu, pickles) never cost more than a main, and they are what the owner sends to a guest kept waiting.') },
      { icon: 'calendar', head: t('開店', '開店', 'Open'),
        text: t('營業時間 16:30～02:30。時間到，按右上的燈籠開店（燈籠亮起來）。還早的話可以直接跳到 16:30。', '営業は 16:30～02:30。時間になったら右上の提灯で開店（提灯に灯がともる）。早ければ 16:30 まで飛ばせる。', 'Open 16:30 to 02:30. When it\'s time, click the lantern top right to open (it lights up). Early? Skip to 16:30.') },
      { icon: 'refresh', head: t('自動營運', '自動運営', 'Auto-run'),
        text: t('右上的自動鈕（繞圈的箭頭）：自己徵人、補貨、做菜單、開店，員工累了就讓他休息。想專心看店時打開。', '右上の自動ボタン（回る矢印）：採用・仕入れ・献立・開店まで自動、疲れたスタッフは休ませる。眺めていたい時に。', 'The circling arrow top right: it hires, stocks, makes the menu and opens by itself, and rests whoever\'s worn out.') },
    ],
  },
  {
    id: 'shop', tab: t('營業', '営業', 'The shop'), title: t('一晚的營業', '一晩の営業', 'A night\'s business'),
    lines: [
      { icon: 'list', head: t('從點菜到上菜', '注文から配膳まで', 'Order to table'),
        text: t('客人入座點菜 → 二廚取料、穿串 → 老闆（大廚）上火烤 → 三廚擺盤、煮飯、盛湯 → 外場端到客人面前。', '着席して注文 → 二番手が仕込んで串打ち → 店主（大将）が焼く → 三番手が盛り付け・ご飯・汁 → ホールが運ぶ。', 'They sit and order; the second cook fetches and skewers; you, the head chef, grill; the third cook plates; a server carries it out.') },
      { icon: 'receipt', head: t('結帳', '会計', 'Paying'),
        text: t('吃完到櫃檯付錢：付現進收銀機，刷卡在平板旁的刷卡機。收銀員先問載具，沒有載具就印發票。櫃檯最多請兩位，老闆也能拖過去幫忙。', '食べ終えたらレジで会計。現金はレジスター、カードはタブレット横の端末で。電子レシートか聞いて、なければ紙を印刷。レジは二人まで、店主を運んで手伝わせてもいい。', 'Done, they pay at the till: cash in the register, cards at the reader by the tablet. They’re asked for their e-invoice barcode; without one it’s printed. Two can work the counter, and the owner can be put there too.') },
      { icon: 'call', head: t('外帶與外送', '持ち帰りと出前', 'Takeaway, delivery'),
        text: t('外送平台的單和外帶電話都從櫃檯的手機進來：響了，櫃檯的人去接；沒人在時，外送平台的單會自動接，電話由外場過去接，也可以點它自己接。做好裝袋，放在櫃檯後面等人來；外送員拿了就走，外帶的客人先付錢再拿。點手機看今天的單，忙不過來可以暫停接單。', 'デリバリーの注文も持ち帰りの電話も、レジのスマホに入る。鳴ったらレジ係が出る。誰もいなければ、アプリの注文は自動で受付、電話はホールが出る。クリックで受けてもいい。できたら袋に詰めてレジの後ろへ。配達員は受け取るだけ、持ち帰りの客は会計してから受け取る。スマホを押すと今日の注文、手一杯なら受付を止められる。', 'Delivery orders and takeaway calls come in on the phone on the counter: whoever is there takes them. With nobody there, an app’s order is accepted by itself and a server comes round for a call, or click it yourself. Packed, they wait behind the till. Riders just collect; takeaway customers pay first. Click the phone for the day’s orders, or to pause them when you can’t keep up.') },
      { icon: 'heart', head: t('評價', '評判', 'Reviews'),
        text: t('等太久、菜不好吃會扣分；評價越好，上門的客人越多。', '待たせすぎや味が悪いと評価が下がる。評判が良いほど客が増える。', 'Long waits and poor dishes cost you; the better your reviews, the more customers come.') },
      { icon: 'coin', head: t('成本與定價', '原価と値段', 'Cost and price'),
        text: t('每道菜有食材成本，售價自己定。賣得越多、評價越好，就越賺。', '料理ごとに原価があり、値段は自分で決める。', 'Each dish costs its ingredients; you set the price.') },
      { icon: 'calendar', head: t('深夜與收店', '深夜と閉店', 'Late and closing'),
        text: t('過了午夜是深夜。01:30 起不收內用、02:00 起外帶外送也收單，客人走光、員工下班後，結算這一天。', '零時を過ぎたら深夜。01:30 で店内終了、02:00 で持ち帰りと配達も終了。客が帰りスタッフが上がると一日の締め。', 'Past midnight it\'s late night. No more seating from 01:30, no takeaway or delivery from 02:00; once everyone\'s gone home, the day is totted up.') },
      { icon: 'fast', head: t('加速', '早送り', 'Faster'),
        text: t('右上的快轉鍵是兩倍速；閉店時按「前往下一個營業日」，會到下午一點看老闆整理爐子，再按一次直接到開店前。', '右上の早送りで2倍速。閉店中に「次の営業日へ」を押すと、店主が炉の支度を始める13時へ。もう一度押すと開店前まで進む。', 'Fast-forward top right doubles the speed; while shut, "Next business day" goes to one in the afternoon, as the hearth is made ready; press again for opening time.') },
    ],
  },
  {
    id: 'grill', tab: t('烤魚', '焼き場', 'Grilling'), title: t('自己站爐', '自分で焼く', 'At the fire yourself'),
    lines: [
      { icon: 'search', head: t('研製', '試作', 'Try it out'),
        text: t('閉店時哪個視角都能動手，按 2 看得最清楚：自己夾魚上架、穿串、調味，看火候和熟度，烤出好吃的組合。', '閉店中はどの視点でも手を出せる（2 が一番よく見える）。魚を取って串打ち、味付け、火加減と焼き加減を見る。', 'While shut you can cook from any view (2 shows it best): take the fish, skewer it, season it, and watch the heat and how done it is.') },
      { icon: 'bolt', head: t('炭火', '炭火', 'The coals'),
        text: t('冷爐放上炭，要拿桌上的噴燈照才會燃，紅了再引燃旁邊的。火太弱烤不熟、太強會焦；開店前老闆點火，營業中三廚添炭、顧火。', '冷えた炉の炭は卓上のガストーチで火を付ける。赤くなれば隣の炭へ移る。弱いと生焼け、強いと焦げる。開店前は店主が熾し、営業中は三番手が炭を足して火を見る。', 'On a cold hearth, light the charcoal with the gas torch on the table; what\'s red lights the rest. Too low and it won\'t cook, too high and it burns. The owner lights it before opening; while open, the third cook feeds and tends it.') },
      { icon: 'notes', head: t('研發新菜', '新しい料理', 'New dishes'),
        text: t('試出好吃的搭配，就能加進菜單。', 'うまい組み合わせが見つかれば献立に加えられる。', 'Find a pairing that works and it can go on the menu.') },
      { icon: 'eye', head: t('營業中', '営業中', 'While open'),
        text: t('廚房自己烤，你看著、稱讚或催促員工就好。想動手，拖湯杓裝一碗味噌湯，端給點了的客人。', '厨房が自分で焼く。見守って、褒めたり急かしたり。手伝うなら、お玉で味噌汁をよそい、注文したお客さんへ。', 'The kitchen grills on its own: watch, and praise or hurry your staff. To lend a hand, drag the ladle to fill a bowl of miso soup and take it to whoever ordered one.') },
    ],
  },
  {
    id: 'staff', tab: t('員工', 'スタッフ', 'Staff'), title: t('員工頭上的符號', 'スタッフの頭上のしるし', 'Over the staff\'s heads'),
    lines: [
      { icon: 'alarm', head: t('驚嘆號', 'びっくり', 'Startled'),
        text: t('客人剛抱怨等太久，或被嚇了一跳。快把菜送出去。', '客が待ちくたびれて文句を言った、または驚いた。早く料理を出そう。', 'A customer just complained of the wait, or they were startled. Get the food out.') },
      { icon: 'anger', head: t('怒氣', '怒り', 'Cross'),
        text: t('被減薪、跟同事吵架，或跟你不合又很忙。稱讚、員工聚餐、員工旅遊、加薪都能拉回好感。', '減給、同僚とのけんか、店主と合わずに忙しい時。褒める、食事会、社員旅行、昇給で持ち直す。', 'A pay cut, a row with a colleague, or cold with you and pressed. Praise, a staff dinner, a staff trip or a raise win them back.') },
      { icon: 'shy', head: t('臉紅', '照れ', 'Shy'),
        text: t('被你稱讚了。', '褒められた。', 'You\'ve just praised them.') },
      { icon: 'sparkle', head: t('閃亮', 'キラキラ', 'Glad'),
        text: t('加薪、員工聚餐、員工旅遊，或跟朋友聊得開心，走路都輕快起來。', '昇給、食事会、社員旅行、仲間との楽しい会話。足取りも軽い。', 'A raise, a staff dinner or trip, a good chat with a friend: a spring in their step.') },
      { icon: 'gloom', head: t('烏雲', 'どんより', 'Worn out'),
        text: t('累壞了，肩膀垂下、動作變慢。讓他休息，排班別超過 10 小時。', '疲れ切って肩が落ち、動きが遅い。休ませて、10時間を超えないシフトに。', 'Worn out: shoulders down, slower. Let them rest; keep shifts under 10 hours.') },
      { icon: 'doze', head: t('打瞌睡', '居眠り', 'Dozing'),
        text: t('累壞了又沒人看著（老闆不在附近、旁邊沒同事），站著或坐著就睡著，手上的工作也停了。老闆走近、點他、客人叫他或很大的聲響會把他嚇醒。', '疲れ切って誰も見ていない（店主も同僚も近くにいない）と、立ったまま、座ったまま居眠りして手が止まる。店主が近づく、クリック、客の呼び声、大きな物音で飛び起きる。', 'Worn out with no one watching (the boss and the others not near), they nod off where they stand or sit and their work stops. The boss coming, a click, a customer calling or a crash wakes them with a start.') },
      { icon: 'sweat', head: t('汗滴', '汗', 'Pressed'),
        text: t('店裡很忙，或剛被催促：身體往前傾、動作變快。', '店が忙しい、または急かされた。前のめりで手早くなる。', 'The shop\'s busy, or you just hurried them: leaning in, quicker.') },
      { icon: 'note', head: t('音符', '鼻歌', 'Humming'),
        text: t('跟大家處得好又不忙，偶爾哼起歌來。', '仲が良くて忙しくない時、時々鼻歌。', 'Getting on well and not pressed: humming now and then.') },
      { icon: 'sweet', head: t('愛心', 'ハート', 'A heart'),
        text: t('住二樓的兩個人互有好感，在樓上打情罵俏、餵點心、靠著肩膀的時候。走到哪一步、為什麼，看「經營 → 關係」。', '二階で暮らす二人が好き合って、からかったり、食べさせたり、肩を寄せたりしている時。どこまで進んだか、なぜかは「経営 → 関係」で。', 'Two who live upstairs and like each other, teasing, sharing a bite or leaning close. How far it has gone, and why: Business, then Relations.') },
      { icon: 'gamepad', head: t('二樓的生活', '二階の暮らし', 'Life upstairs'),
        text: t('沒上班的人在樓上看書、看漫畫、打掃、聊天。點電視櫃上的主機，會有人來打電動，老闆有空也會上來。同住的兩個人吵起來，點其中一個就能去勸架；一直不管，會有人搬走。', '仕事のない人は二階で本や漫画、掃除、おしゃべり。テレビ台のゲーム機を押すと誰かが遊び、店主も手が空けば上がってくる。同じ部屋の二人がけんかを始めたら、どちらかを押して仲裁を。放っておくと出て行く人も。', 'Off work, they read, tidy up and chat upstairs. Click the console by the TV and somebody plays; the owner comes up too when he is free. When two up there quarrel, click one of them to sit them down; let it go on and one moves out.') },
      { icon: 'thumb', head: t('稱讚與催促', '褒める・急かす', 'Praise, hurry'),
        text: t('點員工：稱讚（上班滿 4 小時、一天一次，好感 +3）；催促（一陣子變快，好感略降，隔一陣子才能再催）。', 'スタッフを押す：褒める（4時間以上勤務で1日1回、好感+3）。急かす（しばらく速くなるが好感は少し下がる）。', 'Click one of them: Praise (after 4 hours on, once a day, +3) or Hurry (quicker a while, a little less fond).') },
    ],
  },
  {
    id: 'guests', tab: t('客人', 'お客さん', 'Customers'), title: t('客人的樣子', 'お客さんの様子', 'How customers show it'),
    lines: [
      { icon: 'faceSmile', head: t('笑臉', '笑顔', 'Smile'),
        text: t('頭上的臉是他現在的心情，也就是他走時會給的評價。滿意是笑臉；很滿意時眼睛笑瞇、冒出愛心和星星。',
          '頭の上の顔は今の気分、つまり帰るときの評価。満足なら笑顔、大満足なら目を細めてハートと星が飛ぶ。',
          'The face over their head is how they feel now: the review they will leave. Pleased, a smile; delighted, eyes squeezed shut, hearts and stars.') },
      { icon: 'faceFlat', head: t('平的臉', '真顔', 'Flat face'),
        text: t('有點不開心：等第一道菜等到耐心過三分之一、菜跟菜之間空太久、燈關了、廁所髒、看到蟲鼠，或沒衛生紙、飲料不冰這些小事加起來。',
          '少し不満：最初の一品を待って我慢が三分の一を過ぎた、次の料理まで間が空いた、明かりが消えた、トイレが汚い、虫やネズミを見た、ティッシュがない、飲み物がぬるいといった小さなことの積み重ね。',
          'A bit put out: a third of their patience gone waiting for the first dish, a long gap before the next, the lights off, a dirty toilet, a bug or a rat, or little things adding up (no tissues, a warm drink).') },
      { icon: 'faceCross', head: t('皺眉的臉', '不機嫌な顔', 'A frown'),
        text: t('不耐煩：等第一道菜等到耐心過七成，頭旁冒出怒氣符號；或還沒吃就看到蟲鼠。快點上菜，或點他安撫一下。',
          'いらいら：最初の一品を待って我慢が七割を超え、頭の横に怒りマーク。食べる前に虫やネズミを見たときも。早く出すか、声をかけてなだめる。',
          'Losing patience: past seven tenths of it waiting for the first dish, an anger mark by their head; or a bug or a rat before they’ve eaten. Serve them soon, or click them to calm them.') },
      { icon: 'faceRage', head: t('大怒的臉', '激怒の顔', 'In a rage'),
        text: t('很嚴重才會大怒：耐心過九成，漲紅臉大叫、頭頂冒煙。再等下去就會走人、寫壞評價。', '本当にひどいときだけ：我慢が九割を超えると真っ赤になって怒鳴り、頭から湯気。さらに待たせると帰って悪い評価。',
          'Only when it’s very bad: nine tenths of their patience gone, red and shouting, steam off the top. Any longer and they walk out and review you badly.') },
      { icon: 'faceSad', head: t('含淚的臉', '涙ぐむ顔', 'Close to tears'),
        text: t('吃得失望，給不到三顆星：菜不好吃、吃壞肚子，或好幾件事加起來。', '期待外れ、星三つに届かない：料理がまずい、お腹を壊した、いくつも重なった。', 'Let down, under three stars: poor food, an upset stomach, or several things at once.') },
      { icon: 'faceCry', head: t('大哭的臉', '号泣の顔', 'In tears'),
        text: t('真的很慘才會大哭，給不到兩顆星：難吃又等很久、吃壞肚子又看到老鼠。', '本当に散々なときだけ、星二つに届かない：まずいうえに長く待った、お腹を壊したうえにネズミも見た。', 'Only when it’s all gone wrong, under two stars: bad food after a long wait, an upset stomach and a rat besides.') },
      { icon: 'hop', head: t('開心', '大喜び', 'Delighted'),
        text: t('菜一來，開心得跳一下。', '料理が来ると、うれしくて小さく跳ねる。', 'Their food comes: a little hop of delight.') },
      { icon: 'people', head: t('長凳等位', '長椅子で待つ', 'The bench'),
        text: t('客滿時在玄關的長凳等，有空位會被叫去坐；等太久就走了。認識的人坐在一起會打招呼、聊天。', '満席なら玄関の長椅子で待ち、空けば呼ばれる。待ちすぎると帰る。知り合い同士なら挨拶しておしゃべり。', 'Full, they wait on the entrance bench and are called to a free stool; too long, and they leave. Two who know each other greet and chat.') },
      { icon: 'doze', head: t('打瞌睡', '居眠り', 'Dozing'),
        text: t('在長凳等太久，有些人會打瞌睡（深夜、喝過酒、累壞的上班族更容易）。叫到位子時會嚇一跳醒來；旁邊認識的人會推他一下。', '長椅子で待ちくたびれて居眠りする人も（深夜、飲んできた人、疲れた会社員ほど）。呼ばれると飛び起きる。隣の知り合いが起こしてくれることも。', 'Kept long on the bench, some nod off (late at night, after a drink, a worn-out office worker the likeliest). Called, they wake with a start; a friend beside them nudges them.') },
      { icon: 'eye', head: t('看電視', 'テレビ', 'The TV'),
        text: t('門口上方的電視開著時，等位、等菜的客人會抬頭看，看的時候耐心只掉一半。職棒轉播最多人看，黑潮得分還會歡呼。店員閒著也會看兩眼，有事馬上去做。',
          '入口の上のテレビがついていると、席や料理を待つ客が見上げる。見ている間は我慢の減りが半分。一番人気は野球中継で、黒潮が点を取ると歓声。手の空いたスタッフも少し見るが、仕事が来ればすぐ戻る。',
          'With the TV over the door on, customers waiting for a seat or their food look up at it, and lose patience half as fast while they do. The ball game draws the most eyes, with cheers when the Currents score. Idle staff glance at it too, and go straight back when there is work.') },
      { icon: 'drop', head: t('飲料與廁所', '飲み物とトイレ', 'Drinks, toilets'),
        text: t('會自己去冰箱拿飲料、去廁所、從抽屜拿衛生紙；記得補貨、補衛生紙。', '自分で冷蔵庫から飲み物、トイレへ、引き出しのティッシュも。補充を忘れずに。', 'They fetch drinks from the fridge, go to the toilet, take tissues from the drawer: keep them stocked.') },
    ],
  },
  {
    id: 'keys', tab: t('操作', '操作', 'Controls'), title: t('怎麼操作', '操作のしかた', 'How to play it'),
    lines: [
      { icon: 'eye', head: t('切換視角', '視点', 'Views'),
        text: t('數字鍵 1～9、0 切換視角（0 是倉庫），右邊的 - 鍵看後院，左邊的 ` 鍵跟在老闆背後；也可以點左下的眼睛選。', '数字キー 1～9・0 で視点（0 は倉庫）、- キーで裏庭、` キーで店主の後ろから。左下の目からも選べる。', 'Number keys 1-9 and 0 change the view (0 the stockroom), the - key shows the back yard, the ` key follows the owner; or pick one from the eye at the bottom left.') },
      { icon: 'gamepad', head: t('轉動與縮放', '回転と拡大', 'Turn and zoom'),
        text: t('自由視角時，拖曳轉動，滾輪縮放。', '自由視点ではドラッグで回し、ホイールで拡大。', 'In the overview, drag to turn and use the wheel to zoom.') },
      { icon: 'search', head: t('點東西', 'クリック', 'Click things'),
        text: t('點員工（稱讚、催促）、冰箱（補貨）、牆上的菜單、收銀機下的說明書、電燈開關……很多東西都能點。', 'スタッフ、冷蔵庫、壁のお品書き、レジ下の説明書、照明スイッチ……いろいろ押せる。', 'Click the staff, the fridge, the menu on the wall, the booklet under the till, the light switches: much of the shop answers.') },
      { icon: 'globe', head: t('語言', '言語', 'Language'),
        text: t('右上可以切換中文、日文、英文。', '右上で中国語・日本語・英語を切り替え。', 'Switch between Chinese, Japanese and English top right.') },
      { icon: 'person', head: t('老闆視角', '店主の視点', 'Behind the owner'),
        text: t('按 ` 鍵跟在老闆背後，他上二樓也跟著：W／A／S／D 往畫面裡的方向走、空白鍵跳，拖曳繞著他看，滾輪拉近拉遠，拉到最近就是他自己的眼睛；放開一陣子他會自己走回爐前。', '` キーで店主の後ろから、二階へも付いていく。W／A／S／D で画面の向きに歩き、スペースでジャンプ。ドラッグで見回し、ホイールで遠近、いちばん寄ると店主の目線。しばらく放すと持ち場に戻る。', 'Press ` to follow the owner from behind, upstairs too: W/A/S/D walk him by the picture, Space jumps, drag to look round him, the wheel goes nearer and further, all the way in to his own eyes; let go a while and he walks back to his fire.') },
      { icon: 'tools', head: t('店面編輯', '店の編集', 'Arrange the shop'),
        text: t('按 G 進出編輯模式，可以移動擺設；所有開發者操作在「開發者」這一頁。', 'G で編集モード、置き物を動かせる。開発者の操作は「開発者」のページに。', 'Press G to go in and out of edit mode and move things about; every developer key is on the Developer page.') },
    ],
  },
  {
    id: 'dev', tab: t('開發者', '開発者', 'Developer'), title: t('開發者模式：店面編輯', '開発者モード：店の編集', 'Developer mode: arranging the shop'),
    lines: [
      { icon: 'tools', head: t('進出', '出入り', 'In and out'),
        text: t('G：在遊戲畫面原地進出開發者模式（營業中不能開）。Shift+G：在新分頁開獨立的店面編輯器，一打開就在編輯，上方選單、左邊階層、右邊屬性。', 'G：その場で開発者モードの出入り（営業中は不可）。Shift+G：別タブで店のエディタを開く。開いた時から編集中、上にメニュー、左に階層、右に属性。', 'G: in and out of developer mode right in the game (not while open). Shift+G: the shop’s editor in a tab of its own, always editing, menus on top, the tree on the left, properties on the right.') },
      { icon: 'search', head: t('選取與工具', '選択とツール', 'Pick and tools'),
        text: t('點擺設（或左邊階層）選取。Q 選取、W 移動、E 旋轉、R 縮放；同一個鍵再按一次，在世界座標與自身座標之間切換。', '置き物（または左の階層）を押して選択。Q 選択、W 移動、E 回転、R 拡縮。同じキーをもう一度で、ワールドとローカルの座標を切り替え。', 'Click a piece (or its row in the tree) to pick it. Q picks, W moves, E turns, R scales; the same key again switches between the world’s axes and its own.') },
      { icon: 'eye', head: t('看與對準', '見る・合わせる', 'Look and frame'),
        text: t('F 對準選取的擺設、A 看整間店、Esc 取消選取（沒選東西時離開開發者模式）。1～5 換顯示方式（4 是線框）。', 'F で選んだ物に合わせ、A で店全体、Esc で選択解除（何も選んでいなければ終了）。1～5 で表示を切り替え（4 はワイヤー）。', 'F frames what’s picked, A the whole shop, Esc lets go (with nothing picked, leaves developer mode). 1 to 5 change how it’s drawn (4 is the wireframe).') },
      { icon: 'gamepad', head: t('縮放與軸心', '拡縮と軸', 'Scale and pivot'),
        text: t('X、Y、Z 選要縮放的軸（再按一次三軸一起），+、− 調操作軸的大小；D 切換軸心模式，可以移動擺設的軸心。', 'X・Y・Z で拡縮の軸（もう一度で三軸）、＋・− で操作ハンドルの大きさ。D で軸の位置を動かすモード。', 'X, Y, Z pick the axis to scale along (again: all three); + and - size the handles; D switches to moving a piece’s pivot.') },
      { icon: 'ban', head: t('藏起與刪除', '隠す・消す', 'Hide and delete'),
        text: t('H 藏起選取的擺設、Alt+H 全部顯示；動線圖上的禁區與路點，選取後按 Delete 刪除。', 'H で選んだ物を隠し、Alt+H で全部表示。動線図の立入禁止と経由点は、選んで Delete で削除。', 'H hides what’s picked, Alt+H shows all that’s hidden; on the paths’ map, pick a keep-clear patch or a waypoint and press Delete.') },
      { icon: 'undo', head: t('復原與儲存', '元に戻す・保存', 'Undo and save'),
        text: t('Ctrl+Z 復原，Ctrl+Y（或 Ctrl+Shift+Z）重做。獨立編輯器裡 Ctrl+S 儲存；檔案選單可以捨棄未儲存的修改，或「試玩」先存再開遊戲。', 'Ctrl+Z で元に戻す、Ctrl+Y（Ctrl+Shift+Z）でやり直し。エディタでは Ctrl+S で保存。ファイルメニューで未保存の変更を破棄、「試遊」で保存してゲームを開く。', 'Ctrl+Z undoes, Ctrl+Y (or Ctrl+Shift+Z) redoes. In the editor Ctrl+S saves; the File menu throws away what’s unsaved, or Play saves and opens the game.') },
      { icon: 'list', head: t('後台', 'バックオフィス', 'Back office'),
        text: t('編輯器的「視窗 → 後台」：連著正在跑的遊戲分頁，看營運、帳本、評價、客人、員工與日誌，可以調速度、跳時間。', 'エディタの「ウィンドウ → バックオフィス」：動いているゲームのタブにつながり、営業・帳簿・評判・客・スタッフ・日誌を見て、速さや時間を変えられる。', 'The editor’s Window, then Back office: hooked to the game running in another tab, its business, books, reviews, customers, staff and log, its speed and its clock.') },
      { icon: 'bolt', head: t('效能條', '性能バー', 'Performance bar'),
        text: t('F：顯示或藏起右上角的效能條（每秒畫面數、繪製次數、三角面……）；在開發者模式裡 F 是對準選取的擺設。', 'F：右上の性能バーを表示／非表示（FPS・描画回数・ポリゴン数…）。開発者モードでは F は選んだ物に合わせる。', 'F shows or hides the performance bar top right (frames a second, draw calls, triangles...); in developer mode F frames what’s picked instead.') },
    ],
  },
]

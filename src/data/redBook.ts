/**
 * The shop's red book (item 1405, the owner's 「底下紅圈放一本紅皮書，裏頭詳細記載著現場客人、外送訂單、外帶客人 的流程。」): kept on the till
 * counter's low shelf, how the shop runs for each kind of order, step by step and who does each. Written from the game as it plays (the
 * flows in game/guests, game/money/till, the phone's game/guests/phoneOrders): change a flow, change its page here too.
 */
export type Text = { zh: string; ja: string; en: string }

/** who does a step: the tag beside it */
export const BOOK_WHO = {
  guest: { zh: '客人', ja: 'お客様', en: 'Guest' },
  owner: { zh: '老闆', ja: '大将', en: 'Owner' },
  sous: { zh: '二廚', ja: '二番手', en: '2nd cook' },
  third: { zh: '三廚', ja: '追い回し', en: '3rd cook' },
  kitchen: { zh: '廚房', ja: '厨房', en: 'Kitchen' },
  server: { zh: '外場', ja: 'ホール', en: 'Floor' },
  part: { zh: '工讀生', ja: 'アルバイト', en: 'Part-timer' },
  cashier: { zh: '收銀', ja: 'レジ', en: 'Cashier' },
  manager: { zh: '掌櫃', ja: '番頭', en: 'Manager' },
  rider: { zh: '外送員', ja: '配達員', en: 'Rider' },
  rule: { zh: '規則', ja: 'きまり', en: 'Rule' },
} satisfies Record<string, Text>
export type BookWho = keyof typeof BOOK_WHO

export interface BookStep { who: BookWho; text: Text }
export interface BookPage { title: Text; steps: BookStep[] }
/** a part of the book: its tab along the top, its pages */
export interface BookPart { tab: Text; pages: BookPage[] }

export const RED_BOOK: BookPart[] = [
  {
    tab: { zh: '現場客人', ja: '店内のお客様', en: 'Dine-in' },
    pages: [
      {
        title: { zh: '進門到入座', ja: '入店から着席まで', en: 'From the door to a seat' },
        steps: [
          { who: 'server', text: { zh: '客人一進門，老闆與外場一起喊「いらっしゃいませ！」。', ja: 'お客様が入ったら、大将とホールで「いらっしゃいませ！」。', en: 'As a guest walks in, the owner and the floor call out "Irasshaimase!"' } },
          { who: 'guest', text: { zh: '在玄關台階前脫鞋，放進自己座位那一格鞋櫃，關上櫃門。', ja: '上がり框で靴を脱ぎ、自分の席の下駄箱に入れて扉を閉める。', en: 'At the step they take off their shoes, put them in their seat\'s cubby and shut its door.' } },
          { who: 'guest', text: { zh: '客滿時，一個人來的客人脫了鞋坐上候位長凳等（兩張長凳共 6 位，鞋子排在石板上）；兩人同行的不等。', ja: '満席のとき、お一人様は靴を脱いで待合ベンチへ（ベンチ二脚で 6 名まで、靴は石畳に並べる）。お連れ様は待たない。', en: 'When the bar is full a guest on their own takes off their shoes and waits on the benches (six places on the two, shoes lined up on the stones); pairs don\'t wait.' } },
          { who: 'guest', text: { zh: '有空位就叫長凳上的第一位：鞋子收進座位的鞋櫃，走到座位。等超過 90 分（店裡的時間）、到了最後點餐（打烊前一小時），或過了該回家的時間（小孩、老人家、高中生），就不等了。', ja: '席が空いたらベンチの先頭から案内：靴を席の下駄箱へ。90 分（店の時間）を過ぎるか、ラストオーダー（閉店 60 分前）になるか、帰る時間（子ども、お年寄り、高校生）を過ぎると帰る。', en: 'A free seat calls the first on the bench: shoes into the seat\'s cubby, off to the seat. After 90 minutes (the shop\'s time), at last orders (an hour before closing), or past their time to be home (a child, the old folk, a high schooler), they give up.' } },
          { who: 'guest', text: { zh: '走到自己的座位，拉出高腳椅坐上去，坐下時說出點的菜（廚房在客人進門時就已接單）。', ja: '自分の席でスツールを引いて座り、座ったところで注文を言う（厨房は入店時に受けている）。', en: 'At their seat they pull the stool out, sit, and say their order (the kitchen took it as they came in).' } },
          // (items 1957, 1964, 1966: the code on the partition's foot, the pile of menus on the till, the drawers)
          { who: 'guest', text: { zh: '用手機掃隔板腳下的 QR 碼就能點菜；想看紙本菜單的，外場到收銀台上那疊拿一份過去（共 12 份），點完收回來放回疊上。',
            ja: '仕切りの足元の QR コードをスマホで読めば注文できる。紙のお品書きを見たい方にはホールがレジ台の束から一部お持ちし（全 12 部）、注文が済んだら束へ戻す。',
            en: 'The QR code at the foot of the partition takes their order on their phone; whoever would rather have the menu on paper is brought one off the pile on the till (12 in all), and it goes back on it once they\'ve ordered.' } },
          { who: 'guest', text: { zh: '座位底下有抽屜，手機、菜單可以先收進去。有人忘了拿走手機，外場收桌時會看到，先放收銀台保管，隔天來領。',
            ja: '席の下に引き出しがあり、スマホやお品書きをしまえる。スマホの忘れ物は、下げのときにホールが見つけてレジで預かり、翌日お返しする。',
            en: 'The drawer under each place takes their phone or the menu. A phone left behind is found as the place is cleared, kept at the till and fetched the next day.' } },
        ],
      },
      {
        title: { zh: '點菜到上菜', ja: '注文から提供まで', en: 'From the order to the table' },
        steps: [
          { who: 'kitchen', text: { zh: '客人說出點的菜、廚師複誦時，單從砧板前的出單機印出來（響一聲鈴；一陣子同時進來幾張，只響第一張）；印好撕下、夾上單架，另一位廚師應一聲「好～！」。上一道劃掉一道，全部上完就從單架取下。滑鼠指著單看寫了什麼，點一下列出廚房所有的單。', ja: '注文を復唱すると、まな板の先のキッチンプリンターから伝票が出る（ベルが一度。続けて入っても鳴るのは最初の一枚だけ）。切って伝票レールに挟み、別の料理人が「はい、喜んでー！」。出した品から線で消し、全部出たらレールから外す。伝票にポインターを合わせると中身、クリックで厨房の伝票一覧。', en: 'As the order\'s read back, its ticket prints on the printer past the board (its bell rings once; several coming at once, only the first rings); torn off and slid into the rail, another cook calls "Heard!". Each dish struck off as it goes out, the ticket taken down once all\'s out. Point at a ticket to read it; click for all the kitchen\'s tickets.' } },
          { who: 'sous', text: { zh: '照點單到食材櫃取料，在砧板上穿串，放到爐前等上火。', ja: '注文どおり食材を取り、まな板で串を打ち、炉の前へ。', en: 'Fetches each order from the stores, skewers it at the board, sets it by the hearth.' } },
          { who: 'owner', text: { zh: '掌爐：上火、翻面、刷醬調味、看火候；烤好取下放到裝盤處，喊「○○好了！」。', ja: '炉の番：串を火に、返して、タレを塗り、火加減を見る。焼けたら盛り場へ置き「○○上がり！」。', en: 'At the fire: puts it on, turns it, brushes it, watches the heat; off when done, onto the plating place: "Order up!"' } },
          { who: 'third', text: { zh: '裝盤處的盤子少於 4 個就先補；火弱了加炭；盛白飯、味噌湯放上出餐口；倒清酒。', ja: '盛り場の皿が 4 枚を切ったら補充。火が弱ければ炭を足す。ご飯と味噌汁を盛ってパスへ。日本酒を注ぐ。', en: 'Keeps the plating place in plates (four or more), coals on a low fire, rice and miso soup out to the pass, sake poured.' } },
          { who: 'server', text: { zh: '把裝盤處的菜端給客人；同一位的白飯、味噌湯在出餐口時，一起放上托盤端去；上菜時說「久等了，請慢用。」', ja: '盛り場の料理を運ぶ。同じお客様のご飯と汁がパスにあれば同じ盆で。「お待たせしました、ごゆっくり」。', en: 'Carries each dish to its guest, their rice and soup on the same tray if they\'re on the pass: "Sorry to keep you, enjoy!"' } },
          { who: 'guest', text: { zh: '每道吃約 8 分（店裡的時間），飯與湯約 12 分；加點的味噌湯、清酒照價錢記進帳單。', ja: '一品およそ 8 分（店の時間）、ご飯と汁は 12 分。追加の味噌汁と日本酒は値段どおり伝票へ。', en: 'About 8 minutes a dish (the shop\'s time), 12 for rice and soup; miso soup and sake added on go on the bill at their prices.' } },
          { who: 'rule', text: { zh: '吃完一道後 40 分沒等到下一道就不等了；坐滿 100 分（用餐時間）就結帳離開，沒上的菜退錢。', ja: '一品食べ終えて 40 分次が来なければ待たない。100 分（ご利用時間）でお会計、出なかった品は返金。', en: 'Forty minutes after a dish with nothing more, they stop waiting; at 100 minutes (the table time) they pay and go, refunded what never came.' } },
        ],
      },
      {
        title: { zh: '結帳與收桌', ja: 'お会計と片付け', en: 'Paying and clearing' },
        steps: [
          { who: 'guest', text: { zh: '吃完（或用餐時間到）就起身，把椅子推回去。用手機點的多半在座位上就付好了，手機亮出打勾的頁面便直接出門；付現、刷卡的到收銀台前排隊。',
            ja: '食べ終えたら（時間になったら）立って椅子を戻す。スマホで頼んだ方の多くは席でスマホ払いを済ませ、チェックの画面が出たらそのままお帰り。現金とカードの方はレジ前に並ぶ。',
            en: 'Done (or out of time), they get up and push the stool back in. Most who ordered on their phone have paid on it at their place, a tick up on its screen, and go straight out; cash and cards queue at the till.' } },
          { who: 'cashier', text: { zh: '客人一站過來就問「請問有載具嗎？」；有載具的把手機放到掃描器，嗶一聲就不印紙本發票。', ja: '前に立ったら「電子レシートはお使いですか？」。スマホをスキャナーにかざせば紙のレシートは出さない。', en: 'As they step up: "Do you have a receipt carrier?" A phone on the scanner, a beep, and no paper receipt.' } },
          { who: 'cashier', text: { zh: '付現在收銀機：照帳單按鍵，客人把錢放在找零盤上，收進抽屜、找零；發票撕下跟零錢一起放在盤上給客人。', ja: '現金はレジで：伝票どおり打ち、お預かりをトレーで受けて引き出しへ。お釣りとレシートをトレーで返す。', en: 'Cash at the register: rung up from the bill, their money taken on the change tray, into the drawer; change and receipt back on the tray.' } },
          { who: 'cashier', text: { zh: '刷卡只在平板那一區：在平板上結帳，客人把卡或手機放到刷卡機，發票從平板旁的出單機吐出。', ja: 'カードはタブレット側だけ：タブレットで会計、カードかスマホを端末へ。レシートは横のプリンターから。', en: 'Cards only at the tablet: settled on the tablet, card or phone on the reader, the receipt from the printer beside it.' } },
          { who: 'guest', text: { zh: '到玄關從鞋櫃拿出鞋子，穿上，出門。', ja: '玄関で下駄箱から靴を出して履き、店を出る。', en: 'Back at the entrance, shoes out of the cubby and on, and out of the door.' } },
          { who: 'server', text: { zh: '收盤：盤子拿上托盤、用過的紙揉掉，抹布從腰間拿出擦過座位，鋪新紙、擺上乾淨的筷子；髒盤送到水槽洗、烘乾，放回碗盤櫃。', ja: '下げ：皿を盆へ、敷き紙を丸め、腰の布巾で席を拭いて新しい紙と箸。皿は流しで洗い、乾かして棚へ。', en: 'Clearing: plates onto the tray, the used paper balled up, the cloth from their waist over the place, new paper and clean chopsticks; plates washed, dried and shelved.' } },
          // (item 2029: the part-timers, game/staff/partTime)
          { who: 'part', text: { zh: '工讀生在的時候，收桌、洗碗、掃地歸他，外場留在前面帶位、上菜；菜放太久、外場騰不出手時他也幫忙端。倉儲休息的晚上，補飲料櫃、換廁所的紙、倒垃圾也是他。火、穿串、收錢都不碰。',
            ja: 'アルバイトがいる間は、下げ・洗い物・掃き掃除を受け持ち、ホールは席への案内と配膳に回る。料理が待たされてホールの手が空かないときは運ぶのも手伝う。仕入れ担当が休みの夜は、冷蔵庫の補充、トイレの紙の交換、ゴミ出しも。火、串打ち、会計はしない。',
            en: 'With a part-timer in, the clearing, the washing-up and the sweeping are theirs, and the floor stays out front, seating and serving; food left standing with no server free, they carry it too. On the stock keeper\'s nights off they fill the fridges, change the toilet paper and take the bins out as well. Never the fire, the skewers or the till.' } },
        ],
      },
    ],
  },
  {
    tab: { zh: '外帶客人', ja: 'お持ち帰り', en: 'Takeaway' },
    pages: [
      {
        title: { zh: '走進來點的外帶', ja: '店頭でのご注文', en: 'Walk-in takeaway' },
        steps: [
          { who: 'guest', text: { zh: '走進玄關到收銀台前點菜（不脫鞋，不踏上木地板）。', ja: '玄関からレジ前へ来て注文（靴のまま、板の間には上がらない）。', en: 'Comes in to the till and orders (shoes on, never up onto the boards).' } },
          { who: 'cashier', text: { zh: '接單：「外帶一份：…，客人在收銀台等！」單進廚房，跟店內的單一樣做。', ja: '受注：「お持ち帰り：…、お客さんがレジでお待ちです！」厨房で店内と同じに作る。', en: 'Takes it: "Takeaway: ... They\'re waiting at the till!" The kitchen cooks it like any other.' } },
          { who: 'kitchen', text: { zh: '收銀員回應客人時，外帶單從廚房的出單機印出來，廚房應一聲「外帶收到！」；包好就從單架取下。', ja: 'レジが応えたところで厨房のプリンターから持ち帰りの伝票が出て、厨房が「お持ち帰り、はいよー！」。包み終えたらレールから外す。', en: 'As the till answers them, the takeaway\'s ticket prints in the kitchen: "Takeaway, heard!". Taken down once it\'s packed.' } },
          { who: 'guest', text: { zh: '在收銀台尾端的角落等；同時最多兩張外帶單，第二位在門外等，角落空了才進來。', ja: 'レジ端の角で待つ。同時に 2 件まで、二人目は店の外で待ち、角が空いたら入る。', en: 'Waits in the corner by the till\'s end; two takeaways at most, the second outside the door until the corner\'s free.' } },
          { who: 'kitchen', text: { zh: '做好在裝盤處裝進外帶盒、放進牛皮紙袋（包裝約 6 分）。', ja: '盛り場で折箱に詰めてクラフト袋へ（包装およそ 6 分）。', en: 'Packed at the plating place into a box and a kraft paper bag (about 6 minutes).' } },
          { who: 'server', text: { zh: '把紙袋拿到收銀員椅子正後方的外帶檯。', ja: '袋をレジ係の椅子の真後ろ、持ち帰り台へ置く。', en: 'Takes the bag to the takeaway stand right behind the cashier\'s chair.' } },
          { who: 'cashier', text: { zh: '「外帶好了，這邊先幫您結帳喔～」先結帳（現金或刷卡，一樣問載具），再轉身拿袋子遞給客人。', ja: '「お持ち帰りできました、お会計こちらです～」会計（現金かカード、レシートも同じ）、振り向いて袋を渡す。', en: '"Your takeaway\'s ready, I\'ll ring you up here!" Paid first (cash or card, the carrier asked the same), then the bag, turned round for and handed over.' } },
          { who: 'rule', text: { zh: '等太久的客人會退款走人；快打烊時先估做不做得完，打烊後 20 分內包不好的當場說「今天收單了」、不接。接了的單，掌爐、裝盒、外場各留一個人，交到客人手上才下班。', ja: '待たせすぎると返金して帰る。閉店間際は間に合うか先に見積もり、閉店後 20 分までに包めない注文は「本日は受付終了です」とその場でお断り。受けた分は焼き手、盛り場、ホールが一人ずつ残り、渡してから上がる。', en: 'Kept waiting too long, they\'re refunded and go. Near closing it\'s reckoned first: one that can\'t be packed within 20 minutes of closing is told there and then that orders are over for today. For those taken, one at the fire, one packing and one on the floor stay till they\'re handed over.' } },
        ],
      },
      {
        title: { zh: '電話外帶', ja: 'お電話でのご注文', en: 'Takeaway by phone' },
        steps: [
          { who: 'cashier', text: { zh: '收銀台的手機響（電話是兩聲長鈴），拿起來接：「您好，火鉢居酒屋！」', ja: 'レジのスマホが鳴る（電話は長めの二回）。取って「はい、火鉢居酒屋です！」', en: 'The till\'s phone rings (a call: two long rings); picked up: "Hello, Hibachi Izakaya!"' } },
          { who: 'cashier', text: { zh: '聽客人點菜，複誦幾道菜、幾點可以拿，放回手機；單進廚房馬上做。', ja: '注文を聞き、品数と受け取り時間を復唱して置く。厨房はすぐ作り始める。', en: 'Hears the order, reads back how many dishes and when it\'ll be ready, puts it down; the kitchen starts at once.' } },
          { who: 'kitchen', text: { zh: '複誦時，單從廚房的出單機印出來，廚房應一聲「電話單收到！」；包好就從單架取下。', ja: '復唱すると厨房のプリンターから伝票が出て、厨房が「電話のお持ち帰り、はいよー！」。包み終えたらレールから外す。', en: 'As it\'s read back, its ticket prints in the kitchen: "Phone order, heard!". Taken down once it\'s packed.' } },
          { who: 'rule', text: { zh: '誰接：一位收銀員時由收銀員接，兩位時坐矮凳的那位；老闆顧收銀台時老闆接；都沒人時叫外場過來，站著開擴音接。正在收錢、遞袋子的先做完再接；響 30 分（店裡的時間）沒人接就算沒接到。', ja: '出る人：レジ一人ならその人、二人なら丸椅子の人、大将がレジならば大将、誰もいなければホールが来てスピーカーで。会計や受け渡し中は済ませてから。30 分（店の時間）鳴って出なければ不在扱い。', en: 'Who answers: the one cashier, or the one on the low stool of two; the owner when minding the till; else a floor server comes over and answers on speaker. A payment or a bag in hand is finished first; 30 minutes (the shop\'s time) unanswered and it\'s missed.' } },
          { who: 'kitchen', text: { zh: '做好裝袋；客人還沒到時，袋子先放到外帶檯上等。', ja: '袋詰めして、まだお客様が来ていなければ持ち帰り台で待たせる。', en: 'Bagged; if the guest isn\'t there yet, the bag waits on the takeaway stand.' } },
          { who: 'guest', text: { zh: '大約在說好的時間來（早 2 分到晚 4 分），先到收銀台付錢（現金或刷卡），付完才拿袋子。', ja: '約束の時間ごろに来る（2 分早い～4 分遅い）。レジで先に支払い（現金かカード）、それから袋を受け取る。', en: 'Turns up about when told (2 minutes early to 4 late), pays at the till first (cash or card), then gets the bag.' } },
        ],
      },
    ],
  },
  {
    tab: { zh: '外送訂單', ja: 'デリバリー', en: 'Delivery' },
    pages: [
      {
        title: { zh: '外送平台的單', ja: '配達アプリの注文', en: 'Orders from the delivery apps' },
        steps: [
          { who: 'cashier', text: { zh: '外送平台的單響在收銀台的手機上（短短兩聲），螢幕上是平台名與幾道菜；在螢幕上按「接單」：「○○的單，2 道，接了！」收銀台沒人時，響幾秒就自動接單，外場不用過去。', ja: 'アプリの注文はレジのスマホに（短く二回）。画面にアプリ名と品数。「受付」を押して「○○の注文、2 品、受けました！」。レジに誰もいなければ数秒で自動受付、ホールは行かなくてよい。', en: 'An app\'s order rings on the till\'s phone (two short beeps), the app and the dishes on its screen; "Accept" pressed: "An order from ..., 2 dishes, got it!" With nobody at the till it accepts itself after a few seconds; no one of the floor has to go.' } },
          { who: 'kitchen', text: { zh: '按下接單，單從廚房的出單機印出來，廚房應一聲「外送單收到！」；包好就從單架取下。', ja: '受付を押すと厨房のプリンターから伝票が出て、厨房が「デリバリー入りまーす！」。包み終えたらレールから外す。', en: 'Accepted, its ticket prints in the kitchen: "Delivery, heard!". Taken down once it\'s packed.' } },
          { who: 'kitchen', text: { zh: '接了就做；告訴平台幾點好：看最久的那串、包裝、備料與爐前排了幾串，最少 10 分。', ja: '受けたらすぐ調理。仕上がり時間は一番長い串、包装、仕込み、炉前の串の数で決める（最短 10 分）。', en: 'Cooked as soon as it\'s taken; the time given to the app counts the longest skewer, packing, prep and the queue at the fire, 10 minutes at least.' } },
          { who: 'server', text: { zh: '做好的紙袋放到外帶檯；外送員還沒到時就在那裡等。', ja: 'できた袋は持ち帰り台へ。配達員が来るまでそこで待つ。', en: 'The bag goes to the takeaway stand and waits there for the rider.' } },
          { who: 'rider', text: { zh: '在說好的時間或做好以後來，在角落或門外等；袋子已經好、角落那位的還沒好時，直接進來拿。', ja: '約束の時間か出来上がり後に来て、角か店の外で待つ。袋ができていて角の人のがまだなら、先に入って受け取る。', en: 'Comes at the time given or once it\'s ready, waits in the corner or outside; with their bag ready and the corner\'s not, they come straight in for it.' } },
          { who: 'cashier', text: { zh: '轉身從外帶檯拿袋子遞給外送員；外送員不在收銀台付錢，由平台結算，平台抽成記進當天的帳。', ja: '振り向いて袋を渡す。配達員はレジで払わない。アプリが精算し、手数料はその日の帳簿へ。', en: 'Turns for the bag and hands it over; riders don\'t pay at the till: the app settles, its cut in the day\'s books.' } },
          { who: 'rule', text: { zh: '點手機打開「今天的手機訂單」看每一張到哪了；忙不過來時按「暫停接單」，只剩走進來點的外帶。打烊後 20 分內包不好的單，跟對方說今天收單了、不接；接了的都拿走了才關門。', ja: 'スマホを押すと「今日のスマホ注文」で各注文の状況。手が回らなければ「受付停止」（店頭の持ち帰りだけ）。閉店後 20 分までに包めない注文は「本日は受付終了です」とお断り。受けた分は全部渡してから店を閉める。', en: 'Click the phone for today\'s phone orders and where each is; swamped, "Pause orders" leaves only walk-ins. One that can\'t be packed within 20 minutes of closing is told orders are over for today; the shop shuts once every one it took has gone.' } },
        ],
      },
    ],
  },
  {
    tab: { zh: '收銀規則', ja: 'レジのきまり', en: 'Till rules' },
    pages: [
      {
        title: { zh: '櫃台與兩台機器', ja: 'カウンターと二台の機械', en: 'The counter and its two machines' },
        steps: [
          { who: 'cashier', text: { zh: '櫃台最多兩位：一位時坐高腳椅，全部自己來；兩位時第二位坐平板前的矮凳，管刷卡、出單機、外帶袋與接手機，現金與找零歸高腳椅那位。', ja: 'レジは二人まで。一人なら高い椅子で全部。二人なら二人目はタブレット前の丸椅子でカード、プリンター、持ち帰り袋、スマホ。現金とお釣りは高い椅子の人。', en: 'Two at the counter at most: one on the tall chair does it all; with two, the second on the low stool by the tablet takes cards, its printer, the bags and the phone, the cash and change staying with the tall chair.' } },
          // (item 1549: the manager, the owner's deputy)
          { who: 'manager', text: { zh: '掌櫃是老闆的副手：上班時坐平板前的矮凳，做第二位的事（刷卡、出單機、外帶袋、接手機）；櫃台只有他一位時坐高腳椅，全部自己來。櫃台一班最多兩位，收銀與掌櫃合計。',
            ja: '番頭は大将の右腕。出勤中はタブレット前の丸椅子で二人目の仕事（カード、プリンター、持ち帰り袋、スマホ）。カウンターに一人なら高い椅子で全部。カウンターは一番二人まで（レジと番頭で）。',
            en: 'The manager is the owner\'s deputy: at work he sits on the low stool by the tablet and does the second\'s jobs (cards, the printer, the bags, the phone); alone at the counter he takes the tall chair and does it all. Two a shift at the counter at most, cashiers and manager together.' } },
          { who: 'manager', text: { zh: '進貨歸掌櫃：貨快沒了他在平板上跟市場叫貨，酒屋送貨來時他點貨；倉儲負責搬貨上架、丟掉壞掉的。掌櫃不在時照舊由倉儲叫貨。',
            ja: '仕入れは番頭：足りなくなればタブレットで市場に発注、酒屋さんの配達は番頭が検品。運んで棚に並べ、傷んだ物を処分するのは仕入れ係。番頭がいなければ今まで通り仕入れ係が発注。',
            en: 'The buying is the manager\'s: running low, he orders from the market on the tablet, and checks the liquor shop\'s delivery as it comes; the stock keeper carries it in, shelves it and throws out what\'s gone off. With no manager in, the stock keeper orders as before.' } },
          { who: 'rule', text: { zh: '兩個地方會印發票：付現在收銀機，刷卡只在平板那一區（整個櫃台只有一台刷卡機）。', ja: 'レシートは二か所で出る。現金はレジ、カードはタブレット側だけ（カード端末は一台）。', en: 'Receipts come from two places: cash at the register, cards only at the tablet (the counter\'s one card reader).' } },
          { who: 'rule', text: { zh: '載具兩台都能掃，有載具就不印紙本；紙捲用完就印不出發票，沒有載具的客人會不高興。', ja: '電子レシートはどちらでも読める（紙は出さない）。ロール紙が切れると出せず、紙が要るお客様は不機嫌に。', en: 'Either machine scans a carrier, and then no paper; out of till rolls, nothing prints and a guest wanting paper goes away unhappy.' } },
          { who: 'cashier', text: { zh: '找零一律放在找零盤上給客人，客人的錢也放在盤上。', ja: 'お釣りはかならずトレーで。お預かりもトレーで受ける。', en: 'Change always goes over on the tray, and the guest\'s money comes on it.' } },
          { who: 'owner', text: { zh: '每天收店後老闆把當天的錢收上樓，抽屜只留明天找零用的小鈔與每種硬幣各十枚；胡桃木台兩個上鎖的抽屜是備用金，左邊紙鈔、右邊零錢，每晚補回原樣。', ja: '閉店後は大将が売上を二階へ引き上げ、レジには翌日の釣り銭（小額の札と各硬貨十枚ずつ）だけ残す。胡桃の台の鍵付きの引き出し二つは予備金、左がお札で右が硬貨、毎晩元の額に戻す。', en: 'After closing the owner takes the day\'s money upstairs, leaving tomorrow\'s float: small notes and ten of each coin. The walnut stand\'s two locked drawers hold the spare cash, notes on the left and coins on the right, put back as they were every night.' } },
          { who: 'owner', text: { zh: '沒有收銀員時，把老闆拖到收銀台，老闆會坐下來顧收銀；老闆也不在時，閒著的外場或三廚會被叫過來結帳。', ja: 'レジ係がいなければ大将をレジへドラッグすると座って番をする。大将もいなければ手の空いたホールか追い回しが会計に来る。', en: 'With no cashier, drag the owner to the till to sit down and mind it; with the owner away too, a free floor server or the 3rd cook is called over to take the money.' } },
        ],
      },
    ],
  },
]

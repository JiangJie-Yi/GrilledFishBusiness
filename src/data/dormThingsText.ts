// (item 2031, the owner's 「二樓需大改造……欠缺可互動元件」) What the room's things upstairs say of themselves as they're pointed at and as they're clicked (game/staff/dormTips picks which), in the page's
// language: [zh, ja, en]. {who}: somebody living there, {n}: a number, {t}: a time of day, {of}: whose turn, whose pudding. Short: one line of a tip, never two.
export type Three = readonly [zh: string, ja: string, en: string]

/** what each is called */
export const THING_NAME: Readonly<Record<string, Three>> = {
  lamp: ['吊燈', 'ペンダントライト', 'Hanging lamp'], window: ['窗戶', '窓', 'Window'], curtain: ['隔簾', '間仕切りのカーテン', 'Curtain'], closet: ['壁櫥', '押入れ', 'Closet'],
  bed: ['{of}的床位', '{of}の寝床', "{of}'s bed"], bedOwner: ['老闆的床位', '店主の寝床', "The owner's bed"], bedFree: ['空床位', '空いている寝床', 'A free place'], kettle: ['熱水壺', 'やかん', 'Kettle'], snacks: ['零食籃', 'お菓子かご', 'Snack basket'], noodles: ['泡麵', 'カップ麺', 'Cup noodles'],
  fridge: ['小冰箱', '小さな冷蔵庫', 'Little fridge'], pudding: ['布丁', 'プリン', 'Pudding'], books: ['書架', '本棚', 'Bookshelf'], calendar: ['月曆', 'カレンダー', 'Calendar'], clock: ['時鐘', '時計', 'Clock'],
  fan: ['電風扇', '扇風機', 'Fan'], stove: ['暖爐', 'ストーブ', 'Stove'], hibachi: ['長火鉢', '長火鉢', 'Long brazier'], washer: ['洗衣機', '洗濯機', 'Washing machine'], tub: ['洗澡水面板', '給湯リモコン', 'Bath panel'],
  plant: ['盆栽', '鉢植え', 'Potted plant'], duty: ['值日表', '当番表', 'Duty board'], bin: ['垃圾桶', 'ごみ箱', 'Wastebasket'], vacuum: ['吸塵器', '掃除機', 'Vacuum'], radio: ['收音機', 'ラジオ', 'Radio'],
  ledger: ['老闆的帳本', '店主の帳簿', "The owner's ledger"], desk: ['檯燈', 'デスクライト', 'Desk lamp'], sink: ['水槽', '流し', 'Sink'], own: ['{of}的架子', '{of}の棚', "{of}'s shelf"], ownFree: ['空架子', '空いている棚', 'Empty shelf'],
}

/** pointed at: how it is just now, and what a click does */
export const THING_HINT: Readonly<Record<string, Three>> = {
  'lamp.2': ['亮著｜點一下換小夜燈', '点灯中｜クリック：豆電球', 'On｜Click for the night light'], 'lamp.1': ['小夜燈｜點一下關燈', '豆電球｜クリック：消す', 'Night light｜Click to turn off'], 'lamp.0': ['關著｜點一下開燈', '消灯中｜クリック：つける', 'Off｜Click to turn on'],
  'window.0': ['關著｜點一下拉開紙門', '閉まっている｜クリック：障子を開ける', 'Shut｜Click to slide the paper back'], 'window.1': ['紙門開著｜點一下開窗', '障子は開いている｜クリック：窓も', 'Paper open｜Click to open the glass'],
  'window.2': ['開著｜點一下關上', '開いている｜クリック：閉める', 'Open｜Click to shut'], 'window.wet': ['雨會潑進來｜點一下關上', '雨が吹き込む｜クリック：閉める', 'Rain coming in｜Click to shut'],
  'curtain.0': ['點一下拉上，裡面比較好睡', 'クリック：閉めるとよく眠れる', 'Click to draw it: sounder sleep'], 'curtain.1': ['拉上了，裡面睡得沉｜點一下拉開', '閉めてある｜クリック：開ける', 'Drawn, sounder sleep｜Click to open'],
  'closet.0': ['點一下拉開｜右鍵換老闆的衣服', 'クリック：開ける｜右：店主の着替え', "Click to open｜Right: owner's clothes"], 'closet.1': ['點一下關上｜右鍵換老闆的衣服', 'クリック：閉める｜右：店主の着替え', "Click to shut｜Right: owner's clothes"],
  'bed.here': ['點一下去小睡片刻', 'クリック：少し昼寝させる', 'Click: a short lie-down'], 'bed.nap': ['小睡中｜點一下叫起床', '昼寝中｜クリック：起こす', 'Napping｜Click to wake'], 'bed.abed': ['睡著了', '眠っている', 'Fast asleep'], 'bed.away': ['現在不在樓上', '今は二階にいない', 'Not upstairs just now'],
  'bed.ownerDown': ['老闆睡樓下｜點一下去睡，到隔天', '店主は一階で寝る｜クリック：翌日へ', 'The owner sleeps below｜Click: tomorrow'],
  'bed.ownerDownNap': ['老闆睡樓下｜點一下補眠，到 16:00', '店主は一階で寝る｜クリック：16:00 まで一眠り', 'The owner sleeps below｜Click: till 16:00'],
  'bed.ownerNap': ['點一下：老闆補眠，到 16:00', 'クリック：店主は 16:00 まで一眠り', 'Click: a nap till 16:00'],
  'bed.owner': ['點一下：老闆去睡，到隔天', 'クリック：店主は寝て翌日へ', 'Click: to bed, on to tomorrow'], 'bed.ownerNo': ['收店後才能去睡', '閉店後に寝られる', 'After closing time'],
  'kettle.cold': ['點一下燒開水', 'クリック：お湯を沸かす', 'Click to put it on'], 'kettle.on': ['燒水中，還要 {n} 分｜點一下關火', '沸かし中、あと{n}分｜クリック：消す', '{n} min to go｜Click to turn off'], 'kettle.hot': ['水是熱的｜點一下請人泡茶', 'お湯あり｜クリック：お茶', 'Hot｜Click for a round of tea'], 'kettle.boils': ['水開了｜點一下請人泡茶', '沸いた｜クリック：お茶', 'Boiling｜Click for a round of tea'],
  'snacks.some': ['剩 {n} 個｜點一下請人吃', 'あと{n}個｜クリック：すすめる', '{n} left｜Click to offer one'], 'snacks.none': ['空了｜點一下請人補', '空っぽ｜クリック：足してもらう', 'Empty｜Click to have it filled'],
  'noodles.some': ['剩 {n} 碗｜點一下請人吃', 'あと{n}個｜クリック：すすめる', '{n} left｜Click to offer one'], 'noodles.none': ['吃完了，明天補', '売り切れ、明日補充', 'All gone till tomorrow'],
  'fridge.none': ['沒有布丁｜點一下關上', 'プリンなし｜クリック：閉める', 'No puddings in it｜Click to shut'],
  'fridge.0': ['點一下打開', 'クリック：開ける', 'Click to open'], 'fridge.1': ['布丁 {n} 個｜點一下關上', 'プリン{n}個｜クリック：閉める', '{n} puddings｜Click to shut'], 'pudding.of': ['寫著「{of}」｜點一下請人吃', '「{of}」と書いてある｜クリック：食べる', "Marked “{of}”｜Click to have it"],
  'books.0': ['點一下請人來看書', 'クリック：誰かに読ませる', 'Click: someone reads'], 'calendar.0': ['點一下看這一週', 'クリック：今週の予定', "Click for the week"], 'clock.0': ['現在 {t}｜點一下報時', '{t}｜クリック：時を打つ', '{t}｜Click to chime'],
  'air.1': ['開著｜點一下關掉', '運転中｜クリック：止める', 'On｜Click to turn off'], 'air.0': ['關著｜點一下打開', '停止中｜クリック：つける', 'Off｜Click to turn on'], 'hibachi.0': ['點一下撥旺炭火', 'クリック：炭をおこす', 'Click to stir the coals'],
  'washer.full': ['衣服放好了｜點一下開始洗', '洗濯物あり｜クリック：回す', 'Loaded｜Click to start'], 'washer.on': ['洗衣中，還要 {n} 分', '洗濯中、あと{n}分', 'Washing, {n} min to go'], 'washer.air': ['洗好了｜點一下請人拿去曬', '洗い上がり｜クリック：干す', 'Done｜Click to hang it out'], 'washer.done': ['洗好了｜點一下請人拿出來', '洗い上がり｜クリック：出す', 'Done｜Click to have it emptied'],
  'washer.load': ['有要洗的｜點一下請人放進去', '洗い物あり｜クリック：入れる', 'Washing to do｜Click to load it'], 'washer.0': ['空的｜點一下開門', '空｜クリック：開ける', 'Empty｜Click to open'], 'washer.1': ['空的｜點一下關門', '空｜クリック：閉める', 'Empty｜Click to shut'],
  'tub.empty': ['浴缸是空的｜點一下放水', '浴槽は空｜クリック：お湯はり', 'Tub empty｜Click to run it'], 'tub.on': ['放水中，還要 {n} 分｜點一下停', 'お湯はり、あと{n}分｜クリック：止める', '{n} min to go｜Click to stop'], 'tub.full': ['水滿了｜點一下換入浴劑', '満水｜クリック：入浴剤', 'Full｜Click for bath salts'],
  'plant.ok': ['精神很好｜點一下請人澆水', '元気｜クリック：水やり', 'Doing well｜Click to water'], 'plant.bloom': ['開花了｜點一下請人澆水', '咲いた｜クリック：水やり', 'In bloom｜Click to water'], 'plant.dry': ['葉子垂下來了｜點一下請人澆水', 'しおれ気味｜クリック：水やり', 'Drooping｜Click to water'],
  'duty.0': ['今天輪到{of}｜點一下換人', '今日は{of}｜クリック：交代', "{of}'s turn｜Click for the next"], 'duty.1': ['{of}打掃過了｜點一下換人', '{of}が掃除済み｜クリック：交代', '{of} has done it｜Click for the next'], 'duty.none': ['沒有人住在樓上', '二階に住む人がいない', 'Nobody lives up here'],
  'bin.full': ['滿了｜點一下請人拿下樓', 'いっぱい｜クリック：出してもらう', 'Full｜Click to have it taken down'], 'bin.some': ['點一下請人拿下樓', 'クリック：下へ出してもらう', 'Click to have it taken down'], 'bin.clean': ['剛倒過，是空的', '空っぽ', 'Just emptied'],
  'vacuum.0': ['點一下請人吸地板', 'クリック：掃除機をかける', 'Click to have the floor done'], 'vacuum.late': ['晚上太吵｜點一下請人擦桌子', '夜はうるさい｜クリック：拭き掃除', 'Too loud now｜Click for a wipe-down'],
  'radio.0': ['關著｜左鍵打開、右鍵換台', '停止中｜左：つける、右：選局', 'Off｜Left: on, right: station'], 'radio.1': ['第 1 台：夜曲｜左鍵關、右鍵換台', '1：夜の調べ｜左：消す、右：選局', 'Night music｜Left: off, right: next'],
  'radio.2': ['第 2 台：天氣｜左鍵關、右鍵換台', '2：天気｜左：消す、右：選局', 'Weather｜Left: off, right: next'], 'radio.3': ['第 3 台：棒球｜左鍵關、右鍵換台', '3：野球｜左：消す、右：選局', 'Baseball｜Left: off, right: next'],
  'ledger.0': ['點一下翻開帳簿', 'クリック：帳簿を開く', 'Click to open the books'], 'desk.0': ['點一下開燈', 'クリック：つける', 'Click to turn on'], 'desk.1': ['點一下關燈', 'クリック：消す', 'Click to turn off'],
  'sink.0': ['點一下開水', 'クリック：水を出す', 'Click to run the tap'], 'sink.cups': ['{n} 個杯子沒洗｜點一下請人洗', '湯のみ{n}個｜クリック：洗う', '{n} cups to wash｜Click'], 'sink.1': ['水開著｜點一下關上', '出しっぱなし｜クリック：止める', 'Running｜Click to turn off'],
  'own.here': ['點一下請本人來整理', 'クリック：本人に見せる', 'Click to call them over'], 'own.away': ['現在不在樓上', '今は二階にいない', 'Not upstairs just now'], 'own.free': ['沒有人住這一格', 'この段は空き', 'Nobody has this one'],
}

/** clicked: what's come of it; with `{who}` in it, once somebody's on their way (without anybody to: THING_NOBODY, or, busy with something else first, THING_LATER) */
export const THING_DONE: Readonly<Record<string, Three>> = {
  'lamp.lit': ['亮了', 'ついた', 'On'], 'lamp.small': ['換成小夜燈了', '豆電球にした', 'Night light'], 'lamp.out': ['關燈了', '消した', 'Off'], 'lamp.out!': ['關了，{who}去摸拉繩', '消した。{who}が紐を探している', 'Off. {who} is feeling for the cord'],
  'window.paper': ['紙門拉開了', '障子を開けた', 'Paper open'], 'window.open': ['窗也開了，聽得到外面', '窓も開けた。外の音が入る', 'Open. You can hear outside'], 'window.shut': ['關好了', '閉めた', 'Shut'],
  'curtain.drawn': ['拉上了，裡面安靜多了', '閉めた。中は静か', 'Drawn. Quieter in there'], 'curtain.back': ['拉開了', '開けた', 'Open'], 'closet.open': ['棉被都收在裡面', '布団はこの中', 'The bedding lives here'], 'closet.shut': ['關上了', '閉めた', 'Shut'],
  'bed.nap': ['{who}去躺一下', '{who}は少し横になる', '{who} is off for a lie-down'], 'bed.wake': ['{who}起來了', '{who}が起きた', '{who} is getting up'], 'bed.away': ['現在不在樓上', '今は二階にいない', 'Not upstairs just now'], 'bed.owner': ['老闆去睡了，明天見', '店主はもう寝る。また明日', 'Good night. See you tomorrow'], 'bed.ownerNo': ['還沒收店，先忙完吧', 'まだ閉店前。終わってから', "The shop's still open"],
  'kettle.lit': ['開火了，九分鐘就滾', '火をつけた。九分で沸く', 'On. Nine minutes to the boil'], 'kettle.doused': ['火關了', '火を消した', 'Off'], 'kettle.brew': ['{who}去泡茶', '{who}がお茶をいれる', '{who} is making tea'],
  'snacks.snack': ['{who}過來拿了', '{who}が取りに来る', '{who} is coming for one'], 'snacks.none': ['{who}去拿新的來補', '{who}が足しに行く', '{who} is fetching more'], 'noodles.cup': ['{who}來泡麵了', '{who}がお湯を注ぐ', '{who} is making a cup'], 'noodles.none': ['吃完了，明天補', '売り切れ、明日補充', 'All gone till tomorrow'],
  'fridge.open': ['布丁上都寫了名字', 'プリンには名前入り', 'Every pudding has a name on it'], 'fridge.shut': ['關上了', '閉めた', 'Shut'], 'pudding.eat': ['{who}來吃布丁了', '{who}が食べに来る', '{who} is coming for it'], 'pudding.none': ['被吃光了', 'もう無い', 'All eaten'],
  'books.read': ['{who}來挑書了', '{who}が選びに来る', '{who} is picking something'], 'calendar.card': ['這一週的休假與天氣', '今週の休みと天気', "This week's days off and weather"], 'clock.chime': ['{t}，離開店還有 {n}', '{t}。開店まで{n}', '{t}. {n} till opening'], 'clock.open': ['{t}，營業中', '{t}。営業中', '{t}. The shop is open'],
  'air.on': ['打開了', 'つけた', 'On'], 'air.off': ['關掉了', '止めた', 'Off'], 'hibachi.glow': ['炭火旺起來了', '炭がおきた', 'The coals are glowing'], 'hibachi.glow!': ['炭火旺了，{who}來烤手', '炭がおきた。{who}が来る', '{who} is coming to warm up'],
  'washer.start': ['開始洗，三十四分鐘', '洗濯開始、三十四分', 'Started. Thirty-four minutes'], 'washer.running': ['還在洗，還要 {n} 分', 'まだ洗濯中、あと{n}分', 'Still washing, {n} min to go'], 'washer.air': ['{who}拿去曬了', '{who}が干しに行く', '{who} is hanging it out'], 'washer.done': ['{who}來拿了', '{who}が出しに来る', '{who} is emptying it'],
  'washer.load': ['{who}來放衣服了', '{who}が入れに来る', '{who} is loading it'], 'washer.open': ['裡面是空的', '中は空', 'Nothing in it'], 'washer.shut': ['關上了', '閉めた', 'Shut'],
  'tub.run': ['開始放水，十三分鐘滿', 'お湯はり開始、十三分', 'Running. Thirteen minutes'], 'tub.stop': ['停了', '止めた', 'Stopped'], 'tub.salts0': ['清水', 'さら湯', 'Plain water'], 'tub.salts1': ['加了柚子', 'ゆず湯', 'Yuzu'], 'tub.salts2': ['加了檜木', '檜の湯', 'Hinoki'], 'tub.salts3': ['加了牛奶', 'ミルク湯', 'Milk'],
  'plant.water': ['{who}來澆水了', '{who}が水をやる', '{who} is watering it'], 'plant.dry': ['渴了，{who}來澆水', 'からから。{who}が水をやる', 'Thirsty. {who} is watering it'], 'duty.duty': ['換{of}，去吸地板了', '{of}に交代。掃除機へ', "{of}'s turn, off to vacuum"], 'duty.late': ['換{of}，晚了改用抹布', '{of}に交代。夜は拭き掃除', "{of}'s turn, with a cloth"], 'duty.none': ['沒有人住在樓上', '二階に住む人がいない', 'Nobody lives up here'],
  'bin.bag': ['{who}拿下樓了', '{who}が下へ出しに行く', '{who} is taking it down'], 'bin.clean': ['剛倒過，是空的', '空っぽ', 'Just emptied'], 'vacuum.sweep': ['{who}來吸地板', '{who}が掃除機をかける', '{who} is on it'], 'vacuum.late': ['晚了，{who}改用抹布', '夜なので{who}が拭き掃除', 'Late. {who} will use a cloth'],
  'radio.on1': ['第 1 台：夜曲', '1：夜の調べ', 'Night music'], 'radio.on2': ['第 2 台：明天{w}', '2：明日は{w}', 'Tomorrow: {w}'], 'radio.on3': ['第 3 台：棒球轉播', '3：野球中継', 'The ball game'], 'radio.off': ['關掉了', '消した', 'Off'],
  'ledger.read': ['翻開帳簿', '帳簿を開いた', 'The books are open'], 'desk.on': ['亮了', 'ついた', 'On'], 'desk.off': ['關了', '消した', 'Off'], 'sink.on': ['水開了', '水を出した', 'Running'], 'sink.off': ['關好了', '止めた', 'Off'], 'sink.rinse': ['{who}來洗杯子', '{who}が湯のみを洗う', '{who} is washing up'],
  'own.own': ['{who}過來看看', '{who}が見に来る', '{who} is coming over'], 'own.free': ['沒有人住這一格', 'この段は空き', 'Nobody has this one'],
}
/** nobody up there to: the player's done it with their own hand; or there's nobody to do it */
export const THING_BY_HAND: Readonly<Record<string, Three>> = {
  plant: ['澆好水了', '水をやった', 'Watered'], bin: ['倒掉了', '空にした', 'Emptied'], sink: ['杯子洗好了', '湯のみを洗った', 'Cups washed'], snacks: ['補滿了', '足しておいた', 'Filled up'], washer: ['弄好了', '済ませた', 'Done'], kettle: ['火關了，水還熱', '火を消した。まだ熱い', 'Off. Still hot'],
}
export const THING_NOBODY: Three = ['現在樓上沒有人', '今は二階に誰もいない', 'Nobody is upstairs just now']
export const THING_LATER: Three = ['都在忙，等一下就去', 'みんな手がふさがっている。後で', 'All busy. In a moment']
/** written on the duty board: over the names, and stamped by the one who's been round; the months on the calendar */
export const BOARD_WORD: Readonly<Record<'title' | 'stamp', Three>> = { title: ['值日', '当番', 'Duty'], stamp: ['清', '済', 'OK'] }
export const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const
/** a while, in hours and minutes */
export const LONG: Readonly<Record<'h' | 'm' | 'hm', Three>> = { h: ['{h} 小時', '{h}時間', '{h} h'], m: ['{m} 分', '{m}分', '{m} min'], hm: ['{h} 小時 {m} 分', '{h}時間{m}分', '{h} h {m} min'] }

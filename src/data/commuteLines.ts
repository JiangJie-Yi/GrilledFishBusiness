// What the staff say as the shop shuts and opens (the owner's): those going home on their way to the door, the owner (and those who live
// upstairs) answering; in the morning, those coming down the stair and those coming in at the door
import type { Lang } from './i18n'
import type { Role } from './staff'

/**
 * (item 1983, the owner's 「她第一個到(員工)，卻說大家好。」: the first of them in for the evening, only him in the shop, and 「大家好～！我來開外場囉！」) who's there to
 * hear it as it's said (game/staff/hearers): nobody; only the owner; one other of the staff only (or, him saying it, one of them; to the customers, one of those);
 * more than one: all of them
 */
export type Heard = 'nobody' | 'owner' | 'one' | 'all'
/** (`floor`: said by the floor's (外場) in place of the rest: a cook first in had come to open the floor as well; item 2029: `part`, by a part-timer) */
type Words = Record<Lang, readonly string[]> & { floor?: Record<Lang, readonly string[]>; part?: Record<Lang, readonly string[]> }
/** what's said, to all of them there; `to`: to fewer than that, where it's put otherwise; `guests`: said to the customers, not to the staff */
export type Spoken = Words & { to?: Partial<Record<Exclude<Heard, 'all'>, Words>>; guests?: true }
type Lines = Spoken
/** the words for those there to hear it, one of `role` saying them */
export function linesFor(pool: Spoken, heard: Heard, role?: Role): Record<Lang, readonly string[]> {
  const v = (heard !== 'all' && pool.to?.[heard]) || pool
  return (role === 'server' && v.floor) || (role === 'part' && v.part) || v
}

/** going home, on the way to the front door (item 1983: nothing in it that isn't so every night: it said how many had been in and how cold it was out, whatever the night) */
export const CLOSE_HOME: Lines = {
  zh: ['老闆，那我先走囉！大家辛苦了～', '站了一整晚，腳好痠啊…明天見！', '時間不早了，大家路上小心喔！'],
  ja: ['じゃあ店長、お先に失礼します！みなさんお疲れさまでした～', 'ずっと立ちっぱなしで足パンパン…また明日！', 'もうこんな時間ですね。みなさん気をつけて！'],
  en: ["I'm off then, boss! Good work, everyone~", 'On my feet all night and they ache... See you tomorrow!', "It's late. Take care on the way home, everyone!"],
  part: {
    zh: ['大家辛苦了！我先走囉～', '下班下班！回家洗澡睡覺去～', '今天也學到好多，謝謝大家！'],
    ja: ['みなさんお疲れさまでした！お先でーす～', '終わった終わった！帰ってお風呂入って寝よう～', '今日もいろいろ勉強になりました。ありがとうございました！'],
    en: ["Good work, everyone! I'm off~", "Done, done! Home, a bath and bed~", 'I learned a lot again today. Thank you, everyone!'],
  },
  to: {
    owner: {
      zh: ['老闆，那我先走囉！今天辛苦了～', '站了一整晚，腳好痠啊…明天見！', '時間不早了，老闆也早點休息喔！'],
      ja: ['じゃあ店長、お先に失礼します！お疲れさまでした～', 'ずっと立ちっぱなしで足パンパン…また明日！', 'もうこんな時間ですね。店長も早く休んでくださいね！'],
      en: ["I'm off then, boss! Good work today~", 'On my feet all night and they ache... See you tomorrow!', "It's late. Get some rest too, boss!"],
      part: {
        zh: ['老闆辛苦了！我先走囉～', '下班下班！回家洗澡睡覺去～', '今天也學到好多，謝謝老闆！'],
        ja: ['店長、お疲れさまでした！お先でーす～', '終わった終わった！帰ってお風呂入って寝よう～', '今日もいろいろ勉強になりました。店長、ありがとうございました！'],
        en: ["Good work, boss! I'm off~", 'Done, done! Home, a bath and bed~', 'I learned a lot again today. Thanks, boss!'],
      },
    },
  },
}
/** the owner, or one who lives upstairs, answering them or heading up */
export const CLOSE_DORM: Lines = {
  zh: ['辛苦啦！回去路上小心，早點休息。', '謝啦，明天食材我先確認好，我也準備上樓睡了。', '把爐火封好就上樓吧，今天大家表現很棒！'],
  ja: ['お疲れさん！帰り道気をつけて、早く休めよ。', 'ありがとな。明日の仕入れは確認しとくから、俺も上で寝るわ。', '炉の火を落としたら上がろう。今日はみんなよくやった！'],
  en: ['Good work! Mind how you go, and get some rest.', "Thanks. I'll check tomorrow's stock, then I'm off upstairs to bed.", "Bank the fire and we'll head up. Great work today, everyone!"],
  to: {
    one: {
      zh: ['辛苦啦！回去路上小心，早點休息。', '謝啦，明天食材我先確認好，我也準備上樓睡了。', '把爐火封好我也上樓了，今天表現很棒！'],
      ja: ['お疲れさん！帰り道気をつけて、早く休めよ。', 'ありがとな。明日の仕入れは確認しとくから、俺も上で寝るわ。', '炉の火を落としたら俺も上がるよ。今日はよくやった！'],
      en: ['Good work! Mind how you go, and get some rest.', "Thanks. I'll check tomorrow's stock, then I'm off upstairs to bed.", "I'll bank the fire and head up too. Great work today!"],
    },
  },
}
/** the owner as the shop's shut for the day (closing time, 02:30): no one more comes in, those here finish. Said as it's shut, after the last
 * orders were called (the chef's): it said "nearly last orders" then, the other way round (the owner's item 39); the door's lanterns
 * are in by then (they go out at the last orders), named (item 1481): the stone lantern by the steps burns on till the dawn; item 1580:
 * named as the fish lantern (one since item 1621), the door's circuit's with or without the long red lanterns (item 1590 took them down),
 * out, not taken in */
export const LAST_ORDER: Lines = {
  zh: ['今天打烊囉～慢慢吃，不用急！', '各位，今天就到這裡，謝謝光臨！慢慢吃不用急。', '打烊囉～門口的魚燈已經熄了，大家慢慢吃。'],
  ja: ['本日はこれで閉店です～ごゆっくりどうぞ！', '閉店のお時間です、ありがとうございました！お食事はごゆっくり。', '閉店です～表の魚の提灯ももう消しました、ごゆっくり。'],
  en: ["We're closed for today~ take your time, no rush!", "That's closing time, everyone. Thank you for coming! No rush finishing up.", "We're closed~ the fish lantern out front is already out, take your time."],
  guests: true,
  // (item 1983: one of them left at the bar; the room empty: 「慢慢吃」 to nobody)
  to: {
    one: {
      zh: ['今天打烊囉～慢慢吃，不用急！', '今天就到這裡，謝謝光臨！您慢慢吃，不用急。', '打烊囉～門口的魚燈已經熄了，您慢慢吃。'],
      ja: ['本日はこれで閉店です～ごゆっくりどうぞ！', '閉店のお時間です、ありがとうございました！お食事はごゆっくり。', '閉店です～表の魚の提灯ももう消しました、ごゆっくり。'],
      en: ["We're closed for today~ take your time, no rush!", "That's closing time. Thank you for coming! No rush finishing up.", "We're closed~ the fish lantern out front is already out, take your time."],
    },
    nobody: {
      zh: ['好，今天就到這裡，收店！', '門口的魚燈也熄了，今天就到這裡。'],
      ja: ['よし、今日はここまで。店じまいだ！', '表の魚の提灯も消したし、今日はここまでだな。'],
      en: ["Right, that's it for today. Closing up!", "The fish lantern's out too. That's us done for today."],
    },
  },
}
/** the owner, or one coming down the stair, as the shop opens: at half past four in the afternoon or later, so no good morning (item 372,
 * the owner's 「老闆的話要能對得上時間」: 「早安」 at the opening) */
export const OPEN_DORM: Lines = {
  zh: ['大家好！先把炭火升起來，準備迎接今天的客人吧。', '好，今天也要大幹一場！'],
  ja: ['よし、炭を熾して、今日のお客さんを迎えよう！', 'さあ、今日もひと仕事いくか！'],
  en: ["Right, everyone! Let's get the charcoal going for today's customers.", 'Here we go, another big day!'],
  // (item 1983: opened with nobody in yet, or one of them)
  to: {
    one: {
      zh: ['好，先把炭火升起來，準備迎接今天的客人吧。', '好，今天也要大幹一場！'],
      ja: ['よし、炭を熾して、今日のお客さんを迎えよう！', 'さあ、今日もひと仕事いくか！'],
      en: ["Right, let's get the charcoal going for today's customers.", 'Here we go, another big day!'],
    },
    nobody: {
      zh: ['好，先把炭火升起來，準備迎接今天的客人。', '好，今天也要大幹一場！'],
      ja: ['よし、炭を熾して、今日のお客さんを迎えるか。', 'さあ、今日もひと仕事いくか！'],
      en: ["Right, charcoal first, then today's customers.", 'Here we go, another big day!'],
    },
  },
}
/** coming in at the front door as the shop opens (in Japanese the trade's お疲れさまです, said coming in at any hour). Item 1983: by who's in already; the floor's work only by
 * the floor's; no line of one lot like one of another's (the first in and the next say one each, of an evening) */
export const OPEN_HOME: Lines = {
  zh: ['大家好～！今天也請多指教！', '大家辛苦了！我也馬上來準備！'],
  ja: ['みなさん、お疲れさまです～！今日もよろしくお願いします！', 'お疲れさまです！すぐ準備に入りますね！'],
  en: ['Hi, everyone~! Good to be working with you again!', "Hello, all! I'll get straight to it!"],
  floor: {
    zh: ['大家好～！今天外場也交給我！', '大家好，我先去把桌上的調味瓶補滿。'],
    ja: ['みなさん、お疲れさまです～！今日もホールは任せてください！', 'みなさんお疲れさまです、卓の調味料を補充してきます。'],
    en: ["Hi, everyone~! Leave the floor to me again today!", "Hello, all. I'll top up the condiments on the counters first."],
  },
  part: {
    zh: ['大家好～！今天也請多多指教！', '我來了！先掃地，還是先擦檯面？'],
    ja: ['みなさん、お疲れさまです～！今日もよろしくお願いします！', 'お疲れさまです！床と台、どっちから掃除しましょう？'],
    en: ['Hi, everyone~! Good to be here again!', "I'm here! Floor first, or the counters?"],
  },
  to: {
    owner: {
      zh: ['老闆好！路上買了咖啡，今天也請多指教！', '老闆，我來了～今天我第一個到！'],
      ja: ['店長、お疲れさまです！コーヒー買ってきました、今日もよろしくお願いします！', '店長、お疲れさまです～今日は一番乗りですね！'],
      en: ['Hi, boss! Picked up coffee on the way. Here we go again!', "Hi, boss~ First one in today!"],
      floor: {
        zh: ['老闆好～！我來開外場囉！', '老闆好！路上買了咖啡，今天也請多指教！', '老闆，我來了～今天我第一個到！'],
        ja: ['店長、お疲れさまです～！ホール開けますね！', '店長、お疲れさまです！コーヒー買ってきました、今日もよろしくお願いします！', '店長、お疲れさまです～今日は一番乗りですね！'],
        en: ["Hi, boss~! I'll get the floor open!", 'Hi, boss! Picked up coffee on the way. Here we go again!', "Hi, boss~ First one in today!"],
      },
      part: {
        zh: ['老闆好！今天也請多多指教！', '老闆，我來了！先掃地，還是先擦檯面？', '老闆，今天我第一個到耶！'],
        ja: ['店長、お疲れさまです！今日もよろしくお願いします！', '店長、来ました！床と台、どっちから掃除しましょう？', '店長、今日は自分が一番乗りです！'],
        en: ['Hi, boss! Good to be here again!', "I'm here, boss! Floor first, or the counters?", "First one in today, boss! That's me!"],
      },
    },
    one: {
      zh: ['你也到啦？那我們先開始準備吧！', '你比我還早耶！老闆還沒下來嗎？'],
      ja: ['もう来てたんですね。先に準備、始めちゃいましょう！', '早いですね！店長はまだ上ですか？'],
      en: ["You're in already? Let's make a start, then!", "You beat me to it! Is the boss still upstairs?"],
    },
    nobody: {
      zh: ['還沒有人啊？那我先開始準備吧。', '今天我第一個到，先把店裡打點一下。'],
      ja: ['まだ誰もいないのか。先に準備しておこう。', '今日は一番乗りだ。先に店の中を整えておこう。'],
      en: ["Nobody in yet? I'll make a start, then.", "First one in. I'll get the place ready."],
    },
  },
}
/** (item 1393) the shop's own server or second cook, in for the getting ready, as someone's hired for their job: off home */
export const STAND_IN_OFF: Lines = {
  zh: ['老闆找到人啦？那代班就到這裡，我先走囉！', '有新夥伴來了，代班的我先回去，大家加油！', '那就交給新來的囉，老闆，有需要再叫我！'],
  ja: ['店長、人が見つかったんですね。代わりはここまで、お先です！', '新しい仲間が来るなら安心です。お先に失礼します！', 'あとは新しい方にお任せします。また呼んでくださいね！'],
  en: ["Found your people, boss? Then I'm done standing in!", "New hands on the way? I'll head home, good luck!", 'Over to the new ones, then. Call me if you need me!'],
  to: {
    owner: {
      zh: ['老闆找到人啦？那代班就到這裡，我先走囉！', '有新夥伴來了，代班的我先回去，老闆加油！', '那就交給新來的囉，老闆，有需要再叫我！'],
      ja: ['店長、人が見つかったんですね。代わりはここまで、お先です！', '新しい仲間が来るなら安心です。お先に失礼します！', 'あとは新しい方にお任せします。また呼んでくださいね！'],
      en: ["Found your people, boss? Then I'm done standing in!", "New hands on the way? I'll head home, good luck, boss!", 'Over to the new ones, then. Call me if you need me!'],
    },
  },
}
/** (item 1393) one of the staff in already, the rota changed and today no longer their day */
export const ROTA_OFF: Lines = {
  zh: ['今天換別人上班嗎？那我先回去囉！', '班表改了？那我先下班，下次見！'],
  ja: ['今日は交代ですね。お先に失礼します！', 'シフト変わったんですね。じゃあ、また次の日に！'],
  en: ["Someone else's day now? I'll head home, then!", 'The rota changed? See you on my next day!'],
}
/** (item 1469) one of the staff at the end of their shift (item 1975: any of them, by the rota: game/staff/shifts' wantsAt), their
 * hours done: what they're at finished, then home, the rest of the night the others' */
export const SHIFT_DONE: Lines = {
  to: {
    owner: {
      zh: ['老闆，我的班到這裡，先下班囉，辛苦了！', '我的時段到了，剩下的就麻煩老闆了，明天見！'],
      ja: ['店長、シフト上がります、お先に失礼します！', '時間なので上がります。あとはよろしくお願いします！'],
      en: ["My shift's done, boss. I'm off, good work!", "That's my hours done. Over to you, boss, see you!"],
    },
  },
  zh: ['我的班到這裡，先下班囉，大家辛苦了！', '我的時段到了，剩下的交給大家，明天見！'],
  ja: ['シフト上がります、お先に失礼します！', '時間なので上がります。あとはよろしくお願いします！'],
  en: ["My shift's done. I'm off, good work, everyone!", "That's my hours done. Over to you all, see you!"],
}
/** (item 1975) in at the front door for the middle shift or the late one, the shop open and the early shift at work: to those in already (item 1983's rule; there's always one of them,
 * but in the shop's own standing in for the lot). OPEN_HOME's are of the getting ready: 「我也馬上來準備」 at half past eight */
export const SHIFT_IN: Lines = {
  zh: ['大家辛苦了，我來上班囉！', '大家好，我到了！有什麼先做的？'],
  ja: ['みなさんお疲れさまです、入ります！', 'お疲れさまです！何から手伝いましょう？'],
  en: ["Evening, all. I'm on now!", "Hi, everyone, I'm here! What's first?"],
  floor: {
    zh: ['大家辛苦了，外場我來幫忙！', '大家好，我到了！外場先做哪邊？'],
    ja: ['みなさんお疲れさまです、ホール入ります！', 'お疲れさまです！ホール、どこから入りましょう？'],
    en: ["Evening, all. I'll join you on the floor!", "Hi, everyone, I'm here! Where on the floor first?"],
  },
  part: {
    zh: ['大家辛苦了，收盤洗碗我來幫忙！', '我到了！碗盤放著，我來！'],
    ja: ['みなさんお疲れさまです、片付けと洗い物、手伝います！', '来ました！お皿は置いといてください、やります！'],
    en: ["Evening, all. I'll help clear and wash up!", "I'm here! Leave the plates, I'll do them!"],
  },
  to: {
    owner: {
      zh: ['老闆，我來上班囉！', '老闆，我到了，有什麼先做的？'],
      ja: ['店長、お疲れさまです。入ります！', '店長、お疲れさまです！何から手伝いましょう？'],
      en: ["Evening, boss. I'm on now!", "I'm here, boss! What's first?"],
      part: {
        zh: ['老闆，我來上班囉！碗盤交給我！', '老闆，我到了！先收哪邊？'],
        ja: ['店長、お疲れさまです！お皿は任せてください！', '店長、来ました！どこから片付けましょう？'],
        en: ["Evening, boss! Leave the plates to me!", "I'm here, boss! Which side do I clear first?"],
      },
    },
    one: {
      zh: ['辛苦了，我來上班囉！', '我到了！有什麼先做的？'],
      ja: ['お疲れさまです、入ります！', 'お疲れさま！何から手伝おうか？'],
      en: ["Evening! I'm on now!", "I'm here! What's first?"],
    },
    nobody: {
      zh: ['我來上班囉……咦，人呢？', '我到了，先看看有什麼要做的。'],
      ja: ['お疲れさまです……あれ、誰もいない？', '着いたぞ。まずは何があるか見ておこう。'],
      en: ["I'm on now... Where's everybody?", "Here. I'll see what wants doing."],
    },
  },
}
/** (item 1975) off for their break in the middle of the shift (game/staff/mealBreak), to whoever's left at it; and in again. (Nothing of the rush being over: it's theirs busy or not) */
export const BREAK_GO: Lines = {
  zh: ['輪到我休息，去吃個飯就回來！', '我先去吃點東西，這邊拜託囉！'],
  ja: ['休憩いただきます、ご飯食べてきますね！', '先に休憩入ります、ここお願いします！'],
  en: ['My break. Off for a bite, back soon!', "I'm off to eat. Mind the place for me!"],
  to: {
    owner: {
      zh: ['老闆，輪到我休息，吃個飯就回來！', '老闆，我先去吃點東西，馬上回來！'],
      ja: ['店長、休憩いただきます。ご飯食べてきますね！', '店長、先に休憩入ります。すぐ戻ります！'],
      en: ['My break, boss. Off for a bite, back soon!', "I'm off to eat, boss. Won't be long!"],
    },
  },
}
export const BREAK_BACK: Lines = {
  zh: ['我回來了，繼續上工！', '吃飽了，有力氣了！'],
  ja: ['ただいま戻りました、また入ります！', 'ご飯食べてきました、もうひと頑張り！'],
  en: ["I'm back. On with it!", 'Fed and ready. Back to it!'],
}
/** (item 1975) the third cook as the second goes home at the end of his shift: the kitchen's his for the rest of the night */
export const TAKES_OVER: Lines = {
  zh: ['後半場的廚房交給我！', '好，備料跟擺盤都我來！'],
  ja: ['後半の厨房は任せてください！', 'はい、仕込みも盛り付けもやります！'],
  en: ["I've got the kitchen from here!", 'Right, the board and the plates are mine!'],
}
/** (item 1837) past closing with only takeaways left to hand over: those not needed for them (game/guests/lastOrders' lastCrew) done for the night, off home */
export const FEW_OFF: Lines = {
  zh: ['剩下的外帶就交給你們了，我先走囉！', '店裡的客人都走了，我先下班，外帶拜託啦！'],
  ja: ['残りのお持ち帰り、お願いします。お先に上がりますね！', '店内はもう大丈夫ですね。お先です、お持ち帰りは任せます！'],
  en: ["I'm heading off. The last takeaways are yours!", "That's everyone who ate in. I'm off, the takeaways are yours!"],
}
/** (item 1837) and the server who isn't, the bar closed up first (GuestBar3D's closesUp): "I'm off", one said, and was at it an hour yet */
export const FEW_TIDY: Lines = {
  zh: ['外帶就交給你們了，我把吧台收好再走！', '店裡的客人都走了，我先收吧台，外帶拜託啦！'],
  ja: ['お持ち帰りはお願いします。カウンターを片付けたら上がりますね！', '店内はもう大丈夫ですね。カウンターを片付けるので、お持ち帰りは任せます！'],
  en: ["The takeaways are yours. I'll close up the bar and head off!", "That's everyone who ate in. I'll do the bar, the takeaways are yours!"],
}
/** (item 1393) one of the staff let go while they're in: what they're at finished, then out */
export const LET_GO: Lines = {
  zh: ['……我知道了。這段時間謝謝大家照顧。', '我把手邊的做完就走，大家保重。'],
  ja: ['……わかりました。今までお世話になりました。', '手元を片付けたら失礼します。みなさん、お元気で。'],
  en: ['...I understand. Thank you all for everything.', "I'll finish this and go. Take care, everyone."],
}
/** (item 1393) closing time come and the shop never opened: those in for its getting ready off home */
export const NOT_OPENED: Lines = {
  zh: ['今天沒開店啊……那我先回去囉，老闆早點休息！', '就當放一天假吧，明天見！'],
  ja: ['今日はお休みでしたか……では、お先に失礼します！', '一日休みをもらったと思って。また明日！'],
  en: ["So we never opened... I'll head home. Get some rest, boss!", "I'll call it a day off. See you tomorrow!"],
}
/** (item 1393) someone hired while the shop's got ready or open, as they come in for the first time */
export const NEW_HERE: Lines = {
  zh: ['大家好，我今天開始上班，請多指教！', '老闆好！我是新來的，馬上幫忙！', '第一天上班，有什麼要做的都交給我！'],
  ja: ['はじめまして、今日からお世話になります！', '店長、新人です！すぐ手伝います！', '初日です。何でも言ってください！'],
  en: ["Hi, everyone! It's my first day, nice to meet you!", "Hi, boss! I'm the new one. I'll get right to it!", 'First day on the job. Give me anything!'],
  to: {
    owner: {
      zh: ['老闆好，我今天開始上班，請多指教！', '老闆好！我是新來的，馬上幫忙！', '第一天上班，有什麼要做的都交給我！'],
      ja: ['店長、今日からお世話になります！', '店長、新人です！すぐ手伝います！', '初日です。何でも言ってください！'],
      en: ["Hi, boss! It's my first day, nice to meet you!", "Hi, boss! I'm the new one. I'll get right to it!", 'First day on the job. Give me anything!'],
    },
    one: {
      zh: ['你好，我今天開始上班，請多指教！', '我是新來的，有什麼要幫忙的嗎？'],
      ja: ['はじめまして、今日からお世話になります！', '新人です。何か手伝うことありますか？'],
      en: ["Hi! It's my first day, nice to meet you!", "I'm the new one. Anything I can help with?"],
    },
    nobody: {
      zh: ['第一天上班……還沒有人嗎？', '第一天就第一個到，先看看店裡好了。'],
      ja: ['初日なんですけど……まだ誰もいないのかな？', '初日から一番乗りか。先に店の中を見ておこう。'],
      en: ["It's my first day... Nobody in yet?", "First day, and first one in. I'll have a look round."],
    },
  },
}
/** coming in at the front door to a dark shop, on the way to the switch by the door (the owner's) */
/** (item 1645, game/staff/nightOff) the owner calling the night off, the shop unable to open: those in for it sent home (they answer with
 * NOT_OPENED's) */
export const NIGHT_OFF_CALL: Lines = {
  zh: ['今天開不了店了，大家先回去吧，路上小心。', '店今天開不成，先收工吧，大家辛苦了。'],
  ja: ['今日は店を開けられない。みんな、もう上がってくれ。気をつけて帰れよ。', '今日は営業できそうにない。お疲れさん、上がってくれ。'],
  en: ["We can't open tonight. Head on home, everyone, and take care.", "No opening tonight, I'm afraid. Call it a day, all of you."],
  to: {
    one: {
      zh: ['今天開不了店了，你先回去吧，路上小心。', '店今天開不成，先收工吧，辛苦你了。'],
      ja: ['今日は店を開けられない。もう上がってくれ。気をつけて帰れよ。', '今日は営業できそうにない。お疲れさん、上がってくれ。'],
      en: ["We can't open tonight. Head on home, and take care.", "No opening tonight, I'm afraid. Call it a day."],
    },
    nobody: {
      zh: ['今天開不了店了……明天再想辦法吧。', '今天就別開了，先休息吧。'],
      ja: ['今日は店を開けられないな……明日なんとかしよう。', '今日はやめておくか。休もう。'],
      en: ["Can't open tonight... I'll sort it out tomorrow.", "No opening tonight, then. Time for a rest."],
    },
  },
}
/** (item 1645, the owner's 「然後薪水發不出來員工還會來嗎?? 會不會影響好感度?」) coming in after a day or two the shop couldn't pay its
 * way (game/affinity's owedDays): said in place of their good evening */
export const OWED_IN: Lines = {
  zh: ['老闆……上次的薪水還沒入帳耶，我先去準備了。', '薪水的事，老闆有空再跟我說一下喔，我先上工。'],
  ja: ['店長……この前のお給料、まだ入ってないみたいです。とりあえず準備します。', 'お給料のこと、あとで聞かせてください。先に入ります。'],
  en: ["Boss... my last pay hasn't come through yet. I'll get ready anyway.", "About my pay, let me know when you've a moment. I'll get started."],
}
/** (item 1645) and after three or more running: near the end of their patience (under LOW_BOND three days running, they give notice) */
export const OWED_LONG: Lines = {
  zh: ['薪水已經好幾天沒發了……再這樣下去我真的撐不住。', '老闆，欠的薪水什麼時候會發？我也要付房租的……'],
  ja: ['もう何日もお給料が出ていません……このままだと続けられません。', '店長、未払いのお給料はいつ出ますか？家賃もあるんです……'],
  en: ["My pay's been held back for days now... I can't keep this up.", "Boss, when will I get the pay I'm owed? I've got rent too..."],
}
/** (item 1645) what one of them coming in says of it, by how many days running they've gone unpaid: nothing at none */
export const owedLines = (days: number | undefined): Lines | null => (!days ? null : days >= 3 ? OWED_LONG : OWED_IN)
/** coming in at the front door to a dark shop, on the way to the switch by the door (the owner's) */
export const LIGHTS_ON: Lines = {
  zh: ['店裡好暗，來開燈吧！', '怎麼黑漆漆的，我先開個燈。'],
  ja: ['店が暗いな、電気つけよう！', '真っ暗ですね、先に電気つけます。'],
  en: ["It's dark in here, let's get the lights on!", "Pitch dark! I'll put the lights on first."],
}

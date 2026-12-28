// (item 1977) What's said of the vans: the three suppliers (all made up), where an order's got to, and the driver's few words; (item 1999) and those of whoever signs for it.
import type { Lang } from './i18n'

type Says = readonly [zh: string, ja: string, en: string]
export const inLang = (s: Says, lang: Lang) => s[lang === 'ja' ? 1 : lang === 'en' ? 2 : 0]

/** who brings it, as it's painted on the van's side */
export const VAN_NAME: Readonly<Record<'food' | 'drinks' | 'goods', Says>> = {
  food: ['魚菜便', 'うおな便', 'Uona Fresh'],
  drinks: ['宵町酒店', '宵町酒店', 'Yoimachi Liquor'],
  goods: ['荷圓便', 'にまる便', 'Nimaru Supply'],
}
/** what each brings */
export const VAN_BRINGS: Readonly<Record<'food' | 'drinks' | 'goods', Says>> = {
  food: ['食材、調味料', '食材・調味料', 'Food'],
  drinks: ['酒水、桶裝水', '酒・飲料・水', 'Drinks'],
  goods: ['耗材、木炭', '消耗品・炭', 'Supplies'],
}

/** a greeting for the time of day (its minutes) */
const hi = (m: number): Says => (m >= 300 && m < 660 ? ['早安', 'おはようございます', 'Good morning'] : m >= 660 && m < 1050 ? ['午安', 'こんにちは', 'Good afternoon'] : ['晚安', 'こんばんは', 'Good evening'])
/** the driver, as he's called over his head and in the log */
export const courierName = (van: 'food' | 'drinks' | 'goods', lang: Lang) => (lang === 'ja' ? `${VAN_NAME[van][1]}の配達員` : lang === 'en' ? `${VAN_NAME[van][2]} driver` : `${VAN_NAME[van][0]}的送貨員`)
/** his few words: in at the door with the first of it; the last of it in; spoken to, with so many boxes still to carry in (`left`), or none */
export const courierSays = (van: 'food' | 'drinks' | 'goods', lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh), name = inLang(VAN_NAME[van], lang)
  return {
    hello: (minute: number) => t(`${inLang(hi(minute), 'zh')}，${name}送貨來了！`, `まいど、${name}です！`, `${inLang(hi(minute), 'en')}! ${name}, with your delivery!`),
    done: t('都搬進倉庫了，謝謝！', '全部、倉庫に入れました。まいどあり！', "It's all in the stock room. Thank you!"),
    /** (item 1999) his board held out to be signed, so many boxes put down by the door; signed; nobody to sign it */
    hand: (n: number) => t(`一共 ${n} 箱，麻煩簽收。`, `全部で${n}箱です。サインをお願いします。`, n === 1 ? 'One box. Could you sign for it?' : `${n} boxes. Could you sign for them?`),
    bye: t('謝謝，我先走了！', 'ありがとうございました、失礼します！', "Thank you, I'll be off!"),
    nobody: t('單子夾在箱子上，我先走了！', '伝票は箱に挟んでおきます、失礼します！', "I'll tuck the slip in with the boxes. Bye!"),
    chat: (left: number) => (left > 0 ? t(`還有 ${left} 箱，馬上好！`, `あと${left}箱、すぐ終わります！`, `${left} more to go, I'll be quick!`) : t('下次也麻煩您了！', 'またよろしくお願いします！', 'See you next time!')),
    hint: t('點他打聲招呼', 'クリックで声をかける', 'Click to say hello'),
    /** the truck, pointed at */
    truck: t(`送${VAN_BRINGS[van][0]}來的，點一下看路上的貨`, `${VAN_BRINGS[van][1]}のお届け。クリックで届く荷物を見る`, `Here with ${VAN_BRINGS[van][2].toLowerCase()}. Click to see what's on its way`),
  }
}

/**
 * (its second stage, the owner's 「老闆會利用白天時，掌櫃在的時候會將任務交辦掌櫃點貨、叫貨」) what's said by whoever orders the stock in: the manager as he's handed it, and more of it meanwhile; the
 * owner with his hands full; and rung through to a supplier, what's wanted of them (`what`), as somebody they know: by night (`minute`, the day's) to their machine, nobody there to pick it up
 */
export const orderWords = (lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
  return {
    asked: [t('好，我先點一下貨。', 'はい、先に在庫を見てきます。', "Sure, I'll check the stock first."), t('我拿清單去看一圈。', 'リストを持って、ひと回りしてきます。', "I'll take the list and have a look round.")],
    more: t('好，一起叫。', 'はい、一緒に頼みます。', "Right, I'll add it to the order."),
    busy: [t('好，忙完就打電話叫。', 'はいよ、手が空いたら電話する。', "Right, I'll ring it in when I'm done here."), t('等我一下，弄完就叫貨。', 'ちょっと待って、これが済んだら頼む。', "One moment, I'll order it once this is done.")],
    call: (van: 'food' | 'drinks' | 'goods', what: string, minute: number) => {
      const h = Math.floor(minute / 60) % 24, name = inLang(VAN_NAME[van], lang)
      return h >= 21 || h < 5 ? t(`${name}，我是火鉢，留個話：${what}，麻煩了！`, `${name}さん、火鉢です。留守電ですみません、${what}、お願いします！`, `${name}, it's Hibachi, leaving an order: ${what}. Thanks!`)
        : t(`${name}嗎？我是火鉢，${what}，麻煩了！`, `${name}さん？火鉢です。${what}、お願いします！`, `${name}? It's Hibachi. ${what}, please!`)
    },
  }
}
/** (item 1999) whoever signs for it, the board before them */
export const signerSays = (who: 'manager' | 'owner' | 'stock', lang: Lang) => inLang(({
  manager: ['辛苦了，我點一下……好，沒問題。', 'お疲れさまです。確認しますね……はい、大丈夫です。', 'Thank you. Let me check... yes, all here.'],
  owner: ['辛苦啦！我看看……好，收下了。', 'ご苦労さん！どれどれ……よし、受け取った。', "Thanks for the trip! Let's see... right, got it."],
  stock: ['辛苦了！數量對，我來搬。', 'お疲れさまです！数は合ってます、あとは運びますね。', "Thanks! That's the lot, I'll take them in."],
} as const)[who], lang)
/** ... and as they're named in the log */
const boxesEn = (n: number) => `${n} ${n === 1 ? 'box' : 'boxes'}`
const SIGNED_BY: Readonly<Record<'manager' | 'owner' | 'stock', Says>> = { manager: ['掌櫃', '番頭', 'the manager'], owner: ['老闆', '大将', 'the owner'], stock: ['倉儲', '倉庫係', 'the stock keeper'] }

export const deliverySays = (lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
  return {
    /** the strip over the stock's shelves */
    title: t('路上的貨', '届く荷物', 'On the way'),

    ordered: t('已訂', '注文済', 'Ordered'),
    /** (its second stage) handed over, before it's ordered: the manager going round to count; the owner's hands full; on the phone to them, or from the market */
    askedTag: { counting: t('掌櫃點貨中', '在庫確認中', 'Counting'), waiting: t('等老闆有空', '大将待ち', 'Waiting'), calling: t('電話中', '電話中', 'Calling'), market: t('電話中', '電話中', 'Calling') },
    /** in its tip: who has it, and that it's paid for (`sum`, held back meanwhile) as the call's done; by when at the latest */
    askedTip: {
      counting: (sum: string, by: string) => t(`掌櫃去點貨了，點完打電話叫，最晚 ${by}。先留著 ${sum}，掛掉才付`, `番頭が在庫を確認して電話で注文します（遅くとも${by}）。${sum} を取り置き、切ったときに支払います`, `The manager's checking the stock, then rings it in, by ${by} at the latest. ${sum} is set aside and paid as the call ends`),
      waiting: (sum: string, by: string) => t(`老闆手上在忙，忙完就打電話叫，最晚 ${by}。先留著 ${sum}，掛掉才付`, `大将の手が空いたら電話で注文します（遅くとも${by}）。${sum} を取り置き、切ったときに支払います`, `The owner will ring it in once free, by ${by} at the latest. ${sum} is set aside and paid as the call ends`),
      calling: (sum: string) => t(`正在打電話叫貨。先留著 ${sum}，掛掉才付`, `電話で注文しています。${sum} を取り置き、切ったときに支払います`, `Being rung in now. ${sum} is set aside and paid as the call ends`),
      market: (sum: string) => t(`老闆在市場，正在用手機叫貨。先留著 ${sum}，掛掉才付`, `大将が市場から電話で注文しています。${sum} を取り置き、切ったときに支払います`, `The owner's ringing it in from the market. ${sum} is set aside and paid as the call ends`),
    },
    /** ... and by the cash, till it's paid */
    held: (sum: string) => t(`待付 ${sum}`, `支払予定 ${sum}`, `To pay ${sum}`),
    /** on a card with nothing of it ordered yet */
    handed: (n: number) => t(`交辦 ${n}`, `依頼 ${n}`, `${n} to order`),
    handedHint: (n: number | string) => t(`交辦了 ${n}，打完電話才下單`, `${n} を注文予定、電話が済んだら確定します`, `${n} to be rung in: ordered as the call ends`),
    road: t('路上', '配送中', 'On its way'),
    /** its time come, its van not at the door yet: turning in, or another's there still */
    soon: t('快到了', 'まもなく', 'Nearly here'),
    /** (item 1999) at the shop: its boxes put down by the front door; there, not signed for; carried into the stock room from there. And the same on its tile, how many are still to do */
    door: (done: number, all: number) => t(`卸貨 ${done}/${all} 箱`, `荷下ろし ${done}/${all}箱`, `Unloading ${done}/${all}`),
    sign: t('等簽收', '受取待ち', 'To sign for'),
    carry: (done: number, all: number) => t(`搬貨 ${done}/${all} 箱`, `搬入 ${done}/${all}箱`, `Moving in ${done}/${all}`),
    toDoor: (n: number) => t(`放到店門口，還有 ${n} 箱`, `店先へ、あと${n}箱`, `${n} more to the front door`),
    toSign: t('都在門口了，等人簽收', '店先に到着、受取のサイン待ち', 'By the door, to be signed for'),
    toStore: (n: number) => t(`門口還有 ${n} 箱，搬進倉庫`, `店先にあと${n}箱、倉庫へ`, `${n} by the door to move in`),
    /** ... the boxes by the door, pointed at: how many of whose */
    pile: t('門口的貨', '店先の荷物', 'By the front door'),
    pileHint: (of: readonly (readonly [van: 'food' | 'drinks' | 'goods', n: number])[], signed: boolean) => t(
      `${of.map(([v, n]) => `${VAN_NAME[v][0]} ${n} 箱`).join('、')}，${signed ? '等著搬進倉庫' : '等人簽收'}。點一下看庫存`,
      `${of.map(([v, n]) => `${VAN_NAME[v][1]} ${n}箱`).join('、')}。${signed ? '倉庫へ運びます' : '受取のサイン待ちです'}。クリックで在庫を見る`,
      `${of.map(([v, n]) => `${VAN_NAME[v][2]}: ${n}`).join(', ')}. ${signed ? 'To be carried in' : 'To be signed for'}. Click to see the stock`),
    /** the one after it, in its tip */
    next: (when: string) => t(`下一趟${when}`, `次の便は${when}`, `Next: ${when.toLowerCase()}`),
    /** when it's at the door: tomorrow's said so */
    at: (hhmm: string, tomorrow: boolean) => (tomorrow ? t(`明天 ${hhmm} 到`, `明日 ${hhmm}着`, `${hhmm} tomorrow`) : t(`${hhmm} 到`, `${hhmm}着`, `Due ${hhmm}`)),
    left: (min: number) => (min >= 90 ? t(`還有 ${Math.round(min / 60)} 小時`, `あと${Math.round(min / 60)}時間`, `in ${Math.round(min / 60)} h`)
      : t(`還有 ${Math.max(1, Math.round(min))} 分`, `あと${Math.max(1, Math.round(min))}分`, `in ${Math.max(1, Math.round(min))} min`)),
    paid: (sum: string) => t(`已付 ${sum}`, `支払済 ${sum}`, `Paid ${sum}`),
    more: (n: number) => t(`等 ${n} 樣`, `ほか${n}品`, `+${n} more`),
    /** on a card: so many of it on their way */
    coming: (n: number) => t(`已訂 ${n}`, `注文 ${n}`, `+${n} due`),
    comingTip: (n: number | string, when: string) => t(`已經訂了 ${n}，${when}，搬進倉庫才算庫存`, `${n} 注文済み、${when}。倉庫に入ってから在庫になります`, `${n} ordered, ${when.toLowerCase()}: in stock once they're carried in`),
    /** pressed with nothing to add: what's wanting is on its way already */
    allComing: t('缺的都訂了，在路上', '足りない分は注文済みです', 'Everything short is on its way'),
    allHanded: t('缺的都交辦了，正在叫貨', '足りない分はもう頼みました', 'Everything short is being ordered'),
    /** opening with nothing in yet */
    wait: (hhmm: string) => t(`食材 ${hhmm} 送到，搬進倉庫就能開店`, `食材は${hhmm}に届きます。倉庫に運べば開店できます`, `The food's due at ${hhmm}: once it's moved in, you can open`),
    /** ... (item 1999) its time come and nothing of it down yet; put down by the front door already */
    waitSoon: t('貨就快到了，搬進倉庫就能開店', 'まもなく荷物が届きます。倉庫に運べば開店できます', "The food's nearly here: once it's moved in, you can open"),
    /** ... (its second stage) not ordered yet, only handed over */
    waitAsked: t('食材正在叫，送到搬進倉庫就能開店', '食材を注文しています。届いて倉庫に運べば開店できます', "The food's being ordered: once it's here and moved in, you can open"),
    waitDoor: t('貨在門口，搬進倉庫就能開店', '荷物は店先に届いています。倉庫に運べば開店できます', "The food's at the front door: once it's moved in, you can open"),
    /** the log: an order put down by the front door and signed for (item 1999); all of it in the stock room */
    signed: (van: 'food' | 'drinks' | 'goods', n: number, who: 'manager' | 'owner' | 'stock' | 'driver') => (who === 'driver'
      ? t(`${VAN_NAME[van][0]}送到門口：${n} 箱，單子夾在箱子上`, `${VAN_NAME[van][1]}が店先に届きました：${n}箱、伝票は箱に`, `${VAN_NAME[van][2]} left ${boxesEn(n)} by the front door, the slip with ${n === 1 ? 'it' : 'them'}`)
      : t(`${VAN_NAME[van][0]}送到門口：${n} 箱，${SIGNED_BY[who][0]}簽收`, `${VAN_NAME[van][1]}が店先に届きました：${n}箱、${SIGNED_BY[who][1]}が受け取り`, `${VAN_NAME[van][2]} brought ${boxesEn(n)} to the front door, signed for by ${SIGNED_BY[who][2]}`)),
    /** (its second stage) what was handed over, rung in: by whom, what it came to, when the first of it's at the door; or sent over as it was, them with no hand free for the phone in all that time */
    rung: (by: 'manager' | 'owner', what: string, sum: string, when: string) => t(`${SIGNED_BY[by][0]}打電話訂好了：${what}，${sum}，${when}`, `${SIGNED_BY[by][1]}が電話で注文しました：${what}、${sum}、${when}`, `Rung in by ${SIGNED_BY[by][2]}: ${what}, ${sum}. ${when}`),
    sent: (by: 'manager' | 'owner', what: string, sum: string, when: string) => t(`${SIGNED_BY[by][0]}沒空打電話，單子直接傳過去了：${what}，${sum}，${when}`, `${SIGNED_BY[by][1]}の手が空かず、注文書を送りました：${what}、${sum}、${when}`, `Sent to the suppliers, as ${SIGNED_BY[by][2]} had no time to ring: ${what}, ${sum}. ${when}`),
    came: (van: 'food' | 'drinks' | 'goods', what: string) => t(`${VAN_NAME[van][0]}的貨進倉庫了：${what}`, `${VAN_NAME[van][1]}の荷物が倉庫に入りました：${what}`, `${VAN_NAME[van][2]}'s delivery is in the stock room: ${what}`),
    /** said by the auto-run after what it ordered */
    due: (when: string) => t(`，${when}`, `（${when}）`, `, ${when.charAt(0).toLowerCase()}${when.slice(1)}`),
  }
}

// (item 1977) What's said of the vans: the three suppliers (all made up), where an order's got to, and the driver's few words.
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

export const deliverySays = (lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => (lang === 'ja' ? ja : lang === 'en' ? en : zh)
  return {
    /** the strip over the stock's shelves */
    title: t('路上的貨', '届く荷物', 'On the way'),

    ordered: t('已訂', '注文済', 'Ordered'),
    road: t('路上', '配送中', 'On its way'),
    door: (done: number, all: number) => t(`搬貨中 ${done}/${all} 箱`, `搬入中 ${done}/${all}箱`, `Unloading ${done}/${all}`),
    /** at the door, on its tile: how many boxes the driver's still to carry in */
    carrying: (n: number) => t(`送貨員搬進倉庫，還有 ${n} 箱`, `倉庫へ搬入中、あと${n}箱`, `${n} to carry in`),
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
    comingTip: (n: number, when: string) => t(`已經訂了 ${n}，${when}，搬進倉庫才算庫存`, `${n} 注文済み、${when}。倉庫に入ってから在庫になります`, `${n} ordered, ${when.toLowerCase()}: in stock once they're carried in`),
    /** pressed with nothing to add: what's wanting is on its way already */
    allComing: t('缺的都訂了，在路上', '足りない分は注文済みです', 'Everything short is on its way'),
    /** opening with nothing in yet */
    wait: (hhmm: string) => t(`貨還在路上，${hhmm} 到，搬進來就能開店`, `荷物は配送中、${hhmm}着。届いたら開店できます`, `The food's on its way, due ${hhmm}: you can open once it's in`),
    /** the log: an order come in */
    came: (van: 'food' | 'drinks' | 'goods', what: string) => t(`${VAN_NAME[van][0]}送到了：${what}`, `${VAN_NAME[van][1]}が届きました：${what}`, `${VAN_NAME[van][2]} delivered: ${what}`),
    /** said by the auto-run after what it ordered */
    due: (when: string) => t(`，${when}`, `（${when}）`, `, ${when.charAt(0).toLowerCase()}${when.slice(1)}`),
  }
}

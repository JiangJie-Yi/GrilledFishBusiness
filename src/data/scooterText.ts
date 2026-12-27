// (item 2032) What's said of the owner's scooter: pointed at before the shop, its key on the till's ring, and his own view asked for while he's out on it.
import { inLang } from './deliveryText'
import type { Lang } from './i18n'

export const scooterSays = (lang: Lang) => {
  const t = (zh: string, ja: string, en: string) => inLang([zh, ja, en], lang)
  return {
    title: t('【門口】機車', '【入口】バイク', '[Entrance] Scooter'),
    /** on its stand: what he'd ride it for; not in the rain */
    go: t('去市集採買', '市場へ仕入れ', 'To the market'),
    rain: t('下雨，今天不騎車', '雨の日は乗らない', 'Raining: no riding today'),
    /** its place empty: about when he's home (`hhmm`); just in */
    away: (hhmm: string) => t(`老闆去市集，${hhmm} 回來`, `店主は市場へ、${hhmm}戻り`, `He's at the market, back ${hhmm}`),
    in: t('老闆剛從市集回來', '店主が市場から戻った', 'Just back from the market'),
    /** its key on the ring by the till, and the hook it's off */
    key: t('機車的鑰匙', 'バイクの鍵', 'The scooter key'),
    keyHint: t('老闆去市集時帶著它', '市場へ行くときに持って出る', 'He takes it when he rides to the market'),
    /** his own view asked for with him out of the shop */
    view: t('老闆去市集了', '店主は市場へ出かけています', "He's out at the market"),
    viewHint: (hhmm: string) => t(`${hhmm} 回來`, `${hhmm}に戻ります`, `Back ${hhmm}`),
  }
}

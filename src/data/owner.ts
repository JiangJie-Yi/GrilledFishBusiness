import type { Lang } from './i18n'

/** the owner's name (item 1919, the owner's 「老闆叫"聞野"」; read きくの, as the shop's sign had it when the shop was called so) */
export const OWNER_NAME: Record<Lang, string> = { zh: '聞野', ja: '聞野', en: 'Kikuno' }
/** (what a game kept from before had for one) */
const NO_NAME = '老闆'
/** what the owner's called: the name typed in as the shop was opened, if there was one, else theirs */
export const ownerName = (typed: string | null | undefined, lang: Lang) => (typed && typed !== NO_NAME && typed !== OWNER_NAME.zh ? typed : OWNER_NAME[lang])

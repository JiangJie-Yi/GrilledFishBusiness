// (item 1084) Each of the crowd's buffs (game/guests/crowdCap) by name and how it's got, in the three languages: the HUD's chip's list
// (CrowdChip); item 1775 out of it here, for the card stamped down as one comes on (StampCard) to say it as the chip does. And what that card
// says: two characters down it in the brush (Japanese, as the full house's 大入 is), its name on the seal under it, the owner's word in the log.
import { tl, type Lang } from '@/data/i18n'
import { LINES } from '@/data/lines'
import { MENU_FOR, STARS_FOR, type CrowdBuff } from '@/game/guests/crowdCap'
import type { FlowKind } from '@/game/guests/flow'
import type { SpecialBuff, Stamp } from '@/game/guests/buffStamps'

/** each buff's name and how it's got, in the three languages */
export const WORDS: Record<CrowdBuff, { name: [string, string, string]; how: [string, string, string] }> = {
  stars: { name: ['口碑', '評判', 'Word of mouth'], how: [`開店時評價 ${STARS_FOR} 星以上`, `開店時の評価が星 ${STARS_FOR} つ以上`, `Rated ${STARS_FOR} stars or more as the shop opened`] },
  streak: { name: ['連續達標', '連続達成', 'Target streak'], how: ['前一個營業日達成今日目標', '前の営業日に今日の目標を達成', "Met the last day's target"] },
  blessed: { name: ['惠比壽的祝福', '恵比寿様のご加護', "Ebisu's blessing"], how: ['在神龕供一瓶清酒（三分鐘）', '神棚に日本酒を1本お供え（三分間）', 'Offer a bottle of sake at the shrine (3 min)'] },
  music: { name: ['店內音樂', '店内の音楽', 'Music'], how: ['打開喇叭的音樂', 'スピーカーの音楽をつける', "Turn the speaker's music on"] },
  crew: { name: ['人手齊全', '人手が揃う', 'Full crew'], how: ['每個職位今天都有人上班', 'どの持ち場にも今日の出勤者がいる', 'Someone on today in every job'] },
  menu: { name: ['菜單豐富', '品書きが豊富', 'Full menu'], how: [`菜單上架 ${MENU_FOR} 道以上`, `品書きに ${MENU_FOR} 品以上`, `${MENU_FOR} or more dishes on the menu`] },
  peak: { name: ['尖峰時段', '書き入れ時', 'Busy hours'], how: ['晚上七點到九點、午夜前後（天時）', '19〜21 時と深夜 0 時前後（天の時）', '7 to 9 pm and around midnight (luck of the day)'] },
  dry: { name: ['天氣好', '晴れ', 'Fine weather'], how: ['沒有下雨（天時）', '雨が降っていない（天の時）', 'No rain (luck of the day)'] },
  busyDay: { name: ['熱鬧日子', '賑わいの日', 'Busy day'], how: ['今天是祭典、觀光團或下班人潮（天時）', '今日は祭り、観光ツアー、帰宅ラッシュ（天の時）', 'A festival, a tour bus or the evening rush today (luck of the day)'] },
}
/** (item 2027) what the shrine's does, briefly, more coming in only one of it (game/play/blessing): on its card as it comes up (BlessingCard), and under it in the chip's list */
const BLESS_DOES: readonly [string, string, string][] = [['客人多一點', '客足アップ', 'More guests'], ['點得更多', '注文アップ', 'Bigger orders'], ['氣氛更好', '雰囲気アップ', 'Merrier room'], ['好評更多', '好評アップ', 'Better reviews']]
export const blessDoes = (lang: Lang) => BLESS_DOES.map(([zh, ja, en]) => tl(lang, zh, ja, en))
/** a buff's name in `lang` */
export const buffName = (id: CrowdBuff, lang: Lang) => tl(lang, WORDS[id].name[0], WORDS[id].name[1], WORDS[id].name[2])

/** (item 1775) down a buff's card, two characters in the brush, as the shop's own cards read (好評 a good name, 連勝 a run of wins, 大漁 a big
 * catch, Ebisu's, 音曲 music, 総出 all hands out, 品揃 a full range on offer) */
const BIG: Record<SpecialBuff, string> = { stars: '好評', streak: '連勝', blessed: '大漁', music: '音曲', crew: '総出', menu: '品揃', busyDay: '盛況' }
/** a busy day's by its kind (game/guests/crowdCap's BUSY_DAYS): a festival (祭典), a tour bus's party (団体), the evening rush (盛況, brisk trade) */
const BUSY_BIG: Partial<Record<FlowKind, string>> = { festival: '祭典', tourBus: '団体', eveningRush: '盛況' }
/** (item 1812) the shrine's own, one after another: a big catch, luck come, trade booming (ui/hud/BlessingCard's three) */
export const BLESS_BIG = ['大漁', '福来', '繁盛'] as const
/** how long the names of the buffs on as the shop opened may run on its seal, in characters (about the width of nine of the brush's, a
 * little under twice the card's): longer, how many of them instead (the log's line names them all) */
const SEAL_FITS: Record<Lang, number> = { zh: 9, ja: 9, en: 20 }
/** the seal under the opening's card (開運): the buffs' names, or how many when they won't fit on one line */
export function luckSeal(buffs: readonly CrowdBuff[], lang: Lang) {
  const names = buffs.map((b) => buffName(b, lang))
  const all = lang === 'en' ? names.join(names.length === 2 ? ' & ' : ', ') : names.join(lang === 'ja' ? '・' : '、')
  if (all.length <= SEAL_FITS[lang]) return all
  return tl(lang, `${buffs.length} 項增益`, `ご利益 ${buffs.length} つ`, `${buffs.length} boosts`)
}
/** what a card says: down it, and on the seal under it */
export function stampWords(s: Stamp & { nth?: number }, lang: Lang): { big: string; small: string } {
  if (s.kind === 'house') return { big: '大入', small: tl(lang, '滿座', '満席', 'Full house') }
  if (s.kind === 'buff') return { big: s.buff === 'blessed' ? BLESS_BIG[(s.nth ?? 0) % BLESS_BIG.length] : s.buff === 'busyDay' ? BUSY_BIG[s.flow] ?? BIG.busyDay : BIG[s.buff], small: buffName(s.buff, lang) }
  return { big: '開運', small: luckSeal(s.buffs, lang) }
}
/** the owner's word in the log as a card comes down (data/lines): the full house's; a buff's; the opening's, every buff on named */
export function stampLine(s: Stamp & { nth?: number }, lang: Lang) {
  const L = LINES[lang]
  if (s.kind === 'house') return L.fullHouse
  if (s.kind === 'buff') return s.buff === 'blessed' ? L.blessOn[(s.nth ?? 0) % L.blessOn.length] : L.buffOn[s.buff]
  return L.luckOn(s.buffs.map((b) => buffName(b, lang)).join(lang === 'en' ? ', ' : '、'))
}

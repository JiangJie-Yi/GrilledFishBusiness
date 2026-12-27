// (item 1949, the owner's 「筆記本的字有點敷衍。」, a shot of the owner's account book lying open, two pages of zigzags where its words should be) What's written
// in his book: the shop's own nights, out of its books (daySummary's DayRecord). On its left page a night at a time, the latest at the foot: its date,
// how many came and what they paid, the dish that sold best, how the night came out (the first few nights written out more fully). On its right page the
// last night gone through: what came in, what each thing cost, what was left. Not yet opened: what the shop cost to set up, and what's still to be seen to,
// ticked off as it is. Its slips of the pen too: a figure now and then put down wrong, struck out, written again. Pure: how it's written, in what hand, is
// shops/grill/staff/bossLedger's
import { tl, type Lang } from '@/data/i18n'
import { FIRST_DAY } from '@/game/world/clock'
import { BED_FIRST } from '@/game/stock/bedSalt'
import { SHOP_COST } from './economy'
import type { DayRecord } from './daySummary'

/** a line of the book */
export type LedgerLine = {
  /** the day it's of, on that day's first line ("12/4") */
  date?: string
  what: string
  /** how many */
  n?: string
  /** what it came to */
  sum?: string
  /** the figure as it was first put down, wrong: struck out before the right one */
  was?: string
  /** in the red pen: a loss, what was thrown away or given back */
  red?: boolean
  /** ringed in the red pen: the dish that sold best */
  ring?: boolean
  /** a thing to be seen to: whether it has been (none: not one of those) */
  done?: boolean
}
export type LedgerPage = { head: string; lines: LedgerLine[]; total: { what: string; sum: string; red: boolean } | null
  /** the seal stamped by its total, settled: what's on it (null: none). In the page's own language: in Taiwan a bill paid is stamped 訖, in Japan 済 */
  stamp: string | null
  /** a word of his own under it, where there's room */
  note?: string }
export type Ledger = { /** what's in it, for it to be written afresh only when that's changed */ key: string; left: LedgerPage; right: LedgerPage }

/** how many lines each page has over its total: the left's (a receipt's taped in under it), the right's (a word for tomorrow under it) */
export const LEDGER_ROWS = [9, 10] as const

/** what the shop cost to set up, as he wrote it down: [zh, ja, en, how many, NT$], in all SHOP_COST */
export const SET_UP: readonly (readonly [string, string, string, string, number])[] = [
  ['桌椅、吧台', '客席一式', 'Bar, stools', '1', 24000],
  ['招牌、暖簾', '看板・のれん', 'Sign, noren', '6', 21000],
  ['碗盤、酒杯', '食器・グラス', 'Plates, cups', '80', 14500],
  ['酒、調味料', '酒・調味料', 'Sake, sauces', '1', 13500],
  ['備長炭', '備長炭', 'Binchotan', '5', 8500],
  ['鐵串', '鉄串', 'Iron skewers', '120', 6000],
  // (item 2025: the hearth's bed filled for the first time: bedSalt's BED_FIRST bags)
  ['鹽床用鹽', '塩床の塩', 'Bed salt', String(BED_FIRST), 3700],
  ['紙巾、清潔', '紙・掃除用品', 'Paper, soap', '1', 5000],
  ['神棚、御神酒', '神棚・お神酒', 'Shrine, sake', '1', 3800],
]
/** which of them the receipt taped in is of: the charcoal */
export const RECEIPT_OF = 4

/** what of a new shop has been seen to: its dishes on the menu, its hands taken on, its stock in */
export type Ready = { menu: boolean; crew: boolean; stock: boolean }

/** `day`'s date, short */
export function dateOf(day: number) {
  const d = new Date(FIRST_DAY.year, FIRST_DAY.month - 1, FIRST_DAY.date + Math.max(0, Math.floor(day) - 1))
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/** a sum as it's written, read back */
const read = (written: string) => Number(written.replace(/[^\d.]/g, '')) || 0
/** `sums` (NT$) as he writes them down, each to the nearest one way or the other so that together they come to `to` (as written): the books have cents to
 * them, and rounded one by one a night's lines were a dollar off what was left under them. More than that off, it's no rounding: as they are */
export function addUp(sums: readonly number[], to: number, figure: (ntd: number) => string): string[] {
  const unit = read(figure(1e6)) / 1e6, least = 10 ** (figure(0).split('.')[1] ?? '').length
  const exact = sums.map((x) => x * unit * least), whole = exact.map(Math.floor), over = Math.round(to * least) - whole.reduce((n, x) => n + x, 0)
  if (over < 0 || over > sums.length) return sums.map(figure)
  exact.map((x, k) => [x - whole[k], k] as const).sort((a, b) => b[0] - a[0]).slice(0, over).forEach(([, k]) => { whole[k]++ })
  return whole.map((x) => figure(x / least / unit))
}
/** what the shop cost to set up, line by line as written */
export const setUpSums = (figure: (ntd: number) => string) => addUp(SET_UP.map((x) => x[4]), read(figure(SHOP_COST)), figure)

const scatter = (n: number, salt: number) => { let h = Math.imul(n + 1, 0x9e3779b1) ^ salt; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return (h ^ (h >>> 13)) >>> 0 }
/** `figure` put down wrong, as a hand does: two figures beside each other the other way round. Null: none in it to swap */
export function slipOf(figure: string, seed: number): string | null {
  const at: number[] = []
  for (let k = 0; k < figure.length; k++) if (/\d/.test(figure[k])) at.push(k)
  const pairs = at.slice(0, -1).map((a, k) => [a, at[k + 1]] as const).filter(([a, b], k) => figure[a] !== figure[b] && !(k === 0 && figure[b] === '0'))
  if (!pairs.length) return null
  const [a, b] = pairs[scatter(seed, 0x51) % pairs.length], c = [...figure]
  ;[c[a], c[b]] = [c[b], c[a]]
  return c.join('')
}
/** whether he slipped on `day`'s takings: about one night in four */
const slips = (day: number) => scatter(day, 0x2f) % 4 === 1

/** what's in the book, out of `days` (the books') */
export function ledgerOf(o: { days: readonly DayRecord[]; lang: Lang; /** a sum in NT$ as he writes it */ figure: (ntd: number) => string; /** a dish's name by its key on the menu */ dish: (key: string) => string | null
  ready: Ready }): Ledger {
  const { lang, figure, dish, ready } = o, t = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const days = [...o.days].sort((a, b) => a.day - b.day), last = days[days.length - 1]
  const settled = t('訖', '済', 'PAID'), [left, right] = last ? [nights(), closing(last)] : [setUp(), toDo()]
  return { key: JSON.stringify([lang, left, right]), left, right }

  function setUp(): LedgerPage {
    const sums = setUpSums(figure)
    return { head: t('開店支出', '開店の費用', 'Setting up'), lines: SET_UP.map(([zh, ja, en, n], k) => ({ ...(k ? {} : { date: dateOf(1) }), what: t(zh, ja, en), n, sum: sums[k] })),
      total: { what: t('合計', '合計', 'Total'), sum: figure(SHOP_COST), red: false }, stamp: settled }
  }
  function toDo(): LedgerPage {
    return {
      head: t('開店前要做的', '開店までにやること', 'Before we open'),
      lines: [
        { what: t('招牌掛好', '看板をかける', 'Hang the sign'), done: true },
        { what: t('神棚供上米、鹽、水', '神棚に米・塩・水', 'Rice and salt: shrine'), done: true },
        { what: t('試烤一尾香魚', '鮎を一尾ためし焼き', 'Try one sweetfish'), done: true },
        { what: t('把菜單寫好', '献立を書きあげる', 'Write up the menu'), done: ready.menu },
        { what: t('請人：外場、三廚', '人を雇う：ホール、三番手', 'Hire: floor, 3rd cook'), done: ready.crew },
        { what: t('冰箱、飲料櫃補滿', '冷蔵庫と飲み物を補充', 'Fill the fridges'), done: ready.stock },
        { what: t('四點半掛暖簾', '四時半にのれんを出す', 'Noren out at 4:30'), done: false },
      ],
      total: null, stamp: null,
    }
  }
  /** a night at a time: four lines to each of the first two, three to each of three, two to each after; no night cut in two */
  function nights(): LedgerPage {
    const each = days.length <= 2 ? 4 : days.length === 3 ? 3 : 2, kept = days.slice(-Math.floor(LEDGER_ROWS[0] / each))
    const lines = kept.flatMap((d): LedgerLine[] => {
      const sum = figure(d.revenue), was = slips(d.day) ? slipOf(sum, d.day) : null, name = d.best && dish(d.best.key), lost = Math.round(d.profit) < 0
      const made = { sum: lost ? `−${figure(-d.profit)}` : `＋${figure(d.profit)}`, ...(lost ? { red: true } : {}) }
      // (one gone from the menu since, its name with it: still what sold best)
      const best: LedgerLine = d.best ? { what: name ?? t('招牌菜', '看板料理', 'House dish'), n: `×${d.best.n}`, ring: true } : { what: t('（沒賣出）', '（売れず）', '(none sold)') }
      return [
        { date: dateOf(d.day), what: t('來客', '来客', 'Guests'), n: String(d.guests), sum, ...(was ? { was } : {}) },
        ...(each === 2 ? [{ ...best, ...made }] : [best, ...(each === 4 ? [hours(d)] : []), { what: lost ? t('虧', '赤字', 'Lost') : t('賺', '利益', 'Made'), ...made }]),
      ]
    })
    return { head: t('每日營業', '日々の売上', 'Night by night'), lines, stamp: null, ...(days.length === 1 ? { note: t('第一晚，手還在抖。', '初日。まだ手がふるえる。', 'First night. Hands still shaking.') } : {}),
      total: { what: t(`${kept.length} 晚合計`, `${kept.length}晩の計`, kept.length > 1 ? `${kept.length} nights` : '1 night'), sum: figure(kept.reduce((n, d) => n + read(figure(d.revenue)), 0) / (read(figure(1e6)) / 1e6)), red: false } }
  }
  /** when it opened and shut that night; how pleased they were, with none of that kept */
  function hours(d: DayRecord): LedgerLine {
    if (d.open && d.close) return { what: t(`${d.open} 開`, `${d.open} 開店`, `Open ${d.open}`), sum: t(`${d.close} 收`, `${d.close} 閉`, d.close) }
    return { what: t('客人評價', 'お客様の評価', 'Their rating'), sum: d.stars === null ? '—' : d.stars.toFixed(1) }
  }
  /** the last night gone through */
  function closing(d: DayRecord): LedgerPage {
    const w = d.went, wage = d.wage ?? 0, spent = d.revenue - d.profit, lost = Math.round(d.profit) < 0
    const known = wage + (w ? w.food + w.fuel + w.utility + w.rent + w.fees : 0)
    const out: [string, number, string?][] = [
      [t('食材、酒水', '食材・酒', 'Food, drinks'), w?.food ?? 0],
      [t('木炭、鹽', '炭・塩', 'Charcoal, salt'), w?.fuel ?? 0],
      [t('工資', '給料', 'Wages'), wage, w?.hands ? t(`${w.hands}人`, `${w.hands}人`, String(w.hands)) : undefined],
      [t('水電瓦斯', '光熱費', 'Power, gas'), w?.utility ?? 0],
      [t('房租', '家賃', 'Rent'), w?.rent ?? 0],
      [t('平台、刷卡', '手数料', 'Card, app fees'), w?.fees ?? 0],
      [w ? t('其他', 'その他', 'Other') : t('食材、房租等', '食材・家賃など', 'Food, rent, etc.'), Math.max(0, spent - known)],
    ]
    const paid = out.filter(([, x]) => Math.round(x) > 0), left = read(figure(Math.abs(d.profit))) * (lost ? -1 : 1), sums = addUp(paid.map(([, x]) => x), read(figure(d.revenue)) - left, figure)
    const cost = paid.map(([what, , n], k): LedgerLine => ({ what, ...(n ? { n } : {}), sum: `−${sums[k]}` }))
    // (what went to waste: noted under them in the red pen, in the food already, or never in the takings)
    const waste = ([[t('（倒掉的）', '（捨てた分）', '(thrown out)'), w?.tossed ?? 0], [t('（退錢）', '（返金）', '(given back)'), w?.refunds ?? 0]] as const)
      .filter(([, x]) => Math.round(x) > 0).map(([what, x]): LedgerLine => ({ what, sum: figure(x), red: true }))
    if (cost[0] && !slips(d.day) && scatter(d.day, 0x77) % 3 === 0) { const was = slipOf(cost[0].sum!, d.day + 7); if (was) cost[0].was = was }
    return {
      head: t(`${dateOf(d.day)} 結帳`, `${dateOf(d.day)} 締め`, `Closing ${dateOf(d.day)}`),
      lines: [{ date: dateOf(d.day), what: t('營業額', '売上', 'Takings'), n: t(`${d.guests}位`, `${d.guests}名`, String(d.guests)), sum: figure(d.revenue) }, ...cost, ...waste].slice(0, LEDGER_ROWS[1]),
      total: { what: lost ? t('虧', '赤字', 'Lost') : t('淨賺', '利益', 'Made'), sum: lost ? `−${figure(-d.profit)}` : figure(d.profit), red: lost },
      stamp: settled,
    }
  }
}

import type { Lang } from './i18n'

/**
 * What each of the till register's keys does, as shown when the pointer's on it: Chinese, Japanese and English. `{name}` and `{price}` are filled in
 * with a department key's name and set price (item 1978: as it's written in the money shown).
 */
type Help = { zh: string; ja: string; en: string }
const DIGIT: Help = { zh: '數字：輸入金額、數量或代碼', ja: '数字：金額・数量・コードを入力', en: 'Digits: an amount, a quantity or a code' }
export const KEY_HELP: Record<string, Help> = {
  ...Object.fromEntries(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '00'].map((k) => [k, DIGIT])),
  DOT: { zh: '小數點（只在計算機模式；美金直接打到分，420 就是 4.20）', ja: '小数点（電卓モードのみ。ドルはセントまで打つ：420 で 4.20）', en: 'Decimal point (calculator only; dollars are keyed in to the cent: 420 is 4.20)' },
  CLEAR: { zh: 'CLEAR：清掉剛輸入的數字', ja: 'クリア：入力した数字を消す', en: 'CLEAR: wipes the digits just keyed in' },
  DEPT: { zh: '部門・{name}：登錄輸入的金額，沒輸入就用 {price}', ja: '部門・{name}：入力額を登録（未入力なら {price}）', en: 'Department {name}: rings up the amount keyed in, or {price} if none' },
  PLU: { zh: 'PLU：輸入商品代碼再按，登錄那道菜', ja: 'PLU：商品コードを入れて押すと登録', en: 'PLU: key in a dish’s code, then this, to ring it up' },
  XTIME: { zh: '× / 時刻：先輸入數量再按，下一筆乘上數量；沒輸入就顯示時間', ja: '× / 時刻：数量を入れて押すと次の品を掛ける。未入力なら時刻', en: '× / TIME: key in how many, then this; the next item is multiplied. With nothing keyed in, the time' },
  RCPT: { zh: '收據開關：結帳時要不要印收據', ja: 'レシート ON/OFF', en: 'Receipt: print one with each payment, or not' },
  NOSALE: { zh: '開抽屜（NO SALE）：沒有交易時打開抽屜', ja: 'ノーセール：取引なしでドロアを開ける', en: 'NO SALE: opens the drawer with nothing rung up' },
  CALC: { zh: '計算機：切換成計算機（+% 加、−% 減、× 乘、小計 =）', ja: '電卓モードの切り替え', en: 'Calculator: on or off (+% adds, −% takes away, × multiplies, SUBTOTAL equals)' },
  RETURN: { zh: '退貨：下一筆變成退款（負的）', ja: '返品：次の登録をマイナスに', en: 'RETURN: the next item is paid back' },
  VOID: { zh: '更正：刪掉最後一筆', ja: '訂正：直前の登録を取り消す', en: 'VOID: takes off the last item' },
  CANCEL: { zh: '取消：清掉整筆交易', ja: '取消：取引全体を取り消す', en: 'CANCEL: clears the whole sale' },
  TAX: { zh: '稅：顯示小計裡含的 10% 消費稅', ja: '税：小計に含まれる消費税（10%）', en: 'TAX: the 10% tax included in the subtotal' },
  CLERK: { zh: '店員：輸入店員號碼再按，收據印上這位店員', ja: '担当者：番号を入れて押す', en: 'CLERK: key in a clerk’s number, then this; receipts carry it' },
  PCTMINUS: { zh: '−%：最後一筆打折（沒輸入就是 10%）', ja: '−%：直前の品を割引（未入力は10%）', en: '−%: a discount on the last item (10% if none keyed in)' },
  PCTPLUS: { zh: '+%：最後一筆加成', ja: '+%：直前の品に割増', en: '+%: a surcharge on the last item' },
  FEED: { zh: '走紙：送出一段空白的紙', ja: '紙送り', en: 'FEED: rolls out some blank paper' },
  RA: { zh: '入金 RA+：輸入金額，把零用金放進抽屜', ja: '入金：釣銭準備金を入れる', en: 'RA+: key in an amount to put it in the drawer' },
  PO: { zh: '出金 PO−：輸入金額，從抽屜拿錢出去', ja: '出金：ドロアから支払う', en: 'PO−: key in an amount to pay it out of the drawer' },
  CHECK: { zh: '支票結帳：收支票，抽屜打開', ja: '小切手で締める', en: 'CHECK: paid by check, the drawer opens' },
  CHARGE: { zh: '簽帳結帳：記帳，抽屜不開', ja: '掛売りで締める（ドロアは開かない）', en: 'CHARGE: put on account, the drawer stays shut' },
  SUBTOTAL: { zh: '小計：顯示目前的總額', ja: '小計', en: 'SUBTOTAL: the total so far' },
  CASH: { zh: '現金結帳：輸入收到的錢再按，顯示找零、開抽屜、印收據；沒輸入就是剛好付清', ja: '現計：預り金を入れて押すとお釣り表示・ドロア・レシート', en: 'CASH: key in what they gave, then this: the change, the drawer, a receipt. With nothing keyed in, paid exactly' },
  MODE: { zh: '模式鎖（點一下轉到下一格）：OFF 關機／REG 營業／X 看今日營業額／Z 結算並歸零', ja: 'モードキー：OFF／REG 登録／X 点検／Z 精算', en: 'Mode key (click to turn it): OFF / REG selling / X today’s takings / Z close the day, back to zero' },
  DRAWER_KEY: { zh: '抽屜鑰匙（點一下轉）：直的是開鎖，橫的是上鎖，上鎖時抽屜打不開', ja: 'ドロアの鍵：横にすると施錠、開かなくなる', en: 'Drawer key (click to turn it): upright is unlocked, sideways is locked and the drawer won’t open' },
}
/** the departments' names (game/money/register's DEPTS) in the page's language */
const DEPT_NAMES: Record<string, [ja: string, en: string]> = { 燒烤: ['焼き物', 'Grill'], 飲料: ['飲み物', 'Drinks'], 定食: ['定食', 'Set meals'], 小菜: ['小鉢', 'Small plates'] }
/** a key's help, in the language, with a department's name and price put in */
export function keyHelp(id: string, lang: Lang, dept?: { name: string; price: string }) {
  const h = KEY_HELP[/^D\d$/.test(id) ? 'DEPT' : id]
  if (!h) return ''
  return h[lang].replace('{name}', (lang === 'zh' ? undefined : DEPT_NAMES[dept?.name ?? '']?.[lang === 'ja' ? 0 : 1]) ?? dept?.name ?? '').replace('{price}', () => dept?.price ?? '')
}

// What the sink and its washer say pointed at (item 1059, the owner's 「沒翻譯好，且文字太長」 over the sink's tag in the English game: six
// lines of Chinese, the basin's water and plug, the next step, how the washing goes on and two pieces of advice). Short now: what it is
// on one line, the one thing to do next on another; each line one of data/tipText's, so it's shown in the page's language (ui/HoverTip's
// tipIn). Moved here out of the sink's 3D (shops/grill/kitchen/Sink), pure, to be tried in tests/bdd/sink-tips.
import { basinSays } from './sinkWater'
import { DRYER_CAP, dryerPhase, playerLoad, type Dryer } from './plates'
import { HAND_STEP_SAYS, type HandStep } from './handWash'

/** the basin pointed at: its water, its plug and the dirty plates in it on one line; who's at it or the next step on the next; the bowls
 * and chopsticks waiting in it for the washer (`ware`, ware's sinkWareSays) on a third, only while there are some */
export function basinHintOf(o: { water: number; plug: boolean; dirty: number; step: HandStep; boss: boolean; asked: boolean; ware: string }) {
  const state = `${basinSays(o.water, o.plug)}${o.dirty > 0 ? `・髒盤 ${o.dirty}` : ''}`
  const next = o.boss ? '老闆在洗' : o.asked ? '老闆忙完就來洗' : HAND_STEP_SAYS[o.step]
  return `${state}｜${next}${o.ware ? `｜等洗碗機：${o.ware}` : ''}`
}
/** the tap pointed at */
export const tapSays = (tap: boolean, washing: boolean) => (tap ? '點一下關水' : washing ? '正在洗碗；點一下也能自己開水' : '點一下開水')
/** the plug pointed at */
export const plugSays = (plug: boolean) => (plug ? '塞著，可以蓄水｜點一下拔開放水' : '拔開，水會流掉｜點一下塞上')
/** the washer's door pointed at, as it is now (`manual`: the player's own load, its door held open for it) */
export function doorSays(d: Dryer & { manual: boolean }) {
  const ph = dryerPhase(d), n = d.n
  if (ph === 'washing') return `洗碗中⋯⋯還要 ${Math.max(1, Math.ceil(d.left ?? 0))} 秒`
  if (ph === 'clean') return `洗好了 ${n} 個，外場會收走｜${d.manual ? '點一下關門' : '點一下開門'}`
  if (d.manual) return n > 0 ? `裡面 ${n} 個髒盤｜拖髒盤子進來，點一下關門洗` : '拖髒盤子進來｜點一下關門'
  return `點一下開門，把髒盤子拖進去${n ? `｜裡面 ${n} 個` : ''}`
}
/** the washer's basket pointed at (`open`: how far its door's open, 0 shut .. 1; `dirty`: the plates waiting in the sink) */
export function rackSays(dirty: number, d: Dryer & { manual: boolean; open: number }) {
  if (!d.manual && d.open < 1) return '先開機門'
  const k = playerLoad(dirty, d)
  if (k > 0) return `把髒盤子拖進來｜點一下一次放 ${k} 個`
  if (dryerPhase(d) === 'clean') return '洗好的要先拿出來'
  if (d.n >= DRYER_CAP) return `放滿了 ${DRYER_CAP} 個`
  return '流理台沒有髒盤子'
}

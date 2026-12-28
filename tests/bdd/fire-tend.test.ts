import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BUSY_AT, BUSY_LOW, BUSY_WAIT_S, clearWait, COAL_COMES_S, COAL_WAIT_S, coalStep, coalTakesRound, FIRE_LOW, coalAwaited, coalPace, fireCall, fireLow, HOT_S, ownerCoal, roastRate, ownersCoal, coalMarkOf, keptRate, KINDLED_BY, KINDLING, laidBy, lightStep, lightTo, LIT, LIGHT_AT } from '@/game/kitchen/fireTend'
import { seenStep } from '@/game/kitchen/chefFlow'
import { PULL_LEAST, ROAST_STAGES } from '@/data/menu'
import { CHARCOAL_BOOST } from '@/game/money/economy'
import { COAL_PER_ADD } from '@/game/kitchen/coalPile'

/** a small kitchen with nobody in to keep the fire, on the game's own rules: how far done what's on the fire is (of its roasting time) and how far each was
 * as it came off, what waits on the board, the clock (ms, the game's), since when the owner's been asked for the charcoal, how long he's off at it still (s),
 * and what's become of it: put on since he was asked, thrown in by hand, what was on the fire as he left it (null: he's not been) */
type Kitchen = { fire: number; on: number[]; board: number; ms: number; since: number; ask: number; gone: number; off: number[]; put: number; tossed: number; left: number | null }
const kitchen = (o: Partial<Kitchen>): Kitchen => ({ fire: 0.3, on: [], board: 0, ms: 0, since: 0, ask: 0, gone: 0, off: [], put: 0, tossed: 0, left: null, ...o })
/** a frame of it, `dt` s of the game's on (0: stopped): the owner's errand every frame, the grill's round every 0.8 s, one thing done in each */
function frame(k: Kitchen, dt: number) {
  k.ms += seenStep(dt * 1000)
  k.on = k.on.map((r) => r + (dt * roastRate(k.fire)) / 30)
  if (k.gone > 0 && (k.gone -= dt) <= 0) { k.gone = 0; k.fire += CHARCOAL_BOOST; k.ask = 0 }
  const his = ownerCoal({ asked: k.ask > 0, able: k.gone <= 0, other: false, open: true, over: k.on.length, hands: false })
  if (his === 'go') { k.left = k.on.length; k.gone = 15 }
  k.since += dt
  if (k.since < 0.8) return
  k.since = 0
  const away = k.gone > 0, call = fireCall({ fire: k.fire, tender: false, want: null, hotFor: 0, askedFor: 0, coming: away })
  let clear = away || his !== 'no'
  if (call === 'drop-coal') {
    const step = coalStep(call, { room: true, left: 40, able: !away, there: !away, fire: k.fire, waited: k.ask ? (k.ms - k.ask) / 1000 : 0 })
    if (step === 'owner') { k.ask ||= Math.max(1, k.ms); clear = true } else k.ask = 0
    if (coalTakesRound(step)) { k.fire += CHARCOAL_BOOST; k.tossed++; return }
  }
  const done = k.on.findIndex((r) => r >= PULL_LEAST)
  if (done >= 0) k.off.push(...k.on.splice(done, 1))
  else if (k.board && !clear) { k.board--; k.on.push(0); k.put++ }
}
/** `s` seconds of it, or till `until` */
const run = (k: Kitchen, s: number, until = () => false) => { for (let t = 0; t < s && !until(); t += 0.05) frame(k, 0.05) }
const BURNT = ROAST_STAGES.find((x) => x.key === 'done')!.until

feature('三廚顧火', () => {
  scenario('火弱時叫三廚拿炭，等他倒進爐裡', ({ given, when, then }) => {
    given('營業中、三廚在、火剩 0.3', (w) => { w.s = { fire: 0.3, tender: true, want: null, hotFor: 0, askedFor: 0 } })
    then('叫他拿炭', (w) => { expect(fireCall(w.s)).toBe('ask-coal') })
    when('已經叫了', (w) => { w.s.want = 'coal'; w.s.askedFor = 5 })
    then('灶台不自己加，等他', (w) => { expect(fireCall(w.s)).toBe('wait') })
  })
  scenario('火快熄了，三廚還在忙別的太久，主廚自己加', ({ given, then }) => {
    given(`叫了炭 ${COAL_WAIT_S + 1} 秒還沒來，火剩 0.1`, (w) => { w.s = { fire: 0.1, tender: true, want: 'coal', hotFor: 0, askedFor: COAL_WAIT_S + 1 } })
    then('主廚自己丟一把', (w) => { expect(fireCall(w.s)).toBe('drop-coal') })
  })
  scenario('火太旺一陣子，叫三廚灑水退火', ({ given, then, but }) => {
    given(`火很旺已經 ${HOT_S + 1} 秒`, (w) => { w.s = { fire: 0.95, tender: true, want: null, hotFor: HOT_S + 1, askedFor: 0 } })
    then('叫他舀水', (w) => { expect(fireCall(w.s)).toBe('ask-water') })
    but('剛旺起來還不用', (w) => { expect(fireCall({ ...w.s, hotFor: 2 })).toBe('none') })
  })
  // (item 207, the owner's: 「大火侯的炭火可以烤得快…你要負責制定一套流暢的流程」: the fire was let fall to 0.35 before any charcoal went on,
  // and ran at half its strength all evening, so everything took twice as long)
  scenario('廚房忙的時候火顧得比較旺', ({ given, then, and }) => {
    given(`火上與等著上火的串有 ${BUSY_AT} 串以上`, (w) => { w.busy = BUSY_AT })
    then(`火掉到 ${BUSY_LOW} 以下就加炭（閒的時候是 ${FIRE_LOW}）`, (w) => {
      expect(fireLow(w.busy)).toBe(BUSY_LOW)
      expect(fireLow(1)).toBe(FIRE_LOW)
      expect(BUSY_LOW).toBeGreaterThan(FIRE_LOW)
    })
    and(`忙的時候三廚 ${BUSY_WAIT_S} 秒還沒拿炭來，主廚自己丟一把（不等到火快熄）`, () => {
      expect(fireCall({ fire: 0.5, tender: true, want: 'coal', hotFor: 0, askedFor: BUSY_WAIT_S + 1, low: fireLow(BUSY_AT) })).toBe('drop-coal')
      expect(fireCall({ fire: 0.5, tender: true, want: 'coal', hotFor: 0, askedFor: BUSY_WAIT_S - 1, low: fireLow(BUSY_AT) })).toBe('wait')
    })
    and('火剩 0.5、廚房忙：叫三廚拿炭', () => {
      expect(fireCall({ fire: 0.5, tender: true, want: null, hotFor: 0, askedFor: 0, low: fireLow(BUSY_AT) })).toBe('ask-coal')
      expect(fireCall({ fire: 0.5, tender: true, want: null, hotFor: 0, askedFor: 0, low: fireLow(0) })).toBe('none')
    })
  })
  scenario('火越弱、店裡越忙，加炭的動作越快', ({ given, then, and }) => {
    given('營業中', () => {})
    then('火弱到烤不熟：最快', () => { expect(coalPace(true, FIRE_LOW - 0.1, FIRE_LOW)).toBe('low'); expect(coalPace(true, 0, BUSY_LOW)).toBe('low') })
    and('火還夠、廚房忙：快一點；不忙：慢慢來', () => { expect(coalPace(true, 0.5, BUSY_LOW)).toBe('busy'); expect(coalPace(true, 0.5, FIRE_LOW)).toBe('easy') })
    and('打烊時老闆自己烤一尾：不趕', () => { expect(coalPace(false, 0, FIRE_LOW)).toBe('easy') })
  })
  // (item 1832: a stick at a time with the irons takes a while: the owner tossing his own handful in over the third cook on his way with it put twice as
  // much on, out of thin air)
  scenario('有人正拿火鋏加炭、或雇了人顧火，灶台等他，主廚不會隔空再丟一把', ({ given, then, and, but }) => {
    given('叫了炭很久，火剩 0.3', (w) => { w.s = { fire: 0.3, tender: true, want: 'coal', hotFor: 0, askedFor: COAL_COMES_S + 30, low: fireLow(BUSY_AT) } })
    then('正在加：等他加完', (w) => { expect(fireCall({ ...w.s, coming: true })).toBe('wait'); expect(fireCall({ ...w.s, fire: 0.02, coming: true })).toBe('wait') })
    and('沒有人可以叫、老闆自己正在加：也不會再丟', (w) => { expect(fireCall({ ...w.s, tender: false, want: null, coming: true })).toBe('wait') })
    and('雇的人手上有事晚到：火還沒快熄就一直等', () => { expect(coalAwaited(0.3, COAL_COMES_S * 5)).toBe(true); expect(coalAwaited(0.02, COAL_WAIT_S)).toBe(true) })
    but(`火快熄了、等了 ${COAL_COMES_S} 秒還沒人來：不再等`, (w) => {
      expect(coalAwaited(0.02, COAL_COMES_S + 1)).toBe(false)
      expect(fireCall({ ...w.s, fire: 0.02, coming: false })).toBe('drop-coal')
    })
    and('火夠旺了，有人在加也不用再叫', (w) => { expect(fireCall({ ...w.s, fire: 0.9, coming: true })).toBe('none') })
  })
  // (item 1832, found by its review: with nobody left to keep the fire the grill's round stopped at asking the owner for charcoal, so what was on the fire was
  // never taken off; he waited for it to be clear before he went; and the second cook was kept from it for him: all three waited, and it burnt)
  scenario('顧火的人走了、火又弱了：老闆要去夾炭只是先記著，火上烤好的照樣取下，清空了他才去', ({ given, when, then, and }) => {
    given('火剩 0.3，火上有 4 串、料理台上還有 2 串等著，沒有人顧火', (w) => { w.k = kitchen({ on: [0.9, 0.7, 0.4, 0.1], board: 2 }) })
    when('灶台照樣一輪一輪做下去，到老闆出發', (w) => { run(w.k, 120, () => w.k.left !== null) })
    then('4 串都取下來了，沒有一串烤焦', (w) => { expect(w.k.off).toHaveLength(4); for (const r of w.k.off) expect(r).toBeLessThan(BURNT) })
    and('這中間沒有放新的上去，也沒有人隔空丟炭', (w) => { expect(w.k.put).toBe(0); expect(w.k.tossed).toBe(0) })
    and('他走的時候火上是空的', (w) => { expect(w.k.left).toBe(0) })
    when('他夾完炭回來', (w) => { run(w.k, 60) })
    then('火起來了，等著的 2 串接著上火', (w) => { expect(w.k.fire).toBeGreaterThan(FIRE_LOW); expect(w.k.put).toBe(2) })
  })
  scenario('老闆還在等火上清空，二廚有空了：讓二廚去，火上照常放新的', ({ given, then, and }) => {
    given('老闆被叫去夾炭，火上還有 2 串', (w) => { w.s = { asked: true, able: true, other: false, open: true, over: 2, hands: false } })
    then('他先等火上清空', (w) => { expect(ownerCoal(w.s)).toBe('clear') })
    and('二廚已經走過去了：他不用去，也不擋著不放新的', (w) => { expect(ownerCoal({ ...w.s, other: true })).toBe('no') })
    and('他自己走不開（在外面點石燈籠、在洗碗）：也不擋', (w) => { expect(ownerCoal({ ...w.s, able: false })).toBe('no') })
    and('手上的事做完、火上清空了才走', (w) => { expect(ownerCoal({ ...w.s, over: 0, hands: true })).toBe('clear'); expect(ownerCoal({ ...w.s, over: 0 })).toBe('go') })
  })
  scenario('火快熄了，火上的一直烤不熟：不會等到天荒地老，從站的地方丟一把', ({ given, when, then, and }) => {
    given('火剩 0.05，剛放上去 3 串', (w) => { w.k = kitchen({ fire: 0.05, on: [0, 0, 0] }) })
    when(`過了 ${COAL_WAIT_S} 秒多一點`, (w) => { run(w.k, COAL_WAIT_S + 2) })
    then('他沒有丟下火上的串走開，炭丟進去了，火起來了', (w) => { expect(w.k.left).toBe(null); expect(w.k.tossed).toBe(1); expect(w.k.fire).toBeGreaterThan(0.2) })
    and('火還沒那麼弱時多等一會', () => { expect(clearWait(0.3)).toBe(COAL_COMES_S); expect(clearWait(0.05)).toBe(COAL_WAIT_S) })
  })
  scenario('等老闆去夾炭的時間照遊戲裡的時間算：暫停、開發者模式、切到別的分頁都不算', ({ given, when, then }) => {
    given('火快熄了，剛叫老闆去夾炭，火上還有串', (w) => { w.k = kitchen({ fire: 0.05, on: [0, 0] }); run(w.k, 2) })
    when('停下來十分鐘，再切到別的分頁十分鐘才回來', (w) => { for (let i = 0; i < 6000; i++) frame(w.k, 0); w.k.ms += seenStep(600_000); w.k.since = 1; frame(w.k, 0) })
    then('他還在等火上清空，沒有以為等太久而丟一把', (w) => { expect(w.k.ask).toBeGreaterThan(0); expect(w.k.tossed).toBe(0) })
  })
  scenario('炭加不了的時候（炭床滿了、炭用完了、爐前沒有人）：廚房不停下來，火上的照常顧', ({ given, then, and }) => {
    given('火弱了要加炭', (w) => { w.s = { room: true, left: 20, able: false, there: true, fire: 0.3, waited: 0 } })
    then('沒有一種會讓灶台停在那裡', (w) => {
      for (const [s, step] of [[{ room: false }, 'full'], [{ left: 0 }, 'out'], [{ there: false }, 'away'], [{ able: true }, 'owner']] as const) {
        expect(coalStep('drop-coal', { ...w.s, ...s })).toBe(step)
        expect(coalTakesRound(step)).toBe(false)
      }
      expect(coalTakesRound(coalStep('ask-coal', w.s))).toBe(false)
    })
    and('只有他自己丟一把，才是那一輪做的事', (w) => { expect(coalStep('drop-coal', w.s)).toBe('toss'); expect(coalTakesRound('toss')).toBe(true) })
  })
  scenario('大火烤得快', ({ then, and }) => {
    then('火力 0.7 烤的速度是 0.4 的 1.6 倍以上', () => { expect(roastRate(0.7) / roastRate(0.4)).toBeGreaterThan(1.6) })
    and('滿火是兩倍半以上的快（跟火力 0.5 比）', () => { expect(roastRate(1) / roastRate(0.5)).toBeGreaterThan(2.5) })
    and('快熄的炭還是會慢慢烤', () => { expect(roastRate(0.1)).toBeGreaterThan(0.3) })
    // (item 1943: nothing cooks over charcoal that isn't lit; and what's still to go on's reckoned by a fire coming back)
    and('沒點著的炭烤不了東西；估時間時照快點起來的火算，不會變成永遠烤不完', () => { expect(roastRate(0)).toBe(0); expect(keptRate(0)).toBeGreaterThan(0) })
  })
  scenario('沒有人可以叫（閉店或沒有三廚）：火弱就自己加炭，火旺不管', ({ given, then, and }) => {
    given('沒有三廚', (w) => { w.s = { fire: 0.3, tender: false, want: null, hotFor: 0, askedFor: 0 } })
    then('火弱時自己加', (w) => { expect(fireCall(w.s)).toBe('drop-coal') })
    and('火旺時不灑水', (w) => { expect(fireCall({ ...w.s, fire: 0.98, hotFor: 30 })).toBe('none') })
  })
  scenario('只有一位廚師時，老闆手上沒事就自己加炭', ({ given, then, and, but }) => {
    const s = { lone: true, out: false, able: true, food: 0, taken: false, low: true }
    given('沒有三廚，廚師要備料、穿串、擺盤', () => undefined)
    then('剛開店，火上和旁邊都沒有東西：炭由老闆自己加，廚師去備料', () => expect(ownersCoal(s)).toBe(true))
    and('火還不夠烤，老闆已經去拿炭了，廚師把串送來也讓老闆做完', () => expect(ownersCoal({ ...s, out: true, able: false, food: 3 })).toBe(true))
    but('火夠烤了就回來先把串放上去', () => expect(ownersCoal({ ...s, out: true, able: false, food: 3, low: false })).toBe(false))
    and('單子再多，火還能烤就不叫廚師去加，太弱了才叫', () => { expect(coalMarkOf({ lighting: false, lone: true, own: false, load: 9 })).toBe(FIRE_LOW); expect(coalMarkOf({ lighting: false, lone: false, own: false, load: 9 })).toBe(BUSY_LOW) })
    but('火上或旁邊有東西等著烤，老闆走不開，還是廚師來', () => expect(ownersCoal({ ...s, food: 1 })).toBe(false))
    and('老闆不在火旁、或已經有人在加，也不找老闆', () => { expect(ownersCoal({ ...s, able: false })).toBe(false); expect(ownersCoal({ ...s, taken: true })).toBe(false) })
    and('有三廚在，炭一直是三廚的事', () => expect(ownersCoal({ ...s, lone: false })).toBe(false))
  })
  scenario('開店前老闆先把火生好', ({ given, then, and, but }) => {
    const s = { minute: LIGHT_AT, crew: true, fire: 0, done: false }
    given('今晚有人上班，離開店還有七十分鐘，炭還是冷的', () => undefined)
    then('老闆開始生火，加到比忙的時候要的還多一點', () => { expect(lightTo(s)).toBe(LIT); expect(LIT).toBeGreaterThan(BUSY_LOW) })
    and('快轉到開店前半小時才開始也一樣', () => expect(lightTo({ ...s, minute: 16 * 60 })).toBe(LIT))
    but('下午還早，或炭已經夠了，就不加', () => { expect(lightTo({ ...s, minute: LIGHT_AT - 1 })).toBe(0); expect(lightTo({ ...s, fire: LIT })).toBe(0) })
    and('一天只生一次火，之後燒掉一點也不再補', () => expect(lightTo({ ...s, fire: LIT - 0.1, done: true })).toBe(0))
    and('還沒請人的新店，火留給玩家自己生', () => expect(lightTo({ ...s, crew: false })).toBe(0))
  })
  // (item 2025: his bed was done by a quarter to three, and nothing on it till twenty past)
  scenario('鹽床一整理好就接著疊炭塔，不空等；點火還是等到生火的時間', ({ given, then, and, but }) => {
    const s = { minute: LIGHT_AT - 35, crew: true, made: true, bed: true, to: LIT, laid: 0, red: 0, more: true }
    given('下午兩點四十五分，老闆剛整理好鹽床', () => undefined)
    then('馬上開始疊', () => { expect(lightTo({ minute: s.minute, crew: true, fire: 0, done: false, made: true })).toBe(LIT); expect(lightStep(s)).toBe('lay') })
    and('疊好了、時間還沒到：黑黑的立在那裡，先不點', () => expect(lightStep({ ...s, laid: KINDLING })).toBe('none'))
    and('時間一到就點', () => expect(lightStep({ ...s, minute: LIGHT_AT, laid: KINDLING })).toBe('torch'))
    but('玩家自己生了火在試烤：不去加炭', () => expect(lightStep({ ...s, laid: 8, red: 5 })).toBe('none'))
    and('還沒整理：照樣等到生火的時間', () => { expect(lightTo({ minute: s.minute, crew: true, fire: 0, done: false })).toBe(0); expect(lightStep({ ...s, made: false })).toBe('none') })
  })
  // (item 1943, the owner's 「木炭放下去，連噴燈都沒用就燃了?」)
  scenario(`開店前生火照真的來：先鋪 ${KINDLING} 根黑炭，拿噴燈點，紅了再往上加`, ({ given, then, and, but }) => {
    const s = { minute: LIGHT_AT, crew: true, to: LIT, laid: 0, red: 0, more: true }
    given('今晚有人上班，爐子是冷的', () => undefined)
    then('先鋪炭', () => { expect(lightStep(s)).toBe('lay'); expect(lightStep({ ...s, laid: KINDLED_BY - 1 })).toBe('lay') })
    and('鋪夠了，一根都還沒紅：拿噴燈去點', () => expect(lightStep({ ...s, laid: KINDLING })).toBe('torch'))
    and('只差幾根、不到一趟搬的量：不再去搬，直接點', () => { expect(KINDLING - KINDLED_BY).toBeLessThan(COAL_PER_ADD.min); expect(lightStep({ ...s, laid: KINDLED_BY })).toBe('torch') })
    and('有炭紅了：再往上加，加的炭靠下面的紅炭引燃', () => expect(lightStep({ ...s, laid: KINDLING, red: 2 })).toBe('lay'))
    and('加到夠了就停', () => expect(lightStep({ ...s, to: 0, laid: 24, red: 20 })).toBe('none'))
    but('炭箱空了：有幾根點幾根', () => expect(lightStep({ ...s, laid: 5, more: false })).toBe('torch'))
    and('玩家自己先鋪滿了、火力夠了但沒點：老闆還是會去點', () => expect(lightStep({ ...s, to: 0, laid: 24 })).toBe('torch'))
    and('還沒到生火的時間、或沒有員工：不碰玩家放的炭', () => { expect(lightStep({ ...s, minute: LIGHT_AT - 1, laid: 20 })).toBe('none'); expect(lightStep({ ...s, crew: false, laid: 20 })).toBe('none') })
  })
  scenario('按「隔天」直接到下午四點：這段時間他鋪好的炭已經在爐上，是黑的，等著點', ({ then, and }) => {
    then(`四點時 ${KINDLING} 根都鋪好了`, () => expect(laidBy(16 * 60)).toBe(KINDLING))
    and('剛開始生火的時候一根都還沒有', () => { expect(laidBy(LIGHT_AT)).toBe(0); expect(laidBy(LIGHT_AT - 60)).toBe(0) })
    and('一根一根慢慢多', () => { for (let m = LIGHT_AT; m < 16 * 60; m++) expect(laidBy(m + 1) - laidBy(m)).toBeLessThanOrEqual(1) })
  })
})

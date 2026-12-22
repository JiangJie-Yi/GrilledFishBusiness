import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { laneClearOf, laneWaits } from '@/game/staff/storeLane'
import { KIT, WALL_OUT } from '@/shops/grill/bar'
import { HOOKS } from '@/shops/grill/guestbar/cloths'
import { STAFF_SCALE } from '@/shops/grill/guestbar/fixedSizes'
import { BROOM_HOLD, CARRY_L, CARRY_L_IN, CARRY_R, CARRY_R_IN, CARRY_UP, PAN_HOLD, PAN_TIP, TOOL_K } from '@/scene/people/cleanTools'
import { turnClear } from '@/shops/grill/staff/commuteWalk'
import { WAIST } from '@/scene/props/clothShapes'

const MARK = 2.2, DT = 1 / 30
/** the stock keeper on his way back to his place (`left` from it) as one of the floor's staff gets to the doorway after `comes` seconds: in once the lane's
 * clear of him, `stays` seconds in there. How long each of them waited, whether the two were ever in there at once, how long it took him */
function meet({ left, comes, stays }: { left: number; comes: number; stays: number }) {
  let t = 0, inFrom = -1, outAt = Infinity, theyWait = 0, heWaits = 0, both = false
  for (; t < 60 && (left > 0 || t < outAt); t += DT) {
    const there = t >= comes && t < outAt
    if (there && inFrom < 0) {
      // (he's at his place: stepped aside, they go by him)
      if (laneClearOf(left, MARK) || left <= 0) { inFrom = t; outAt = t + stays } else theyWait += DT
    }
    if (left > 0) { if (laneWaits(left, DT, MARK, there)) heWaits += DT; else left = Math.max(0, left - DT) }
    if (inFrom >= 0 && t < outAt && left > 0 && left < MARK) both = true
  }
  return { theyWait, heWaits, both, t }
}

feature('倉庫的窄道一次只過一個人：倉管與外場互相讓（第 1407 項）', () => {
  scenario('倉管在外面倒垃圾：外場不用等他回來就能進倉庫', ({ given, when, then }) => {
    let far = 0, r: ReturnType<typeof meet>
    given('倉管離倉庫還很遠', () => { far = 20 })
    when('外場到了倉庫門口', () => { r = meet({ left: far, comes: 0, stays: 4 }) })
    then('直接進去', () => { expect(r.theyWait).toBeLessThan(0.1) })
  })
  scenario('倉管回來時外場在裡面：在門旁等他出來，兩人不擠在一起', ({ when, then, and }) => {
    let r: ReturnType<typeof meet>
    when('倉管走到門旁，外場剛進去', () => { r = meet({ left: MARK + 1, comes: 0.5, stays: 4 }) })
    then('外場沒有等', () => { expect(r.theyWait).toBeLessThan(0.1) })
    and('倉管在門旁等到他出來', () => { expect(r.heWaits).toBeGreaterThan(3); expect(r.heWaits).toBeLessThan(4) })
    and('兩人沒有同時在窄道裡', () => { expect(r.both).toBe(false) })
  })
  scenario('倉管已經走過門旁：他先進去站到旁邊，外場在門口等一下', ({ when, then, and }) => {
    let r: ReturnType<typeof meet>
    when('倉管正要走進門，外場才到', () => { r = meet({ left: MARK - 0.3, comes: 0, stays: 4 }) })
    then('倉管不停在門口', () => { expect(r.heWaits).toBe(0) })
    and('外場等的時間不超過他走到位子', () => { expect(r.theyWait).toBeGreaterThan(1); expect(r.theyWait).toBeLessThan(MARK) })
    and('兩人沒有同時在窄道裡走', () => { expect(r.both).toBe(false) })
  })
  scenario('裡面沒有人：倉管回來不停', ({ when, then }) => {
    let r: ReturnType<typeof meet>
    when('外場很久以後才來', () => { r = meet({ left: 5, comes: 30, stays: 4 }) })
    then('一路走回位子', () => { expect(r.heWaits).toBe(0) })
  })
})

/** (item 1820) the lane's two sides in the stock room's frame (x in from the shop wall's face): the plinth under the fridges, the cartons' front, as drawn;
 * its middle as it's walked (GuestBar3D's LANE_MID); a body's half width and its belly's front, the pan's half width and how far in front of its pole's
 * hand its near edge is, the mop's head's half width (crewServer.glb, cleantools.glb, at the size they're drawn); how high the plinth is */
const PLINTH = WALL_OUT + 0.004, CARTONS = 0.74, MIDDLE = 0.467, BODY = 0.216, PAN = 0.127, PAN_ON = 0.043, MOP = 0.083, PLINTH_H = 0.193
/** the ways they face in there: along it to its far end, to the stock, out to the doorway */
const FAR = 0, STOCK = Math.PI / 2, OUT = Math.PI
/** turned from one way to another (GuestBar3D's, a frame at a time): how near they came to facing the stock, how far round they went, how long it took */
function turned(from: number, to: number) {
  let y = from, near = Infinity, went = 0, s = 0
  const off = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
  while (off(y, to) > 0.05 && s < 5) { const was = y; y = turnClear(y, to, STOCK, DT); went += Math.abs(y - was); near = Math.min(near, off(y, STOCK)); s += DT }
  return { near, went, s }
}

feature('倉庫的走道一個人寬：站著、走過都不碰到兩邊的貨（第 1820 項）', () => {
  scenario('拿掃把、擰拖把、拿抹布的人站在走道中間，不站進紙箱裡', ({ then, and }) => {
    const places = { 掃把與畚箕: KIT.spot.x, 拖把: KIT.mopSpot.x, 抹布: HOOKS.spot.x }
    then('身體離紙箱至少 2 公分', () => { for (const [n, x] of Object.entries(places)) expect(CARTONS - (x + BODY), n).toBeGreaterThan(0.02) })
    and('離冰箱下的木檻也至少 2 公分', () => { for (const [n, x] of Object.entries(places)) expect(x - BODY - PLINTH, n).toBeGreaterThan(0.02) })
  })
  scenario('拿著長柄畚箕、拖把走過走道：端在身前，兩邊都碰不到', ({ given, then, and }) => {
    const side = Math.min(CARTONS - MIDDLE, MIDDLE - PLINTH)
    given('平常提在身側，比走道還寬', () => { expect(-CARRY_L.x * STAFF_SCALE + PAN).toBeGreaterThan(side); expect(CARRY_R.x * STAFF_SCALE + MOP).toBeGreaterThan(side) })
    then('進了走道就收到身前，兩側都在走道裡', () => {
      expect(-CARRY_L_IN.x * STAFF_SCALE + PAN).toBeLessThan(side)
      expect(CARRY_R_IN.x * STAFF_SCALE + MOP).toBeLessThan(side)
    })
    and('也不插進自己的腳：畚箕、拖把頭在肚子前面', () => {
      expect(CARRY_L_IN.z * STAFF_SCALE + PAN_ON).toBeGreaterThan(BODY)
      expect(Math.hypot(CARRY_R_IN.x, CARRY_R_IN.z) * STAFF_SCALE - MOP).toBeGreaterThan(BODY)
    })
    and('走到最裡面、要轉身的時候舉高，底下高過冰箱下的木檻', () => {
      expect((CARRY_L_IN.y + CARRY_UP - PAN_HOLD.y) * STAFF_SCALE).toBeGreaterThan(PLINTH_H + 0.02)
      expect((CARRY_R_IN.y + CARRY_UP - BROOM_HOLD) * STAFF_SCALE).toBeGreaterThan(PLINTH_H + 0.02)
    })
  })
  scenario('在最裡面轉身要走：從冰箱那側轉，手上的東西不掃過貨', ({ then, and }) => {
    then('從面向最裡面轉到面向門口，沒有一刻朝著貨那邊', () => { for (const a of [-0.06, 0, 0.06]) expect(turned(FAR, OUT + a).near, `${a}`).toBeGreaterThan(1.4) })
    and('身體斜向水桶的時候也一樣，只會離貨越來越遠', () => { expect(turned(0.92, OUT).near).toBeGreaterThan(STOCK - 0.92 - 0.01) })
    and('一秒內轉完，不拖拍', () => { expect(turned(0.92, OUT).s).toBeLessThan(1) })
    and('本來就面向貨的人（把飲料放回籃子），轉走時走近的那邊', () => { for (const a of [-0.2, 0, 0.2]) for (const to of [FAR, OUT]) expect(turned(STOCK + a, to).went, `${a}`).toBeLessThan(1.8) })
  })
  scenario('拿了抹布塞回腰間：邊塞邊轉向冰箱那側，手繞到腰後也不伸進紙箱', ({ given, then, and }) => {
    // (the hand, 0.048 round, on its way from before them (HOOK_BACK, 34 degrees round) to their waist: by how far round them it is, how far out at the
    // most (0.065 more than at the waist while it's up by their head, StaffFigure's offHead), how far toward the cartons once they've turned)
    const HAND = 0.048, least = (turned: number) => {
      let most = 0
      for (let a = 0.59; a <= WAIST.f.round; a += 0.02) most = Math.max(most, Math.sin(a - turned) * (WAIST.f.out + (a < 1.9 ? 0.065 : 0)) * STAFF_SCALE + HAND)
      return CARTONS - HOOKS.spot.x - most
    }
    given('站著不轉的話，手會伸進紙箱 9 公分', () => { expect(least(0)).toBeLessThan(-0.08) })
    then('轉過去以後，離紙箱至少 2 公分', () => { expect(least(HOOKS.turn)).toBeGreaterThan(0.02) })
    // (a headband's knot's ends hang 0.302 out behind their middle, 0.632 up, as measured in the room)
    const knot = (bow: number) => CARTONS - (HOOKS.spot.x + 0.302 - 0.632 * Math.sin(bow) * Math.sin(HOOKS.turn))
    and('背對紙箱的時候，人也往前傾一點：站直的話，頭巾的結會插進紙箱 4 公分', () => { expect(knot(0)).toBeLessThan(-0.04); expect(knot(HOOKS.bow)).toBeGreaterThan(0.003) })
  })
  scenario('畚箕裡的碎玻璃倒進桶子：畚箕口在桶口正上方，不插進地板，也不插進牆', ({ then, and }) => {
    const { can } = KIT, S = STAFF_SCALE, down = -PAN_HOLD.y, on = 0.1 * TOOL_K - PAN_HOLD.z
    /** the pan's mouth's lower edge tipped by `a`: over the floor, out from the wall (the can's hand's, less how far on from it) */
    const mouth = (a: number) => ({ up: can.h + can.hand.up + (down * Math.cos(a) - on * Math.sin(a)) * S, out: can.hand.back - (down * Math.sin(a) + on * Math.cos(a)) * S })
    then('倒的時候，畚箕口比桶緣高一點點', () => { const m = mouth(PAN_TIP); expect(m.up - can.h).toBeGreaterThan(0.003); expect(m.up - can.h).toBeLessThan(0.03) })
    and('而且在桶口裡面，離桶緣至少 1 公分', () => {
      const m = mouth(PAN_TIP)
      expect(m.out).toBeLessThan(can.back + can.side / 2 - 0.01)
      expect(m.out).toBeGreaterThan(can.back - can.side / 2 + 0.01)
    })
  })
})

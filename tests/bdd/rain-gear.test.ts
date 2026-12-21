import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import {
  COAT_COLOURS, COAT_OFF_S, COAT_ON_S, STAND_SLOTS, UMB_COLOURS, UMB_IN_S, coatOf, coatOffBeat, coatOnBeat, freeSlot, gearOf, newCoatPose,
  newUmbPose, umbInBeat, umbOutBeat, umbOutS, umbrellaOf, UMB_DOOR_S, UMB_HAND, UMB_TAKE_S, furledHold, turnOverY,
  umbFoldBeat, foldOf, FOLD_AT, FOLD_S, VINYL, eaveHoldS, visitorCoat, visitAhead, BAG_MEET, bagSwapK, bagSlideK,
} from '@/game/guests/rainGear'
import { DOOR_GROUND, DOOR_STOPS, doorStandY } from '@/game/world/doorGround'
import { dryAhead, type Weather } from '@/game/world/weather'
import { DOOR_LANE } from '@/shops/grill/bar'

const ids = Array.from({ length: 400 }, (_, i) => i + 1)

feature('客人的傘與雨衣（第 623 項第三段）', () => {
  scenario('下雨時進門的客人帶傘或穿雨衣；提公事包的不穿雨衣', ({ then, and }) => {
    then('不下雨就什麼都沒有', () => { for (const id of ids) expect(gearOf(id, 0, false)).toBe(null) })
    // (item 1764, the owner's 「下雨天人在外面應該要撐傘」)
    and('下雨時傘最多，雨衣其次，沒有人什麼都沒帶', () => {
      const g = ids.map((id) => gearOf(id, 1, false))
      const n = (k: string | null) => g.filter((x) => x === k).length
      expect(n('umbrella')).toBeGreaterThan(n('coat'))
      expect(n('coat')).toBeGreaterThan(0)
      expect(n(null)).toBe(0)
    })
    and('提公事包的人改帶傘', () => { for (const id of ids) expect(gearOf(id, 1, true)).not.toBe('coat') })
  })

  scenario('每個人的傘色、雨衣色固定；小朋友穿黃色雨衣', ({ then, and }) => {
    then('同一位客人每次一樣，五種傘色都有人用', () => {
      expect(umbrellaOf(77)).toBe(umbrellaOf(77))
      const seen = new Set(ids.map((id) => umbrellaOf(id)))
      expect(seen.size).toBe(UMB_COLOURS.length)
    })
    and('小朋友一律黃色，大人不穿黃色', () => {
      const yellow = COAT_COLOURS.findIndex((c) => c.name === 'yellow')
      for (const id of ids) {
        expect(coatOf(id, true)).toBe(yellow)
        expect(coatOf(id, false)).not.toBe(yellow)
      }
    })
  })

  scenario('收起來的傘倒拿著走：傘尖在腳邊、離地一點點，不插進地板，也不插進前面那級石階（第 1431 項）', ({ then, and }) => {
    // (a grown-up, a grandmother, a child: how many of the bar's units one of their figure's own is; the umbrella 0.455 from its grip to its point, 0.02 round)
    const LONG = 0.455, held = [1, 0.93, 0.78].map((size) => { const k = 0.8227 * size; return { size, k, long: LONG / k, ...furledHold(LONG / k, 0.03 / k) } })
    then('大人、老奶奶、小孩都一樣：傘尖就在身體正中間的旁邊，不在前面，離地 0.03', () => {
      for (const h of held) {
        expect(UMB_HAND.z - h.long * Math.sin(h.back), `${h.size}`).toBeCloseTo(0, 5)
        expect((h.y - h.long * Math.cos(h.back)) * h.k, `${h.size}`).toBeCloseTo(0.03, 5)
      }
    })
    and('甩傘時手往下頓一下（0.035），傘尖還是碰不到地', () => { for (const h of held) expect((h.y - 0.035 - h.long * Math.cos(h.back)) * h.k).toBeGreaterThan(0) })
    and('傘身不切進他們自己的肚子（最寬的地方）', () => {
      // (their widest ring: 0.2157 round, 0.2453 up, a grown-up's, in the bar's units: tests/bdd/door-ground's RINGS)
      for (const h of held) {
        const up = 0.2453 * h.size, z = UMB_HAND.z * h.k - (h.y * h.k - up) * Math.tan(h.back)
        expect(Math.hypot(UMB_HAND.x * h.k, z), `${h.size}`).toBeGreaterThan(0.2157 * h.size + 0.02)
      }
    })
    and('在門口把傘倒過來，傘尖從前面兩級石階與門檻的上面掃過，不插進去', () => {
      const z0 = DOOR_LANE.wait + DOOR_STOPS.back, x = DOOR_LANE.x + 0.25
      for (const h of held) for (let k = 0; k <= 1; k += 0.01) {
        // (the hand from open over them, 0.86 up and 0.12 before them, and the umbrella's turn and its lean in over the head, as FolkFigure has them)
        const turn = (Math.PI + h.back) * k + 0.12 * (1 - k), out = LONG * Math.cos(0.32 * (1 - k))
        const z = z0 - (0.12 + (UMB_HAND.z - 0.12) * k) * h.k - out * Math.sin(turn), up = turnOverY(0.86, h.y, h.long, k) * h.k + out * Math.cos(turn)
        const under = DOOR_GROUND.find((s) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1)!.top
        expect(doorStandY(DOOR_LANE.x, z0, 'guest', h.size, 0, 0) + up - under, `${h.size} ${k.toFixed(2)}`).toBeGreaterThan(0)
      }
    })
  })

  scenario('傘架從第一格放起，拿走就空出來，滿了沒有位置', ({ then, and }) => {
    then('空的傘架放第一格', () => { expect(freeSlot(new Array(STAND_SLOTS).fill(false))).toBe(0) })
    and('前兩格有傘就放第三格', () => { expect(freeSlot([true, true, false, false])).toBe(2) })
    and('中間有人拿走，空出的那格先用', () => { expect(freeSlot([true, false, true])).toBe(1) })
    and('全滿沒有位置', () => { expect(freeSlot(new Array(STAND_SLOTS).fill(true))).toBe(-1) })
  })

  scenario('進門收傘：撐著傘到門口，收起、倒過來甩兩下；進門後在鞋櫃旁的傘架放好，再轉回來', ({ given, then, and }) => {
    given('一個姿勢', (w) => { w.p = newUmbPose() })
    then('剛到門口時傘是撐開的', (w) => { umbInBeat(0.2, w.p); expect(w.p.open).toBe(1); expect(w.p.flip).toBe(0); expect(w.p.inStand).toBe(false) })
    and('收傘的時候還沒放進傘架', (w) => { umbInBeat(1.0, w.p); expect(w.p.open).toBeLessThan(1); expect(w.p.inStand).toBe(false) })
    and('在門外的時間結束時傘已經收好、倒過來，手還沒伸出去：拿著走進門', (w) => {
      umbInBeat(UMB_DOOR_S, w.p)
      expect(w.p.open).toBe(0)
      expect(w.p.flip).toBe(1)
      expect(w.p.shake).toBe(0)
      expect(w.p.reach).toBe(0)
      expect(w.p.turn).toBe(0)
      expect(w.p.inStand).toBe(false)
    })
    and('伸手到傘架時傘已經收好、倒過來', (w) => {
      umbInBeat(UMB_IN_S - 0.6, w.p)
      expect(w.p.open).toBe(0)
      expect(w.p.flip).toBe(1)
      expect(w.p.reach).toBeGreaterThan(0.5)
      expect(w.p.turn).toBeGreaterThan(0.5)
    })
    and('最後傘在傘架裡，手和身體都轉回來', (w) => {
      umbInBeat(UMB_IN_S, w.p)
      expect(w.p.inStand).toBe(true)
      expect(w.p.reach).toBe(0)
      expect(w.p.turn).toBe(0)
    })
  })

  scenario('出門拿傘：在門內的傘架拿起來，拿著走出門；下雨到門外才撐開，沒下雨就拿著', ({ given, then, and }) => {
    given('一個姿勢', (w) => { w.p = newUmbPose() })
    then('一開始傘還在傘架裡', (w) => { umbOutBeat(0, true, w.p); expect(w.p.inStand).toBe(true) })
    and('拿到手以後先往上提出傘架', (w) => { umbOutBeat(0.7, true, w.p); expect(w.p.inStand).toBe(false); expect(w.p.lift).toBeGreaterThan(0.5) })
    and('在傘架旁的時間結束時傘收著、傘頭朝下，人轉回門口', (w) => {
      umbOutBeat(UMB_TAKE_S, true, w.p)
      expect(w.p.open).toBe(0)
      expect(w.p.flip).toBe(1)
      expect(w.p.turn).toBe(0)
      expect(w.p.reach).toBe(0)
      expect(w.p.inStand).toBe(false)
    })
    and('下雨：最後撐開、傘頭朝上', (w) => { umbOutBeat(umbOutS(true), true, w.p); expect(w.p.open).toBe(1); expect(w.p.flip).toBe(0); expect(w.p.turn).toBe(0) })
    and('沒下雨：收著拿在手上，傘頭朝下，也比較快', (w) => {
      umbOutBeat(umbOutS(false), false, w.p)
      expect(w.p.open).toBe(0)
      expect(w.p.flip).toBe(1)
      expect(umbOutS(false)).toBeLessThan(umbOutS(true))
    })
  })

  scenario('在玄關脫雨衣、摺好拿在手上；出門前再穿回去', ({ given, then, and }) => {
    given('一個姿勢', (w) => { w.p = newCoatPose() })
    then('脫：一開始還穿著', (w) => { coatOffBeat(0, w.p); expect(w.p.worn).toBe(true); expect(w.p.bundle).toBe(0) })
    and('脫：中途脫下來，手往兩邊', (w) => { coatOffBeat(0.47, w.p); expect(w.p.worn).toBe(false); expect(w.p.spread).toBeGreaterThan(0.5) })
    and('脫：最後摺好拿在左手', (w) => { coatOffBeat(COAT_OFF_S, w.p); expect(w.p.bundle).toBe(2); expect(w.p.fold).toBe(0) })
    and('穿：一開始拿在手上，最後穿好、手上沒東西', (w) => {
      coatOnBeat(0, w.p)
      expect(w.p.worn).toBe(false)
      expect(w.p.bundle).toBe(2)
      coatOnBeat(COAT_ON_S, w.p)
      expect(w.p.worn).toBe(true)
      expect(w.p.bundle).toBe(0)
    })
  })
})

// (item 1764, the owner's 「下雨天人在外面應該要撐傘」)
feature('沒帶傘進來、走的時候在下雨的客人（第 1764 項）', () => {
  scenario('走出門外，從包包拿出折疊傘、舉起來打開，打開了才走', ({ then, and }) => {
    then('拿出來以前手上沒有傘；拿出來時是收著、傘尖朝上', () => {
      const p = umbFoldBeat(FOLD_AT, newUmbPose())
      expect(p.open).toBe(0)
      expect(p.flip).toBe(0)
      expect(p.inStand).toBe(false)
    })
    and('慢慢打開，到 FOLD_S 全開', () => {
      let last = -1
      for (let t = FOLD_AT; t <= FOLD_S + 0.2; t += 0.05) { const o = umbFoldBeat(t, newUmbPose()).open; expect(o).toBeGreaterThanOrEqual(last); last = o }
      expect(umbFoldBeat(FOLD_S, newUmbPose()).open).toBe(1)
    })
    and('折疊傘不是透明塑膠傘（那是長傘）', () => { for (const id of ids) expect(foldOf(id)).not.toBe(VINYL) })
  })
  // (item 1764's second review: the bag had jumped from one side of them to the other in a frame, as the umbrella came out)
  scenario('提著外帶袋子的客人：傘拿出來以前，先把袋子遞到另一隻手', ({ given, then, and }) => {
    given('一個節拍的時鐘，每格 1/60 秒', (w) => { w.ts = Array.from({ length: 30 }, (_, i) => i / 60) })
    then('兩手先一起移到身前，會合時才換手；換手那一刻傘還沒拿出來', () => {
      expect(bagSwapK(0)).toBe(0)
      expect(bagSwapK(BAG_MEET)).toBe(1)
      expect(BAG_MEET).toBeLessThan(FOLD_AT)
      expect(bagSlideK(BAG_MEET)).toBe(0)
    })
    and('傘拿到手時兩手已經分開，袋子也滑到另一隻手的定位', () => {
      expect(bagSwapK(FOLD_AT)).toBe(0)
      expect(bagSlideK(FOLD_AT)).toBe(1)
    })
    and('整段連著動：先靠近再分開，袋子只往前滑，沒有一格來回', (w) => {
      const ks = (w.ts as number[]).map(bagSwapK), top = ks.indexOf(Math.max(...ks))
      for (let i = 1; i <= top; i++) expect(ks[i]).toBeGreaterThanOrEqual(ks[i - 1])
      for (let i = top + 1; i < ks.length; i++) expect(ks[i]).toBeLessThanOrEqual(ks[i - 1])
      const ss = (w.ts as number[]).map(bagSlideK)
      for (let i = 1; i < ss.length; i++) expect(ss[i]).toBeGreaterThanOrEqual(ss[i - 1])
    })
  })
})

feature('雨天離店：在屋簷下把傘打開，才走進雨裡（第 1764 項）', () => {
  scenario('從傘架拿長傘、出門時在下雨：在門外的屋簷下停下來開傘，停到整把打開', ({ given, then, and }) => {
    given('停在屋簷下的時間', (w) => { w.hold = eaveHoldS(true, true, false) })
    then('有停（不是邊走邊開、走到街上才開）', (w) => { expect(w.hold).toBeGreaterThan(0.5) })
    and('停完的那一刻傘已經整把打開、傘尖朝上', (w) => {
      const p = umbOutBeat(UMB_TAKE_S + w.hold, true, newUmbPose())
      expect(p.open).toBe(1)
      expect(p.flip).toBe(0)
    })
  })
  scenario('沒帶傘來、出門時在下雨：在屋簷下從包包拿出折疊傘打開', ({ given, then }) => {
    given('停在屋簷下的時間', (w) => { w.hold = eaveHoldS(false, false, true) })
    then('停完的那一刻折疊傘已經打開', (w) => { expect(umbFoldBeat(w.hold, newUmbPose()).open).toBe(1) })
  })
  scenario('沒下雨：不停，收著的傘拿著直接走', ({ then }) => {
    then('從傘架拿傘、沒下雨，停 0 秒', () => { expect(eaveHoldS(true, false, false)).toBe(0) })
  })
})

feature('雨天來拿外帶、外送的人穿雨衣（第 1764 項）', () => {
  scenario('下雨或快下雨時來的：整趟穿著雨衣（兩手要拿袋子、付錢，沒手撐傘）', ({ then, and }) => {
    then('每一位都有雨衣，顏色是大人的（不是兒童的黃色）', () => {
      for (const id of ids) { const c = visitorCoat(id, true); expect(c).toBeGreaterThanOrEqual(0); expect(c).not.toBe(2); expect(c).toBeLessThan(COAT_COLOURS.length) }
    })
    // (item 1764's review: what it does with the day's sky, not its numbers copied: a shower due at eight)
    and('打電話、用 app 訂的快好了才來，只看他在的那一小段；走進來點的要在店裡等現做，看得比較遠', () => {
      const shower = 20 * 60, w: Weather = { sky: 'cloudy', showers: [{ from: shower, to: shower + 100 }], hard: 1 }
      const coatAt = (minute: number, walkIn: boolean) => visitorCoat(7, !dryAhead(w, minute, visitAhead(walkIn)))
      // (three quarters of an hour before it: one walking in to wait for theirs is still there as it starts, one fetching theirs is gone)
      expect(coatAt(shower - 45, true)).toBeGreaterThanOrEqual(0)
      expect(coatAt(shower - 45, false)).toBe(-1)
      // (twenty minutes before it, both; two hours before it, neither)
      expect(coatAt(shower - 20, true)).toBeGreaterThanOrEqual(0)
      expect(coatAt(shower - 20, false)).toBeGreaterThanOrEqual(0)
      expect(coatAt(shower - 120, true)).toBe(-1)
      expect(visitAhead(true)).toBeGreaterThan(visitAhead(false))
    })
  })
  scenario('天氣好：不穿', ({ then }) => {
    then('沒有雨衣', () => { for (const id of ids) expect(visitorCoat(id, false)).toBe(-1) })
  })
})

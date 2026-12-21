import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { EAVE_Z, catchHoldS, outPastEave, rainCatch, wetNow } from '@/game/guests/eaveRain'
import {
  FOLD_AT, FOLD_AWAY_S, FOLD_BLACK, FOLD_S, UMB_COLOURS, UMB_TAKE_S, VINYL, eaveHoldS, foldOf, newUmbPose, umbFoldAwayBeat, umbFoldBeat, umbInBeat,
  umbOutBeat, umbrellaOf,
} from '@/game/guests/rainGear'
import { RAIN_GEAR } from '@/game/world/weather'
import { DOOR_STOPS } from '@/game/world/doorGround'
import { DOOR_LANE } from '@/shops/grill/bar'
import { SPEED } from '@/shops/grill/guestbar/walking'
import { walkSpeedOf } from '@/scene/people/people'

// (item 1764's review, the owner's 「下雨天人在外面應該要撐傘」) The numbers are the game's own: the stop at the door is GuestBar3D's doorLead's
// second point (DOOR_LANE.wait + DOOR_STOPS.back, the doorway's own z), the eave's edge guestbar/doorRain's (EAVE_Z), how long they stand
// eaveHoldS and catchHoldS, the beats rainGear's. The quickest walker (a child's pace) has the least time on any stretch.
const STOP_Z = DOOR_LANE.wait + DOOR_STOPS.back
const QUICK = SPEED * walkSpeedOf('kid')
const DT = 1 / 30
const ids = Array.from({ length: 400 }, (_, i) => i + 1)

/** the biggest change of `open` from one frame to the next */
const biggestStep = (opens: number[]) => opens.reduce((m, o, i) => (i ? Math.max(m, Math.abs(o - opens[i - 1])) : m), 0)

/**
 * One coming in from the street along the way in with nothing over them, caught by the rain at `catchZ` (out past the eave), at the quickest
 * pace, a frame at a time as GuestBar3D has it: the frame it catches them they've walked already; from then a folding one's clock runs and
 * they stand (their walk held from the next frame) while it's under catchHoldS(false), then walk on to the stop at the door under it, where
 * the door's own beat (umbInBeat, from its start) takes it.
 */
function walkIn(catchZ: number) {
  const hold = catchHoldS(false), frames: { z: number; open: number; flip: number; inHand: boolean; moved: boolean; folding: boolean }[] = []
  let z = catchZ, fold = 0, held = false, folding = true
  for (let n = 0; n < 2000 && z > STOP_Z; n++) {
    const moved = n > 0 && !held
    if (moved) z = Math.max(STOP_Z, z - QUICK * DT)
    if (folding) {
      fold = Math.min(hold, fold + DT)
      const p = umbFoldBeat(fold, newUmbPose())
      frames.push({ z, open: p.open, flip: p.flip, inHand: fold >= FOLD_AT, moved, folding: true })
      held = fold < hold
      folding = fold < hold
    } else {
      const p = umbInBeat(0, newUmbPose())
      frames.push({ z, open: p.open, flip: p.flip, inHand: true, moved, folding: false })
      held = false
    }
  }
  return frames
}

feature('屋簷的邊與門口的停點（第 1764 項檢討）', () => {
  scenario('進門收傘、出門開傘停的那一點在屋簷下；街上那一端在屋簷外', ({ then, and }) => {
    then('門口的停點在屋簷下（往外推過屋簷的邊就錯了）', () => {
      expect(STOP_Z).toBeLessThan(EAVE_Z)
      expect(outPastEave(STOP_Z)).toBe(false)
    })
    and('站在停點時下雨，不會被當成淋到雨（在那裡決定要不要開傘）', () => { expect(rainCatch(STOP_Z, 1, false, true)).toBe(null) })
    and('客人出現的街上在屋簷外，一跨出屋簷的邊就算淋到雨', () => {
      expect(outPastEave(DOOR_LANE.street)).toBe(true)
      expect(rainCatch(EAVE_Z + 0.01, 1, false, true)).toBe('stop')
      expect(rainCatch(EAVE_Z, 1, false, true)).toBe(null)
    })
  })

  scenario('在屋簷外：看得到雨就要遮；已經有遮的、在忙的不動；看不到的人直接是撐開的', ({ then, and }) => {
    const out = EAVE_Z + 0.3
    then('雨小到畫面上沒有雨滴（RAIN_GEAR 以下）不撐，一有雨滴就撐', () => {
      expect(wetNow(RAIN_GEAR)).toBe(true)
      expect(wetNow(RAIN_GEAR * 0.99)).toBe(false)
      expect(rainCatch(out, RAIN_GEAR * 0.99, false, true)).toBe(null)
    })
    and('沒東西遮、看得到他：停下來開傘', () => { expect(rainCatch(out, 1, false, true)).toBe('stop') })
    and('還沒走進畫面（淡入中、在地面邊緣外）：直接是打開的，不播開傘的動作與聲音', () => { expect(rainCatch(out, 1, false, false)).toBe('open') })
    and('已經穿雨衣、撐著傘的，或正在摸貓的：不動', () => {
      expect(rainCatch(out, 1, true, true)).toBe(null)
      expect(rainCatch(out, 1, false, true, true)).toBe(null)
    })
  })
})

feature('走進來的路上遇雨（第 1764 項檢討，缺陷 5）', () => {
  scenario('在屋簷外被淋到：停下來把折疊傘拿出來打開，全開了才走；到門口收傘時從全開接上', ({ given, then, and }) => {
    // (the worst place: just out past the eave's edge, the least way left to the door)
    given('在屋簷的邊外一公分被雨淋到，用最快的步伐', (w) => { w.f = walkIn(EAVE_Z + 0.01) })
    then('開傘時站著；只要一走動，傘就是全開的（停的時間夠開完）', (w) => {
      for (const f of w.f) if (f.moved) expect(f.open).toBe(1)
      expect(w.f.some((f: { moved: boolean }) => !f.moved)).toBe(true)
      // (the last frame of its beat, as they set off: open by its own beat, not by the door's taking it on from there)
      expect(w.f.filter((f: { folding: boolean }) => f.folding).pop().open).toBe(1)
    })
    and('走到屋簷下時傘已經全開、傘尖朝上', (w) => {
      const under = w.f.find((f: { z: number }) => f.z <= EAVE_Z)
      expect(under).toBeDefined()
      expect(under.open).toBe(1)
      expect(under.flip).toBe(0)
    })
    and('剛拿到手上時是收著的，之後慢慢打開：每一格（30 FPS）開合不超過 0.2，不會從沒有傘跳到打開', (w) => {
      const first = w.f.find((f: { inHand: boolean }) => f.inHand)
      expect(first.open).toBeLessThan(0.2)
      expect(biggestStep(w.f.map((f: { open: number }) => f.open))).toBeLessThanOrEqual(0.2)
    })
    and('門口收傘的動作從全開、傘尖朝上開始，跟走過來時一樣', (w) => {
      const last = w.f[w.f.length - 1], door = umbInBeat(0, newUmbPose())
      expect(door.open).toBe(last.open)
      expect(door.flip).toBe(last.flip)
    })
  })
  scenario('在更外面（街上）被淋到也一樣：停下來開完才走', ({ then }) => {
    then('從街上那一端', () => {
      const f = walkIn(DOOR_LANE.street - 0.05)
      for (const x of f) if (x.moved) expect(x.open).toBe(1)
      expect(f.filter((x) => x.folding).pop()?.open).toBe(1)
      // (and up under it to the stop at the door, where it's closed: under the eave, the last of their way)
      expect(f[f.length - 1].z).toBeLessThan(EAVE_Z)
    })
  })
})

feature('要走的時候在下雨（第 1764 項檢討，缺陷 4）', () => {
  scenario('走到屋簷下的停點才決定；在那裡把傘打開，停的時間夠打開，跨出屋簷以前就全開', ({ then, and }) => {
    // (the time they have before they're out in it: stood at the stop, and the walk from it out to the eave's edge at the quickest pace)
    const walkOut = (EAVE_Z - STOP_Z) / QUICK
    then('傘架的長傘：停完時已經翻過來全開、傘尖朝上', () => {
      const p = umbOutBeat(UMB_TAKE_S + eaveHoldS(true, true, false), true, newUmbPose())
      expect(p.open).toBe(1)
      expect(p.flip).toBe(0)
    })
    and('包包裡的折疊傘：停完時已經全開', () => { expect(umbFoldBeat(eaveHoldS(false, false, true), newUmbPose()).open).toBe(1) })
    and('停的地方在屋簷下，開傘時人沒有淋到雨；走到屋簷的邊時傘一定是開的', () => {
      expect(walkOut).toBeGreaterThan(0)
      expect(umbFoldBeat(eaveHoldS(false, false, true) + walkOut, newUmbPose()).open).toBe(1)
      expect(umbOutBeat(UMB_TAKE_S + eaveHoldS(true, true, false) + walkOut, true, newUmbPose()).open).toBe(1)
    })
    and('停點沒下雨：不停', () => { expect(eaveHoldS(true, false, false)).toBe(0); expect(eaveHoldS(false, false, false)).toBe(0) })
  })

  scenario('停點沒下雨、走出去才下：在屋簷外被淋到的地方停下來打開，打開了才走', ({ given, then, and }) => {
    given('還站在屋簷下的停點時不算淋到（在那裡已經決定過了），一跨出屋簷才算', () => {
      expect(rainCatch(STOP_Z, 1, false, true)).toBe(null)
      expect(rainCatch(EAVE_Z + 0.01, 1, false, true)).toBe('stop')
    })
    then('折疊傘：停的時間開得完', () => { expect(umbFoldBeat(catchHoldS(false), newUmbPose()).open).toBe(1) })
    and('傘架的長傘（收著、傘尖朝下拿在手上）：從那個樣子接著翻過來打開，不跳', () => {
      // (carried out dry from the stop some way by then: the pose they had, and the one the catch sets them on from)
      const wet = umbOutBeat(UMB_TAKE_S, true, newUmbPose())
      for (const walked of [0, 0.4, 3]) {
        const dry = umbOutBeat(UMB_TAKE_S + walked, false, newUmbPose())
        for (const k of ['open', 'flip', 'turn', 'reach', 'lift', 'shake', 'inStand'] as const) expect(wet[k]).toBe(dry[k])
      }
      const p = umbOutBeat(UMB_TAKE_S + catchHoldS(true), true, newUmbPose())
      expect(p.open).toBe(1)
      expect(p.flip).toBe(0)
    })
    and('每一格（30 FPS）開合不超過 0.2', () => {
      const fold: number[] = [], stand: number[] = []
      for (let t = 0; t <= catchHoldS(false) + DT; t += DT) fold.push(umbFoldBeat(t, newUmbPose()).open)
      for (let t = 0; t <= catchHoldS(true) + DT; t += DT) stand.push(umbOutBeat(UMB_TAKE_S + t, true, newUmbPose()).open)
      expect(biggestStep(fold)).toBeLessThanOrEqual(0.2)
      expect(biggestStep(stand)).toBeLessThanOrEqual(0.2)
    })
  })
})

feature('外帶客、外送員在屋簷外遇雨（第 1764 項檢討，缺陷 6）', () => {
  scenario('撐折疊傘走到門口：在門口收起來放回包包，從全開接上，收完手上就沒有傘', ({ given, then, and }) => {
    given('門口收傘的地方在屋簷下', () => { expect(outPastEave(STOP_Z)).toBe(false) })
    then('收傘從全開開始，跟打開完的樣子一樣', () => {
      expect(umbFoldAwayBeat(0, newUmbPose()).open).toBe(umbFoldBeat(FOLD_S, newUmbPose()).open)
      expect(umbFoldAwayBeat(0, newUmbPose()).flip).toBe(umbFoldBeat(FOLD_S, newUmbPose()).flip)
    })
    and('收完是收著的', () => { expect(umbFoldAwayBeat(FOLD_AWAY_S, newUmbPose()).open).toBe(0) })
    and('每一格（30 FPS）開合不超過 0.2', () => {
      const o: number[] = []
      for (let t = 0; t <= FOLD_AWAY_S + DT; t += DT) o.push(umbFoldAwayBeat(t, newUmbPose()).open)
      expect(biggestStep(o)).toBeLessThanOrEqual(0.2)
    })
  })
})

feature('折疊傘的顏色（第 1764 項檢討，缺陷 8）', () => {
  scenario('透明塑膠傘的人，折疊傘是黑色的；其他人跟自己的傘同色', ({ then }) => {
    then('黑色是傘色表裡的黑色', () => {
      expect(UMB_COLOURS[FOLD_BLACK].name).toBe('black')
      for (const id of ids) expect(foldOf(id)).toBe(umbrellaOf(id) === VINYL ? FOLD_BLACK : umbrellaOf(id))
    })
  })
})

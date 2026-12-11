import { feature, scenario } from './bdd'
import { expect } from 'vitest'
import { DOOR_DRAWN, DOOR_HOLD_S, DOOR_OPEN_S, DOOR_PULL_S, DOOR_R, DOOR_SEEN_S, DOOR_SHOVED, DOOR_SHOVE_S, DOOR_SHUT_S, DOOR_THROUGH, DOOR_TURN_S, backThrough, doorClicked, doorComing, doorKOpening, doorPullBeat, doorShoveBeat, doorShown, doorShut, doorSide, doorStep, doorTaken, doorWantOpen, doorWanted, offBeside, roomBeside, roomThrough, type DoorState, type DoorWalker } from '@/game/world/slideDoor'

// (item 410, the owner's 「玄關試著做和式拉門」「客人進來的時候會先開拉門再脫鞋」; item 415's 「拉門我要兩節，和式得那種，且我也可以互動」)
feature('玄關的拉門', () => {
  scenario('客人在門外的石階上出現，先站定一下，拉門才打開（看得出是客人自己拉開的）', ({ given, when, then, and }) => {
    const w: { ws: DoorWalker[]; want: boolean } = { ws: [], want: false }
    given('一位客人剛在門外的石階上出現、站著', () => { w.ws = [{ x: 0.149, z: 0.72, dz: 0, age: 0.1 }] })
    when('看有沒有人要開門', () => { w.want = doorWanted(w.ws) })
    then('還不開', () => expect(w.want).toBe(false))
    and(`站了 ${DOOR_SEEN_S} 秒以後，要開`, () => expect(doorWanted([{ x: 0.149, z: 0.72, dz: 0, age: DOOR_SEEN_S }])).toBe(true))
  })
  scenario('員工從外面一路走進來，不停下來，門馬上開', ({ given, when, then }) => {
    const w: { ws: DoorWalker[]; want: boolean } = { ws: [], want: false }
    given('一位員工來上班，剛在門外出現，正往門走', () => { w.ws = [{ x: 0.149, z: 0.9, dz: -1.3, age: 0.05 }] })
    when('看有沒有人要開門', () => { w.want = doorWanted(w.ws) })
    then('要開', () => expect(w.want).toBe(true))
  })
  scenario('有人往門口走出去，門提早打開，不會撞上關著的門', ({ given, when, then }) => {
    const w: { ws: DoorWalker[]; want: boolean } = { ws: [], want: false }
    given('一位員工下班，在屋內往門口走（離門還有一公尺多）', () => { w.ws = [{ x: -0.05, z: -0.7, dz: 1.3, age: 20 }] })
    when('看有沒有人要開門', () => { w.want = doorWanted(w.ws) })
    then('要開', () => expect(w.want).toBe(true))
  })
  scenario('在門內等外帶的人站著不動，門不會一直開著', ({ given, when, then }) => {
    const w: { ws: DoorWalker[]; want: boolean } = { ws: [], want: false }
    given('兩位外帶客人在玄關裡、收銀台那一側等餐，站著不動', () => {
      w.ws = [{ x: -0.43, z: 0.06, dz: 0, age: 30 }, { x: -0.65, z: -0.05, dz: 0, age: 12 }]
    })
    when('看有沒有人要開門', () => { w.want = doorWanted(w.ws) })
    then('不用開', () => expect(w.want).toBe(false))
  })
  scenario('剛從門口進來、在門內出現的人，門會開一下', ({ given, when, then }) => {
    const w: { ws: DoorWalker[]; want: boolean } = { ws: [], want: false }
    given('一位外帶客人剛在門內出現', () => { w.ws = [{ x: -0.08, z: 0.0, dz: -0.5, age: 0.2 }] })
    when('看有沒有人要開門', () => { w.want = doorWanted(w.ws) })
    then('要開', () => expect(w.want).toBe(true))
  })
  scenario('有人要開，門在一下子之內完全打開', ({ given, when, then }) => {
    const w: { st: DoorState } = { st: doorShut() }
    given('門是關著的', () => { w.st = doorShut() })
    when(`有人要開，過了 ${DOOR_OPEN_S} 秒`, () => { for (let t = 0; t < DOOR_OPEN_S + 0.02; t += 0.02) w.st = doorStep(w.st, true, 0.02) })
    then('門完全打開', () => expect(doorShown(w.st.k, w.st.opening)).toBeCloseTo(1, 5))
  })
  scenario('沒人要了，門先停一下，再自己關上', ({ given, when, then, and }) => {
    const w: { st: DoorState; mid: number } = { st: { k: 1, opening: true, idle: 0 }, mid: 0 }
    given('門是開著的', () => { w.st = { k: 1, opening: true, idle: 0 } })
    when(`沒人要開，過了 ${DOOR_HOLD_S / 2} 秒`, () => { for (let t = 0; t < DOOR_HOLD_S / 2; t += 0.02) w.st = doorStep(w.st, false, 0.02); w.mid = doorShown(w.st.k, w.st.opening) })
    then('門還開著', () => expect(w.mid).toBeCloseTo(1, 5))
    and(`再過 ${DOOR_HOLD_S + DOOR_SHUT_S} 秒，門關好了`, () => {
      for (let t = 0; t < DOOR_HOLD_S + DOOR_SHUT_S + 0.04; t += 0.02) w.st = doorStep(w.st, false, 0.02)
      expect(doorShown(w.st.k, w.st.opening)).toBe(0)
    })
  })
  scenario('關門時碰到門框會輕輕彈一下，但不會關過頭、撞進門框', ({ when, then }) => {
    const shown: number[] = []
    when('從全開關到全關，每一刻門開了多少', () => { for (let k = 1; k >= 0; k -= 0.01) shown.push(doorShown(k, false)) })
    then('沒有一刻小於全關', () => expect(Math.min(...shown)).toBeGreaterThanOrEqual(0))
  })

  // (item 415: the player's hand on it)
  const run = (st: DoorState, ws: DoorWalker[], held: boolean, s: number) => { for (let t = 0; t < s; t += 0.02) st = doorStep(st, doorWantOpen(ws, held), 0.02); return st }
  scenario('店主點一下關著的拉門：門拉開，沒人經過也一直開著', ({ given, when, then }) => {
    const w: { st: DoorState; held: boolean } = { st: doorShut(), held: false }
    given('門關著，門口沒有人', () => { w.st = doorShut() })
    when('點一下門，過了 5 秒', () => { w.held = doorClicked(w.st); w.st = run(w.st, [], w.held, 5) })
    then('門還是全開', () => expect(doorShown(w.st.k, w.st.opening)).toBeCloseTo(1, 5))
  })
  scenario('再點一下：門關上；之後有客人來，門照樣自己開', ({ given, when, then, and }) => {
    const w: { st: DoorState; held: boolean } = { st: doorShut(), held: true }
    given('店主點開的門開著', () => { w.held = true; w.st = run(doorShut(), [], true, 1) })
    when(`再點一下，過了 ${DOOR_HOLD_S + DOOR_SHUT_S} 秒`, () => { w.held = doorClicked(w.st); w.st = run(w.st, [], w.held, DOOR_HOLD_S + DOOR_SHUT_S + 0.1) })
    then('門關好了', () => expect(doorShown(w.st.k, w.st.opening)).toBe(0))
    and('一位客人在門外站了一下，門自己拉開', () => {
      w.st = run(w.st, [{ x: 0.149, z: 0.72, dz: 0, age: DOOR_SEEN_S }], w.held, DOOR_OPEN_S + 0.1)
      expect(doorShown(w.st.k, w.st.opening)).toBeCloseTo(1, 5)
    })
  })
  scenario('客人正走過門口時店主把門點關：門等客人過了才關，不會夾到人', ({ given, when, then, and }) => {
    const w: { st: DoorState; held: boolean; ws: DoorWalker[] } = { st: doorShut(), held: true, ws: [] }
    given('店主點開的門開著，一位員工正往門口走出去', () => { w.st = run(doorShut(), [], true, 1); w.ws = [{ x: 0.149, z: 0.1, dz: 1.3, age: 20 }] })
    when('店主點一下門', () => { w.held = doorClicked(w.st); w.st = run(w.st, w.ws, w.held, 1) })
    then('門還開著', () => expect(doorShown(w.st.k, w.st.opening)).toBeCloseTo(1, 5))
    and('他走出去以後，門才關上', () => { w.st = run(w.st, [], w.held, DOOR_HOLD_S + DOOR_SHUT_S + 0.1); expect(doorShown(w.st.k, w.st.opening)).toBe(0) })
  })
})

// (item 1146: the customer's own hand slides it open: the owner's item 410 「客人進來的時候會先開拉門再脫鞋」, it had opened on its own)
feature('客人自己伸手拉開玄關拉門', () => {
  scenario('手先伸到門把上，門才開始動', ({ when, then }) => {
    const w: { beats: { hand: number; drawn: number }[] } = { beats: [] }
    when('拉門的每一刻', () => { for (let t = 0; t <= DOOR_PULL_S + 1e-9; t += 0.01) w.beats.push(doorPullBeat(t)) })
    then('手還沒整隻伸到門把上以前，門一點也沒動', () => {
      const on = w.beats.findIndex((x) => x.hand >= 0.999)
      expect(on).toBeGreaterThan(0)
      for (const b of w.beats.slice(0, on)) expect(b.drawn).toBe(0)
    })
  })
  scenario('門被拉著走、放手後自己滑到底，一路只往開的方向，不會一下子跳一大段', ({ when, then, and }) => {
    const w: { drawn: number[] } = { drawn: [] }
    when('每 0.01 秒看門開了多少', () => { for (let t = 0; t <= DOOR_PULL_S + 1e-9; t += 0.01) w.drawn.push(doorPullBeat(t).drawn) })
    then('從來不往回關', () => { for (let i = 1; i < w.drawn.length; i++) expect(w.drawn[i]).toBeGreaterThanOrEqual(w.drawn[i - 1] - 1e-9) })
    and('每 0.01 秒最多動門的 3%（比門自己滑開的最快速度還慢）', () => { for (let i = 1; i < w.drawn.length; i++) expect(w.drawn[i] - w.drawn[i - 1]).toBeLessThan(0.03) })
    and('拉門的時間結束時，門全開', () => expect(w.drawn[w.drawn.length - 1]).toBeCloseTo(1, 5))
  })
  scenario(`手拉到門開了 ${DOOR_DRAWN * 100}% 就放開，收回身邊，門自己繼續滑`, ({ when, then, and }) => {
    const w: { let: number; back: { hand: number; drawn: number } } = { let: 0, back: { hand: 1, drawn: 0 } }
    when('看手放開那一刻與收回以後', () => {
      w.let = Math.max(...Array.from({ length: 121 }, (_, i) => doorPullBeat(i / 100)).filter((b) => b.hand >= 0.999).map((b) => b.drawn))
      w.back = doorPullBeat(DOOR_PULL_S)
    })
    then(`手放開時門開到 ${DOOR_DRAWN * 100}% 左右`, () => expect(w.let).toBeLessThanOrEqual(DOOR_DRAWN + 0.03))
    and('手收回身邊了', () => expect(w.back.hand).toBe(0))
  })
  scenario('門從手放開的地方接著自己的動作，不跳回去', ({ then }) => {
    then('門開了多少換回它的進度再換回來，是同一個開度', () => {
      for (const s of [0, 0.1, DOOR_DRAWN, 0.8, 1]) expect(doorShown(doorKOpening(s), true)).toBeCloseTo(s, 6)
    })
  })
})

// (item 1147: the stock keeper with a case in both hands slides the fridge's back door with his back; it had slid by itself)
feature('倉儲兩手抱箱時，用背頂著飲料櫃的背門滑開、關上', () => {
  const beats = () => Array.from({ length: Math.round(DOOR_SHOVE_S * 100) + 1 }, (_, i) => doorShoveBeat(i / 100))
  scenario('先轉身、倒退到背貼著門，門才開始動', ({ then }) => {
    then('門開始動的那一刻，他已經整個轉過身、背也貼上門面', () => {
      const bs = beats(), first = bs.findIndex((b) => b.drawn > 0)
      expect(first).toBeGreaterThan(0)
      expect(bs[first].side).toBeCloseTo(1, 5)
      expect(bs[first].inward).toBeCloseTo(1, 5)
    })
  })
  // (item 1218: what's in his arms sweeps round as he turns, the lane behind the fridges no deeper than he and it need to turn in place)
  scenario('抱著東西轉身時，手上的東西還掃得到門面時人還沒往門退，轉到朝著後面的貨時已經退過一半（第 1218 項）', ({ then, and }) => {
    const turning = beats().filter((b) => b.drawn === 0 && b.side < 1)
    then('轉不到四分之一（45 度）時，往門退不到 2%', () => {
      for (const b of turning) if (b.side <= 0.25) expect(b.inward).toBeLessThan(0.02)
    })
    and('轉過六分之五（150 度）以後，已經往門退了一半以上', () => {
      const late = turning.filter((b) => b.side >= 5 / 6)
      expect(late.length).toBeGreaterThan(0)
      for (const b of late) expect(b.inward).toBeGreaterThan(0.5)
    })
  })
  scenario('他推的那一段，人跟門一起走，同樣的距離', ({ then }) => {
    then(`推的時候，他走的（門全程的 ${DOOR_SHOVED * 100}% 之內）等於門滑的`, () => {
      for (const b of beats()) if (b.side >= 0.999 && b.inward >= 0.999 && b.drawn > 0 && b.drawn < DOOR_SHOVED) expect(b.along * DOOR_SHOVED).toBeCloseTo(b.drawn, 6)
    })
  })
  scenario('門一路只往同一個方向、不會一下子跳一大段，最後到底', ({ then, and }) => {
    const d = beats().map((b) => b.drawn)
    then('從不往回', () => { for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThanOrEqual(d[i - 1] - 1e-9) })
    and('每 0.01 秒最多動 3%', () => { for (let i = 1; i < d.length; i++) expect(d[i] - d[i - 1]).toBeLessThan(0.03) })
    and('節拍結束時到底', () => expect(d[d.length - 1]).toBeCloseTo(1, 5))
  })
  scenario('放開後往前一步、轉回來，回到原本站的地方（關門時走回原位）', ({ then, and }) => {
    const end = doorShoveBeat(DOOR_SHOVE_S)
    then('轉回來、離開門面', () => { expect(end.side).toBe(0); expect(end.inward).toBe(0) })
    and('開門時回到原位，關門時走完全程', () => { expect(end.along).toBe(0); expect(end.on).toBeCloseTo(1, 6) })
  })
})

// (item 1462: those stepping aside for each other about the door: how far off the middle of the way through it they may be)
feature('在拉門口讓路，不會讓進門扇裡（第 1462 項）', () => {
  const lane = DOOR_THROUGH.x, mid = (DOOR_THROUGH.z[0] + DOOR_THROUGH.z[1]) / 2
  scenario('走在兩扇門之間，幾乎沒有地方可以讓', ({ when, then, and }) => {
    let l = 0, r = 0
    when('一個人走在門中間，正往外走', () => { l = roomThrough(lane, mid, 1.2, -1); r = roomThrough(lane, mid, 1.2, 1) })
    then('左右各只有 4 公分', () => { expect(l).toBeCloseTo(DOOR_THROUGH.half, 6); expect(r).toBeCloseTo(DOOR_THROUGH.half, 6) })
    and('沿著門往前、往後沒有限制', () => expect(roomThrough(lane, mid, 1.2, 0)).toBe(Infinity))
  })
  scenario('在門外的石階上可以讓，愈靠近門愈要回到中間；已經走過門的人不用', ({ then, and }) => {
    then('門外 0.4 可以讓 0.25 以上', () => expect(doorSide(0.88, -1.2)).toBeGreaterThan(0.25))
    and('往門走的人一路收到剩 4 公分，中間沒有突然變窄', () => {
      let was = doorSide(1.2, -1.2)
      for (let z = 1.2; z > mid; z -= 0.01) { const s = doorSide(z, -1.2); expect(s).toBeLessThanOrEqual(was + 1e-9); expect(was - s).toBeLessThan(0.0081); was = s }
      expect(was).toBeCloseTo(DOOR_THROUGH.half, 6)
    })
    and('走過門、離門扇一個身體遠以後，想讓多少都可以', () => expect(doorSide(DOOR_THROUGH.z[1] + DOOR_THROUGH.body, 1.2)).toBe(Infinity))
  })
  scenario('讓路讓進了門扇，拉回到剛好碰不到', ({ given, when, then, and }) => {
    let by = 0
    given('一個人在門中間，被推到旁邊 0.27', () => {})
    when('算要拉回多少', () => { by = backThrough(lane, mid, 1.2, 0.27, 0) })
    then('只剩 4 公分', () => expect(0.27 + by).toBeCloseTo(DOOR_THROUGH.half, 6))
    and('往另一邊也一樣', () => expect(-0.27 + backThrough(lane, mid, 1.2, -0.27, 0)).toBeCloseTo(-DOOR_THROUGH.half, 6))
  })
  scenario('自己的路本來就偏一邊的人（站在門內側等脫鞋），不會被硬拉到中間；不在門口的人不受影響', ({ then, and }) => {
    then('路偏 0.1，沒有讓路，就不拉', () => expect(backThrough(lane - 0.1, mid, 1.2, 0, 0)).toBe(0))
    and('站在收銀台旁的人要讓多少都可以', () => { expect(roomThrough(-0.5, 0, 0, 1)).toBe(Infinity); expect(backThrough(-0.5, 0, 0, 0.3, 0)).toBe(0) })
  })
  scenario('在玄關裡往門的方向讓：停在門扇前，不會讓進門扇；在門口正對面可以往外讓', ({ when, then, and }) => {
    const [z0] = DOOR_THROUGH.z, r = DOOR_R.stand
    let room = 0
    when('站在收銀台旁的人要往外讓', () => { room = roomBeside(-0.45, 0, 0, 1, r) })
    then('只能讓到離門扇一個身體的地方', () => expect(room).toBeCloseTo(z0 - r, 2))
    and('往裡面讓沒有限制', () => expect(roomBeside(-0.45, 0, 0, -1, r)).toBe(Infinity))
    and('讓過頭就拉回來，左右不動', () => { const p = offBeside(-0.45, 0, -0.5, 0.3, r); expect(p.x).toBeCloseTo(-0.5, 9); expect(p.z).toBeCloseTo(z0 - r, 9) })
    and('站在門正前方，往外沒有東西擋著', () => expect(roomBeside(lane, 0, 0, 1, DOOR_R.through)).toBe(Infinity))
    and('靠近門框邊角，沿著邊角退開，不會跳到另一側', () => {
      for (let x = -0.4; x <= lane; x += 0.02) {
        const p = offBeside(-0.2, 0, x, 0.35, r), dx = Math.max(0, p.x - (lane - 0.28)), dz = z0 - p.z
        expect(p.z).toBeLessThan(z0); expect(Math.hypot(dx, dz)).toBeGreaterThan(r - 1e-6)
      }
    })
    and('兩個門框邊角只隔 0.56：站在正中間的人兩邊都碰不到，往後站', () => {
      const p = offBeside(-0.2, 0, lane, 0.35, r)
      expect(Math.hypot(0.28, z0 - p.z)).toBeGreaterThan(r - 1e-6)
      expect(Math.abs(p.x - lane)).toBeLessThan(0.01)
    })
    and('門外面也一樣：石階上往門讓，停在門扇外', () => expect(offBeside(0.6, 1, 0.6, 0.4, r).z).toBeCloseTo(DOOR_THROUGH.z[1] + r, 9))
  })
  scenario('拉門一次只走一個方向：外面的人等裡面的人出來，裡面的人等已經走進門的人', ({ then, and }) => {
    then('有人正走出門，外面的人等，等多久都等', () => { expect(doorTaken(false, lane, 0.4, 0)).toBe(true); expect(doorTaken(false, lane, 0.4, 9)).toBe(true) })
    and('有人停在門內側準備開門出去，也讓他先走', () => expect(doorTaken(false, -0.045, 0.046, 0)).toBe(true))
    and('讓了兩秒半還沒輪到，就換外面的人進來', () => expect(doorTaken(false, -0.045, 0.046, DOOR_TURN_S)).toBe(false))
    and('有人已經走進門，裡面的人等他進來', () => expect(doorTaken(true, lane, 0.5, 0)).toBe(true))
    and('對方還停在門外，裡面的人先走：兩個人不會互相等', () => expect(doorTaken(true, lane, 0.88, 0)).toBe(false))
    and('走到石階外、走進玄關，或站在收銀台旁的人，都不擋門', () => {
      expect(doorTaken(false, lane, 0.85, 0)).toBe(false); expect(doorTaken(true, -0.05, 0.05, 0)).toBe(false); expect(doorTaken(false, -0.52, 0.02, 0)).toBe(false)
    })
  })
  scenario('補貨員工拿垃圾出門、再回來：他不會在門口停，所以門內、門外的人遠遠就先讓他過', ({ then, and }) => {
    then('他正要出門，外面的人等', () => expect(doorComing(false, lane, 0.3, 1.0)).toBe(true))
    and('他從石階外 1.3 走回來，裡面要出去的人等', () => expect(doorComing(true, lane, 1.3, -1.0)).toBe(true))
    and('跟自己同一個方向走，不用等', () => { expect(doorComing(true, lane, 1.3, 1.0)).toBe(false); expect(doorComing(false, lane, 0.3, -1.0)).toBe(false) })
    and('他還在街上遠遠的，或站著不動，也不用等', () => { expect(doorComing(true, lane, 2.0, -1.0)).toBe(false); expect(doorComing(true, lane, 0.5, 0)).toBe(false) })
  })
  scenario('收店時員工下班從店裡出門：已經停在門內要出門的客人先走，不等後面同方向的員工；員工從街上進來才等', ({ then, and }) => {
    // (遊戲裡量到的：客人停在門內停點 (-0.045, 0.046) 等了 2.5 秒，從後面出門的員工從他身邊 0.14 走過去；以前員工在門口附近，不管進出都要等)
    then('員工從店裡走到門內停點旁、要出門，客人不用等他', () => expect(doorComing(true, 0.009, 0.018, 1.0)).toBe(false))
    and('員工已經走到門口要出去，也不用等（同一個方向）', () => expect(doorComing(true, lane, 0.3, 1.0)).toBe(false))
    and('員工從街上走進來，離門 1 公尺內，客人在門內等他進來', () => expect(doorComing(true, lane, 1.0, -1.0)).toBe(true))
  })
  scenario('門開著，有人站在門中間：門等他走開才關', ({ given, when, then, and }) => {
    const w: { ws: DoorWalker[] } = { ws: [] }
    given('排第二個等脫鞋的人，站在門內側剛進來的地方不動', () => { w.ws = [{ x: 0.115, z: 0.255, dz: 0, age: 9 }] })
    when('沒有別人要開門', () => expect(doorWanted(w.ws)).toBe(false))
    then('門開著就繼續開著', () => expect(doorWantOpen(w.ws, false, true)).toBe(true))
    and('門本來就關著，不會為他打開', () => expect(doorWantOpen(w.ws, false, false)).toBe(false))
    and('他往裡面走開以後就可以關', () => expect(doorWantOpen([{ x: -0.08, z: -0.34, dz: 0, age: 9 }], false, true)).toBe(false))
  })
})

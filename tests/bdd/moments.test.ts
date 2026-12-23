import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { actAt, readMotion, stillActing, trackAt, type Channel, type Motion } from '@/game/staff/acting'
import { SET, TAKEN } from '@/game/staff/crewActs'
import { CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'
import { askDab, newDabs, stepDabs } from '@/game/staff/dabs'
import { carryAt, DAB_ACT, DAB_BEATS, flipAt } from '@/game/staff/fireActs'
import { DOWN_AT, HELD_AT } from '@/game/staff/floorActs'
import { dabBeats, keptAs, laidOn, momentsOf, playedAs, readKept, SHOP_AT } from '@/game/staff/moments'

/** the shop's own by the fire as they were before they were timed over (item 1828's first draft): what the editor had to change, and what the browser has of it */
const WAS = {
  lay: { s: 1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.22, v: -0.07 }, { t: 0.58, v: 0.2 }, { t: 0.74, v: 0.16 }, { t: 1, v: -0.02, e: 'over' }], bend: [{ t: 0, v: 0 }, { t: 0.58, v: 0.1 }, { t: 1, v: 0 }], sway: [{ t: 0, v: 0 }, { t: 0.3, v: 0.06 }, { t: 0.62, v: -0.05 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.13 }, { t: 0.58, v: 0 }, { t: 0.82, v: 0.09 }, { t: 1, v: 0 }], rz: [{ t: 0, v: 0 }, { t: 0.8, v: -0.06 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.5, v: 0.05 }, { t: 1, v: 0 }] } },
  lift: { s: 0.9, tracks: {
    nod: [{ t: 0, v: 0.05 }, { t: 0.25, v: 0.18 }, { t: 0.5, v: -0.08, e: 'snap' }, { t: 1, v: 0, e: 'over' }], squash: [{ t: 0, v: 0 }, { t: 0.25, v: 0.05 }, { t: 0.5, v: -0.05, e: 'snap' }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.25, v: 0 }, { t: 0.55, v: 0.14, e: 'over' }, { t: 1, v: 0 }] } },
  turn: { s: 0.9, tracks: {
    squash: [{ t: 0, v: 0 }, { t: 0.2, v: 0.06 }, { t: 0.42, v: -0.06, e: 'snap' }, { t: 0.72, v: 0.03 }, { t: 1, v: 0 }],
    ry: [{ t: 0, v: 0 }, { t: 0.2, v: 0 }, { t: 0.44, v: 0.12, e: 'snap' }, { t: 0.7, v: 0 }, { t: 1, v: 0 }], rw: [{ t: 0, v: 0 }, { t: 0.2, v: -0.2 }, { t: 0.48, v: 0.7, e: 'over' }, { t: 1, v: 0 }] } },
  plate: { s: 1.1, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.55, v: 0.2 }, { t: 0.75, v: 0.2 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.1 }, { t: 0.55, v: 0 }, { t: 0.86, v: 0.08, e: 'over' }, { t: 1, v: 0 }] } },
  fan: { s: 0.44, loop: true, tracks: { twist: [{ t: 0.1, v: 0.12 }, { t: 0.55, v: -0.1, e: 'snap' }], nod: [{ t: 0.1, v: 0.05 }, { t: 0.55, v: 0.14, e: 'snap' }] } },
  season: { s: 1.1, tracks: {
    nod: [{ t: 0, v: 0 }, { t: 0.25, v: -0.09 }, { t: 0.8, v: -0.05 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.25, v: 0.24, e: 'over' }, { t: 0.78, v: 0.22 }, { t: 1, v: 0 }],
    rw: [{ t: 0, v: 0 }, { t: 0.25, v: 0.5 }, { t: 0.36, v: 0.2 }, { t: 0.47, v: 0.5 }, { t: 0.58, v: 0.2 }, { t: 0.69, v: 0.5 }, { t: 1, v: 0 }] } },
  baste: { s: 1, tracks: { rw: [{ t: 0, v: 0 }, { t: 0.25, v: 0.25 }, { t: 0.5, v: -0.15 }, { t: 0.75, v: 0.25 }, { t: 1, v: 0 }] } },
  skewer: { s: 0.8, tracks: { nod: [{ t: 0, v: 0.08 }, { t: 0.35, v: 0.03 }, { t: 0.6, v: 0.16, e: 'snap' }, { t: 1, v: 0.08 }], rx: [{ t: 0, v: 0 }, { t: 0.35, v: 0.06 }, { t: 0.6, v: 0, e: 'snap' }, { t: 1, v: 0 }] } },
  coal: { s: 1.4, tracks: { nod: [{ t: 0, v: 0.04 }, { t: 0.2, v: 0.2 }, { t: 0.42, v: -0.08 }, { t: 0.7, v: 0.14 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.2, v: 0 }, { t: 0.45, v: 0.17 }, { t: 0.7, v: 0 }, { t: 0.86, v: 0.1 }, { t: 1, v: 0 }] } },
  stand: { s: 4.2, loop: true, tracks: { sway: [{ t: 0.1, v: 0.09 }, { t: 0.55, v: -0.09 }] } },
  serve: { s: 1, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.18, v: -0.05 }, { t: 0.55, v: 0.18 }, { t: 0.78, v: 0.12 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.08 }, { t: 0.55, v: 0 }, { t: 0.8, v: 0.07 }, { t: 1, v: 0 }] } },
  clear: { s: 0.9, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.4, v: 0.18, e: 'snap' }, { t: 1, v: -0.02, e: 'over' }], ry: [{ t: 0, v: 0 }, { t: 0.4, v: 0 }, { t: 0.7, v: 0.1 }, { t: 1, v: 0 }] } },
  greet: { s: 1.3, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.16, v: -0.1 }, { t: 0.42, v: 0.26, e: 'snap' }, { t: 0.66, v: 0.22 }, { t: 1, v: 0, e: 'over' }], ry: [{ t: 0, v: 0 }, { t: 0.3, v: 0.26, e: 'over' }, { t: 0.62, v: 0.24 }, { t: 1, v: 0 }] } },
  till: { s: 1.2, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.3, v: 0.1 }, { t: 0.7, v: 0.06 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.2, v: 0.03 }, { t: 0.3, v: 0 }, { t: 0.45, v: 0.03 }, { t: 0.55, v: 0 }, { t: 1, v: 0 }] } },
  swap: { s: 2.3, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.45, v: 0.03 }, { t: 1, v: 0 }], ry: [{ t: 0, v: 0 }, { t: 0.22, v: 0.04 }, { t: 0.8, v: 0.04 }, { t: 1, v: 0 }], ly: [{ t: 0, v: 0 }, { t: 0.22, v: 0.3 }, { t: 0.8, v: 0.3 }, { t: 1, v: 0 }] } },
} satisfies Partial<Record<CrewMotionId, Motion>>
/** as the browser has it: a line of text */
const text = (x: unknown): unknown => JSON.parse(JSON.stringify(x))
/** the owner's own change to it: a joint of it half as much again */
const more = (m: Motion, c: Channel): Motion => ({ ...m, tracks: { ...m.tracks, [c]: m.tracks[c]!.map((k) => ({ ...k, v: k.v * 1.5 })) } })
/** the moment of the most of a joint of it, looked for at every thousandth */
const most = (m: Motion, c: Channel) => { let at = 0, v = -Infinity; for (let i = 0; i <= 1000; i++) { const x = trackAt(m.tracks[c]!, i / 1000, m.loop); if (x > v + 1e-9) { v = x; at = i / 1000 } } return at }

feature('動作裡碰到東西的那一刻，照那個動作自己的時間點', () => {
  scenario('店裡自己的動作，跟工作的時間對得上', ({ given, when, then, and }) => {
    given('動作表裡會碰到東西的動作', () => {})
    when('從每一個動作自己的時間點讀出碰到、放開的那一刻', () => {})
    then('夾起、放下、拿、擺都跟工作的時間差不到百分之一', () => {
      const job: [CrewMotionId, number[]][] = [['lay', [carryAt('carry', 0), carryAt('back', 0)]], ['lift', [carryAt('carry', 0), carryAt('back', 0)]], ['turn', [flipAt('twist', 0), flipAt('back', 0)]], ['take', [TAKEN]], ['plate', [SET]], ['serve', [DOWN_AT]], ['clear', [HELD_AT]]]
      for (const [id, at] of job) { expect(SHOP_AT[id]!.length, id).toBe(at.length); at.forEach((t, i) => expect(Math.abs(SHOP_AT[id]![i] - t), `${id} ${i}`).toBeLessThanOrEqual(0.01001)) }
    })
    and('撒鹽、刷醬、撒粉落下的時刻，就是手甩到底、刷到一半、敲下去的時刻', () => { for (const how of ['pinch', 'brush', 'spoon'] as const) { const b = dabBeats(how, CREW_MOTIONS[DAB_ACT[how]]); expect(b.length, how).toBe(DAB_BEATS[how].length); b.forEach((t, i) => expect(t, how).toBeCloseTo(DAB_BEATS[how][i], 6)) } })
    and('沒改過的動作照原樣播', () => { for (const id of Object.keys(CREW_MOTIONS) as CrewMotionId[]) expect(playedAs(id, CREW_MOTIONS[id])).toBe(CREW_MOTIONS[id]) })
  })
  scenario('以前在動作編輯器存過的上火、取下、翻面、上菜、收盤：照改的播，夾起和放下對上現在的時間', ({ given, when, then, and }) => {
    const w = { m: {} as Record<'lay' | 'lift' | 'turn' | 'plate' | 'fan' | 'serve' | 'clear', Motion> }
    given('瀏覽器裡存著舊版的調整：上火彎得更深，取下、翻面壓得更低，裝盤、搧風、上菜、收盤也改過', () => {})
    when('更新以後重新讀進來', () => {
      const k = readKept(text({ lay: more(WAS.lay, 'nod'), lift: more(WAS.lift, 'squash'), turn: more(WAS.turn, 'squash'), plate: more(WAS.plate, 'nod'), fan: more(WAS.fan, 'nod'), serve: more(WAS.serve, 'nod'), clear: more(WAS.clear, 'nod') }))
      expect(k.old.size).toBe(0)
      for (const id of ['lay', 'lift', 'turn', 'plate', 'fan', 'serve', 'clear'] as const) w.m[id] = playedAs(id, k.changed.get(id)!)!
    })
    then('上火：放下去、彎到最低的那一刻，就是夾子放開的那一刻（以前早了四分之一）', () => { expect(most(WAS.lay, 'nod')).toBeCloseTo(0.58, 2); expect(most(w.m.lay, 'nod')).toBeCloseTo(SHOP_AT.lay![1], 2); expect(trackAt(w.m.lay.tracks.ry!, SHOP_AT.lay![1])).toBeCloseTo(0, 3) })
    and('上火：夾住以前手不會先舉起來', () => { for (let t = 0; t <= SHOP_AT.lay![0]; t += 0.02) expect(Math.abs(trackAt(w.m.lay.tracks.ry!, t))).toBeLessThan(1e-6) })
    and('取下：蹲到最低就是夾住的那一刻；放到盤子上的時候手已經到底', () => { expect(most(w.m.lift, 'squash')).toBeCloseTo(SHOP_AT.lift![0], 2); expect(trackAt(w.m.lift.tracks.ry!, SHOP_AT.lift![1])).toBeCloseTo(0, 3) })
    and('翻面：夾住、放開兩頭都對上', () => { expect(most(w.m.turn, 'squash')).toBeCloseTo(SHOP_AT.turn![0], 2); for (const t of SHOP_AT.turn!) expect(trackAt(w.m.turn.tracks.ry!, t)).toBeCloseTo(0, 3) })
    and('裝盤：手碰到盤子的那一刻對上；搧風：身體壓下去跟扇子掃下去同一拍', () => { expect(trackAt(w.m.plate.tracks.ry!, SHOP_AT.plate![0])).toBeCloseTo(0, 3); expect(most(w.m.fan, 'nod')).toBeCloseTo(SHOP_AT.fan![1], 2) })
    and('上菜：彎到最低就是放到吧台上的那一刻；收盤：彎到最低就是手拿住盤子的那一刻', () => {
      expect(most(WAS.serve, 'nod')).toBeCloseTo(0.55, 2); expect(most(w.m.serve, 'nod')).toBeCloseTo(DOWN_AT, 2); expect(trackAt(w.m.serve.tracks.ry!, DOWN_AT)).toBeCloseTo(0, 3)
      expect(most(WAS.clear, 'nod')).toBeCloseTo(0.4, 2); expect(most(w.m.clear, 'nod')).toBeCloseTo(HELD_AT, 2); expect(trackAt(w.m.clear.tracks.ry!, HELD_AT)).toBeCloseTo(0, 3)
    })
    and('改過的幅度一點都沒少', () => { const a = Math.max(...w.m.lay.tracks.nod!.map((k) => k.v)); expect(a).toBeCloseTo(0.3, 6); expect(Math.max(...w.m.fan.tracks.nod!.map((k) => k.v))).toBeCloseTo(0.21, 6) })
  })
  scenario('以前存過的撒鹽、刷醬：手甩幾下就落幾次，落在甩到底的那一刻', ({ given, when, then, and }) => {
    const w = { at: [] as number[], shares: 0 }
    given('存過的撒鹽只甩兩下，店裡現在的甩三下', () => { expect(dabBeats('pinch', WAS.season)).toEqual([0.36, 0.58]) })
    when('照這個動作撒一次（0.9 秒）', () => {
      const d = newDabs<string, string>()
      askDab(d, '秋刀魚', 'salt', 'pinch', 3, 5)
      for (let i = 0; i < 200; i++) stepDabs(d, 0.005, true, 0.9, () => 'here', (_, share) => { w.at.push(d.t / 0.9); w.shares += share }, { ...DAB_BEATS, pinch: dabBeats('pinch', WAS.season) })
    })
    then('鹽落兩次，每次都是手腕甩到底', () => { expect(w.at.length).toBe(2); const rw = WAS.season.tracks.rw; for (const t of w.at) { expect(trackAt(rw, t)).toBeLessThan(trackAt(rw, t - 0.06)); expect(trackAt(rw, t)).toBeLessThan(trackAt(rw, t + 0.06)) } })
    and('合起來剛好一份', () => { expect(w.shares).toBeCloseTo(1, 6) })
    and('醬照刷的筆數，手還沒伸到以前不落', () => { const b = dabBeats('brush', WAS.baste); expect(b.length).toBe(2); expect(b[0]).toBeGreaterThanOrEqual(0.3); expect(b[1]).toBeCloseTo(0.625, 6) })
    and('甩的動作整個刪掉的，就照店裡的節拍', () => { expect(dabBeats('pinch', { s: 1, tracks: { nod: WAS.season.tracks.nod } })).toEqual(DAB_BEATS.pinch) })
  })
  scenario('對不上的（穿串以前一推、現在兩推；夾炭整套重排）：先播新的，存的留著', ({ given, when, then, and }) => {
    const w = { k: readKept(null) }, skewer = more(WAS.skewer, 'nod'), coal = more(WAS.coal, 'nod')
    given('瀏覽器裡存著舊版的穿串和夾炭，還有站著的調整', () => {})
    when('更新以後重新讀進來', () => { w.k = readKept(text({ skewer, coal, stand: WAS.stand })) })
    then('穿串和夾炭不播舊的', () => { expect([...w.k.changed.keys()]).toEqual(['stand']) })
    and('站著的照改的播：它什麼都不碰', () => { expect(playedAs('stand', w.k.changed.get('stand')!)).toEqual(WAS.stand) })
    and('編輯器看得到舊的調整', () => { expect(w.k.old.get('skewer')).toEqual(skewer); expect(w.k.old.get('coal')).toEqual(coal) })
    and('改了別的動作再存，舊的一個字也沒少', () => { w.k.changed.set('neck', CREW_MOTIONS.neck); const s = keptAs(w.k)!; expect(text(s.skewer)).toEqual(text(skewer)); expect(text(s.coal)).toEqual(text(coal)) })
    and('在新的穿串上改，播的是新改的，舊的還是留著；再還原成店裡的，舊的也還在', () => {
      const now = more(CREW_MOTIONS.skewer, 'nod')
      w.k.changed.set('skewer', now)
      const k = readKept(text(keptAs(w.k)))
      expect(k.changed.get('skewer')!.tracks).toEqual(now.tracks)
      expect(k.old.get('skewer')).toEqual(skewer)
      k.changed.delete('skewer')
      expect(readKept(text(keptAs(k))).old.get('skewer')).toEqual(skewer)
    })
    and('要播舊的也可以：推進去的那一下對上第一推', () => { const m = playedAs('skewer', skewer)!; expect(trackAt(m.tracks.rx!, SHOP_AT.skewer![0])).toBeCloseTo(0, 3); expect(most(m, 'nod')).toBeCloseTo(SHOP_AT.skewer![0], 2) })
  })
  scenario('整個重做的（打招呼、結帳、換手）：以前存過的先不播，播新的；要播自己的也可以', ({ given, when, then, and }) => {
    const w = { k: readKept(null) }, made = ['greet', 'till', 'swap'] as const
    const mine = Object.fromEntries(made.map((id) => [id, more(WAS[id], 'nod')])) as Record<(typeof made)[number], Motion>
    given('瀏覽器裡存著舊版的打招呼（整個人彎下去、揮手）、結帳（站著）、換手（兩手差一截）', () => {})
    when('更新以後重新讀進來', () => { w.k = readKept(text(mine)) })
    then('三個都不播舊的，存的一個字也沒少', () => { expect(w.k.changed.size).toBe(0); for (const id of made) expect(w.k.old.get(id), id).toEqual(mine[id]); expect(text(keptAs(w.k))).toEqual(text(mine)) })
    and('在編輯器裡按「改播我調的」，存起來再讀，就播自己的', () => {
      for (const id of made) w.k.changed.set(id, mine[id])
      const k = readKept(text(keptAs(w.k)))
      for (const id of made) expect(playedAs(id, k.changed.get(id)!)!.tracks, id).toEqual(mine[id].tracks)
    })
    and('在新的上面改的，照改的播', () => { for (const id of made) { const m = more(CREW_MOTIONS[id], 'hn'), k = readKept(text(keptAs({ changed: new Map([[id, m]]), old: new Map() }))); expect(k.old.size, id).toBe(0); expect(playedAs(id, k.changed.get(id)!)!.tracks, id).toEqual(m.tracks) } })
  })
  scenario('在新的編輯器裡改：一定照改的播，碰到東西的點拖到哪裡就跟到哪裡', ({ given, when, then, and }) => {
    const w = { m: CREW_MOTIONS.lay }
    /** the hand's key at `from` put at `to` */
    const moved = (m: Motion, from: number, to: number): Motion => ({ ...m, tracks: { ...m.tracks, ry: m.tracks.ry!.map((k) => (Math.abs(k.t - from) < 1e-6 ? { ...k, t: to } : k)) } })
    given('上火的動作，手在 0.2 的時候碰到串', () => { expect(SHOP_AT.lay).toEqual([0.2, 0.8]) })
    when('把那一點拖到 0.3', () => { w.m = moved(CREW_MOTIONS.lay, 0.2, 0.3) })
    then('店裡播的時候，手到底的那一刻還是夾子夾住的那一刻', () => { expect(momentsOf('lay', w.m, SHOP_AT.lay!)).toEqual([0.3, 0.8]); expect(trackAt(playedAs('lay', w.m)!.tracks.ry!, SHOP_AT.lay![0])).toBeCloseTo(0, 3) })
    and('存起來再讀，播的一樣', () => { const k = readKept(text(keptAs({ changed: new Map([['lay', w.m]]), old: new Map() }))); expect(k.old.size).toBe(0); expect(playedAs('lay', k.changed.get('lay')!)!.tracks).toEqual(playedAs('lay', w.m)!.tracks) })
    and('那一點拉高了、刪掉了，碰到東西的時間就照原來的', () => {
      const up: Motion = { ...CREW_MOTIONS.lay, tracks: { ...CREW_MOTIONS.lay.tracks, ry: CREW_MOTIONS.lay.tracks.ry!.map((k) => (Math.abs(k.t - 0.2) < 1e-6 ? { ...k, v: 0.05 } : k)) } }
      expect(momentsOf('lay', up, SHOP_AT.lay!)).toEqual([0.2, 0.8])
      expect(momentsOf('lay', { ...CREW_MOTIONS.lay, tracks: { nod: CREW_MOTIONS.lay.tracks.nod } }, SHOP_AT.lay!)).toEqual([0.2, 0.8])
    })
    and('穿串、夾炭在新的編輯器裡改的，也照改的播', () => { for (const id of ['skewer', 'coal'] as const) { const m = more(CREW_MOTIONS[id], 'nod'), k = readKept(text(keptAs({ changed: new Map([[id, m]]), old: new Map() }))); expect(k.old.size).toBe(0); expect(playedAs(id, k.changed.get(id)!)!.tracks, id).toEqual(m.tracks) } })
  })
  scenario('存起來的東西，舊版的遊戲也讀得懂；亂七八糟的不會讓遊戲壞掉', ({ given, when, then, and }) => {
    given('改過的上火存成現在的樣子', () => {})
    when('用舊版的讀法讀（只看秒數、循環、曲線）', () => {})
    then('讀到的曲線一樣', () => { const s = text(keptAs({ changed: new Map([['lay', more(WAS.lay, 'nod')]]), old: new Map() })) as Record<string, unknown>; expect(readMotion(s.lay)!.tracks).toEqual(more(WAS.lay, 'nod').tracks) })
    and('空的、壞的：就播店裡的', () => { for (const x of [null, undefined, 3, 'x', [], { lay: null }, { lay: { s: 'x' } }, { nope: WAS.lay }]) { const k = readKept(x); expect(k.changed.size + k.old.size).toBe(0); expect(keptAs(k)).toBe(null) } })
    and('時間點寫壞了：當成舊版的讀', () => { const k = readKept(text({ lay: { ...WAS.lay, at: [0.9, 0.1] } })); expect(k.changed.get('lay')!.at).toEqual([0, 0.58]) })
  })
  scenario('重排時間只動時間，不動幅度，前後也不會顛倒', ({ given, when, then, and }) => {
    given('每一個會碰到東西的動作，兩個時刻往前往後各挪一點', () => {})
    when('重排', () => {})
    then('順序不變、兩頭還在、幅度一樣', () => {
      for (const id of ['lay', 'lift', 'turn'] as const) for (const from of [[0.1, 0.6], [0.35, 0.9], [0.2, 0.8]]) {
        const m = laidOn(CREW_MOTIONS[id], from, SHOP_AT[id]!)
        for (const [c, l] of Object.entries(m.tracks)) { l!.forEach((k, i) => { expect(k.t).toBeGreaterThanOrEqual(0); expect(k.t).toBeLessThanOrEqual(1); if (i) expect(k.t, `${id} ${c}`).toBeGreaterThan(l![i - 1].t) }); expect(Math.max(...l!.map((k) => Math.abs(k.v)))).toBeCloseTo(Math.max(...CREW_MOTIONS[id].tracks[c as Channel]!.map((k) => Math.abs(k.v))), 6) }
      }
    })
    and('原來在那兩刻的樣子，搬到新的那兩刻', () => {
      const a = stillActing(), b = stillActing(), from = [0.3, 0.7], m = laidOn(CREW_MOTIONS.turn, from, SHOP_AT.turn!)
      from.forEach((t, i) => { actAt(CREW_MOTIONS.turn, t, a); actAt(m, SHOP_AT.turn![i], b); for (const c of ['nod', 'squash', 'turn', 'ry'] as const) expect(Math.abs(a[c] - b[c]), c).toBeLessThan(0.02) })
    })
  })
})

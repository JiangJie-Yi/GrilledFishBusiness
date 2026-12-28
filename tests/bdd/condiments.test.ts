import { expect } from 'vitest'
import * as THREE from 'three'
import { feature, scenario } from './bdd'
import { DAB, DAB_DONE, DAB_S, DASH, DASH_DONE, DASH_S, dashBeat, dashesOf, dashOf, dashSeconds, newBeat, wasabiOf, type Condiment, type Dash } from '@/game/guests/condiments'
import { GUEST_EAT_SECONDS } from '@/shops/grill/roasting/tuning'
import { GRILL_COUNTERS, PLACE, seatAlong, sharedAlong } from '@/shops/grill/bar'
import { SETTING, SETTING_R } from '@/game/service/placeSetting'
import { COND_AT, gripOf, newHeld, place, shelfOf, TRAY, TRAY_AT } from '@/shops/grill/guestbar/condiments'

// (item 1870, the owner's 「醬料感的吊架欠缺設計感，以及我沒甚麼看到有客人在使用。」; item 1967, his 「增加芥末選項，並優化美感，目前這樣看，很少有用掛的，即便掛也是短勾掛。」)
const MEALS = [['Saury', 'Shishito'], ['Yakitori', 'PorkBelly'], ['Mackerel', 'Onigiri', 'MisoSoup'], ['Hiyayakko', 'Yakitori'], ['Eggplant', 'Potato'], ['Salmon']]
const night = () => Array.from({ length: 3000 }, (_, i) => ({ id: i + 1, orders: MEALS[i % MEALS.length], d: dashOf(i + 1, MEALS[i % MEALS.length]) }))
const KINDS: Condiment[] = ['soy', 'spice', 'wasabi']

feature('客人會用吧台上共用的醬油與七味', () => {
  scenario<{ all: ReturnType<typeof night> }>('平常就看得到：每十位有三到五位用一次', ({ given, then, and }) => {
    given('一批來吃飯的客人', (w) => { w.all = night() })
    then('三到五成會用', (w) => { const n = w.all.filter((x) => x.d).length / w.all.length; expect(n).toBeGreaterThan(0.3); expect(n).toBeLessThanOrEqual(0.52) })
    and('醬油、七味都有人用', (w) => { for (const k of ['soy', 'spice']) expect(w.all.filter((x) => x.d?.kind === k).length).toBeGreaterThan(200) })
    and('同一位客人每次問都一樣，不會改變主意', (w) => { for (const x of w.all.slice(0, 100)) expect(dashOf(x.id, x.orders)).toEqual(x.d) })
  })

  scenario('照他點的菜用哪一瓶', ({ then, and, but }) => {
    const of = (orders: string[], kid = false) => Array.from({ length: 400 }, (_, i) => dashOf(i + 1, orders, kid)).filter((x): x is Dash => !!x)
    then('吃魚、吃手卷的倒醬油，倒在自己的醬油碟', () => { for (const o of ['Saury', 'HandRoll']) for (const d of of([o])) { expect(d.kind).toBe('soy'); expect(d.to).toBe('dish') } })
    and('吃雞肉串、五花的撒七味，撒在盤子上', () => { for (const d of of(['Yakitori', 'PorkBelly'])) { expect(d.kind).toBe('spice'); expect(d.to).toBe('plate') } })
    and('吃烤飯糰、馬鈴薯的淋一點醬油在上面', () => { for (const d of of(['Onigiri', 'Potato'])) { expect(d.kind).toBe('soy'); expect(d.to).toBe('plate') } })
    but('烤地瓜、烤麻糬、蛋包飯什麼都不加', () => { expect(of(['SweetPotato', 'NetMochi', 'Omurice'])).toHaveLength(0) })
    but('小朋友不自己拿醬料', () => { for (const o of ['Yakitori', 'Saury']) { expect(of([o], true)).toHaveLength(0); expect(Array.from({ length: 400 }, (_, i) => wasabiOf(i + 1, [o], true)).filter(Boolean)).toHaveLength(0) } })
  })

  scenario('拿起來、倒、放回去，一氣呵成', ({ given, then, and }) => {
    const all: (ReturnType<typeof newBeat> & { kind: Condiment })[] = []
    given('從伸手到收手的每一格，三樣都看', () => { for (const kind of KINDS) for (let k = 0; k <= 1; k += 0.005) all.push({ ...dashBeat(k, newBeat(), kind), kind }) })
    then('手碰到以後它才離開小盤，放回去手才離開', () => {
      for (const x of all) if (x.dig > 0 || x.up > 0 || x.over > 0 || x.tip > 0) { if (x.up > 0 || x.over > 0 || x.tip > 0) expect(x.held).toBe(true); if (x.held) expect(x.hand).toBeGreaterThan(0.999) }
    })
    and('提起來才往旁邊走，走到了才傾倒', () => {
      for (const x of all) { if (x.over > 0.1) expect(x.up).toBeGreaterThan(0.5); if (x.tip > 0.2) expect(x.over).toBeGreaterThan(0.88) }
    })
    and('倒的時候是斜的', () => { for (const x of all) if (x.pour > 0.15 && x.pour < 0.85) expect(x.tip).toBeGreaterThan(0.95) })
    and('碟子裡有醬油，是倒到一半以後的事；芥末也是放下去以後的事', () => {
      expect(DASH_DONE).toBeGreaterThan(DASH.tip); expect(DASH_DONE).toBeLessThan(DASH.pour)
      expect(DAB_DONE).toBeGreaterThan(DAB.tip); expect(DAB_DONE).toBeLessThan(DAB.pour)
    })
    and('整套不到五秒，吃一樣菜的一半時間以內', () => { expect(DASH_S).toBeLessThan(4); for (const k of KINDS) { expect(dashSeconds(k)).toBeLessThan(5); expect(dashSeconds(k)).toBeLessThan(GUEST_EAT_SECONDS / 2) } })
  })
})

feature('山葵：吃魚、壽司、天婦羅的人會用（第 1967 項）', () => {
  const of = (orders: string[]) => Array.from({ length: 1000 }, (_, i) => wasabiOf(i + 1, orders))
  scenario('一個平常的晚上看得到', ({ then, and, but }) => {
    then('點了魚的客人四到七成會用', () => { const n = of(['Saury']).filter(Boolean).length / 1000; expect(n).toBeGreaterThan(0.4); expect(n).toBeLessThan(0.7) })
    and('點手卷、天婦羅的也會', () => { for (const o of ['HandRoll', 'Tempura']) expect(of([o]).filter(Boolean).length).toBeGreaterThan(300) })
    and('全部的客人裡每十位至少兩位', () => { const all = night(); expect(all.filter((x) => wasabiOf(x.id, x.orders)).length / all.length).toBeGreaterThan(0.2) })
    but('只吃雞肉串、玉米、甜點的不用', () => { expect(of(['Yakitori', 'GrilledCorn', 'NetMochi']).filter(Boolean)).toHaveLength(0) })
  })
  scenario('沾在哪裡', ({ then, and }) => {
    then('魚與手卷：點進醬油碟攪開', () => { for (const o of ['Saury', 'HandRoll']) for (const d of of([o])) if (d) expect(d.to).toBe('dish') })
    and('天婦羅沒有醬油碟：放一點在盤子邊', () => { for (const d of of(['Tempura'])) if (d) expect(d.to).toBe('plate') })
  })
  scenario('先倒醬油、吃一口，再挖山葵', ({ then, and }) => {
    const both = Array.from({ length: 2000 }, (_, i) => dashesOf(i + 1, ['Saury', 'Mackerel'])).filter((l) => l.length === 2)
    then('兩樣都用的人不少', () => expect(both.length).toBeGreaterThan(250))
    and('醬油在前、山葵在後，中間隔著吃的', () => { for (const [a, b] of both) { expect([a.kind, b.kind]).toEqual(['soy', 'wasabi']); expect(b.at - a.at).toBeGreaterThan(0.89) } })
  })
  scenario('有人放太多，嗆到', ({ then }) => {
    then('用山葵的人裡一到三成', () => { const l = of(['Saury']).filter((d): d is Dash => !!d), n = l.filter((d) => d.hot).length / l.length; expect(n).toBeGreaterThan(0.1); expect(n).toBeLessThan(0.3) })
  })
})

// (the tray's frame: +x the customer's left, -z toward them; the bar's top just under it, a place's food past it from them, its soy dish at the plate's end on their left.
// 第 2012 項，店主附圖：「手臂短短的是本遊戲的風格取向」：盤子從隔板上緣搬到兩個座位中間、客人這一側，手短短的就拿得到)
feature('醬料放在兩個座位中間的小漆盤裡（第 1967、2012 項）', () => {
  scenario('小漆盤整個站在吧台上，三樣東西站在盤子裡，彼此不碰', ({ then, and }) => {
    then('盤子不超出吧台邊，離兩邊的飲料 1 公分以上', () => {
      expect(TRAY_AT.lay - TRAY.hz).toBeGreaterThan(-0.341 + 0.01)
      expect(SETTING.drink[1] - SETTING_R.drink - (TRAY_AT.lay + TRAY.hz)).toBeGreaterThan(0.01)
    })
    and('兩個座位中間放得下：不擠到旁邊座位正前方的東西', () => { for (const c of GRILL_COUNTERS) { const gap = Math.abs(seatAlong(c, 1) - seatAlong(c, 0)) / 2; expect(gap - TRAY.hx).toBeGreaterThan(0.2) } })
    and('每一樣的腳都在盤底上、在盤邊以內', () => { for (const k of KINDS) { const [x, y, z] = COND_AT[k]; expect(y).toBeCloseTo(0.0045, 6); expect(Math.abs(x) + 0.03).toBeLessThan(TRAY.hx - 0.003); expect(Math.abs(z)).toBeLessThan(0.006) } })
    and('相鄰兩樣中心隔 5.5 公分以上（最胖的兩樣半徑加起來 5.7，壺嘴與把手斜著放）', () => { expect(Math.abs(COND_AT.soy[0] - COND_AT.wasabi[0])).toBeGreaterThan(0.055); expect(Math.abs(COND_AT.spice[0] - COND_AT.wasabi[0])).toBeGreaterThan(0.055) })
  })
  scenario('東西跟著手走，倒在該倒的地方，不碰到別的東西', ({ then, and }) => {
    const down = -TRAY_AT.up
    const runs = ([['soy', 'dish'], ['soy', 'plate'], ['spice', 'plate'], ['wasabi', 'dish'], ['wasabi', 'plate']] as const).flatMap(([kind, to]) => [-0.36, 0.36].map((x) => {
      const at = to === 'dish' ? new THREE.Vector3(-x + SETTING.sauce[0], down + 0.012, SETTING.sauce[1] - TRAY_AT.lay) : new THREE.Vector3(-x, down + 0.036, SETTING.plate - TRAY_AT.lay)
      return { kind, to, x: -x, at, h: newHeld(1, 0, 0, { kind, to, at: 1 }, 0, at) }
    }))
    then('手一直貼在它旁邊，一格不會跳', () => {
      for (const { h, kind, x } of runs) {
        let was: THREE.Vector3 | null = null, at: THREE.Vector3 | null = null
        for (let k = 0.135; k < 0.93; k += 0.002) {
          place(h, k)
          const pos = new THREE.Vector3().setFromMatrixPosition(h.m)
          const mid = gripOf(kind, new THREE.Vector3()).applyMatrix4(h.m).distanceTo(h.hand)
          expect(mid, `${kind} ${k}`).toBeLessThan(kind === 'wasabi' ? 0.03 : 0.085)
          if (was) expect(was.distanceTo(h.hand), `${kind} ${x} ${k}`).toBeLessThan(0.023)
          if (at) expect(at.distanceTo(pos), `${kind} ${x} ${k}`).toBeLessThan(0.026)
          was = h.hand.clone(); at = pos
        }
      }
    })
    and('還沒拿起來、放回去以後，就在原來的位置', () => { for (const { h, kind } of runs) for (const k of [0, 0.99]) { place(h, k); if (kind !== 'wasabi') expect(new THREE.Vector3().setFromMatrixPosition(h.m).distanceTo(new THREE.Vector3(...COND_AT[kind]))).toBeLessThan(1e-4) } })
    and('倒的時候瓶口在正上方 5 到 13 公分，手在客人這一側', () => {
      for (const { h, kind, at } of runs) if (kind !== 'wasabi') for (const k of [0.48, 0.55, 0.62]) {
        place(h, k)
        const m = h.lip.clone().applyMatrix4(h.m)
        expect(Math.hypot(m.x - at.x, m.z - at.z)).toBeLessThan(0.005)
        expect(m.y - at.y).toBeGreaterThan(0.05); expect(m.y - at.y).toBeLessThan(0.13)
        expect(h.hand.z, `${kind} ${k}`).toBeLessThan(at.z - 0.02)
        expect(h.hand.y - down).toBeGreaterThan(0.12)
      }
    })
    and('攪山葵時匙尖在醬油碟裡轉，手在客人這一側、離桌面有距離', () => {
      for (const { h, kind, to, at } of runs) if (kind === 'wasabi') for (const k of [0.56, 0.62, 0.68]) {
        place(h, k)
        const m = new THREE.Vector3().setFromMatrixPosition(h.m)
        expect(Math.hypot(m.x - at.x, m.z - at.z)).toBeLessThan(to === 'dish' ? 0.02 : 0.05)
        expect(m.y - at.y).toBeLessThan(0.012); expect(m.y - at.y).toBeGreaterThan(-0.002)
        expect(h.hand.z).toBeLessThan(m.z - 0.01); expect(h.hand.y - down).toBeGreaterThan(0.07)
      }
    })
    and('拿過去時，從自己與隔壁的飲料瓶旁邊或上面過去', () => {
      for (const { h, x, kind } of runs) for (let k = 0.2; k < 0.9; k += 0.002) {
        place(h, k)
        // (where the places' drinks stand, 0.262 to their right: the tallest, the 2 l of tea, 0.31 with its cap 0.014 about; the rest 0.25 at the most, 0.037 about; the hand
        // 0.055 about its middle)
        for (const seat of [x, x > 0 ? x - 0.72 : x + 0.72]) {
          const off = Math.hypot(h.hand.x - (seat - SETTING.drink[0]), h.hand.z - (SETTING.drink[1] - TRAY_AT.lay)) - 0.055
          if (off < 0.015) expect(h.hand.y - down - 0.055, `${kind} ${seat} ${k}`).toBeGreaterThan(0.31)
          else if (off < 0.032) expect(h.hand.y - down - 0.055, `${kind} ${seat} ${k}`).toBeGreaterThan(0.25)
        }
      }
    })
  })

  scenario('每兩位客人中間一盤，都不用趴過盤子去拿', ({ then, and }) => {
    // (item 1965: one in every gap, five places to a counter)
    then('每個座位用自己左手邊那一盤，最後一個座位跟旁邊那位共用', () => {
      let first = 0
      for (const c of GRILL_COUNTERS) { for (let n = 0; n < c.seats; n++) expect(shelfOf(first + n)).toBe(first + Math.min(n, c.seats - 2)); first += c.seats }
    })
    and('從座位中間到盤子不超過 48 公分', () => {
      for (const c of GRILL_COUNTERS) sharedAlong(c).forEach((x, j) => {
        for (const n of [j, j + 1]) for (const at of Object.values(COND_AT)) {
          const d = new THREE.Vector2(x + at[0] - seatAlong(c, n), TRAY_AT.lay + at[2] - PLACE.chop).length()
          expect(d, `${j} ${n}`).toBeLessThan(0.48)
        }
      })
    })
  })
})

import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRY_S, MOP_STROKE, SWEEP_STROKE, WET_GAP, WET_MOST, WRING_S, leaveWet, mopStroke, sweepStroke, takesMop, wetRadius, wetness, wringAt, type Wet } from '@/game/service/floorCare'

feature('長柄掃把、長柄畚箕與拖把：站著掃、八字拖，拖過的地板濕亮慢慢乾', () => {
  scenario('掃地：掃把頭在面前的地上來回，掃向左前方的畚箕，回去時才微微抬起', ({ given, when, then, and }) => {
    given('掃了一段時間，每一格都量一次', (w) => { w.at = [] as { x: number; y: number; beat: number }[] })
    when('量兩個來回', (w) => {
      for (let t = 0; t < SWEEP_STROKE.period * 2; t += 0.01) { const p = sweepStroke(t, { x: 0, y: 0, z: 0 }); w.at.push({ x: p.x, y: p.y, beat: p.beat }) }
    })
    then('掃把頭都在從右邊到左邊這段之間，往畚箕（左邊）去的時候貼著地', (w) => {
      for (const p of w.at) {
        expect(p.x).toBeLessThanOrEqual(SWEEP_STROKE.from + 1e-9)
        expect(p.x).toBeGreaterThanOrEqual(SWEEP_STROKE.to - 1e-9)
        if (p.beat < 0.4) expect(p.y).toBe(0)
      }
    })
    and('回去的時候最多抬起一點點', (w) => {
      expect(Math.max(...w.at.map((p: { y: number }) => p.y))).toBeLessThanOrEqual(SWEEP_STROKE.lift + 1e-9)
      expect(Math.max(...w.at.map((p: { y: number }) => p.y))).toBeGreaterThan(0)
    })
  })

  scenario('拖地：拖把頭在地上走八字，左右來回一趟、前後兩趟，不離開地面', ({ given, then, and }) => {
    given('拖一個來回的每一格', (w) => {
      w.at = [] as { x: number; y: number; z: number }[]
      for (let t = 0; t <= MOP_STROKE.period; t += MOP_STROKE.period / 64) w.at.push(mopStroke(t, { x: 0, y: 0, z: 0 }))
    })
    then('從左擺到右，寬度就是設定的一半寬度兩倍', (w) => {
      const xs = w.at.map((p: { x: number }) => p.x)
      expect(Math.max(...xs)).toBeCloseTo(MOP_STROKE.half, 2)
      expect(Math.min(...xs)).toBeCloseTo(-MOP_STROKE.half, 2)
    })
    and('前後在兩個位置之間來回兩次（八字的兩個圈），一直貼著地', (w) => {
      let turns = 0
      for (let i = 2; i < w.at.length; i++) {
        const a = w.at[i - 2].z, b = w.at[i - 1].z, c = w.at[i].z
        if ((b - a) * (c - b) < 0) turns++
      }
      expect(turns).toBe(4)
      for (const p of w.at) expect(p.y).toBe(0)
    })
  })

  scenario('擰乾：拖把先放進擰乾器，壓桿壓下三次再拿出來', ({ given, then, and }) => {
    given('擰的每一格', (w) => { w.k = [] as { press: number; dip: number }[]; for (let t = 0; t <= WRING_S; t += 0.01) w.k.push(wringAt(t)) })
    then('壓桿壓到底三次', (w) => {
      let downs = 0, was = 0
      for (const k of w.k) { if (k.press > 0.95 && was <= 0.95) downs++; was = k.press }
      expect(downs).toBe(3)
    })
    and('拖把在擰乾器裡的時候才壓；一開始與最後都沒放進去', (w) => {
      for (const k of w.k) if (k.press > 0.01) expect(k.dip).toBe(1)
      expect(wringAt(0).dip).toBe(0)
      expect(wringAt(WRING_S).dip).toBe(0)
    })
  })

  scenario('拖過的地板留下濕亮的一塊塊，從邊緣慢慢乾掉', ({ given, when, then, and, but }) => {
    given('拖把從 0 走到 1（每 0.01 一格）', (w) => {
      w.list = [] as Wet[]
      for (let i = 0; i <= 100; i++) leaveWet(w.list, i * 0.01, 0, 0.08, i * 0.02)
    })
    then('一塊塊之間至少隔開設定的距離', (w) => {
      for (let i = 1; i < w.list.length; i++) expect(Math.hypot(w.list[i].x - w.list[i - 1].x, w.list[i].z - w.list[i - 1].z)).toBeGreaterThanOrEqual(WET_GAP - 1e-9)
      expect(w.list.length).toBeGreaterThan(10)
    })
    when('過了一半乾的時間', (w) => { w.half = wetRadius(w.list[0], w.list[0].at + DRY_S / 2) })
    and('剛拖過是全濕、乾的時候越來越快，到時間就完全乾', (w) => {
      expect(wetness(0)).toBe(1)
      expect(wetness(DRY_S)).toBe(0)
      expect(wetness(DRY_S * 0.25) - wetness(DRY_S * 0.5)).toBeLessThan(wetness(DRY_S * 0.5) - wetness(DRY_S * 0.75))
      expect(w.half).toBeGreaterThan(0)
      expect(w.half).toBeLessThan(w.list[0].r)
    })
    but('乾掉的會被拿掉，最多留著設定的塊數', (w) => {
      leaveWet(w.list, 5, 5, 0.08, 100 + DRY_S)
      expect(w.list.length).toBe(1)
      const many: Wet[] = []
      for (let i = 0; i < WET_MOST + 20; i++) leaveWet(many, i, 0, 0.08, i * 0.01)
      expect(many.length).toBe(WET_MOST)
    })
  })

  scenario('拖把來回拖同一個地方，那一塊重新變濕，不會一塊疊一塊', ({ given, when, then }) => {
    given('拖過一個地方，再拖到別處', (w) => {
      w.list = [] as Wet[]
      leaveWet(w.list, 0, 0, 0.2, 0)
      leaveWet(w.list, 1, 0, 0.2, 1.5)
    })
    when('3 秒後拖把又回到第一個地方', (w) => { leaveWet(w.list, 0.03, 0, 0.2, 3) })
    then('還是兩塊，回到的那一塊從現在起算濕', (w) => {
      expect(w.list.length).toBe(2)
      const back = w.list.find((x: Wet) => x.x === 0)!
      expect(back.at).toBe(3)
      expect(w.list[w.list.length - 1]).toBe(back)
    })
  })

  scenario('收店後只有一支拖把：先放回掃把的人去拖，拖把不在或拖過了就只放回去', ({ then }) => {
    then('拖把在桶裡、還沒拖過才拿', () => {
      expect(takesMop(false, false)).toBe(true)
      expect(takesMop(true, false)).toBe(false)
      expect(takesMop(false, true)).toBe(false)
    })
  })
})

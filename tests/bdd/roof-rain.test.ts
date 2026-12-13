import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BEAD_S, ROOF_TRACE, WET_DARK, dripGap, roofFlow, roofFlowSpeed, roofWet, wetShade } from '@/game/world/roofRain'
import {
  BAMBOO_X, BAND, BARGE, CORNER_COURSES, COURSES, FILM, FISH_PANS, FISH_ROOF, LAP, OVER_LAP, TROUGHS, boardTop, cornerEnd, cornerFlow, fishFlow, fishTop,
  frontDrips, frontFlows, profH, rises, roofTopAt, surfYAt, troughFlow,
} from '@/shops/grill/guestbar/roofShape'

const KS = [0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.35, 0.5, 0.7, 0.85, 1]

feature('下雨時前段屋頂的水往下滑（第 1611 項）', () => {
  scenario('晴天屋面沒有水流，瓦也不變深', ({ then, and }) => {
    then('沒下雨、或只有一點雨絲，屋面上沒有水在流', () => {
      expect(roofFlow(0)).toBe(0)
      expect(roofFlow(ROOF_TRACE)).toBe(0)
    })
    and('地面也乾的時候，瓦是原本的顏色', () => expect(wetShade(roofWet(0, 0))).toBe(1))
  })

  scenario('雨越大，屋面的水流越濃、流得越快', ({ then, and }) => {
    then('水流的濃淡隨雨勢一路往上，大雨時最濃', () => {
      for (let i = 1; i < KS.length; i++) expect(roofFlow(KS[i])).toBeGreaterThanOrEqual(roofFlow(KS[i - 1]))
      expect(roofFlow(1)).toBe(1)
    })
    and('小雨也看得到水在流（雨勢一半時已經超過六成）', () => expect(roofFlow(0.5)).toBeGreaterThan(0.6))
    and('流速隨雨勢變快', () => { for (let i = 1; i < KS.length; i++) expect(roofFlowSpeed(KS[i])).toBeGreaterThan(roofFlowSpeed(KS[i - 1])) })
  })

  scenario('一下雨瓦就濕、變深；雨停之後跟著地面慢慢乾', ({ then, and }) => {
    then('雨勢到三分之一，瓦就全濕了', () => expect(roofWet(0.34, 0)).toBe(1))
    and('雨停了，地面還潮的時候瓦也還是濕的，跟地面一起乾', () => {
      expect(roofWet(0, 0.5)).toBe(0.5)
      expect(roofWet(0, 0)).toBe(0)
    })
    and('濕透的瓦深一些，但不會黑掉（原本顏色的六到九成）', () => {
      expect(wetShade(1)).toBe(1 - WET_DARK)
      expect(wetShade(1)).toBeGreaterThan(0.6)
      expect(wetShade(1)).toBeLessThan(0.9)
    })
  })

  scenario('雨越大、流到那裡的水越多，簷口滴得越密', ({ then, and }) => {
    then('同一個地方，雨越大滴得越快', () => { for (let i = 1; i < KS.length; i++) expect(dripGap(KS[i], 1, 0.5)).toBeLessThan(dripGap(KS[i - 1], 1, 0.5)) })
    and('收了唐破風那段水的肩膀瓦溝，比一般瓦溝滴得快；小屋頂的瓦溝最慢', () => {
      const drips = frontDrips(), plain = drips.find((d) => d.share === 1)!, shoulder = drips.reduce((a, b) => (b.share > a.share ? b : a))
      expect(shoulder.share).toBeGreaterThan(plain.share)
      const fish = fishFlow(1, FISH_PANS[0]).share
      expect(dripGap(1, shoulder.share, 0.5)).toBeLessThan(dripGap(1, plain.share, 0.5))
      expect(dripGap(1, fish, 0.5)).toBeGreaterThan(dripGap(1, plain.share, 0.5))
    })
    and('水滴在簷口先聚一下再落下（不超過 0.25 秒）', () => expect(BEAD_S).toBeLessThanOrEqual(0.25))
  })

  scenario('整個前段的屋頂都有水：兩邊的瓦溝流到簷口；中間唐破風翹起的地方往回流，再從兩側的肩膀流下去', ({ then, and }) => {
    const flows = frontFlows()
    then('每一條瓦溝都有水往下流', () => {
      for (const x of TROUGHS) expect(troughFlow(x).rows.length, `${x}`).toBeGreaterThan(3)
    })
    and('兩邊直的簷口，每條瓦溝都一路流到簷口板下緣滴下', () => {
      for (const x of TROUGHS) if (![1, 2, 3, 4, 5].some((c) => rises(c, x))) expect(troughFlow(x).drip, `${x}`).not.toBe(null)
    })
    and('唐破風翹起的那幾排瓦，水往後流回上一排瓦的下緣，再往兩側流到肩膀那條會流到簷口的瓦溝', () => {
      expect(CORNER_COURSES.length).toBeGreaterThan(0)
      for (const c of CORNER_COURSES) for (const side of [-1, 1] as const) {
        const end = cornerEnd(c, side)!
        expect(troughFlow(end).drip, `${c} ${side}`).not.toBe(null)
        expect(cornerFlow(c, side), `${c} ${side}`).not.toBe(null)
      }
    })
    and('正中間（鬼板下）不滴水', () => expect(troughFlow(TROUGHS[Math.floor(TROUGHS.length / 2)]).drip).toBe(null))
    and('水流不多：前段整片不到 2,500 個三角面', () => expect(flows.reduce((n, f) => n + (f.rows.length - 1) * 4, 0)).toBeLessThan(2500))
  })

  scenario('滴水從簷口板的下緣落下，不在半空中；竹子那段不滴', ({ then, and }) => {
    const drips = frontDrips()
    then('每一滴都在那裡簷口板下緣的正下方幾公釐（唐破風兩側翹起的地方也一樣）', () => {
      for (const { at } of drips) {
        const foot = surfYAt(at[0], 1.06, BARGE.foot)
        expect(foot - at[1], `${at[0]}`).toBeGreaterThan(0.002)
        expect(foot - at[1], `${at[0]}`).toBeLessThan(0.01)
        expect(at[2]).toBeGreaterThan(BARGE.z1)
      }
      expect(Math.max(...drips.map((d) => d.at[1]))).toBeGreaterThan(Math.min(...drips.map((d) => d.at[1])) + 0.02)
    })
    and('竹子上方沒有滴水', () => { for (const { at } of drips) expect(at[0] > BAMBOO_X[0] && at[0] < BAMBOO_X[1], `${at[0]}`).toBe(false) })
  })

  scenario('水流貼著瓦面上方幾公釐：不切進瓦，也不浮起來', ({ then, and }) => {
    // (the rows on the courses: behind the end tiles' band (at its back face it rises over it, a weir of 8 mm the water spills over))
    const onRoof = (f: ReturnType<typeof troughFlow>) => f.rows.filter((r) => r.pts[1][2] < BAND.z0 - 0.004 && r.pts[1][2] > 0.3)
    then('瓦溝裡的水，比瓦面（含疊瓦的抬高）高、但不超過一公分', () => {
      for (const x of TROUGHS) for (const r of onRoof(troughFlow(x))) {
        const [px, py, pz] = r.pts[1], base = boardTop(px, pz) + profH(px)
        expect(py - base, `${x} ${pz}`).toBeGreaterThan(FILM * 0.6)
        expect(py - base, `${x} ${pz}`).toBeLessThan(LAP + FILM + 0.004)
      }
    })
    and('跨過疊瓦的水離疊瓦的角夠遠：落到下一排瓦上的那一點在疊瓦前面', () => {
      for (const x of TROUGHS) for (const r of troughFlow(x).rows) {
        for (const c of COURSES.slice(1, -1)) if (r.pts[1][2] > c && r.pts[1][2] < c + 0.003) expect(r.pts[1][2] - c, `${x} ${c}`).toBeGreaterThanOrEqual(OVER_LAP - 1e-9)
      }
    })
    and('小屋頂的水也在瓦面上方', () => {
      for (const z of FISH_PANS) for (const side of [-1, 1] as const) {
        const r = fishFlow(side, z).rows[1].pts[1]
        expect(r[1] - fishTop(Math.abs(r[0]))).toBeGreaterThan(0.002)
        expect(Math.abs(r[0])).toBeLessThan(FISH_ROOF.w2)
      }
    })
    and('雨絲打在前段屋頂的瓦上就停，不穿過去（屋面外不算）', () => {
      expect(roofTopAt(-0.5, 0.7)).toBeGreaterThan(boardTop(-0.5, 0.7))
      expect(roofTopAt(-0.5, 1.2)).toBe(null)
      expect(roofTopAt(-1.2, 0.7)).toBe(null)
    })
  })
})

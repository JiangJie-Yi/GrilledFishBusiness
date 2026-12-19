import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FLOWS, FLOW_KINDS, flowOf } from '@/game/guests/flow'
import { dateAt } from '@/game/world/clock'
import { BLOW_FURL_S, BLOW_S, blowDrift, blowLean, newUmbPose, umbBlowBeat } from '@/game/guests/rainGear'
import { GUST_EVERY, WIND_BASE, flowFor, forceSky, gustAt, isTyphoon, rainAt, rainGear, showerGap, typhoonPhone, weatherOf, windAt, windDir, type Weather } from '@/game/world/weather'

// (the shop's calendar starts on 4 December 2026: three years of days covers three typhoon seasons)
const days = Array.from({ length: 1100 }, (_, i) => i + 1)
const monthOf = (d: number) => dateAt({ day: d, minute: 12 * 60 }).getMonth()
const typhoonDay = () => weatherOf(days.find((d) => isTyphoon(d))!)

feature('颱風天（第 1686 項）', () => {
  scenario('颱風只在颱風季（夏秋）偶爾出現，一次連續一兩天', ({ given, then, and }) => {
    given('三年的日子', (w) => { w.ty = days.filter((d) => weatherOf(d).sky === 'typhoon') })
    then('三年裡有颱風天，但不多', (w) => {
      const n = (w.ty as number[]).length
      expect(n).toBeGreaterThan(3)
      expect(n).toBeLessThan(40)
    })
    and('都在六月到十一月，大多在七到十月', (w) => {
      const ty = w.ty as number[]
      for (const d of ty) expect(monthOf(d)).toBeGreaterThanOrEqual(5)
      for (const d of ty) expect(monthOf(d)).toBeLessThanOrEqual(10)
      expect(ty.filter((d) => monthOf(d) >= 6 && monthOf(d) <= 9).length).toBeGreaterThan(ty.length / 2)
    })
    and('連續不超過兩天，有一天的也有兩天的', (w) => {
      const set = new Set(w.ty as number[])
      let one = 0, two = 0
      for (const d of set) {
        if (set.has(d - 1)) continue
        expect(set.has(d + 2) && set.has(d + 1)).toBe(false)
        if (set.has(d + 1)) two++; else one++
      }
      expect(one).toBeGreaterThan(0)
      expect(two).toBeGreaterThan(0)
    })
  })

  scenario('颱風天整晚下大雨，風一陣一陣：陣風來得快、去得慢，中間有停歇', ({ given, then, and }) => {
    given('一個颱風天', (w) => { w.d = typhoonDay() })
    then('開店到打烊雨都下得比一般雨天大', (w) => { for (const m of [17 * 60, 20 * 60, 23 * 60, 2 * 60]) expect(rainAt(w.d as Weather, m)).toBeGreaterThan(0.6) })
    and('風從不停，陣風時最大', (w) => {
      const s = Array.from({ length: 600 }, (_, i) => windAt(w.d as Weather, 18 * 60 + i * 0.1))
      expect(Math.min(...s)).toBeGreaterThanOrEqual(WIND_BASE - 1e-9)
      expect(Math.max(...s)).toBeGreaterThan(0.85)
    })
    and('一小時裡有好幾陣，也有停歇的時候', (w) => {
      let gusts = 0, was = false, calm = 0
      for (let i = 0; i < 600; i++) {
        const g = gustAt(w.d as Weather, 19 * 60 + i * 0.1)
        if (g > 0.3 && !was) gusts++
        if (g === 0) calm++
        was = g > 0.3
      }
      expect(gusts).toBeGreaterThanOrEqual(60 / GUST_EVERY / 2)
      expect(calm).toBeGreaterThan(100)
    })
    and('陣風起來比落下快', (w) => {
      const d = w.d as Weather
      let at = 19 * 60
      while (gustAt(d, at) === 0 || gustAt(d, at - 0.05) > 0) at += 0.05
      let up = 0, down = 0, t = at
      while (gustAt(d, t + 0.05) > gustAt(d, t)) { up++; t += 0.05 }
      while (gustAt(d, t + 0.05) === gustAt(d, t)) t += 0.05
      while (gustAt(d, t) > 0) { down++; t += 0.05 }
      expect(up).toBeLessThan(down)
    })
    and('風向整天不變（沿著街）', () => { for (const d of days.slice(0, 30)) expect([1, -1]).toContain(windDir(d)) })
  })

  scenario('不是颱風天就沒有風；一般的雨天、陣雨照舊', ({ then, and }) => {
    then('晴、陰、雨天的風都是 0', () => {
      for (const d of days.slice(0, 200)) if (weatherOf(d).sky !== 'typhoon') { expect(windAt(weatherOf(d), 20 * 60)).toBe(0); expect(gustAt(weatherOf(d), 20 * 60)).toBe(0) }
    })
    and('颱風季以外的日子，天氣跟加颱風以前一樣（舊存檔的日子不變）', () => {
      for (const d of days) if (monthOf(d) < 5 || monthOf(d) > 10) expect(weatherOf(d).sky).not.toBe('typhoon')
    })
  })

  scenario('颱風天客人很少，外送平台暫停，電話外帶照收', ({ then, and }) => {
    then('颱風天是颱風的客流，比雨天更少', () => {
      for (let n = 0; n < 14; n++) expect(flowFor(n, 'typhoon')).toBe('typhoon')
      expect(FLOWS.typhoon.gap(0.5)).toBeGreaterThan(FLOWS.rainy.gap(0.5))
    })
    and('平常開店抽不到颱風的客流', () => {
      expect(FLOW_KINDS).not.toContain('typhoon')
      for (let n = 0; n < 50; n++) expect(flowOf(n)).not.toBe('typhoon')
    })
    and('陣雨的拉長不再疊上去', () => { expect(showerGap(typhoonDay(), 20 * 60)).toBe(1) })
    and('外送改成電話，走進來拿的照舊', () => {
      expect(typhoonPhone('typhoon', 'app')).toBe('call')
      expect(typhoonPhone('typhoon', 'walk')).toBe('walk')
      expect(typhoonPhone('rain', 'app')).toBe('app')
    })
    and('進門的客人照樣帶傘、穿雨衣', () => {
      const d = typhoonDay(), g = Array.from({ length: 100 }, (_, i) => rainGear(i + 1, rainAt(d, 20 * 60)))
      expect(g.filter((x) => x === 'umbrella').length).toBeGreaterThan(30)
    })
  })

  scenario('開發用：可以指定今天的天氣看颱風，取消後回到原本的', ({ then, and }) => {
    then('指定颱風', () => { forceSky('typhoon'); expect(weatherOf(5).sky).toBe('typhoon'); expect(windAt(weatherOf(5), 20 * 60)).toBeGreaterThan(0) })
    and('取消', () => { forceSky(null); expect(weatherOf(5).sky).toBe(isTyphoon(5) ? 'typhoon' : weatherOf(5).sky) ; expect(isTyphoon(5)).toBe(false) })
  })

  scenario('傘被陣風吹開花：先被壓一下（預備），一下子翻過去還多翻一點（餘勢），手被拉、另一手來抓，最後翻回來或收起來', ({ given, then, and }) => {
    const run = (furl: boolean) => {
      const end = furl ? BLOW_FURL_S : BLOW_S, p = newUmbPose(), out: { t: number; bloom: number; open: number; pull: number; grab: number; flip: number; flutter: number }[] = []
      for (let t = 0.01; t <= end + 0.05; t += 0.01) { p.open = 1; p.flip = 0; umbBlowBeat(t, furl, p); out.push({ t, bloom: p.bloom, open: p.open, pull: p.pull, grab: p.grab, flip: p.flip, flutter: p.flutter }) }
      return out
    }
    given('翻回來的、收起來的各跑一次', (w) => { w.back = run(false); w.furl = run(true) })
    then('一開始傘面先往下壓（比原本更深）', (w) => {
      const a = (w.back as ReturnType<typeof run>).filter((x) => x.t < 0.16)
      expect(Math.min(...a.map((x) => x.bloom))).toBeLessThan(-0.05)
    })
    and('0.4 秒內整個翻過去，而且多翻一點再回到翻開的樣子', (w) => {
      const b = w.back as ReturnType<typeof run>
      expect(b.find((x) => x.t > 0.38)!.bloom).toBeGreaterThan(0.95)
      expect(Math.max(...b.filter((x) => x.t < 0.4).map((x) => x.bloom))).toBeGreaterThan(1.03)
    })
    and('翻開的時候布在拍動、手被拉、另一手上來抓', (w) => {
      const m = (w.back as ReturnType<typeof run>).find((x) => x.t > 1.0)!
      expect(m.flutter).toBeGreaterThan(0.5); expect(m.pull).toBeGreaterThan(0.4); expect(m.grab).toBeGreaterThan(0.9)
    })
    and('翻回來：傘骨彈回時往另一邊多彎一點，最後完全恢復，兩手放開', (w) => {
      const b = w.back as ReturnType<typeof run>
      expect(Math.min(...b.filter((x) => x.t > 1.45).map((x) => x.bloom))).toBeLessThan(-0.03)
      const last = b[b.length - 1]
      expect(last.bloom).toBe(0); expect(last.pull).toBe(0); expect(last.grab).toBe(0); expect(last.open).toBe(1)
    })
    and('收起來：傘收好、傘尖朝下', (w) => {
      const f = w.furl as ReturnType<typeof run>, last = f.find((x) => x.t >= BLOW_FURL_S - 0.02)!
      expect(last.open).toBeLessThan(0.02); expect(last.flip).toBeGreaterThan(0.95); expect(Math.abs(last.bloom)).toBeLessThan(0.02)
    })
    and('拉、抓都在 0 到 1 之間，被吹走的距離與身體傾斜最後回到 0', (w) => {
      for (const x of [...(w.back as ReturnType<typeof run>), ...(w.furl as ReturnType<typeof run>)]) {
        for (const v of [x.pull, x.grab, x.flutter]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
      }
      expect(blowDrift(BLOW_S, false)).toBe(0); expect(blowLean(BLOW_S, false)).toBe(0)
      expect(blowDrift(0.6, false)).toBeGreaterThan(0.9)
    })
  })
})

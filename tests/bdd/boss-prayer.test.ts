import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AM_SETTLE_MS, BOW, BOWS, BOW_S, CLAPS, PRAY_HOLD, PRAY_S, amPrayGoes, prayBeat, praysTonight } from '@/game/staff/bossPrayer'

// (item 1201, the owner's, 2026-12-06: 「下班候老闆偶爾會去拜」)
feature('下班後老闆偶爾去拜神龕（第 1201 項）', () => {
  scenario('偶爾才去拜，不會天天', ({ given, then, and }) => {
    given('連著 120 個營業日', (w) => { w.days = Array.from({ length: 120 }, (_, i) => praysTonight(i + 1)) })
    then('拜的晚上大約四天一次（一成五到三成五）', (w) => {
      const n = w.days.filter(Boolean).length
      expect(n).toBeGreaterThanOrEqual(18)
      expect(n).toBeLessThanOrEqual(42)
    })
    and('不會連著兩晚都拜', (w) => { for (let i = 1; i < w.days.length; i++) expect(w.days[i] && w.days[i - 1]).toBe(false) })
    and('同一天問幾次都一樣', () => { for (let d = 1; d < 40; d++) expect(praysTonight(d)).toBe(praysTonight(d)) })
  })
  scenario('照神棚的拜法：二禮二拍手一禮', ({ given, then, and }) => {
    given('每 0.02 秒看他一次', (w) => { w.beats = Array.from({ length: Math.round(PRAY_S / 0.02) + 1 }, (_, i) => ({ t: i * 0.02, ...prayBeat(i * 0.02) })) })
    then('先深深鞠躬兩次，再拍手兩次，最後鞠躬一次', (w) => {
      const bows: number[] = []
      let down = false
      for (const b of w.beats) { if (!down && b.bow > 0.9) { down = true; bows.push(b.t) } else if (down && b.bow < 0.1) down = false }
      expect(bows.length).toBe(3)
      expect(bows[0]).toBeLessThan(CLAPS[0])
      expect(bows[1]).toBeLessThan(CLAPS[0])
      expect(bows[2]).toBeGreaterThan(CLAPS[1])
    })
    and('拍手的時候雙手合在胸前、沒有鞠躬', () => {
      for (const c of CLAPS) { const b = prayBeat(c); expect(b.join).toBeGreaterThan(0.95); expect(b.apart).toBeLessThan(0.05); expect(b.bow).toBeLessThan(0.05) }
    })
    and('拍手之前雙手拉開一點', () => { for (const c of CLAPS) expect(prayBeat(c - 0.12).apart).toBeGreaterThan(0.9) })
    and('鞠躬時雙手在身側，最後站直', (w) => {
      for (const b of w.beats) if (b.bow > 0.5) expect(b.join).toBeLessThan(0.05)
      const end = prayBeat(PRAY_S)
      expect(end.bow).toBeLessThan(0.01)
      expect(end.join).toBeLessThan(0.01)
    })
  })
  // (item 1274, the owner's, 2026-12-07: 「鞠躬的樣子過於生硬」)
  scenario('鞠躬不再像一根棍子：有預備、先快後慢、底下停一下、起身先慢、頭慢半拍（第 1274 項）', ({ given, then, and }) => {
    given('三次鞠躬各自開始往下的時刻', (w) => { w.bows = BOWS })
    then('往下之前先微微挺胸（往後一點點）', (w) => { for (const t0 of w.bows) expect(prayBeat(t0 - 0.05).bow).toBeLessThan(0) })
    and('往下先快後慢：往下的時間過一半，已經彎了大半', (w) => { for (const t0 of w.bows) expect(prayBeat(t0 + BOW.down / 2).bow).toBeGreaterThan(0.75) })
    and('彎到底停一下（至少 0.4 秒）', (w) => {
      for (const t0 of w.bows) for (let k = 0; k <= 8; k++) expect(prayBeat(t0 + BOW.down + k * 0.05).bow).toBeGreaterThan(0.98)
    })
    and('起身先慢：開始起身 0.15 秒還幾乎在最低處', (w) => {
      for (const t0 of w.bows) expect(prayBeat(t0 + BOW.down + BOW.hold + 0.15).bow).toBeGreaterThan(0.85)
    })
    and('起身稍微過頭一點，再站定', (w) => {
      for (const t0 of w.bows) {
        const after = Array.from({ length: 20 }, (_, i) => prayBeat(t0 + BOW.down + BOW.hold + BOW.up - 0.1 + i * 0.02).bow)
        expect(Math.min(...after)).toBeLessThan(0)
        expect(Math.abs(prayBeat(t0 + BOW_S - BOW.lift).bow)).toBeLessThan(0.001)
      }
    })
    and('頭比身體慢半拍：往下時頭還沒跟上，起身時頭還低著', (w) => {
      for (const t0 of w.bows) {
        expect(prayBeat(t0 + 0.15).nod).toBeLessThan(-0.1)
        expect(prayBeat(t0 + BOW.down + BOW.hold + BOW.up / 2).nod).toBeGreaterThan(0.1)
      }
    })
  })
  // (item 1295, the owner's, 2026-12-07: 「要有拜拜合掌的樣子」)
  scenario('拍完手合掌祈禱：雙手合在胸前，整句祈禱說完才放下（第 1295 項）', ({ given, then, and }) => {
    given('每 0.02 秒看他一次', (w) => { w.beats = Array.from({ length: Math.round(PRAY_S / 0.02) + 1 }, (_, i) => ({ t: i * 0.02, ...prayBeat(i * 0.02) })) })
    then('第二次拍手後雙手合在胸前至少三秒，沒有拉開', (w) => {
      const held = w.beats.filter((b) => b.t >= CLAPS[1] && b.join > 0.99 && b.apart < 0.01)
      expect(held.length * 0.02).toBeGreaterThanOrEqual(3)
    })
    and('祈禱的時候雙手一直合著', (w) => { for (const b of w.beats) if (b.praying) expect(b.join).toBeGreaterThan(0.95) })
    and('祈禱的時候頭微低、身體微微前傾，不是鞠躬', (w) => {
      const p = w.beats.filter((b) => b.praying && b.t > CLAPS[1] + 0.7 && b.t < CLAPS[1] + PRAY_HOLD - 0.7)
      expect(p.length).toBeGreaterThan(0)
      for (const b of p) { expect(b.nod).toBeGreaterThan(0.3); expect(b.bow).toBeGreaterThan(0.05); expect(b.bow).toBeLessThan(0.2) }
    })
    and('拍手時右手低一點，合掌祈禱時兩手對齊', () => {
      for (const c of CLAPS) expect(prayBeat(c).clap).toBeGreaterThan(0.95)
      expect(prayBeat(CLAPS[1] + 1).clap).toBeLessThan(0.01)
    })
  })
  // (item 1478, the owner's, 2026-12-11: 「開場時老闆都會這樣走，有點迂迴。」, the third time after items 1387 and 1422)
  scenario('開頁正好是早上、店裡的地圖很晚才做好：老闆等地圖好了才出發去拜，不先照走道的中線走（第 1478 項）', ({ given, when, then, and }) => {
    given('早上該去拜了，店裡的地圖還沒做好（頁面慢，或剛開就被切到別的視窗）', (w) => { w.made = false })
    when('從該去的時候起，過了 10 秒、90 秒、3 分鐘、10 分鐘', (w) => { w.goes = [10_000, 90_000, 180_000, 600_000].map((ms) => amPrayGoes(ms, w.made)) })
    then('他一次都不出發（以前等到 90 秒就不等了，照走道的中線走過神棚再折回來）', (w) => { expect(w.goes).toEqual([false, false, false, false]) })
    and('地圖一做好他就出發', () => { expect(amPrayGoes(600_000, true)).toBe(true) })
    and('頁面剛開的頭幾秒照舊先不走（店裡的東西還沒擺好）', () => {
      expect(amPrayGoes(AM_SETTLE_MS - 1, true)).toBe(false)
      expect(amPrayGoes(AM_SETTLE_MS, true)).toBe(true)
    })
  })
})

import { expect } from 'vitest'
import { BRIM, FILL_S, GLUG_LITRES, TAP_LPS, TRAY_DRAIN_S, pourInto, runTap, streamFall, tapRuns, trayStep } from '@/game/service/tapRun'
import { CUP_SEEN_S, SWEPT_SHARE, backInTube, cupClean, cupDue, cupFate, cupGood, cupHome, cupPutAway, spillOf, tapFree, tapNear, type CupLies } from '@/game/service/looseCups'
import { BIN_MOST, TUBE_MOST, pullCup, freshPaperCups } from '@/game/service/paperCups'
import { CUP_LITRES, JUG_LITRES, TANK_LITRES, cupsLeft, freshJug, type Jug } from '@/game/service/waterJug'
import { CUP_MUTTERS, CUP_SEAT_THANKS } from '@/data/waterLines'
import { tipIn } from '@/data/tipText'
import { feature, scenario } from './bdd'

// (item 1877, the owner's 「壓水的時候水會直接流，除非我拖曳紙杯架的紙杯，它可以放到水台上…」)
/** a tap held in for `s` seconds, a frame at a time: the bottle and the tank after, the water that's run, the glugs heard */
function held(j: Jug, s: number, dt = 1 / 60) {
  let out = 0, glugs = 0
  for (let t = 0; t < s - 1e-9; t += dt) { const r = runTap(j, TAP_LPS * dt); j = r.jug; out += r.out; if (r.fed > 0) glugs++ }
  return { j, out, glugs }
}

feature('飲水機：按住出水、紙杯自己放', () => {
  scenario('按住出水口水就一直流，放開就停；水從桶裡來，一顆一顆氣泡往上冒', ({ given, when, then, and }) => {
    given('滿的水桶', (w) => { w.j = freshJug() })
    when(`按住 ${FILL_S} 秒`, (w) => { w.r = held(w.j as Jug, FILL_S) })
    then('流出一杯', (w) => { expect((w.r as { out: number }).out).toBeCloseTo(CUP_LITRES, 2) })
    and('桶裡少掉的，就是流出來的（機內的水箱照樣補滿到差不到一顆氣泡）', (w) => {
      const r = w.r as { j: Jug; out: number }
      expect(JUG_LITRES + TANK_LITRES - r.j.bottle - r.j.tank).toBeCloseTo(r.out, 6)
      expect(r.j.tank).toBeGreaterThan(TANK_LITRES - GLUG_LITRES - 1e-6)
    })
    and('冒了三到四次氣泡', (w) => { const n = (w.r as { glugs: number }).glugs; expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(4) })
    and('客人接著來，照樣接得到整杯', (w) => { expect(cupsLeft((w.r as { j: Jug }).j)).toBe(Math.floor((JUG_LITRES + TANK_LITRES) / CUP_LITRES) - 1) })
  })

  scenario('桶空了，把機內剩的流完就沒水了', ({ given, when, then, and }) => {
    given('空桶、機內半杯', (w) => { w.j = { bottle: 0, tank: CUP_LITRES / 2 } })
    when('一直按著', (w) => { w.r = held(w.j as Jug, 10) })
    then('只流出半杯', (w) => { expect((w.r as { out: number }).out).toBeCloseTo(CUP_LITRES / 2, 6) })
    and('按了也沒水', (w) => { expect(tapRuns((w.r as { j: Jug }).j)).toBe(false) })
    and('桶裡只剩一點點的時候，那一點也會流下來', () => { expect(runTap({ bottle: 0.01, tank: TANK_LITRES - 0.1 }, 0.001).jug.bottle).toBe(0) })
  })

  scenario('杯子放在水台上：水流進杯子，滿了還按著就溢出來，流到接水盤', ({ when, then, and }) => {
    when(`空杯接 ${FILL_S} 秒`, (w) => { w.a = pourInto(0, CUP_LITRES) })
    then('剛好一杯，沒有溢出來', (w) => { expect(w.a).toEqual({ full: 1, over: 0 }) })
    and('再接半杯：到杯口為止，多的溢出來', () => {
      const r = pourInto(1, CUP_LITRES / 2)
      expect(r.full).toBe(BRIM)
      expect(r.over).toBeCloseTo(CUP_LITRES * (1.5 - BRIM), 9)
    })
  })

  scenario('沒有杯子：水落在接水盤，慢慢積起來，停了再慢慢退', ({ when, then, and }) => {
    when('直接流四秒', (w) => { let l = 0; for (let i = 0; i < 240; i++) l = trayStep(l, TAP_LPS / 60, 1 / 60); w.l = l })
    then('積得看得到（超過一半），沒有一下就滿', (w) => { expect(w.l as number).toBeGreaterThan(0.5); expect(w.l as number).toBeLessThan(1) })
    and('一直流也只到格柵上面，不會更高', () => { let l = 0; for (let i = 0; i < 6000; i++) l = trayStep(l, TAP_LPS / 60, 1 / 60); expect(l).toBeLessThanOrEqual(1) })
    and(`停了以後 ${TRAY_DRAIN_S} 秒內退光`, () => { expect(trayStep(1, 0, TRAY_DRAIN_S)).toBe(0); expect(trayStep(1, 0, TRAY_DRAIN_S / 2)).toBeCloseTo(0.5, 9) })
    and('水柱從出水嘴往下掉，十分之一秒就碰到水台', () => { expect(streamFall(0)).toBe(0); expect(streamFall(0.13)).toBeGreaterThan(0.125) })
  })

  scenario('拖著杯子靠近水台：吸到最近的那個嘴，有杯子的嘴不能再放', ({ then, and }) => {
    const at = { hot: -0.06, warm: 0, cold: 0.06 }
    then('靠左放到熱水口', () => { expect(tapNear(-0.05, at, new Set())).toBe('hot') })
    and('熱水口有杯子了，就放到溫水口', () => { expect(tapNear(-0.05, at, new Set(['hot']))).toBe('warm') })
    and('三個都有杯子，放不下', () => { expect(tapNear(0, at, new Set(['hot', 'warm', 'cold']))).toBeNull() })
    and('客人來裝水，想要的那個嘴下面有老闆的杯子，就用別的', () => {
      expect(tapFree('cold', new Set())).toBe('cold')
      expect(tapFree('cold', new Set(['cold']))).toBe('warm')
      expect(tapFree('warm', new Set(['warm']))).toBe('cold')
    })
  })

  scenario('掉在地上的杯子：乾淨的放回杯架，用過的丟回收桶', ({ then, and }) => {
    then('沒裝過水的是乾淨的，放回去杯架多一個', () => {
      expect(cupClean({ used: false, full: 0 })).toBe(true)
      expect(cupHome({ used: false, full: 0 }, { tube: 10, bin: 0 })).toBe('tube')
      expect(cupPutAway('tube', { tube: 10, bin: 0 })).toEqual({ tube: 11, bin: 0 })
    })
    and('抽出來又放回去，一個都沒少', () => { expect(backInTube(pullCup(freshPaperCups())!)).toEqual(freshPaperCups()) })
    and('裝過水的丟回收桶', () => { expect(cupHome({ used: true, full: 0 }, { tube: 10, bin: 0 })).toBe('bin') })
    and('杯架滿了，乾淨的也只能丟回收桶', () => { expect(cupHome({ used: false, full: 0 }, { tube: TUBE_MOST, bin: 0 })).toBe('bin') })
    and('桶滿了先把袋子收走再丟', () => { expect(cupPutAway('bin', { tube: 3, bin: BIN_MOST })).toEqual({ tube: 3, bin: 1 }) })
  })

  scenario('誰去撿：停在地上的才撿，同一個只有一個人去；水台上的等開店前或打烊後才收', ({ then, and }) => {
    const c = (o: Partial<CupLies>): CupLies => ({ at: 'floor', still: CUP_SEEN_S + 1, ...o })
    then('在地上停好了就有人去撿', () => { expect(cupDue(c({}), false)).toBe(true) })
    and('還在滾、在玩家手上、已經有人去拿的，不去', () => {
      expect(cupDue(c({ at: 'air' }), true)).toBe(false)
      expect(cupDue(c({ at: 'hand' }), true)).toBe(false)
      expect(cupDue(c({ by: 1 }), true)).toBe(false)
      expect(cupDue(c({ still: 0.2 }), true)).toBe(false)
    })
    and('放在水台上的，營業中不動，開店前或打烊後才收', () => { expect(cupDue(c({ at: 'tray' }), false)).toBe(false); expect(cupDue(c({ at: 'tray' }), true)).toBe(true) })
  })

  scenario('開店前或打烊後正在掃地：一半的機率被掃走，一半撿起來', ({ then, and }) => {
    const share = (sweeping: boolean) => Array.from({ length: 1000 }, (_, i) => cupFate(i / 1000, sweeping)).filter((x) => x === 'swept').length / 1000
    then('掃地的時候約一半掃走', () => { expect(share(true)).toBeCloseTo(SWEPT_SHARE, 2); expect(SWEPT_SHARE).toBe(0.5) })
    and('營業中沒有人在掃地，一定是撿起來', () => { expect(share(false)).toBe(0) })
  })

  scenario('杯裡有水掉到地上：多的一灘，少的幾滴，空的沒有', ({ then, and }) => {
    then('一滿杯是一灘', () => { expect(spillOf(1)).toBe('puddle') })
    and('剩一點點是幾滴，空杯沒有', () => { expect(spillOf(0.1)).toBe('drops'); expect(spillOf(0)).toBeNull() })
    and('半杯以上才端給客人', () => { expect(cupGood(0.6)).toBe(true); expect(cupGood(0.3)).toBe(false) })
  })

  scenario('說明和台詞三種語言都有', ({ then, and }) => {
    then('提示卡', () => {
      for (const t of ['按住就出水，放開就停', '紙杯放到下面，水就接進杯子', '紙杯', '拖到出水口下面接水，或放回紙杯架', '點一下喝掉｜拖給客人，或丟進回收桶', '用過了：拖進回收桶',
        '按住往下拖：抽一個紙杯', '按住出水口出水，點水桶會咕嚕冒泡', '放開：放到出水口下面', '放開：給這位客人喝', '放開：丟進回收桶', '放開：放回紙杯架', '正在幫客人裝水']) {
        for (const lang of ['ja', 'en'] as const) for (const part of t.split('｜')) {
          expect(tipIn(part, lang), `${lang} ${part}`).not.toBe(part)
          expect(tipIn(part, lang)).not.toMatch(lang === 'en' ? /[぀-ヿ一-鿿]/ : /^$/)
        }
      }
    })
    and('撿杯子的人唸的、客人的道謝', () => {
      for (const l of [CUP_MUTTERS.owner, CUP_MUTTERS.staff, CUP_SEAT_THANKS]) for (const lang of ['zh', 'ja', 'en'] as const) expect(l[lang].length).toBeGreaterThan(1)
    })
  })
})

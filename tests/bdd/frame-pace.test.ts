import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PACE, STEPS, holdPace, newPace, paceFrame, seesWhole, type Pace } from '@/game/system/framePace'

/** `seconds` of frames at `fps` (every `hitchEvery` frames one of `hitch` seconds instead); what it did along the way */
function run(p: Pace, seconds: number, fps: number, hitch?: { every: number; s: number }) {
  const acts: string[] = []
  let t = 0
  for (let i = 0; t < seconds; i++) {
    const dt = hitch && i % hitch.every === hitch.every - 1 ? hitch.s : 1 / fps
    t += dt
    const act = paceFrame(p, dt)
    if (act) acts.push(act)
  }
  return acts
}
/** frames at `fps` until `until` holds (or `max` seconds): how long it took */
function runTill(p: Pace, fps: number, max: number, until: (p: Pace) => boolean) {
  let t = 0
  while (t < max && !until(p)) { paceFrame(p, 1 / fps); t += 1 / fps }
  return t
}
/** `seconds` on a machine that draws `free` frames a second with nothing held back, as many as `at(its level)` say; what it did along the way */
function on(p: Pace, seconds: number, at: (level: number) => number) {
  const acts: string[] = []
  for (let t = 0; t < seconds;) { const dt = 1 / Math.min(at(p.level), STEPS[p.level].hold ? 30 : 60); t += dt; const a = paceFrame(p, dt); if (a) acts.push(`${a}${p.level}`) }
  return acts
}
/** a machine held up by its graphics: the fewer the pixels, the faster (`full`: at one canvas pixel per screen pixel) */
const byPixels = (full: number) => (level: number) => { const d = STEPS[level].dpr ?? 1; return full / (d * d) }
/** past the first while after the page opens */
const warmed = () => { const p = newPace(); run(p, PACE.WARMUP_S + 0.5, 60); return p }

feature('畫面變慢時自動降畫質，偶爾的卡頓不算，恢復了就回去', () => {
  scenario('偶爾一格卡頓不會降畫質', ({ given, when, then }) => {
    given('開了一陣子、一直很順', (w) => { w.p = warmed() })
    when('二十秒裡每兩秒卡一下（0.3 秒），中間還有幾格 0.1 秒的', (w) => {
      run(w.p, 10, 60, { every: 120, s: 0.3 })
      run(w.p, 10, 60, { every: 60, s: 0.1 })
    })
    then('畫質不變', (w) => { expect(w.p.level).toBe(0) })
  })

  scenario('剛打開頁面時的慢（模型、著色器還在載入）不算', ({ given, when, then }) => {
    given('頁面剛打開', (w) => { w.p = newPace() })
    when(`前 ${PACE.WARMUP_S - 1} 秒只有每秒 15 格`, (w) => { run(w.p, PACE.WARMUP_S - 1, 15) })
    then('畫質不變', (w) => { expect(w.p.level).toBe(0) })
  })

  scenario('只慢一小段不降；連續兩段都慢才降一階（解析度）', ({ given, when, then, and }) => {
    given('開了一陣子', (w) => { w.p = warmed() })
    when('慢了一段（每秒 25 格），之後又順了', (w) => { run(w.p, PACE.WINDOW_S + 0.1, 25); run(w.p, 10, 60) })
    then('畫質不變', (w) => { expect(w.p.level).toBe(0) })
    when('連續兩段都是每秒 25 格', (w) => { w.acts = run(w.p, PACE.WINDOW_S * 2 + 0.2, 25) })
    then('降一階：一個螢幕像素畫一個點', (w) => { expect(w.p.level).toBe(1) })
    and('只降這一次', (w) => { expect(w.acts).toEqual(['down']) })
  })

  scenario('開店、切倍速、進出開發者模式之後先不判斷', ({ given, when, then }) => {
    given('開了一陣子', (w) => { w.p = warmed() })
    when(`剛開店（先不判斷 ${PACE.HOLD_S} 秒），這段時間每秒只有 20 格`, (w) => { holdPace(w.p); run(w.p, PACE.HOLD_S - 0.2, 20) })
    then('畫質不變', (w) => { expect(w.p.level).toBe(0) })
    when('之後還是一直慢', (w) => { run(w.p, PACE.WINDOW_S * 2 + 0.5, 20) })
    then('才降一階', (w) => { expect(w.p.level).toBe(1) })
  })

  scenario('降了解析度還是慢，就固定每秒 30 格', ({ given, when, then }) => {
    given('已經降了一階', (w) => { w.p = warmed(); run(w.p, PACE.WINDOW_S * 2 + 0.2, 25) })
    when('還是一直每秒 25 格', (w) => { w.acts = run(w.p, PACE.WINDOW_S * 2 + 0.2, 25) })
    then('再降一階：固定每秒 30 格', (w) => { expect(w.p.level).toBe(2); expect(w.acts).toEqual(['down']) })
  })

  scenario('降了解析度之後一直很順，就回到原本的解析度', ({ given, when, then, and }) => {
    given('因為一陣卡頓降了一階', (w) => { w.p = warmed(); run(w.p, PACE.WINDOW_S * 2 + 0.2, 25) })
    when(`之後 ${PACE.WINDOW_S * PACE.FAST_WINDOWS} 秒都是每秒 60 格`, (w) => { w.acts = run(w.p, PACE.WINDOW_S * PACE.FAST_WINDOWS + 0.3, 60) })
    then('回到原本的解析度', (w) => { expect(w.p.level).toBe(0); expect(w.acts).toEqual(['up']) })
    when('又慢下來、又降一階', (w) => { runTill(w.p, 25, 30, (p) => p.level === 1); expect(w.p.level).toBe(1) })
    and(`這次順了 ${PACE.WINDOW_S * PACE.FAST_WINDOWS} 秒`, (w) => { run(w.p, PACE.WINDOW_S * PACE.FAST_WINDOWS + 0.3, 60) })
    then('還不回去：回去一次之後要順兩倍久（不會一下降一下升）', (w) => { expect(w.p.level).toBe(1) })
    and('再順同樣久才回去', (w) => { run(w.p, PACE.WINDOW_S * PACE.FAST_WINDOWS + 0.3, 60); expect(w.p.level).toBe(0) })
  })

  scenario('固定每秒 30 格之後，過一陣子試著放開；夠快就不再固定', ({ given, when, then, and }) => {
    given('已經固定每秒 30 格', (w) => { w.p = warmed(); run(w.p, PACE.WINDOW_S * 4 + 0.5, 25); expect(w.p.level).toBe(2) })
    when('固定時量到的都是 30 格，等到它試著放開', (w) => { w.t = runTill(w.p, 30, 300, (p) => p.level === 1) })
    then(`大約 ${PACE.TRY_S} 秒後試著放開`, (w) => {
      expect(w.p.level).toBe(1)
      expect(w.t).toBeGreaterThan(PACE.TRY_S - PACE.WINDOW_S)
      expect(w.t).toBeLessThan(PACE.TRY_S + PACE.WINDOW_S * 2)
    })
    when('放開的這一段每秒 60 格', (w) => { w.acts = run(w.p, PACE.WINDOW_S + 0.3, 60) })
    then('不再固定', (w) => { expect(w.p.level).toBe(1); expect(w.acts).toEqual([]) })
    and('之後一直順也不會又固定', (w) => { run(w.p, 20, 60); expect(w.p.level).toBeLessThan(2) })
  })

  scenario('試著放開時還是慢，就固定回去，下次等更久再試', ({ given, when, then, and }) => {
    given('已經固定每秒 30 格', (w) => { w.p = warmed(); run(w.p, PACE.WINDOW_S * 4 + 0.5, 25) })
    when('等到試著放開', (w) => { runTill(w.p, 30, 300, (p) => p.level === 1) })
    and('放開的這一段每秒只有 25 格', (w) => { w.acts = run(w.p, PACE.WINDOW_S + 0.3, 25) })
    then('固定回去', (w) => { expect(w.p.level).toBe(2); expect(w.acts).toEqual(['down']) })
    when('再等到下一次試著放開', (w) => { w.t = runTill(w.p, 30, 600, (p) => p.level === 1) })
    then('等了兩倍久：每試失敗一次，下次等兩倍久', (w) => { expect(w.t).toBeGreaterThan(PACE.TRY_S * 2 - PACE.WINDOW_S) })
  })

  scenario('撐不住 30 格的內顯筆電：畫面畫小一點，撐住了就停在那裡（第 1833 項）', ({ given, when, then, and }) => {
    given('一個螢幕像素畫一個點時每秒只有 20 格，慢在顯示卡', (w) => { w.p = newPace(); w.at = byPixels(20) })
    when('開了四十秒', (w) => { w.acts = on(w.p, 40, w.at) })
    then('先照舊降兩階，還撐不住才畫小一階', (w) => { expect(w.acts).toEqual(['down1', 'down2', 'down3']) })
    and('畫小之後撐得住每秒 30 格，不再往下', (w) => { expect(w.p.level).toBe(3); expect(w.p.fps).toBeGreaterThanOrEqual(PACE.HOLD_FPS) })
    when('再開十分鐘', (w) => { w.more = on(w.p, 600, w.at) })
    then('偶爾試著畫回原來大小，撐不住就回來，越試越少', (w) => {
      expect(w.p.level).toBe(3)
      const ups = w.more.filter((a: string) => a === 'up2').length
      expect(ups).toBeGreaterThan(0)
      expect(ups).toBeLessThanOrEqual(4)
    })
    and('不會因此放掉 30 格的上限', (w) => { expect(w.more).not.toContain('up1') })
  })

  scenario('撐得住 30 格的電腦，畫面大小照舊（第 1833 項）', ({ given, when, then }) => {
    given('每秒 32 格的電腦', (w) => { w.p = newPace(); w.at = byPixels(32) })
    when('開了五分鐘', (w) => { w.acts = on(w.p, 300, w.at) })
    then('只固定每秒 30 格，從來不畫小', (w) => { expect(w.acts.some((a: string) => a === 'down3')).toBe(false); expect(w.p.level).toBeGreaterThan(0) })
  })

  scenario('慢在處理器的電腦：畫小沒有變快，就畫回原來大小，不再試（第 1833 項）', ({ given, when, then, and }) => {
    given('不管畫多大都每秒 22 格', (w) => { w.p = newPace(); w.at = () => 22 })
    when('開了五分鐘', (w) => { w.acts = on(w.p, 300, w.at) })
    then('畫小試過一次，沒變快就還原', (w) => { expect(w.acts.slice(0, 4)).toEqual(['down1', 'down2', 'down3', 'up2']) })
    and('之後都是原來的大小', (w) => { expect(w.acts.filter((a: string) => a === 'down3').length).toBe(1); expect(w.p.level).toBe(2) })
  })

  scenario('上次停在哪一階，這次就從那一階開始（第 1833 項）', ({ given, when, then, and }) => {
    given('上次停在畫小一階', (w) => { w.p = newPace(3); w.at = byPixels(20) })
    when('開了三十秒', (w) => { w.acts = on(w.p, 30, w.at) })
    then('一開始就順，不用再一階一階降', (w) => { expect(w.acts).toEqual([]); expect(w.p.level).toBe(3) })
    given('換到快的電腦（或插上電）', (w) => { w.at = () => 60 })
    when('再開四分鐘', (w) => { w.more = on(w.p, 240, w.at) })
    then('自己一階一階回到最好的', (w) => { expect(w.p.level).toBe(0) })
    and('中間沒有往下掉過', (w) => { expect(w.more.every((a: string) => a.startsWith('up'))).toBe(true) })
  })

  scenario('鏡頭停著時畫得比較快的電腦：清晰度照拖動時的速度決定，不會一停就升、一拖又降（第 1833 項第二輪）', ({ given, when, then, and }) => {
    /** four times over: the camera dragged about for ten seconds, then left alone for a minute, on a screen with so many canvas pixels for one of its own. `ever`: how many
     * frames a second with all of it drawn, at one for one; at rest so many times as quick, but while it's to see (drawn whole for that). What it did, and the slowest it went */
    const about = (dpr: number, ever: number, quicker: number, told = true) => {
      const p = warmed(), acts: string[] = [], most = (level: number) => (STEPS[level].hold ? 30 : 60)
      const full = (level: number) => { const d = STEPS[level].dpr ?? dpr; return ever / (0.35 + 0.65 * d * d) }
      for (let i = 0; i < 4; i++) for (const [secs, rest] of [[10, false], [60, true]] as const) for (let t = 0; t < secs;) {
        const whole = 1 / Math.min(full(p.level), most(p.level)), dt = rest && !seesWhole(p) ? 1 / Math.min(quicker * full(p.level), most(p.level)) : whole, act = paceFrame(p, dt, told ? whole : dt)
        t += dt; if (act) acts.push(`${act}${p.level}`)
      }
      return acts
    }
    given('一點對一點時每秒 48 格、停著快四成的電腦，螢幕一點有 1.25 點', (w) => { w.at = (quicker: number, told?: boolean) => about(1.25, 48, quicker, told) })
    then('跟停著沒有比較快時一樣：降一階就停在那裡', (w) => { expect(w.at(1)).toEqual(['down1']); expect(w.at(1.4)).toEqual(['down1']) })
    and('要是照停著時的速度決定，就會一停就升、一拖又降', (w) => { expect(w.at(1.4, false).length).toBeGreaterThan(4) })
    when('別的電腦：快的、慢的，螢幕細的、不細的，停著快一點或快很多', () => {})
    then('換的次數都不比停著沒有比較快時多', () => {
      for (const dpr of [1, 1.25, 2]) for (const ever of [18, 26, 32, 36, 42, 48, 58, 70]) for (const quicker of [1.15, 1.4, 1.8]) expect(about(dpr, ever, quicker).length, `${dpr} ${ever} ${quicker}: ${about(dpr, ever, quicker)}`).toBeLessThanOrEqual(about(dpr, ever, 1).length)
    })
  })

  scenario('鏡頭停著時畫小一階，看有沒有幫助的那一段也照舊畫：留著的房間正要照新的大小重留，不拿來比（第 1833 項第二輪）', ({ given, when, then, and }) => {
    /** a minute at rest on a machine held up by its graphics, 22 frames a second with all of it drawn at one for one, a tenth more from what's kept; that's kept anew for three seconds
     * each time the size changes, at 20 a second (`aside`: not while this says it's drawn whole) */
    const atRest = (aside: (p: Pace) => boolean) => {
      const p = newPace(2), acts: string[] = [], seen: boolean[] = []
      let size = 2, anew = 0
      for (let t = 0; t < 60;) {
        if (p.level !== size) { size = p.level; anew = 3 }
        const whole = aside(p), keeping = !whole && anew > 0, ever = Math.min(byPixels(22)(p.level), 30), fps = keeping ? 20 : whole ? ever : Math.min(1.1 * byPixels(22)(p.level), 30), act = paceFrame(p, 1 / fps, 1 / (keeping ? fps : ever))
        if (!whole) anew -= 1 / fps
        t += 1 / fps
        if (act) { acts.push(`${act}${p.level}`); seen.push(seesWhole(p)) }
      }
      return { p, acts, seen }
    }
    given('固定每秒 30 格還撐不住的電腦', (w) => { w.now = atRest(seesWhole); w.was = atRest((p) => p.trying) })
    then('畫小一階，那一段照舊畫', (w) => { expect(w.now.acts[0]).toBe('down3'); expect(w.now.seen[0]).toBe(true) })
    and('撐住了，就停在那裡', (w) => { expect(w.now.p.stuck).toBe(false); expect(w.now.p.level).toBe(3) })
    when('要是拿重留的那幾秒來比', () => {})
    then('就會以為畫小沒有用，畫回原來大小，之後也不再試', (w) => { expect(w.was.acts.slice(0, 2)).toEqual(['down3', 'up2']); expect(w.was.p.stuck).toBe(true) })
  })

  scenario('降到底還是慢很多：記下來，下次開頁用低一級的畫質（第 1833 項）', ({ given, when, then, and }) => {
    given('畫到最小也只有每秒 15 格', (w) => { w.p = newPace(); w.at = byPixels(15 * (STEPS[4].dpr ?? 1) ** 2) })
    when('開了四十秒', (w) => { on(w.p, 40, w.at) })
    then('已經在最後一階', (w) => { expect(w.p.level).toBe(4) })
    and('持續一段時間才算（一時的忙不算）', (w) => { on(w.p, PACE.WINDOW_S * PACE.BEATEN_WINDOWS + 1, w.at); expect(w.p.beaten).toBe(true) })
    given('另一台畫到最小有每秒 24 格', (w) => { w.q = newPace(); w.at = byPixels(24 * (STEPS[4].dpr ?? 1) ** 2) })
    then('不算', (w) => { on(w.q, 200, w.at); expect(w.q.level).toBe(4); expect(w.q.beaten).toBe(false) })
  })
})

import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BLINK_GAP, OWN_BLINK, faceNow, gladShows, newFaceLife, type FaceMoment } from '@/game/staff/faceLife'
import { TEMPER_FACE, TEMPERS, mouthAt, mouthOf, typeTimes, type Temper } from '@/game/world/speechPace'

/** a figure's face, a frame at a time (60 to the second) from `t0` to `t1`, wanting what `want(t)` says */
function run(seed: number, t1: number, want: (t: number) => string = () => 'idle', o: (t: number) => { free?: boolean; work?: boolean; turn?: number; talk?: boolean; loud?: number } = () => ({ free: true }), slow = 1) {
  const s = newFaceLife(seed, 'idle', 0, slow)
  const out: (FaceMoment & { t: number })[] = []
  for (let f = 0; f <= t1 * 60; f++) { const t = f / 60; out.push({ t, ...faceNow(s, t, want(t), o(t)) }) }
  return out
}
const blinkStarts = (m: (FaceMoment & { t: number })[]) => m.filter((x, i) => x.blink !== 'open' && (i === 0 || m[i - 1].blink === 'open')).map((x) => x.t)

feature('表情是活的（第 368 項：「人物表情實在很僵硬」）', () => {
  scenario('眨眼是閉上再張開，不是一格就換', ({ given, then }) => {
    given('一個人的臉，看 10 秒', (w) => { w.m = run(3, 10) })
    then('第一次眨眼依序是：半閉、全閉、半閉、張開', (w) => {
      const i = w.m.findIndex((x: FaceMoment) => x.blink !== 'open')
      const seq = w.m.slice(i, i + 16).map((x: FaceMoment) => x.blink).filter((b: string, k: number, a: string[]) => k === 0 || b !== a[k - 1])
      expect(seq.slice(0, 4)).toEqual(['half', 'shut', 'half', 'open'])
    })
  })

  scenario('眨眼的間隔不固定，偶爾連眨兩下', ({ given, then, and }) => {
    given('五個人各看兩分鐘', (w) => { w.gaps = [1, 2, 3, 4, 5].flatMap((seed) => { const b = blinkStarts(run(seed, 120)); return b.slice(1).map((t, i) => t - b[i]) }) })
    then('一般的間隔在 3～6 秒上下，而且長短不一', (w) => {
      const long = w.gaps.filter((g: number) => g > 1)
      for (const g of long) { expect(g).toBeGreaterThanOrEqual(BLINK_GAP[0] * (1 - OWN_BLINK)); expect(g).toBeLessThanOrEqual(BLINK_GAP[1] * (1 + OWN_BLINK) + 0.3) }
      expect(new Set(long.map((g: number) => g.toFixed(1))).size).toBeGreaterThan(10)
    })
    and('有連眨兩下的（間隔不到半秒）', (w) => { expect(w.gaps.some((g: number) => g < 0.5)).toBe(true) })
  })

  scenario('每個人都會眨眼，冷淡的人慢一點，做事時也一樣（第 1855 項）', ({ given, then, and }) => {
    const perMinute = (t: Temper, want: string) => [1, 2, 3, 4, 5, 6].map((seed) => blinkStarts(run(seed, 300, () => want, () => ({ free: false }), TEMPER_FACE[t].blink)).length / 5)
    given('每一種個性各六個人，低頭做事五分鐘', (w) => { w.of = Object.fromEntries((Object.keys(TEMPERS) as Temper[]).map((t) => [t, perMinute(t, 'focused')])) })
    then('一分鐘都眨 8 次以上、20 次以下', (w) => { for (const n of Object.values(w.of as Record<string, number[]>).flat()) { expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(20) } })
    and('沉穩的人比活潑的人慢', (w) => {
      const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
      expect(mean(w.of.steady)).toBeLessThan(mean(w.of.lively) * 0.8)
    })
    and('做事時偶爾也抬眼看旁邊，但比閒著時少', () => {
      const looks = (work: boolean) => run(13, 200, () => (work ? 'focused' : 'idle'), () => ({ free: true, work })).filter((x) => x.look !== 0).length
      expect(looks(true)).toBeGreaterThan(0)
      expect(looks(true)).toBeLessThan(looks(false) * 0.5)
    })
  })

  scenario('兩張臉每格輪流要，眼睛也不會卡在半閉（第 1855 項）', ({ given, then }) => {
    given('每一格輪流是平常與慌張，看十秒', (w) => { let n = 0; w.m = run(3, 10, () => (n++ % 2 ? 'idle' : 'panic')) })
    then('眼睛大半時間是張開的', (w) => { expect(w.m.filter((x: FaceMoment) => x.blink === 'open').length / w.m.length).toBeGreaterThan(0.55) })
  })

  scenario('高興很久的人，笑一陣、張開眼睛、再笑（第 1855 項）', ({ given, then, and }) => {
    given('五個人各高興一分鐘', (w) => { w.of = [1, 2, 3, 4, 5].map((seed) => Array.from({ length: 600 }, (_, i) => gladShows(seed, i / 10))) })
    then('一開始都在笑', (w) => { for (const g of w.of) expect(g.slice(0, 27).every(Boolean)).toBe(true) })
    and('沒有連續閉眼笑超過 4 秒的，笑的時間佔兩成以上', (w) => {
      for (const g of w.of as boolean[][]) {
        let k = 0, most = 0
        for (const x of g) { k = x ? k + 1 : 0; most = Math.max(most, k) }
        expect(most).toBeLessThan(40)
        expect(g.filter(Boolean).length / g.length).toBeGreaterThan(0.2)
      }
    })
  })

  scenario('嘴巴跟著一句話的字開合，標點停下來，說完閉上（第 1885 項）', ({ given, then, and }) => {
    const line = '好的，馬上來！'
    given('一句「好的，馬上來！」', (w) => { w.t = typeTimes(line); w.m = mouthOf(line) })
    then('五個字，嘴巴開合五次', (w) => { expect(w.m).toHaveLength(5) })
    and('逗號那一停，嘴巴是閉的', (w) => { for (let ms = w.t.at[2]; ms < w.t.at[3]; ms += 10) expect(mouthAt(w.m, ms)).toBe(0) })
    and('說完之後一直閉著', (w) => { for (let ms = w.t.end; ms < w.t.end + 3000; ms += 50) expect(mouthAt(w.m, ms)).toBe(0) })
    and('大嗓門的張大嘴，小聲的多半只微開', () => {
      const wide = (loud: number) => { const m = mouthOf('今天的魚真新鮮，烤得剛剛好，外皮酥脆、裡面多汁，下次還要再來。', 1, 1, loud); return m.filter((s) => s.wide).length / m.length }
      expect(wide(TEMPER_FACE.rough.loud)).toBeGreaterThan(0.85)
      expect(wide(TEMPER_FACE.gentle.loud)).toBeLessThan(0.4)
    })
    and('英文照兩三個字母一個音節，不是一個字母開一次', () => { expect(mouthOf('Welcome in!').length).toBeLessThan(6) })
  })

  scenario('換表情時先閉眼，閉上的那一刻才換成新的臉', ({ given, then, and }) => {
    given('第 1 秒從平常的臉換成開心的臉', (w) => { w.m = run(7, 2, (t) => (t < 1 ? 'idle' : 'happy')) })
    then('換的那一刻開始眨眼', (w) => { const at = w.m.find((x: FaceMoment & { t: number }) => x.t >= 1); expect(at.blink).not.toBe('open') })
    and('眼睛還張著、或剛半閉時，還是原本的臉', (w) => {
      for (const x of w.m.filter((x: FaceMoment & { t: number }) => x.t >= 1 && x.t < 1.04)) expect(x.face).toBe('idle')
    })
    and('閉上之後就是開心的臉，之後一直是', (w) => {
      const shut = w.m.findIndex((x: FaceMoment & { t: number }) => x.t >= 1 && x.blink === 'shut')
      for (const x of w.m.slice(shut)) expect(x.face).toBe('happy')
    })
  })

  scenario('說話時嘴巴照音節開合', ({ given, then, and }) => {
    given('說話說 2 秒', (w) => { w.m = run(11, 2, () => 'idle', () => ({ talk: true })) })
    then('閉著、微開、張大三種都有', (w) => { expect(new Set(w.m.map((x: FaceMoment) => x.mouth))).toEqual(new Set([0, 1, 2])) })
    and('一秒開合好幾次（不是一直張著）', (w) => {
      const flips = w.m.filter((x: FaceMoment, i: number) => i > 0 && (x.mouth > 0) !== (w.m[i - 1].mouth > 0)).length
      expect(flips).toBeGreaterThanOrEqual(12)
    })
    and('不說話時嘴巴是閉的', () => { expect(run(11, 2).every((x) => x.mouth === 0)).toBe(true) })
  })

  scenario('閒著時偶爾看旁邊；頭在轉時眼睛先看過去；說話時看著前面', ({ then, and }) => {
    then('閒著 30 秒，兩邊都看過', () => { const m = run(13, 30); expect(m.some((x) => x.look === -1)).toBe(true); expect(m.some((x) => x.look === 1)).toBe(true) })
    and('頭往一邊轉，眼睛看那一邊', () => {
      expect(run(13, 1, () => 'idle', () => ({ free: true, turn: 0.5 })).at(-1)!.look).toBe(1)
      expect(run(13, 1, () => 'idle', () => ({ free: true, turn: -0.5 })).at(-1)!.look).toBe(-1)
    })
    and('說話時、忙著時都看前面', () => {
      expect(run(13, 30, () => 'idle', () => ({ free: true, talk: true })).every((x) => x.look === 0)).toBe(true)
      expect(run(13, 30, () => 'idle', () => ({ free: false })).every((x) => x.look === 0)).toBe(true)
    })
  })
})

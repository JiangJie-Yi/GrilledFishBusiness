import { afterEach, expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ACT_CHANNELS, ACT_MOODS, ACT_TINTS, EXAGGERATE, FACE_FORMS, HEAD_BACK, MOOD_ACTS, TO_SIGHT, type ActMood, type ActPose } from '@/data/moodActs'
import { quietly } from '@/game/staff/moodCues'
import { actS, beginAct, betterBy, endAct, faceAt, goesOver, holdOf, inS, missedBy, newAct, bodyRound, offFrom, outS, poseAt, restPose, roundAt, stepAct, toSight } from '@/game/staff/moodAct'

afterEach(() => { Object.assign(EXAGGERATE, { all: 1, face: 1, body: 1, tint: 1, hold: 1 }) })

/** one of them, a frame at a time (60 to the second) from 0 to `s`, feeling what `want(t)` says: each frame's pose, face, and whether they're at it */
function run(s: number, want: (t: number) => ActMood | null, act = newAct()) {
  const out: { t: number; on: boolean; mood: ActMood | null; face: string | null; pose: ActPose }[] = []
  for (let f = 0; f <= Math.round(s * 60); f++) {
    const t = f / 60, pose = restPose()
    stepAct(act, want(t), t)
    const on = poseAt(act, t, pose)
    out.push({ t, on, mood: act.mood, face: faceAt(act, t), pose })
  }
  return out
}
type Frame = ReturnType<typeof run>[number]
const starts = (m: Frame[]) => m.filter((x, i) => x.on && (i === 0 || !m[i - 1].on)).map((x) => x.t)
const names: Record<ActMood, string> = { joy: '開心', anger: '生氣', sorrow: '難過', surprise: '驚訝', panic: '慌張' }

feature('表情要活潑、明顯（第 1827 項：「3D 人物，表情變化不太明顯，請做得活潑一點」）', () => {
  for (const m of ACT_MOODS) {
    scenario(`${names[m]}：先預備、一兩格彈出來、衝過頭再停、停夠久、收回`, ({ given, then, and }) => {
      given('有事發生，一個人從頭演到尾', (w) => { w.m = run(8, (t) => (t < 0.5 ? m : null)); w.act = MOOD_ACTS[m] })
      then('彈出來以前先往反方向預備（身體的高矮、前後或低頭至少有一樣是反的）', (w) => {
        const a = w.act.in[0], pops = w.act.in.filter((b: { e?: string }) => b.e === 'snap'), pop = pops[pops.length - 1], before = w.act.in[w.act.in.indexOf(pop) - 1]
        expect(pop).toBeDefined()
        const against = (['sq', 'lean', 'nod'] as const).some((c) => (before[c] ?? a[c] ?? 0) * (pop[c] ?? 0) < -0.005)
        expect(against).toBe(true)
      })
      and('彈出來只花 0.13 秒以內', (w) => {
        const i = w.act.in.findIndex((b: { e?: string }) => b.e === 'snap')
        for (let k = i; k < w.act.in.length; k++) if (w.act.in[k].e === 'snap') expect(w.act.in[k].t - w.act.in[k - 1].t).toBeLessThanOrEqual(0.13)
      })
      and('停住至少 1.1 秒，從頭到尾 1.8～6 秒，不會一直演下去', (w) => {
        const at = w.m.filter((x: Frame) => x.on), s = at[at.length - 1].t - at[0].t
        expect(holdOf(m)[0]).toBeGreaterThan(1.1)
        expect(s).toBeGreaterThan(1.8)
        expect(s).toBeLessThan(6)
      })
      and('停住的時候也不是定格：身體一直有小動作', (w) => {
        const from = inS(m) + 0.1, to = inS(m) + holdOf(m)[0] - 0.1, held = w.m.filter((x: Frame) => x.t >= from && x.t <= to)
        for (let i = 12; i < held.length; i += 12) {
          const moved = ACT_CHANNELS.some((c) => held.slice(i - 12, i).some((x: Frame) => Math.abs(x.pose[c] - held[i].pose[c]) > 0.005))
          expect(moved).toBe(true)
        }
      })
      and('演完全部回到原位，臉也還回去', (w) => {
        const end = w.m[w.m.length - 1]
        expect(end.on).toBe(false)
        expect(end.face).toBe(null)
        for (const c of ACT_CHANNELS) expect(end.pose[c]).toBe(0)
      })
      and('每一格都接得上：最快的那一下（彈出來）一格也只走六成，不會瞬移', (w) => {
        for (const c of ACT_CHANNELS) {
          const v = w.m.map((x: Frame) => x.pose[c]), span = Math.max(...v) - Math.min(...v)
          if (span < 0.02) continue
          for (let i = 1; i < v.length; i++) expect(Math.abs(v[i] - v[i - 1])).toBeLessThanOrEqual(span * 0.62)
        }
      })
    })
  }

  scenario('五種在遠處分得出來：站姿、頭、手、臉色都不一樣', ({ given, then, and }) => {
    given('五種各演到停住的時候', (w) => {
      w.at = Object.fromEntries(ACT_MOODS.map((m) => { const s = newAct(), p = restPose(); beginAct(s, m, 0); const list: ActPose[] = []; for (let i = 0; i < 40; i++) { poseAt(s, inS(m) + (holdOf(m)[0] * i) / 40, p); list.push({ ...p }) } return [m, list] }))
      w.face = Object.fromEntries(ACT_MOODS.map((m) => { const s = newAct(); beginAct(s, m, 0); return [m, faceAt(s, inS(m) + 0.05)] }))
    })
    then('五張臉都不同，而且都是最大的那一張', (w) => {
      expect(w.face).toEqual({ joy: 'laugh', anger: 'rage', sorrow: 'cry', surprise: 'surprised', panic: 'panic' })
    })
    and('每一種停住時頭都往後仰（總覽的鏡頭在上面，低著頭只看得到頭髮）', (w) => {
      for (const m of ACT_MOODS) for (const p of w.at[m]) expect(p.nod).toBeLessThan(-0.2)
    })
    and('兩兩之間，身體、手、臉色至少有兩樣差得多', (w) => {
      const mean = (m: ActMood, c: keyof ActPose) => w.at[m].reduce((s: number, p: ActPose) => s + p[c], 0) / w.at[m].length
      const swing = (m: ActMood, c: keyof ActPose) => Math.max(...w.at[m].map((p: ActPose) => p[c])) - Math.min(...w.at[m].map((p: ActPose) => p[c]))
      for (let i = 0; i < ACT_MOODS.length; i++) for (let j = i + 1; j < ACT_MOODS.length; j++) {
        const a = ACT_MOODS[i], b = ACT_MOODS[j]
        const far = [Math.abs(mean(a, 'lean') - mean(b, 'lean')) > 0.08, Math.abs(mean(a, 'ry') - mean(b, 'ry')) > 0.1, Math.abs(mean(a, 'rx') - mean(b, 'rx')) > 0.12, Math.abs(mean(a, 'sq') - mean(b, 'sq')) > 0.1,
          Math.abs(mean(a, 'tint') - mean(b, 'tint')) > 0.5 || (a !== 'surprise' && b !== 'surprise' && a !== 'joy' && b !== 'joy'),
          Math.abs(swing(a, 'up') - swing(b, 'up')) > 0.03, Math.abs(swing(a, 'shake') - swing(b, 'shake')) > 0.2, Math.abs(swing(a, 'sway') - swing(b, 'sway')) > 0.06].filter(Boolean).length
        expect([a, b, far >= 2]).toEqual([a, b, true])
      }
    })
  })

  scenario('臉漲紅、發青是臉色，不是受傷（在夜裡的黃燈下、爐火旁挑的）', ({ given, then, and }) => {
    given('三種膚色，演到最大的時候', (w) => {
      w.skins = [[0.98, 0.86, 0.72], [0.9, 0.7, 0.54], [0.72, 0.5, 0.36]]
      w.on = (m: ActMood, skin: number[], chin = false) => { const t = ACT_TINTS[m]!, k = t.k * (chin ? t.low : 1); return skin.map((c, i) => c + (t.c[i] - c) * k) }
      w.light = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    })
    then('生氣是漲紅：額頭的綠還留著紅的四成五以上（再少就像曬傷）', (w) => { for (const s of w.skins) { const c = w.on('anger', s); expect(c[1] / c[0]).toBeGreaterThan(0.45); expect(c[1] / c[0]).toBeLessThan((s[1] / s[0]) * 0.75) } })
    and('下巴看得出原本的膚色', (w) => { expect(ACT_TINTS.anger!.low).toBeLessThanOrEqual(0.5); for (const s of w.skins) expect(w.on('anger', s, true)[1] / s[1]).toBeGreaterThan(0.78) })
    and('難過只在額頭淡淡一層，不會暗下去（暗的紫像瘀青）', (w) => { for (const s of w.skins) { expect(w.light(w.on('sorrow', s)) / w.light(s)).toBeGreaterThan(0.85); expect(w.on('sorrow', s, true)[2] - s[2]).toBeLessThan(0.03) } })
    and('店主要再誇張，整體調大也不會更紅', () => { const s = newAct(), p = restPose(); EXAGGERATE.all = 1.6; beginAct(s, 'anger', 0); poseAt(s, inS('anger') + 0.3, p); expect(p.tint).toBe(1) })
  })

  scenario('不會整間店一直在演', ({ given, then, and }) => {
    given('一個人連續 30 秒都在慌', (w) => { w.long = run(30, () => 'panic') })
    then('只在剛開始的時候演一次，最多撐到上限，之後就回去做事', (w) => {
      expect(starts(w.long)).toHaveLength(1)
      const end = w.long.filter((x: Frame) => x.on).at(-1)!.t
      expect(end).toBeLessThanOrEqual(inS('panic') + holdOf('panic')[1] + outS('panic') + 0.05)
      expect(end).toBeGreaterThan(inS('panic') + holdOf('panic')[0] + outS('panic'))
    })
    and('同一種心情斷斷續續地來，隔夠久才再演一次', () => {
      const m = run(20, (t) => (t % 1 < 0.5 ? 'joy' : null)), s = starts(m)
      for (let i = 1; i < s.length; i++) expect(s[i] - s[i - 1]).toBeGreaterThanOrEqual(MOOD_ACTS.joy.again)
      expect(s.length).toBeGreaterThan(1)
    })
    and('沒事的時候什麼都不動', () => { for (const x of run(5, () => null)) { expect(x.on).toBe(false); expect(x.face).toBe(null) } })
  })

  scenario('另一件事插進來，馬上換成新的表情，中間不跳格', ({ given, then, and }) => {
    given('正在開心，第 1 秒嚇了一跳', (w) => { w.m = run(5, (t) => (t < 1 ? 'joy' : t < 1.4 ? 'surprise' : null)) })
    then('那一刻起演的是驚訝', (w) => { expect(w.m.find((x: Frame) => x.t >= 1.01)!.mood).toBe('surprise') })
    and('接過去的那幾格，手和身體一格最多動四分之一公尺', (w) => {
      const k = w.m.findIndex((x: Frame) => x.t >= 0.95), j = w.m.findIndex((x: Frame) => x.t >= 1.15)
      for (let i = k; i < j; i++) for (const c of ['ry', 'ly', 'up'] as const) expect(Math.abs(w.m[i].pose[c] - w.m[i - 1].pose[c])).toBeLessThan(0.25)
    })
  })

  scenario('心情斷了一下，收到一半又來：照樣收完，不會倒回去再演', ({ given, when, then }) => {
    given('慌張一下就過去的人，正要收', (w) => { const s = newAct(); beginAct(s, 'panic', 0); w.end = actS(s); w.back = w.end - outS('panic') * 0.7 })
    when('這時又慌張起來', (w) => { w.m = run(8, (t) => (t < 1 || t >= w.back ? 'panic' : null)) })
    then('在原本的時間收完', (w) => { const on = w.m.filter((x: Frame) => x.on); expect(on[on.length - 1].t).toBeLessThan(w.end + 0.02); expect(starts(w.m)).toEqual([0]) })
  })
  scenario('有事要做就先收起來', ({ given, then }) => {
    given('生氣到一半，被叫去做事', (w) => { const s = newAct(); beginAct(s, 'anger', 0); w.before = actS(s); endAct(s, 1); w.after = actS(s) })
    then('馬上開始收，不用等停完', (w) => { expect(w.after).toBeLessThan(w.before); expect(w.after).toBeCloseTo(1 + outS('anger'), 5) })
  })

  scenario('背對玩家的人，演的時候把臉轉過來；本來就看得到臉的不轉', ({ given, then, and }) => {
    const to = (off: number, spin: number, m: ActMood = 'joy') => ({ ...toSight(off, spin, m, { head: 0, body: 0 }) })
    /** what's left between their face and whoever's watching (degrees) */
    const left = (off: number, spin: number, m?: ActMood) => { const t = to(off, spin, m); return (Math.abs(off - t.head - t.body) * 180) / Math.PI }
    given('臉離鏡頭不到 30 度的人', () => {})
    then('一點都不轉', () => { for (const off of [0, 0.3, -0.5]) expect(to(off, TO_SIGHT.stand)).toMatchObject({ head: expect.closeTo(0, 9), body: expect.closeTo(0, 9) }) })
    and('正背對、手上沒事站著：頭先轉、身體跟上，轉到側前面（離鏡頭 60 度以內），左右兩邊一樣', () => {
      expect(left(Math.PI, TO_SIGHT.stand)).toBeLessThan(60)
      expect(to(-2.6, TO_SIGHT.stand).body).toBeCloseTo(-to(2.6, TO_SIGHT.stand).body, 9)
      expect(to(1.6, TO_SIGHT.stand).body).toBe(0)
    })
    and('坐著的轉少一點，看得到側臉', () => { expect(left(Math.PI, TO_SIGHT.seat)).toBeLessThan(90) })
    and('正在做事、走路的：身體不動，只轉頭；正背對的（爐前的老闆）回頭看過肩膀，眼睛、嘴巴都看得到', () => {
      const t = to(Math.PI, 0, 'surprise')
      expect(t.body).toBe(0)
      expect(left(Math.PI, 0, 'surprise')).toBeLessThan(55)
      expect(t.head).toBeLessThan(2.4)
    })
    and('笑著的不回頭看過肩膀：頭轉到脖子轉得到的地方為止（第 1854 項）', () => {
      expect(to(Math.PI, 0, 'joy').head).toBeLessThan(1.35)
      expect(to(Math.PI, 0, 'smile').head).toBeLessThan(1.15)
    })
    and('身體能跟上的，頭不用轉那麼多（九十度以內）', () => { expect(to(Math.PI, TO_SIGHT.stand).head).toBeLessThan(Math.PI / 2) })
    and('罵人的時候身體還是朝著對方（轉一半），臉一樣整張轉過來：罵人的老闆只看得到側臉就看不出在罵人', () => {
      expect(to(Math.PI, TO_SIGHT.stand, 'anger').body).toBeLessThan(to(Math.PI, TO_SIGHT.stand).body * 0.6)
      expect(left(Math.PI, TO_SIGHT.stand, 'anger')).toBeLessThan(55)
      expect(left(Math.PI, 0, 'anger')).toBeLessThan(55)
      expect(left(2.4, 0, 'anger')).toBeLessThan(40)
    })
    and('邊演邊走，鏡頭從背後繞到另一邊：正背後附近不會左右換來換去，從另一邊肩膀看得清楚多了才改，走幾圈都不會越轉越多', () => {
      for (const m of ACT_MOODS) for (const spin of [0, TO_SIGHT.seat, TO_SIGHT.stand]) for (const per of [4, 12]) {
        // (once round them in `per` seconds, twice)
        let off = 0, swaps = 0, missed = 0
        for (let i = 0; i <= per * 60 * 2; i++) {
          const a = (i / (per * 60)) * 2 * Math.PI
          off = offFrom(Math.atan2(Math.sin(a), Math.cos(a)), off)
          missed = missedBy(missed, off, spin, m, 1 / 60)
          if (goesOver(missed, off, spin, m, 9)) {
            const was = left(off, spin, m)
            off -= Math.sign(off) * 2 * Math.PI
            missed = 0
            swaps++
            // (over that one, not back again at once)
            expect(betterBy(off, spin, m)).toBe(0)
            expect(left(off, spin, m)).toBeLessThan(was)
          }
          expect(Math.abs(off)).toBeLessThan(2 * Math.PI)
          expect(Math.cos(off)).toBeCloseTo(Math.cos(a), 6)
        }
        expect(swaps).toBe(2)
        off = 3; missed = 0
        for (let i = 0; i < 300; i++) { off = offFrom(i % 2 ? -3.1 : 3.1, off); missed = missedBy(missed, off, spin, m, 1 / 60); expect(off).toBeGreaterThan(0); expect(missed).toBeLessThan(0.01) }
      }
    })
    and('回到自己的位置轉個身，背後的鏡頭跑到另一邊 40 度：手上沒事的不換肩膀，身體多跟一點就看得到臉；在走路、做事的才換', () => {
      const off = (Math.PI * 220) / 180
      expect(betterBy(off, TO_SIGHT.stand, 'joy')).toBe(0)
      expect(left(off, TO_SIGHT.stand)).toBeLessThan(40)
      expect(betterBy(off, 0, 'joy')).toBeGreaterThan(0.8)
      expect(betterBy(-off, 0, 'joy')).toBe(betterBy(off, 0, 'joy'))
    })
    /** how long till they look round by the other shoulder (s), turned `deg` past at once; `left` of the act to go */
    const wait = (deg: number, spin: number, left: number) => { let t = 0; for (let missed = 0, off = (Math.PI * deg) / 180; t < left; t += 1 / 60) { missed = missedBy(missed, off, spin, 'joy', 1 / 60); if (goesOver(missed, off, spin, 'joy', left - t)) return t } return null }
    and('朝前面就比較看得到臉的，馬上換；鏡頭還在背後的，等快一秒（大多已經走回位置，身體能跟著轉，不用換）', () => {
      for (const deg of [255, 290, 340, -290]) { expect(wait(deg, 0, 3)).not.toBeNull(); expect(wait(deg, 0, 3)).toBeLessThan(0.12) }
      expect(wait(310, TO_SIGHT.stand, 3)).toBeLessThan(0.15)
      for (const deg of [226, -226]) { expect(wait(deg, 0, 3)).toBeGreaterThan(0.7); expect(wait(deg, 0, 3)).toBeLessThan(1) }
    })
    and('快演完了：鏡頭還在背後的不換，照樣看過肩膀；朝前面就看得到臉的照換', () => {
      expect(wait(226, 0, 1.1)).toBeNull(); expect(wait(-226, 0, 1.1)).toBeNull()
      expect(wait(300, 0, 1.1)).toBeLessThan(0.12)
    })
    and('彈出來的時候已經轉好，收回時轉回原來的方向，沒有跳格', () => {
      for (const m of ACT_MOODS) {
        const s = newAct()
        beginAct(s, m, 0)
        expect(roundAt(s, 0)).toBe(0)
        expect(roundAt(s, inS(m))).toBe(1)
        expect(roundAt(s, actS(s))).toBe(0)
        let was = 0
        for (let t = 0; t <= actS(s); t += 1 / 60) { const k = roundAt(s, t); expect(Math.abs(k - was)).toBeLessThan(0.12); was = k }
      }
    })
  })

  scenario('誇張程度只有一個數字：改 all，全店一起變大或變小', ({ given, when, then, and }) => {
    const peak = (m: ActMood) => { const s = newAct(), p = restPose(); beginAct(s, m, 0); let up = 0; for (let t = 0; t < actS(s); t += 1 / 60) { poseAt(s, t, p); up = Math.max(up, Math.abs(p.up), Math.abs(p.sq), Math.abs(p.ry)) } return up }
    given('原本的幅度', (w) => { w.at1 = Object.fromEntries(ACT_MOODS.map((m) => [m, peak(m)])); w.hold1 = holdOf('joy')[0] })
    when('改成 1.3', () => { EXAGGERATE.all = 1.3 })
    then('每一種的動作都大三成', (w) => { for (const m of ACT_MOODS) expect(peak(m)).toBeCloseTo(w.at1[m] * 1.3, 5) })
    and('停住的時間不變（要更久另外改 hold）', (w) => { expect(holdOf('joy')[0]).toBe(w.hold1) })
    and('頭往後仰有極限：開到兩倍，下巴也不會離開領口', () => {
      EXAGGERATE.all = 2
      for (const m of ACT_MOODS) for (const f of run(8, (t) => (t < 4 ? m : null))) expect(f.pose.nod).toBeGreaterThanOrEqual(-HEAD_BACK)
    })
    and('改成 0 就跟沒有演一樣', () => { EXAGGERATE.all = 0; for (const m of ACT_MOODS) expect(peak(m)).toBe(0) })
  })

  scenario('五官的幅度：一眼分得出是哪一種', ({ then, and }) => {
    const f = (k: string) => FACE_FORMS[k]
    then('生氣的眉往下壓成 V，難過的往上成八字，差十度以上', () => { expect(f('mad').tilt! - f('sad').tilt!).toBeGreaterThan(10); expect(f('rage').tilt! - f('cry').tilt!).toBeGreaterThan(12) })
    and('驚訝的眉飛起來，比生氣的高十度以上', () => { expect(f('surprised').lift! - f('mad').lift!).toBeGreaterThan(10) })
    and('五種最大的嘴至少有平常笑的嘴一倍半大', () => { const area = (k: string) => f(k).mouth![0] * f(k).mouth![1]; for (const k of ['laugh', 'rage', 'cry', 'surprised', 'panic']) expect(area(k)).toBeGreaterThan(area('happy') * 1.5) })
  })

  scenario('老闆在爐前開心時，是轉過來微笑，不是轉頭大笑（第 1854 項）', ({ given, then, and }) => {
    const off = 2.6
    given('老闆背對鏡頭顧火，客人吃得很滿意', (w) => {
      const s = newAct()
      beginAct(s, 'smile', 0)
      w.f = []
      for (let t = 0; t < actS(s); t += 1 / 60) {
        const look = toSight(off, 0, 'smile', { head: 0, body: 0 }), k = roundAt(s, t)
        w.f.push({ t, head: look.head * k, body: look.body * bodyRound(k, 'smile'), face: faceAt(s, t) })
      }
    })
    type F = { t: number; head: number; body: number; face: string | null }
    then('頭最多轉 65 度，身體跟著轉一點', (w) => {
      expect(Math.max(...w.f.map((x: F) => x.head))).toBeLessThan(1.14)
      expect(Math.max(...w.f.map((x: F) => x.body))).toBeGreaterThan(0.2)
    })
    and('眼睛先看過去，頭再轉，笑最後才上來', (w) => {
      expect(w.f.find((x: F) => x.face === 'lookR').t).toBeLessThan(w.f.find((x: F) => x.head > 0.1).t)
      expect(w.f.find((x: F) => x.face === 'happy').head).toBeGreaterThan(0.5)
    })
    and('全程沒有大笑的臉，頭轉得不快（一秒不到 150 度）', (w) => {
      expect(w.f.some((x: F) => x.face === 'laugh')).toBe(false)
      for (let i = 1; i < w.f.length; i++) expect(Math.abs(w.f[i].head - w.f[i - 1].head) * 60).toBeLessThan(2.6)
    })
    and('結束時頭和身體都回到原位', (w) => { expect(w.f.at(-1).head).toBeLessThan(0.02) })
    and('手上沒事站著時照樣可以歡呼；開始了就演完，不中途換', () => {
      expect([quietly('joy', false, null), quietly('joy', true, null), quietly('joy', false, 'joy'), quietly('joy', true, 'smile'), quietly('anger', false, null)])
        .toEqual(['smile', 'joy', 'joy', 'smile', 'anger'])
    })
  })
})

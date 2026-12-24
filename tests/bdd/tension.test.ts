import { afterEach, expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ACT_CHANNELS, ACT_MOODS, FELT, HEAD_BACK, HELD, PLAIN, strengthOf, tense, TENSION, type ActMood, type ActPose } from '@/data/moodActs'
import { beginAct, faceAt, holdOf, inS, newAct, poseAt, restPose, stepAct } from '@/game/staff/moodAct'
import { allTo, readTension, setTo, tensionOf } from '@/game/staff/tension'

afterEach(() => { for (const f of FELT) delete TENSION[f] })

/** an act of a size at its biggest: the most each part of it's moved */
function most(m: ActMood, size = 1): ActPose {
  const s = newAct(), out = restPose(), p = restPose()
  beginAct(s, m, 0, size)
  for (let t = 0; t < inS(m) + holdOf(m)[0]; t += 1 / 60) { poseAt(s, t, p); for (const c of ACT_CHANNELS) out[c] = Math.max(out[c], Math.abs(p[c])) }
  return out
}

feature('情緒張力 0～100%，每個表情各調各的（第 1918 項：「可以增加 0-100%的情緒張力表現，也就是每個情緒的細節調整，會讓整體呈現更有真實感」）', () => {
  scenario('沒調過的時候，跟原本一模一樣', ({ given, then, and }) => {
    given('每個表情都在原本的位置', (w) => { w.at = FELT.map((f) => tensionOf([f])) })
    then('都是 70%，強度剛好一倍', (w) => { expect(w.at.every((p: number) => p === PLAIN)).toBe(true); for (const f of FELT) expect(tense(f)).toBe(1) })
    and('平常的臉、眨眼、看旁邊不是情緒，永遠一倍', () => { for (const f of ['idle', 'blink', 'lookR']) expect(tense(f)).toBe(1) })
  })
  scenario('調低，臉和動作一起變小；調高，一起變大', ({ given, when, then, and, but }) => {
    given('大笑原本的動作', (w) => { w.was = most('joy'); w.anger = most('anger') })
    when('把大笑調到 35%', () => { setTo(['laugh'], 35) })
    then('跳的高度、手舉的高度都剩一半', (w) => { const p = most('joy'); expect(p.up).toBeCloseTo(w.was.up / 2, 5); expect(p.ry).toBeCloseTo(w.was.ry / 2, 5) })
    but('生氣的動作不受影響', (w) => { expect(most('anger')).toEqual(w.anger) })
    when('調到 100%', () => { setTo(['laugh'], 100) })
    then('比原本大三成', (w) => { expect(strengthOf(100)).toBeCloseTo(1.3, 5); expect(most('joy').ry).toBeCloseTo(w.was.ry * 1.3, 5) })
    and('中間每一格都是越高越大，不會忽大忽小', () => { for (let p = 1; p <= 100; p++) expect(strengthOf(p)).toBeGreaterThan(strengthOf(p - 1)) })
  })
  scenario('全部拉到最大也不會壞', ({ given, then, and }) => {
    given('每個表情都 100%', () => { setTo(FELT, 100) })
    then('頭往後仰有極限，不會翻過去', () => { for (const m of ACT_MOODS) expect(most(m, 1.1).nod).toBeLessThanOrEqual(HEAD_BACK) })
    and('臉色最紅就是原本最紅的樣子', () => { for (const m of ACT_MOODS) expect(most(m).tint).toBeLessThanOrEqual(1) })
  })
  scenario('0% 就是不演：事情發生了，人還是平常的樣子', ({ given, when, then, and }) => {
    given('大怒調到 0%', () => { setTo(['rage'], 0) })
    when('有人氣到最高點', (w) => { w.s = newAct(); stepAct(w.s, 'anger', 1, 1) })
    then('他沒有動作，也沒有換臉', (w) => { expect(w.s.mood).toBe(null); expect(faceAt(w.s, 1.4)).toBe(null) })
    and('忍著的皺眉是另一個表情，照樣會皺', () => { const s = newAct(); stepAct(s, 'anger', 1, HELD); expect(s.mood).toBe('anger'); expect(faceAt(s, 1.4)).toBe('mad') })
  })
  scenario('一張圖管兩張臉的，一起調', ({ given, then, and }) => {
    given('客人的開心（笑開和微笑）調到 40%', () => { setTo(['laugh', 'happy'], 40) })
    then('兩張臉都是 40%', () => { expect([tensionOf(['laugh']), tensionOf(['happy'])]).toEqual([40, 40]) })
    and('得意不變', () => { expect(tensionOf(['proud'])).toBe(PLAIN) })
  })
  scenario('調過的留著，下次打開還在；讀到壞掉的就當沒調過', ({ given, when, then, and }) => {
    given('調過大哭和害羞', (w) => { setTo(['cry'], 25); setTo(['shy'], 90); w.kept = JSON.stringify(TENSION) })
    when('重新打開', (w) => { for (const f of FELT) delete TENSION[f]; w.moved = allTo(readTension(w.kept)) })
    then('兩個都回來，其他的照原本', (w) => { expect(w.moved.sort()).toEqual(['cry', 'shy']); expect([tensionOf(['cry']), tensionOf(['shy']), tensionOf(['mad'])]).toEqual([25, 90, PLAIN]) })
    and('按還原就不再記著它', () => { setTo(['cry'], PLAIN); expect(TENSION).toEqual({ shy: 90 }) })
    and('不認得的、超出範圍的、壞掉的都不理', () => {
      expect(readTension('{"cry":300,"mad":-4,"nobody":50,"shy":"9","sad":12.4}')).toEqual({ sad: 12 })
      for (const raw of [null, '', 'x', '[]', '7']) expect(readTension(raw)).toEqual({})
    })
  })
})

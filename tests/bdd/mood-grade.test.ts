import { expect } from 'vitest'
import { ACT_MOODS, HELD, WHOLE, type ActFace, type ActMood } from '@/data/moodActs'
import { faceOf, type Face, type FaceIn } from '@/game/guests/guestFace'
import { actS, beginAct, faceAt, newAct, poseAt, restPose } from '@/game/staff/moodAct'
import { bossCue, crewCue, guestCue, noCue, sizeOfFace, TOLD_CRY, type Cue } from '@/game/staff/moodCues'
import { moodOf } from '@/scene/people/people'
import { feature, scenario } from './bdd'

const visit = (o: Partial<FaceIn> = {}): FaceIn => ({ walkedOut: false, taste: null, waited: 0, fuming: 0, nextWait: 0, ...o })
const guest = (o: Partial<Parameters<typeof guestCue>[0]>) => ({ ...guestCue({ fed: false, mood: null, leaving: false, fuming: false, fume: 0, jolted: false, crash: false, vermin: false, wept: 1e9, cheered: 1e9, ...o }, noCue()) })
const crew = (o: Partial<Parameters<typeof crewCue>[0]>) => ({ ...crewCue({ emote: 'none', jolted: false, told: -1, flurry: 1e9, raged: 1e9, ...o }, noCue()) })
const boss = (o: Partial<Parameters<typeof bossCue>[0]>) => ({ ...bossCue({ asked: null, fret: false, glad: false, rushed: false, jolted: false, liked: false, flurry: 1e9, wept: 1e9, cheered: 1e9, ...o }, noCue()) })
/** every face it puts on, begun at that size; and the most of its colour over the head */
const seen = (mood: ActMood, size: number) => {
  const s = newAct(), p = restPose(), faces = new Set<ActFace>()
  let tint = 0
  beginAct(s, mood, 0, size)
  for (let t = 0; t < actS(s); t += 1 / 60) { const f = faceAt(s, t); if (f) faces.add(f); poseAt(s, t, p); tint = Math.max(tint, p.tint) }
  return { faces, tint }
}
const held = (c: Cue) => c.size < WHOLE

/** (item 1901, the owner's 「表情icon應有個哭臉來對應，然後情緒掌握應該拿捏好，除非很嚴重才有大怒或是大哭」) */
feature('情緒有輕重：小事皺眉、眼眶含淚，很嚴重才大怒、大哭（第 1901 項）', () => {
  scenario('頭上的圖示跟他自己的臉是同一種心情', ({ given, then, and }) => {
    given('每一種圖示', (w) => {
      w.mood = (face: Face | null) => moodOf({ rating: 60, state: 'eating', face })
    })
    then('哭臉配哭的、含淚配含淚的、皺眉與大怒配生氣的、笑臉配開心的', (w) => {
      expect((['cry', 'sad', 'cross', 'rage', 'smile', 'love', 'flat', null] as const).map((f) => w.mood(f))).toEqual(['sad', 'glum', 'cross', 'cross', 'joy', 'joy', null, null])
    })
    and('吃得很失望的，不管等多久、扣多少分，都不會是生氣的圖示配一張哭臉', (w) => {
      for (let taste = 0; taste <= 100; taste += 5) for (const waited of [0, 100, 200, 300]) for (const sick of [false, true]) {
        const f = faceOf(visit({ taste, waited, sick }))!, m = w.mood(f)
        expect(m === 'glum' || m === 'sad').toBe(f === 'sad' || f === 'cry')
        expect(f).not.toBe('cross')
      }
    })
  })
  scenario('等第一道菜：先皺眉，快走人才大怒', ({ given, then, and }) => {
    given('耐心用掉七成五、九成五，還有氣到走人的', (w) => { w.a = guest({ fuming: true, fume: 0.75 }); w.b = guest({ fuming: true, fume: 0.95 }); w.c = guest({ mood: 'mad', leaving: true }) })
    then('都是生氣，七成五的只是悶著', (w) => { expect([w.a.mood, w.b.mood, w.c.mood]).toEqual(['anger', 'anger', 'anger']); expect([held(w.a), held(w.b), held(w.c)]).toEqual([true, false, false]) })
    and('悶著的只皺眉，不會大吼；大怒的才會', (w) => { expect(seen('anger', w.a.size).faces.has('rage')).toBe(false); expect(seen('anger', w.a.size).faces.has('mad')).toBe(true); expect(seen('anger', w.b.size).faces.has('rage')).toBe(true) })
  })
  scenario('吃得失望：眼眶含淚；慘到給不了兩顆星才大哭', ({ given, then, and }) => {
    given('一位吃壞肚子，一位吃壞肚子又看到老鼠', (w) => {
      w.f = [faceOf(visit({ taste: 80, sick: true })), faceOf(visit({ taste: 80, sick: true, gripes: new Set(['pest'] as const) }))]
      w.cue = w.f.map((face: Face) => guest({ mood: moodOf({ rating: 60, state: 'eating', face }) }))
    })
    then('圖示一個含淚、一個大哭', (w) => { expect(w.f).toEqual(['sad', 'cry']) })
    and('臉也一樣：含淚的不會嚎啕大哭', (w) => {
      expect(w.cue.map((c: Cue) => c.mood)).toEqual(['sorrow', 'sorrow'])
      expect(seen('sorrow', w.cue[0].size).faces).toEqual(new Set(['sad'])); expect(seen('sorrow', w.cue[1].size).faces.has('cry')).toBe(true)
    })
  })
  scenario('店員：被念一次眼眶含淚，同一天一念再念才哭出來', ({ given, then, and }) => {
    given('頭抬起來的時候', (w) => { w.at = (kind: 'scold' | 'nag' | 'chide') => crew({ emote: 'anger', feel: { face: 'mad' }, told: TOLD_CRY[0] + 0.05, kind }) })
    then('一次：含淚；一再：大哭；好好說的：都不是', (w) => { expect(w.at('scold').mood).toBe('sorrow'); expect(held(w.at('scold'))).toBe(true); expect(held(w.at('nag'))).toBe(false); expect(w.at('chide').mood).toBe(null) })
    and('減薪、不准住宿：含淚；減到底、老闆說分手：大哭', () => {
      expect(held(crew({ emote: 'anger', feel: { face: 'mad', act: 'sorrow' } }))).toBe(true); expect(held(crew({ emote: 'anger', feel: { face: 'mad', act: 'sorrow', size: 1 } }))).toBe(false)
    })
    and('忙到心裡有氣：悶著，不大吼', () => { expect(held(crew({ emote: 'anger' }))).toBe(true) })
  })
  scenario('老闆：念人皺眉，念到第好幾次才大發雷霆；欠錢發愁含淚，債滾到最深才哭', ({ then, and }) => {
    then('念人', () => { expect([held(boss({ asked: 'mad' })), held(boss({ asked: 'rage' }))]).toEqual([true, false]) })
    and('發愁', () => { expect([held(boss({ fret: true })), held(boss({ fret: true, deep: true }))]).toEqual([true, false]) })
  })
  scenario('悶著的一種，看得出來是同一種情緒，只是輕一點', ({ given, then, and }) => {
    given('五種各演一半與全部', (w) => { w.half = Object.fromEntries(ACT_MOODS.map((m) => [m, seen(m, HELD)])); w.all = Object.fromEntries(ACT_MOODS.map((m) => [m, seen(m, 1)])) })
    then('臉色淡一些', (w) => { for (const m of ['anger', 'sorrow'] as const) { expect(w.half[m].tint).toBeLessThan(w.all[m].tint); expect(w.half[m].tint).toBeGreaterThan(0) } })
    and('開心、驚訝、慌張不受影響：臉還是那張', (w) => { for (const m of ['joy', 'surprise', 'panic'] as const) expect(w.half[m].faces).toEqual(w.all[m].faces) })
    and('角色預覽裡按「生氣」「難過」看悶著的，按「大怒」「大哭」看全部', () => { expect([sizeOfFace('mad'), sizeOfFace('sad'), sizeOfFace('rage'), sizeOfFace('cry')]).toEqual([HELD, HELD, 1, 1]) })
  })
})

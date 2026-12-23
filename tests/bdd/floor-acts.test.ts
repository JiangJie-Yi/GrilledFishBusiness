import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOWS_S, CLEARS_AT, CLEARS_S, DOWN_AT, floorSays, HELD_AT, LOOKS_S, newFloorTold, RINGS_TO, ringsUp, SETS_DOWN } from '@/game/staff/floorActs'
import { CREW_MOTIONS, type CrewMotionId } from '@/game/staff/crewMotions'
import { trackAt, type Channel } from '@/game/staff/acting'
import { RUNG_K } from '@/game/money/invoice'

const DT = 1 / 60
type Seen = { phase: string; t: number; id: string | null; at: number; looks: boolean; free: number }
/** a server at one thing after another, each for that long (s): what's played over it, frame by frame */
function doing(...did: [phase: string, s: number][]): Seen[] {
  const f = newFloorTold(), out: Seen[] = []
  for (const [phase, s] of did) for (let t = 0; t < s; t += DT) { const x = floorSays(f, phase, t, DT); out.push({ phase, t, id: x?.id ?? null, at: x?.t ?? 0, looks: f.looks, free: (x?.free ?? 0) + (x?.freeL ?? 0) }) }
  return out
}
const at = (id: CrewMotionId, c: Channel, t: number) => { const k = CREW_MOTIONS[id].tracks[c]; return k ? trackAt(k, t) : 0 }
/** how far down over it they are */
const low = (id: CrewMotionId, t: number) => at(id, 'nod', t) + at(id, 'bend', t) + at(id, 'squash', t)

feature('外場與收銀：手上的事，整個人都在做（第 1829 項）', () => {
  scenario('把一份餐點放到客人面前', ({ given, when, then, and }) => {
    const w = { seen: [] as Seen[] }
    given('一位端著餐點走到客人前面的外場', () => {})
    when('放下，再退開走回去', () => { w.seen = doing(['go', 0.5], ['set', SETS_DOWN.set], ['back', 2]) })
    then('盤子碰到檯面的那一刻，身體也剛好到最低', () => {
      const down = w.seen.filter((x) => x.phase === 'set').at(-1)!
      expect(down.id).toBe('serve'); expect(down.at).toBeCloseTo(DOWN_AT, 1)
      for (const t of [0, 0.2, 0.35, 0.6]) expect(low('serve', DOWN_AT)).toBeGreaterThanOrEqual(low('serve', t))
    })
    and('放好才抬頭看客人，一下就移開', () => {
      expect(w.seen.filter((x) => x.phase !== 'back').some((x) => x.looks)).toBe(false)
      expect(w.seen.filter((x) => x.looks).length * DT).toBeCloseTo(LOOKS_S, 1)
    })
    and('退開的時候點個頭，點完就照常走', () => {
      const back = w.seen.filter((x) => x.phase === 'back'), bow = back.filter((x) => x.id === 'serve')
      expect(bow.length * DT).toBeCloseTo(BOWS_S, 1)
      expect(bow.at(-1)!.at).toBeCloseTo(1, 1)
      expect(back.filter((x) => x.t > BOWS_S + 0.05).every((x) => x.id === null)).toBe(true)
    })
    and('手一直照工作放的位置，一點都不加', () => { expect(w.seen.every((x) => x.free === 0)).toBe(true) })
  })
  scenario('沒有客人在前面、或還有下一份要送的時候不鞠躬', ({ given, when, then, and }) => {
    const w = { stand: [] as Seen[], next: [] as Seen[] }
    given('把外帶放上架子的外場，和一趟送兩份的外場', () => {})
    when('放好之後', () => { w.stand = doing(['standPut', SETS_DOWN.standPut], ['back', 1]); w.next = doing(['set', SETS_DOWN.set], ['go', 1]) })
    then('外帶架前面沒有人：放下就走', () => { expect(w.stand.some((x) => x.phase === 'back' && x.id !== null)).toBe(false); expect(w.stand.some((x) => x.looks)).toBe(false) })
    and('托盤上還有別人的：直接去下一位，回頭時才鞠躬', () => { expect(w.next.some((x) => x.phase === 'go' && (x.id !== null || x.looks))).toBe(false) })
  })
  scenario('收盤子', ({ given, when, then, and }) => {
    const w = { seen: [] as Seen[] }
    given('客人走了，外場來收這個位子', () => {})
    when('伸手、拿起來、放到托盤上，再擦桌子', () => { w.seen = doing(['clearTake', 3]) })
    then('手拿到盤子的那一刻，腰彎到最低', () => {
      const held = w.seen.find((x) => x.t >= CLEARS_AT)!
      expect(held.id).toBe('clear'); expect(held.at).toBeCloseTo(HELD_AT, 1)
      for (const t of [0, 0.15, 0.6, 0.95]) expect(low('clear', HELD_AT)).toBeGreaterThan(low('clear', t))
    })
    and('放上托盤之後擦桌子，身體跟著手就好', () => { expect(w.seen.filter((x) => x.t > CLEARS_S + 0.02).every((x) => x.id === null)).toBe(true) })
  })
  scenario('收銀打帳', ({ given, then, and }) => {
    given('一位客人在櫃台前付錢', () => {})
    then('一站過來就低頭打帳，總額說出來以後才停', () => {
      expect(ringsUp(0)?.id).toBe('till')
      expect(ringsUp(RUNG_K)?.id).toBe('till')
      let was = -1
      for (let u = 0; u < RINGS_TO; u += 0.01) { const x = ringsUp(u)!; expect(x.t).toBeGreaterThan(was); expect(x.t).toBeLessThanOrEqual(1); was = x.t }
    })
    and('找錢、給發票的時候沒有另外的動作；沒有人付錢也沒有', () => { expect(ringsUp(RINGS_TO)).toBeNull(); expect(ringsUp(0.6)).toBeNull(); expect(ringsUp(-1)).toBeNull(); expect(ringsUp(NaN)).toBeNull() })
    and('坐在椅子上打也看得到：動作裡有腰和頭的', () => { for (const c of ['bend', 'twist', 'hn'] as const) expect(CREW_MOTIONS.till.tracks[c]?.length ?? 0).toBeGreaterThan(2) })
  })
})

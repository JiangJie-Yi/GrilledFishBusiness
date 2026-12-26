import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CAT_OPENS, CAT_REST, CAT_S, catTick, CHEST_DOOR, clickCatDoor, dropCatKey, LOOK_S, lockCat, lookInCat, newCatRun, takeCatKey, touchCatLock, type CatRun } from '@/game/play/catLock'

// (item 1979, the owner's 「招財貓拉門需用鑰匙開」, 「key我拿不會去，檢查一下」)
/** the doors slide home in this long after they're let go (s) */
const SLIDE = 0.32
/** a while on, the doors sliding as they're told: what happened in it */
function wait(w: { r: CatRun; k: [number, number]; heard: string[] }, s: number) {
  for (let t = 0; t < s; t += 1 / 60) {
    for (const i of [0, 1] as const) w.k[i] = Math.min(1, Math.max(0, w.k[i] + ((w.r.open[i] ? 1 : -1) / 60) / SLIDE))
    const e = catTick(w.r, 1 / 60, w.k[0] === 0 && w.k[1] === 0)
    if (e) w.heard.push(e)
  }
}
const start = () => ({ r: newCatRun(), k: [0, 0] as [number, number], heard: [] as string[] })

feature('招財貓台的拉門要用鑰匙開', () => {
  scenario('直接點鎖著的門', ({ given, when, then, and }) => {
    const w = start()
    given('拉門鎖著、鑰匙掛在老闆的鑰匙圈上', () => { expect(w.r.locked).toBe(true); expect(w.r.key).toBe('ring') })
    when('點放藏寶箱的那一扇', () => { clickCatDoor(w.r, CHEST_DOOR) })
    then('門還不動，鑰匙先過來插進去、轉開', () => { wait(w, CAT_OPENS - 0.05); expect(w.r.open).toEqual([false, false]); expect(w.heard).toEqual(['in']) })
    and('轉開了，點的那一扇才滑開，鑰匙留在鎖上', () => { wait(w, 0.5); expect(w.heard).toEqual(['in', 'unlocked']); expect(w.r.open).toEqual([false, true]); expect(w.r.key).toBe('out') })
  })
  scenario('把鑰匙拖到鎖上', ({ given, when, then }) => {
    const w = start()
    given('從鑰匙圈上拿起招財貓的鑰匙', () => { expect(takeCatKey(w.r)).toBe(true); wait(w, 3); expect(w.r.key).toBe('hand') })
    when('碰到貓臉鎖', () => { expect(touchCatLock(w.r)).toBe(true) })
    then('插進去轉開，放藏寶箱的那扇滑開', () => { wait(w, CAT_OPENS + 0.1); expect(w.r.locked).toBe(false); expect(w.r.open[CHEST_DOOR]).toBe(true) })
  })
  scenario('拿起來又放掉，鑰匙回得去', ({ given, when, then, and }) => {
    const w = start()
    given('鑰匙拿在手上', () => { takeCatKey(w.r) })
    when('在別的地方放開', () => { dropCatKey(w.r); wait(w, CAT_S.go + 0.05) })
    then('鑰匙回到鑰匙圈上，門還是鎖著', () => { expect(w.r.key).toBe('ring'); expect(w.heard).toEqual(['home']); expect(w.r.locked).toBe(true) })
    and('還能再拿一次', () => { expect(takeCatKey(w.r)).toBe(true) })
  })
  scenario('開著的時候像平常一樣點', ({ given, when, then, and }) => {
    const w = start()
    given('已經用鑰匙開了一扇', () => { clickCatDoor(w.r, 1); wait(w, 2) })
    when('點另一扇', () => { clickCatDoor(w.r, 0); wait(w, 0.6) })
    then('另一扇滑開、這一扇關上，不用再插一次鑰匙', () => { expect(w.r.open).toEqual([true, false]); expect(w.heard).toEqual(['in', 'unlocked']) })
    and('兩扇都關上了，才自己轉回去、抽出來、掛回鑰匙圈', () => {
      clickCatDoor(w.r, 0); wait(w, SLIDE + CAT_REST - 0.1); expect(w.r.locked).toBe(false)
      wait(w, 0.2 + CAT_S.back + CAT_S.out + CAT_S.go); expect(w.r.locked).toBe(true); expect(w.r.key).toBe('ring'); expect(w.heard.slice(2)).toEqual(['locked', 'home'])
    })
  })
  scenario('點插在鎖上的鑰匙', ({ given, when, then }) => {
    const w = start()
    given('門開著、鑰匙在鎖上', () => { clickCatDoor(w.r, 1); wait(w, 3); expect(w.r.key).toBe('out') })
    when('點鑰匙', () => { lockCat(w.r); wait(w, 3) })
    then('門關好、鎖上，鑰匙掛回去', () => { expect(w.r.open).toEqual([false, false]); expect(w.r.locked).toBe(true); expect(w.r.key).toBe('ring') })
  })
  scenario('正要鎖上又點門', ({ given, when, then }) => {
    const w = start()
    given('門剛關好，鑰匙正往回轉', () => { clickCatDoor(w.r, 1); wait(w, 2); clickCatDoor(w.r, 1); wait(w, SLIDE + CAT_REST + 0.1); expect(w.r.do).toBe('back') })
    when('又點了一次', () => { clickCatDoor(w.r, 1) })
    then('不必等鑰匙回去再來，一秒內又開了', () => { wait(w, 1); expect(w.r.open[1]).toBe(true) })
  })
  scenario('自動經營時自己開', ({ given, when, then, and }) => {
    const w = start()
    given('有新的小東西要收進去', () => { expect(lookInCat(w.r)).toBe(true) })
    when('鑰匙開了門', () => { wait(w, CAT_OPENS + 0.5); expect(w.r.open[CHEST_DOOR]).toBe(true) })
    then('收好以後自己關上、鎖好、鑰匙回去', () => { wait(w, LOOK_S + SLIDE + CAT_REST + 1.5); expect(w.r.locked).toBe(true); expect(w.r.key).toBe('ring') })
    and('玩家正在用的時候不去搶', () => { takeCatKey(w.r); expect(lookInCat(w.r)).toBe(false); dropCatKey(w.r); wait(w, 1); clickCatDoor(w.r, 0); wait(w, 2); expect(lookInCat(w.r)).toBe(false); wait(w, 5); expect(w.r.open[0]).toBe(true) })
  })
})

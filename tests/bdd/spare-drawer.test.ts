// 備用金抽屜（第 1399 項，店主：「抽屜裡塞滿錢，作為備用金」「然後抽屜增加鎖孔」）：平板底下胡桃木台的兩個抽屜，點面板拉開、推回，點鎖孔上鎖、開鎖
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { DRAWER_SHUT, pullDrawer, turnLock, type DrawerDid, type StandDrawer } from '@/game/money/spareDrawer'

type W = { d: StandDrawer; did: DrawerDid }
const click = (w: W, what: typeof pullDrawer) => { const r = what(w.d); w.d = r.drawer; w.did = r.did }

feature('備用金抽屜', () => {
  scenario('沒上鎖的抽屜，點一下拉開，再點推回', ({ given, when, then, and }) => {
    const w = {} as W
    given('抽屜關著、沒上鎖', () => { w.d = DRAWER_SHUT })
    when('點抽屜', () => click(w, pullDrawer))
    then('拉開', () => { expect(w.did).toBe('out'); expect(w.d.out).toBe(true) })
    and('再點一下推回去', () => { click(w, pullDrawer); expect(w.did).toBe('in'); expect(w.d).toEqual(DRAWER_SHUT) })
  })
  scenario('上鎖的抽屜拉不開', ({ given, when, then, and }) => {
    const w = {} as W
    given('抽屜關著、點過鎖孔', () => { w.d = DRAWER_SHUT; click(w, turnLock); expect(w.did).toBe('locked') })
    when('點抽屜', () => click(w, pullDrawer))
    then('被鎖擋住，還是關著', () => { expect(w.did).toBe('held'); expect(w.d).toEqual({ out: false, locked: true }) })
    and('再點鎖孔開鎖，就拉得開', () => { click(w, turnLock); expect(w.did).toBe('unlocked'); click(w, pullDrawer); expect(w.did).toBe('out') })
  })
  scenario('抽屜還拉開著就點鎖孔，先推回去再上鎖', ({ given, when, then }) => {
    const w = {} as W
    given('抽屜拉開著', () => { w.d = DRAWER_SHUT; click(w, pullDrawer) })
    when('點鎖孔', () => click(w, turnLock))
    then('推回去、上鎖：不會開著的抽屜卻是鎖住的', () => { expect(w.did).toBe('locked'); expect(w.d).toEqual({ out: false, locked: true }) })
  })
})

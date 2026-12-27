import { expect } from 'vitest'
import { DRY_BACK_S, EAVE_PLACES, EAVE_ROUND, EAVE_S, EAVE_STAND, FEEL, STEPS_CLEAR, dryNow, eaveNow, newEaveNow, stepsHold, wantsEave, type EaveBeat } from '@/game/guests/eaveWait'
import { EAVE_Z } from '@/game/guests/eaveRain'
import { DOOR_GROUND, doorStandY } from '@/game/world/doorGround'
import { DOOR_ZONE } from '@/game/world/slideDoor'
import { RAIN_GEAR } from '@/game/world/weather'
import { feature, scenario } from './bdd'

// (item 1974, the owner's 「下雨天的時候，人會在等待時候會在階梯避雨，而非外面」)
feature('下雨時在門口等的人，站上屋簷下的階梯避雨', () => {
  scenario('下雨了就上階梯，不是站在外面淋', ({ given, when, then, and }) => {
    const w = { dry: false, wet: false, lull: false, over: false }
    given('門口外面有一位等著進去拿外帶的客人', () => {})
    when('雨一滴一滴落下來，又停了', () => {
      w.dry = wantsEave(0, false, 99)
      w.wet = wantsEave(RAIN_GEAR, false, 0)
      w.lull = wantsEave(0, true, DRY_BACK_S - 1)
      w.over = wantsEave(0, true, DRY_BACK_S + 0.1)
    })
    then('晴天照舊在外面等', () => expect(w.dry).toBe(false))
    and('一下雨就上階梯', () => expect(w.wet).toBe(true))
    and('雨只停一下子，還不走', () => expect(w.lull).toBe(true))
    and('真的停了一陣子才走回外面', () => expect(w.over).toBe(false))
  })

  scenario('站的地方在屋簷下、在階梯上，不擋路也不讓門一直開著', ({ given, then, and }) => {
    const half = STEPS_CLEAR.body / 2
    let y = 0
    given('階梯上那個位置', () => { y = doorStandY(EAVE_STAND.x, EAVE_STAND.z, 'guest', 1, 0, 0) })
    then('整個人都在屋簷裡面', () => expect(EAVE_STAND.z + half).toBeLessThan(EAVE_Z))
    and('踩在下面那一階上，不是踩在碎石上，也沒有浮在兩階中間', () => {
      const steps = DOOR_GROUND.filter((s) => s.top === -0.228 || s.top === -0.341)
      expect(steps.length).toBeGreaterThanOrEqual(2)
      // (two centimetres of the shop's hundred and seventy to a grown-up, no more)
      expect(y + 0.341).toBeGreaterThan(-1e-6)
      expect(y + 0.341).toBeLessThan(0.025)
    })
    and('進出的人走的那一條是空的', () => {
      expect(EAVE_STAND.x + half).toBeLessThan(STEPS_CLEAR.x1)
      expect(EAVE_STAND.x - half).toBeGreaterThan(STEPS_CLEAR.x0)
    })
    and('不在拉門會為人打開的範圍裡', () => expect(EAVE_STAND.x).toBeLessThan(DOOR_ZONE.x[0]))
    and('上階梯是從正面繞上來，不穿過石燈籠', () => expect(EAVE_ROUND.x - half).toBeGreaterThan(STEPS_CLEAR.x0))
  })

  scenario('階梯多大就站幾個人，站不下的留在外面撐傘', ({ given, then, and }) => {
    given('階梯旁邊空出來的一段', () => {})
    then('現在站得下一位', () => expect(EAVE_PLACES).toBe(1))
    and('兩倍長就站兩位', () => expect(stepsHold(0, STEPS_CLEAR.body * 2, STEPS_CLEAR.body)).toBe(2))
    and('比一個人還窄就都不站', () => expect(stepsHold(0, 0.3, STEPS_CLEAR.body)).toBe(0))
  })

  scenario('避雨時有事情做：拍掉水、看雨、搓手、伸手試雨、回頭看門', ({ given, when, then, and }) => {
    const seen = new Map<number, Set<EaveBeat>>(), first: EaveBeat[] = [], o = newEaveNow()
    given('六位淋了一點雨的客人', () => { for (let id = 1; id <= 6; id++) seen.set(id, new Set()) })
    when('各站了四十秒', () => {
      for (const [id, set] of seen) {
        for (let s = 0; s < 40; s += 0.1) set.add(eaveNow(s, id, true, o).beat)
        first.push(eaveNow(EAVE_S.turn + EAVE_S.brush + EAVE_S.watch + 0.1, id, true, o).beat)
      }
    })
    then('每個人都做過每一樣', () => { for (const set of seen.values()) expect([...set].sort()).toEqual(['brush', 'feel', 'hug', 'peek', 'rub', 'turn', 'watch']) })
    and('先轉過來，再拍掉水，再看雨', () => {
      expect(eaveNow(0.1, 3, true, o).beat).toBe('turn')
      expect(eaveNow(EAVE_S.turn + 0.1, 3, true, o).beat).toBe('brush')
      expect(eaveNow(EAVE_S.turn + EAVE_S.brush + 0.1, 3, true, o).beat).toBe('watch')
    })
    and('沒淋到的不用拍水', () => expect(eaveNow(EAVE_S.turn + 0.1, 3, false, o).beat).toBe('watch'))
    and('不是人人同一個順序', () => expect(new Set(first).size).toBeGreaterThan(1))
  })

  scenario('雨停了，先伸手試一試再走', ({ given, when, then, and }) => {
    const o = newEaveNow(), beats: EaveBeat[] = []
    given('雨剛停', () => {})
    when('還站在階梯上', () => { for (let s = 0; s < DRY_BACK_S; s += 0.1) beats.push(dryNow(s, o).beat) })
    then('先抬頭看', () => expect(beats[0]).toBe('watch'))
    and('再把手伸出去', () => expect(beats[beats.length - 1]).toBe('feel'))
    and('手伸著，還沒開始甩乾', () => expect(dryNow(DRY_BACK_S, o).t).toBeLessThan(FEEL.flick))
  })
})

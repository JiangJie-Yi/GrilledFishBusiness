import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ACT_MOODS, STAGE, type ActMood } from '@/data/moodActs'
import { actS, endAct, holdOf, inS, newAct, outS, stepAct, type ActState } from '@/game/staff/moodAct'
import { atIt, began, mayAct, newStage, type Weight } from '@/game/staff/moodStage'

/** a shop: whoever's asked to act does if they may, from `now` on */
const shop = () => {
  const st = newStage(), of = new Map<string | number, ActState>()
  return {
    st, of,
    go(who: string | number, mood: ActMood, weight: Weight, now: number) {
      const s = of.get(who) ?? newAct()
      of.set(who, s)
      if (!mayAct(st, who, mood, weight, now)) return false
      stepAct(s, null, now)
      const was = s.at
      stepAct(s, mood, now, 1, true)
      if (s.mood === mood && s.at !== was) began(st, who, weight, s, now)
      return true
    },
    /** how many are at it at `now` */
    n: (now: number) => atIt(st, 'nobody', now),
  }
}
/** the longest any act goes on (s) */
const LONGEST = Math.max(...ACT_MOODS.map((m) => inS(m) + holdOf(m)[1] + outS(m)))

feature(`全店同時最多 ${STAGE.most} 個人在演，不要此起彼落（第 1827 項）`, () => {
  scenario('已經有三個人在演，第四個人的事只換臉；有人演完才輪到下一個', ({ given, when, then, and }) => {
    given('老闆、一位店員、一位客人同時在演', (w) => { w.s = shop(); expect([w.s.go('owner', 'panic', 'event', 10), w.s.go('cook', 'surprise', 'event', 10.1), w.s.go(7, 'sorrow', 'event', 10.2)]).toEqual([true, true, true]) })
    when('第四個人也有事', (w) => { w.fourth = w.s.go(8, 'sorrow', 'event', 10.5) })
    then('不演', (w) => { expect(w.fourth).toBe(false); expect(w.s.n(10.5)).toBe(3) })
    and('驚訝的那位最早演完，之後就輪得到', (w) => { const done = 10.1 + actS(w.s.of.get('cook')) + 0.01; expect(w.s.go(8, 'sorrow', 'event', done)).toBe(true); expect(w.s.n(done)).toBe(3) })
  })
  scenario(`小事（菜來了、覺得好吃、等得不耐煩）一次一個，隔 ${STAGE.gap[0]}～${STAGE.gap[1]} 秒；一起上菜的兩位一起歡呼`, ({ given, then, and }) => {
    given('兩位客人同一刻拿到菜', (w) => { w.s = shop(); expect(w.s.go(1, 'joy', 'small', 20)).toBe(true); expect(w.s.go(2, 'joy', 'small', 20.3)).toBe(true) })
    then('第三位只笑一下：同時演小事的最多兩位', (w) => { expect(w.s.go(3, 'joy', 'small', 20.4)).toBe(false) })
    and(`再來的，要等上一個開始 ${STAGE.gap[0]} 秒以後，最久 ${STAGE.gap[1]} 秒`, (w) => { expect(w.s.go(3, 'joy', 'small', 20.3 + STAGE.gap[0] - 0.1)).toBe(false); expect(w.s.go(3, 'joy', 'small', 20.3 + STAGE.gap[1] + 0.1)).toBe(true) })
    and('大事剛發生，小事也等一下', () => { const s = shop(); s.go('cook', 'surprise', 'event', 30); expect(s.go(1, 'joy', 'small', 30.3)).toBe(false); expect(s.go(1, 'joy', 'small', 30 + STAGE.gap[1])).toBe(true) })
    and('各自等了一陣子的兩位，不算一起：一位演，另一位再等', () => {
      const s = shop(), t = 30 + STAGE.gap[1]; s.go('cook', 'surprise', 'event', 30); expect(s.go(1, 'anger', 'small', t)).toBe(true)
      expect(mayAct(s.st, 2, 'anger', 'small', t + 0.1, t - 3)).toBe(false); expect(mayAct(s.st, 2, 'anger', 'small', t + 0.1, t - 0.1)).toBe(true)
    })
    and('同一刻、心情不一樣的不算一起', () => { const s = shop(); s.go(1, 'joy', 'small', 30); expect(s.go(2, 'anger', 'small', 30.3)).toBe(false) })
    and('小事不擋大事：小事演到一半，有人嚇到照樣演', () => { const s = shop(); s.go(1, 'joy', 'small', 30); expect(s.go('cook', 'surprise', 'event', 30.5)).toBe(true) })
  })
  scenario('滿座的晚上，隨時都有人剛拿到菜：一個接一個的間隔有長有短，不會像節拍器', ({ given, when, then, and }) => {
    given('一直有人等著歡呼', (w) => { w.s = shop(); w.at = [] as number[] })
    when('照規則演十分鐘', (w) => { for (let t = 100; t < 700; t += 0.1) if (w.s.n(t) === 0 && w.s.go(Math.round(t * 10) % 17, 'joy', 'small', t)) w.at.push(t) })
    then(`每一次都隔 ${STAGE.gap[0]}～${STAGE.gap[1]} 秒`, (w) => {
      w.gaps = w.at.slice(1).map((t: number, i: number) => t - w.at[i])
      expect(w.gaps.length).toBeGreaterThan(35); expect(Math.min(...w.gaps)).toBeGreaterThan(STAGE.gap[0] - 0.01); expect(Math.max(...w.gaps)).toBeLessThan(STAGE.gap[1] + 0.21)
    })
    and('長的短的都有', (w) => { expect(Math.max(...w.gaps) - Math.min(...w.gaps)).toBeGreaterThan((STAGE.gap[1] - STAGE.gap[0]) * 0.7) })
  })
  scenario('要緊的（客人氣到走人、老闆罵人、收銀機拿錢）馬上演；演小事的那一位先收，還是三個人', ({ given, when, then, and }) => {
    given('三個人在演，其中一位客人只是菜來了', (w) => {
      w.s = shop()
      w.s.go(1, 'joy', 'small', 40); w.s.go('cook', 'panic', 'event', 40.6); w.s.go(2, 'sorrow', 'event', 40.8)
      w.ends = (who: string | number) => { const a = w.s.of.get(who)!; return a.at + actS(a) }
      w.was = { fed: w.ends(1), cook: w.ends('cook'), sad: w.ends(2) }
    })
    when('一位客人氣到走人', (w) => { w.ok = w.s.go(3, 'anger', 'lost', 41) })
    then('照演', (w) => { expect(w.ok).toBe(true) })
    and('歡呼的那一位馬上收，另外兩位演完', (w) => { expect(w.ends(1)).toBeLessThan(w.was.fed); expect(w.ends(1)).toBeLessThan(41.6); expect([w.ends('cook'), w.ends(2)]).toEqual([w.was.cook, w.was.sad]) })
    and('不到一秒就回到三個人', (w) => { expect(w.s.n(41.7)).toBe(3) })
    and('已經三位氣到走人：第四位不硬擠，臉照樣生氣，有人演完才輪到', () => {
      const s = shop(); for (const i of [1, 2, 3]) expect(s.go(i, 'anger', 'lost', 50 + i * 0.1)).toBe(true)
      expect(s.go(4, 'anger', 'lost', 50.5)).toBe(false); expect(s.go(4, 'anger', 'lost', 50.1 + actS(s.of.get(1)!) - 0.05)).toBe(false)
      const done = 50.1 + actS(s.of.get(1)!) + 0.01
      expect(s.go(4, 'anger', 'lost', done)).toBe(true); expect(s.n(done)).toBe(3)
    })
    and('這時老闆罵人：他和被罵的那位照演，走出去的客人裡先演的兩位收', () => {
      const s = shop(); for (const i of [1, 2, 3]) s.go(i, 'anger', 'lost', 60 + i * 0.1)
      expect(s.go('owner', 'anger', 'sure', 60.6)).toBe(true); expect(s.go('cook', 'surprise', 'sure', 60.7)).toBe(true)
      expect([1, 2, 3].map((i) => s.of.get(i)!.left)).toEqual([true, true, false]); expect(s.n(60.7 + outS('anger') + 0.02)).toBe(3)
    })
  })
  scenario('被請下來的人心情還在，也不會自己又演下去', ({ given, when, then }) => {
    given('一位客人難過，臉上會難過好幾秒', (w) => { w.a = newAct(); stepAct(w.a, 'sorrow', 80); w.ends = 80 + actS(w.a) })
    when('演到一半讓給要緊的事，心情照樣每格都在', (w) => { w.last = 0; for (let t = 80; t < 90; t += 1 / 60) { if (t > 81.2 && !w.a.left) endAct(w.a, t); stepAct(w.a, 'sorrow', t); if (w.a.mood) w.last = t } })
    then('不到一秒就收完，也不再演一次', (w) => { expect(w.last).toBeLessThan(81.2 + outS('sorrow') + 0.05); expect(w.last).toBeLessThan(w.ends) })
  })
  scenario('頭上打雷：全店只有三個人大大嚇一跳，其他人小小一抖', ({ given, when, then }) => {
    given('滿座的店', (w) => { w.s = shop() })
    when('十七位客人、五位店員、老闆在四分之一秒內都嚇到', (w) => {
      w.big = 0
      for (let i = 0; i < 22; i++) if (w.s.go(i, 'surprise', 'event', 60 + (i * 7 % 22) * 0.01)) w.big++
      w.owner = w.s.go('owner', 'surprise', 'sure', 60.14)
    })
    then('三個人演；老闆一定演，換最早的那一位收', (w) => { expect(w.big).toBe(3); expect(w.owner).toBe(true); expect([...w.s.of.values()].filter((a) => a.mood && !a.left).length).toBe(3) })
  })
  scenario('演到一半換成另一種、或人已經離開店裡：不佔位子', ({ given, then, and }) => {
    given('正在演的人又遇到別的事', (w) => { w.s = shop(); w.s.go(1, 'sorrow', 'event', 70); w.s.go(2, 'sorrow', 'event', 70); w.s.go(3, 'sorrow', 'event', 70) })
    then('他自己不算在那三個裡，照樣換', (w) => { expect(w.s.go(2, 'surprise', 'event', 71)).toBe(true); expect(w.s.n(71)).toBe(3) })
    and('離開店裡、沒有人再替他算時間的，時間到就空出來', (w) => { expect(w.s.n(71 + LONGEST)).toBe(0); expect(w.s.go(9, 'sorrow', 'event', 71 + LONGEST)).toBe(true) })
  })
  scenario('老闆畫了兩個（爐前一個、出去外場一個，藏著一個），兩個都在演也只算一個人', ({ given, when, then, and }) => {
    given('老闆的兩個一起開心', (w) => {
      w.st = newStage(); w.a = newAct(); w.b = newAct()
      for (const [k, s] of [w.a, w.b].entries()) { stepAct(s, 'joy', 90 + k * 0.03); began(w.st, 'owner', 'event', s, 90 + k * 0.03) }
    })
    then('還有兩個人的位子', (w) => { expect(atIt(w.st, 'nobody', 90.1)).toBe(1) })
    when('一位店員、三位客人也有事', (w) => {
      w.ok = ['cook', 1, 2, 3].map((who, i) => { const s = newAct(), now = 90.2 + i * 0.05, weight: Weight = i < 2 ? 'event' : 'lost'; if (!mayAct(w.st, who, 'anger', weight, now)) return false; stepAct(s, 'anger', now); began(w.st, who, weight, s, now); return true })
    })
    then('店員、第一位照演；氣到走人的兩位也演，老闆（最早的）先收', (w) => { expect(w.ok).toEqual([true, true, true, true]) })
    and('要收，兩個一起收', (w) => { expect([w.a.left, w.b.left]).toEqual([true, true]) })
    and('其中一個又開始演，他還是在演的那一位', (w) => {
      const now = 90.5; stepAct(w.b, 'panic', now); began(w.st, 'owner', 'event', w.b, now); expect([w.a.left, w.b.left]).toEqual([true, false])
      const s = newAct(); stepAct(s, 'anger', now + 0.1); began(w.st, 9, 'lost', s, now + 0.1); expect(w.b.left).toBe(true)
    })
  })
  scenario('整晚滿座，什麼事都一直發生', ({ given, when, then, and }) => {
    given('二十四個人，一小時，每個人平均 8 秒就有一件事', (w) => { w.s = shop(); let r = 7; w.rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647 } })
    when('照規則演', (w) => {
      w.most = 0; w.over = 0; w.begun = [] as number[]; w.sure = 0; w.lost = 0; w.ticks = 0; w.held = 0
      for (let t = 100; t < 3700; t += 0.1) {
        for (let i = 0; i < 24; i++) if (w.rnd() < 0.1 / 8) {
          // (the owner's first, and whoever he's telling off: what the player's done)
          const k = w.rnd(), weight: Weight = k < 0.06 ? (i < 2 ? 'sure' : 'lost') : k < 0.25 ? 'event' : 'small', m = ACT_MOODS[Math.floor(w.rnd() * 5)]
          if (!w.s.go(i, m, weight, t)) continue
          if (weight === 'sure') w.sure++; else if (weight === 'lost') w.lost++; else w.begun.push(t)
        }
        const n = w.s.n(t); w.ticks++
        w.most = Math.max(w.most, n); if (n > STAGE.most) w.over++
        w.held = Math.max(w.held, w.s.st.on.filter((o: { s: ActState[] }) => !o.s[0].left).length)
      }
    })
    then('正在演的任何時刻都不超過三個', (w) => { expect(w.sure).toBeGreaterThan(30); expect(w.lost).toBeGreaterThan(200); expect(w.held).toBe(STAGE.most) })
    and('讓位的人一兩秒就收回來，看得到第四個人的時間不到百分之六', (w) => { expect(w.most).toBeLessThanOrEqual(STAGE.most + 2); expect(w.over / w.ticks).toBeLessThan(0.06) })
    and('一直有人在等著演，也不會停下來沒人演', (w) => { expect(w.begun.length).toBeGreaterThan(3600 / STAGE.gap[1] * 0.8) })
  })
})

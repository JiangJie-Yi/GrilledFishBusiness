import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { AGAIN_S, CAUGHT_AGAIN, dozeStep, freshDoze, SHEEPISH_S, STARTLE_S, type DozeIn, type DozeState, type Watch } from '@/game/staff/doze'
import {
  AFTER_S, CALL_R, LOOK_S, newNudge, nodBack, NOTICE_AFTER, NOTICE_MORE, noticeAfter, nudgePace, NUDGES, nudgeStep, pickWaker, pressedOf, REACH_R, SHAKE_S,
  shakeAt, sorryBow, WALK_MAX, type Nudge, type NudgeIn, type Seer,
} from '@/game/staff/dozeNudge'

/** no one about: the boss out, no colleague near, the player looking from afar */
const alone: Watch = { boss: Infinity, mate: Infinity, cam: 8 }
const at = (now: number, more: Partial<DozeIn> = {}): DozeIn => ({ now, dt: 0.1, tired: true, can: true, still: true, late: false, watch: alone, wake: null, ...more })
/** one of the staff asleep at their post since `now` */
const asleepAt = (now: number): DozeState => Object.assign(freshDoze(), { phase: 'doze', at: now, until: now + 30, n: 1 })
/** a colleague `d` m off: awake, free at their post, stood; `more` over it */
const mate = (id: string, d: number, more: Partial<Seer> = {}): Seer => ({ id, d, awake: true, free: true, standing: true, ...more })
const calm: NudgeIn = { asleep: true, pressed: false, ok: true, pace: 1 }
/** frames of 0.1 s of `n` from `from` for `secs`, `i` each (or what `each` makes of the time); the phases it went through, in turn */
function run(n: Nudge, from: number, secs: number, each: (t: number) => NudgeIn = () => calm) {
  const seen: string[] = [n.phase]
  for (let t = from; t < from + secs; t += 0.1) {
    nudgeStep(n, t, 0.1, each(t))
    if (seen[seen.length - 1] !== n.phase) seen.push(n.phase)
  }
  return seen
}

feature('同事看到打瞌睡的人會過去把他搖醒（第 1613 項：「然後同事看到會搖醒」）', () => {
  scenario('同事看到打瞌睡的人會走過去搖醒他：手搭肩膀搖兩下，他嚇醒、點頭道歉，各自回去做事', ({ given, when, then, and }) => {
    const w = { s: asleepAt(0), n: null as Nudge | null, phases: [] as string[], wokeAt: -1 }
    given('一位員工在崗位上睡著了；一位同事在 2.4 公尺外站著沒事，走過去 3 公尺', () => {
      const pick = pickWaker([mate('b', 2.4)], false, () => 3)
      expect(pick).toEqual({ id: 'b', how: 'walk', len: 3 })
      w.n = newNudge('b', 'a', 'walk', 5, 3)
    })
    when('同事先看他一眼，走過去，搖他', () => {
      const n = w.n!
      for (let t = 5; t < 15 && w.wokeAt < 0; t += 0.1) {
        nudgeStep(n, t, 0.1, calm)
        if (w.phases[w.phases.length - 1] !== n.phase) w.phases.push(n.phase)
        // (the one asleep, each frame: woken by the hand once it's shaken them)
        dozeStep(w.s, at(t, { nudged: n.woke ? 'mate' : null }), 3)
        if (w.s.phase !== 'doze') w.wokeAt = t
      }
    })
    then('依序是：看一眼、走過去、搖', () => { expect(w.phases).toEqual(['look', 'go', 'shake', 'after']) })
    and('搖完才醒：嚇一跳，記成被同事叫醒', () => {
      expect(w.s.phase).toBe('startle')
      expect(w.s.by).toBe('mate')
      // (a look 0.8 s, 3 m at 1.15 m a second, the shake 1.25 s)
      expect(w.wokeAt - 5).toBeGreaterThan(LOOK_S + 2.5 + SHAKE_S - 0.3)
      expect(w.wokeAt - 5).toBeLessThan(LOOK_S + 3 / 1.15 + SHAKE_S + 0.3)
    })
    and('他點頭道歉，同事點頭回應，然後走回去', () => {
      expect(Math.max(...Array.from({ length: 15 }, (_, k) => sorryBow(k * 0.1)))).toBeGreaterThan(0.2)
      expect(nodBack(2)).toBeGreaterThan(0.1)
      const n = w.n!
      const rest = run(n, w.wokeAt + 0.1, AFTER_S + 6)
      expect(rest).toEqual(['after', 'back', 'done'])
      expect(n.gone).toBe(0)
    })
  })

  scenario('就在旁邊的同事伸手搖，不用走', ({ then }) => {
    then('一臂之內：伸手', () => {
      expect(pickWaker([mate('b', REACH_R - 0.1)], false, () => 1)).toEqual({ id: 'b', how: 'reach', len: 0 })
      const n = newNudge('b', 'a', 'reach', 0)
      expect(run(n, 0, LOOK_S + SHAKE_S + 0.3)).toEqual(['look', 'shake', 'after'])
      expect(n.woke).toBe(true)
    })
  })

  scenario('正在端菜的同事不會丟下菜去搖人', ({ then, and }) => {
    then('手上有事、正在走去做事的同事不算', () => {
      expect(pickWaker([mate('b', 1.5, { free: false })], false, () => 2)).toBeNull()
    })
    and('近的在忙，就由遠一點、沒事的那位去', () => {
      expect(pickWaker([mate('b', 1.2, { free: false }), mate('c', 3, { standing: true })], false, () => 3.4)).toEqual({ id: 'c', how: 'walk', len: 3.4 })
    })
    and('自己也在打瞌睡的不算', () => {
      expect(pickWaker([mate('b', 1.5, { awake: false })], false, () => 2)).toBeNull()
    })
    and('走過去的路上被叫去做事，就放下這件事回去', () => {
      const n = newNudge('b', 'a', 'walk', 0, 3)
      run(n, 0, LOOK_S + 1)
      expect(n.phase).toBe('go')
      nudgeStep(n, 2, 0.1, { ...calm, ok: false })
      expect(n.phase).toBe('back')
      expect(n.woke).toBe(false)
    })
  })

  scenario('等太久的單照樣先做：店裡忙的時候只出聲叫，不走過去；已經在路上的折回去', ({ then, and }) => {
    then('人手吃緊、或剛被客人催過，就算忙', () => {
      expect(pressedOf(0.6, -1)).toBe(true)
      expect(pressedOf(0.2, 5000)).toBe(true)
      expect(pressedOf(0.2, 20000)).toBe(false)
      expect(pressedOf(0.2, -1)).toBe(false)
    })
    and('忙的時候，看得到的同事在附近就喊一聲，不走過去', () => {
      expect(pickWaker([mate('b', 2)], true, () => 2.5)).toEqual({ id: 'b', how: 'call', len: 0 })
      expect(pickWaker([mate('b', CALL_R + 0.3)], true, () => 4)).toBeNull()
    })
    and('走到一半店裡忙起來：折回去做自己的事', () => {
      const n = newNudge('b', 'a', 'walk', 0, 3)
      run(n, 0, LOOK_S + 1)
      const before = n.gone
      nudgeStep(n, 2, 0.1, { ...calm, pressed: true })
      expect(n.phase).toBe('back')
      run(n, 2.1, 5)
      expect(n.phase).toBe('done')
      expect(before).toBeGreaterThan(0)
    })
  })

  scenario('要繞一大圈或太遠，就改出聲叫', ({ then, and }) => {
    then('路比直線遠太多：喊一聲', () => {
      expect(pickWaker([mate('b', 2)], false, () => 5)).toEqual({ id: 'b', how: 'call', len: 0 })
      expect(pickWaker([mate('b', 3)], false, () => WALK_MAX + 0.5)).toEqual({ id: 'b', how: 'call', len: 0 })
    })
    and('過不去又太遠、喊了也聽不到：就不管', () => { expect(pickWaker([mate('b', CALL_R + 0.5)], false, () => Infinity)).toBeNull() })
  })

  scenario('走過去搖人時，自己手上的工作停著；喊一聲的不用停', ({ given, then, and }) => {
    given('一位走過去、一位喊一聲', () => {
      NUDGES.clear()
      NUDGES.set('a', newNudge('b', 'a', 'walk', 0, 3))
      NUDGES.set('x', newNudge('c', 'x', 'call', 0))
    })
    then('走過去的那位停著', () => { expect(nudgePace('b')).toBe(0) })
    and('喊一聲的照常', () => { expect(nudgePace('c')).toBe(1) })
    and('走回來以後照常', () => {
      NUDGES.get('a')!.phase = 'done'
      expect(nudgePace('b')).toBe(1)
      NUDGES.clear()
    })
  })

  scenario('剛睡著不會馬上被發現，過幾秒才有人注意到', ({ then }) => {
    then('每個人、每一次打瞌睡，都要睡上 4 到 7 秒才會被注意到', () => {
      for (let seed = 1; seed < 40; seed++) for (let naps = 0; naps < 4; naps++) {
        const s = noticeAfter(seed * 7.3, naps)
        expect(s).toBeGreaterThanOrEqual(NOTICE_AFTER)
        expect(s).toBeLessThan(NOTICE_AFTER + NOTICE_MORE)
      }
    })
  })

  scenario('手搭在肩上搖兩下', ({ then }) => {
    then('搖的時候肩膀被推出去兩次、拉回兩次，先搭上去、最後手放開', () => {
      let out = 0, back = 0, prev = 0, dir = 0
      for (let t = 0; t <= SHAKE_S; t += 0.01) {
        const p = shakeAt(t).push
        const d = Math.sign(p - prev)
        if (d && dir && d !== dir) { if (dir > 0 && prev > 0.3) out++; if (dir < 0 && prev < -0.3) back++ }
        if (d) dir = d
        prev = p
      }
      expect(out).toBe(2)
      expect(back).toBe(2)
      expect(shakeAt(0).on).toBe(0)
      expect(shakeAt(SHAKE_S / 2).on).toBe(1)
    })
  })

  scenario('老闆看到也算：喊一聲叫醒，被老闆抓到的人好一陣子不敢再睡', ({ given, when, then, and }) => {
    const w = { s: asleepAt(0), n: newNudge('owner', 'a', 'call', 6, 0, true) }
    given('老闆看到員工在打瞌睡', () => { expect(w.n.boss).toBe(true) })
    when('老闆喊他', () => {
      for (let t = 6; t < 8; t += 0.1) {
        nudgeStep(w.n, t, 0.1, calm)
        dozeStep(w.s, at(t, { nudged: w.n.woke ? 'boss' : null }), 3)
        if (w.s.phase !== 'doze') break
      }
    })
    then('嚇醒，記成被老闆抓到', () => {
      expect(w.s.phase).toBe('startle')
      expect(w.s.by).toBe('boss')
    })
    and('之後加倍久不會再睡', () => {
      let t = w.s.at
      dozeStep(w.s, at((t += STARTLE_S + 0.01)), 3)
      dozeStep(w.s, at((t += SHEEPISH_S + 0.01)), 3)
      expect(w.s.phase).toBe('awake')
      expect(w.s.again).toBeCloseTo(t + AGAIN_S * CAUGHT_AGAIN, 5)
    })
  })

  scenario('還沒搖到就被別的事吵醒（客人叫、摔破東西），照那件事算', ({ then, and }) => {
    then('同事的手跟客人的叫聲同時到：算客人叫醒的', () => {
      const s = asleepAt(0)
      dozeStep(s, at(5, { wake: 'call', nudged: 'mate' }), 3)
      expect(s.by).toBe('call')
    })
    and('同事一停在旁邊就被搖醒，不用等他站一會兒', () => {
      const s = asleepAt(0)
      dozeStep(s, at(5, { wake: 'mate', watch: { ...alone, mate: 0.5 }, nudged: 'mate' }), 3)
      expect(s.phase).toBe('startle')
      expect(s.by).toBe('mate')
    })
  })
})


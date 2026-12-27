import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { MOTIONS, MOTION_IDS, type Motion, type MotionId } from '@/data/motions'
import {
  CUT_MS, HANDS_LEAD, MOTION_ASKS, NEEDS, addClip, askMotion, begin, clampReach, clearMix, handAt, handOf, handsWanted, letGo, mixPlays, needsOf, newMix,
  playWeight, prune, rollOf, sampleAt, startOf, takeAsks, turnOf, weightAt, type Free, type Play,
} from '@/game/guests/motion'
import { CUE_SHARE, TOAST_K, TOAST_S, YAWN_EVERY, YAWN_SALT, doesCue, idleAt, sipLength, toastK, toastLetGo, toastMeet, toastSipK, toastsNow } from '@/game/guests/motionCues'
import { GASSHO_MS } from '@/game/guests/pairTalk'

const FREE: Free = { right: true, left: true, sat: true, eating: false }
const motion = (id: MotionId): Motion => MOTIONS[id]
const hand = (id: MotionId, which: 'right' | 'left', k: number) => {
  const p = { x: 0, y: 0, z: 0 }
  return handAt(motion(id), which, k, null, p) ? p : null
}
const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

feature('角色套動作：每個動作有起手、主體、收尾（第 1529 項）', () => {
  scenario('動作一開始與最後不影響原本的姿勢，中間整個照動作', ({ given, then, and }) => {
    given('三十個動作（第 1540、1550 項加了打盹、睡沉、嚇醒、醒來揉眼睛、推左右兩邊的人；第 1707 項加了被雷嚇一跳；第 1800 項加了看電視的歡呼、握拳與惋惜；第 1967 項加了被山葵嗆到；第 2026 項加了開拉門、關拉門，與換鞋、坐下、起身、拿飲料、付錢、夾、喝）', () => expect(MOTION_IDS.length).toBe(30))
    then('每個動作在開始與結束的那一刻份量都是 0', () => {
      for (const id of MOTION_IDS) { expect(weightAt(motion(id), 0), id).toBe(0); expect(weightAt(motion(id), 1), id).toBe(0) }
    })
    and('進來之後、收尾之前，份量是 1', () => {
      for (const id of MOTION_IDS) {
        const m = motion(id)
        expect(weightAt(m, (m.in + 1 - m.out) / 2), id).toBe(1)
      }
    })
  })
  scenario('關鍵影格之間平順：每一格只動一點，到了關鍵影格就是那個姿勢', ({ when, then, and }) => {
    const jumps: string[] = []
    when('每個動作從頭到尾，每 1/60 秒看一格（從休息的姿勢進來、回到它）', () => {
      for (const id of MOTION_IDS) {
        const m = motion(id), step = 1000 / 60 / m.ms
        // (the body's and the head's a quick head turn's at most (0.06 a frame, 3.6 a second); a hand's own turn a wrist's quick one (0.12, 7.2 a
        // second: item 1526's hands together turned 1.45 in a third of a second); a hand 6 cm, 3.6 m/s)
        for (const ch of ['lean', 'turn', 'rise', 'pitch', 'yaw', 'rightTurn', 'leftTurn', 'rightRoll', 'leftRoll'] as const) {
          const most = ch.endsWith('Turn') || ch.endsWith('Roll') ? 0.12 : 0.06
          let was = 0
          for (let k = 0; k <= 1 + step; k += step) {
            const v = sampleAt(m, ch, k), w = weightAt(m, k), at = Number.isNaN(v) ? 0 : v * w
            if (Math.abs(at - was) > most) jumps.push(`${id} ${ch} ${k.toFixed(3)} ${(at - was).toFixed(3)}`)
            was = at
          }
        }
        for (const which of ['right', 'left'] as const) {
          const rest = which === 'right' ? { x: -0.31, y: 0.26, z: 0.05 } : { x: 0.31, y: 0.26, z: 0.05 }
          let was = rest
          for (let k = 0; k <= 1 + step; k += step) {
            const p = hand(id, which, k), w = weightAt(m, k)
            const at = p ? { x: rest.x + (p.x - rest.x) * w, y: rest.y + (p.y - rest.y) * w, z: rest.z + (p.z - rest.z) * w } : rest
            if (dist(at, was) > 0.06) jumps.push(`${id} ${which} ${k.toFixed(3)} ${dist(at, was).toFixed(3)}`)
            was = at
          }
        }
      }
    })
    then('沒有一格跳太遠', () => expect(jumps).toEqual([]))
    and('到了關鍵影格就是那個姿勢', () => {
      const m = motion('wave'), key = m.keys[2]
      expect(sampleAt(m, 'rightRoll', key.at)).toBeCloseTo(key.rightRoll!, 6)
      const p = hand('wave', 'right', key.at)!
      expect([p.x, p.y, p.z]).toEqual([...(key.right as readonly number[])])
    })
  })
  scenario('點頭只動頭，不動手', ({ then, and }) => {
    then('點頭不用手', () => expect(needsOf('nod') & (NEEDS.RIGHT | NEEDS.LEFT)).toBe(0))
    and('大笑、張望、會釋也不用手（吃東西、拿著飲料也能做）', () => {
      for (const id of ['laugh', 'crane', 'bow'] as const) expect(needsOf(id) & (NEEDS.RIGHT | NEEDS.LEFT), id).toBe(0)
    })
  })
  scenario('伸懶腰、舉手、揮手的手都在手伸得到的地方，也不穿進頭裡', ({ then }) => {
    const SHOULDER = { right: { x: -0.2, y: 0.6, z: 0.08 }, left: { x: 0.2, y: 0.6, z: 0.08 } }
    const HEAD = { x: 0, y: 0.8, z: 0 }
    then('每一格的手離肩膀不超過 0.66，離頭的中心超過 0.27 + 0.075', () => {
      const bad: string[] = []
      for (const id of MOTION_IDS) {
        if (id === 'cheers') continue
        for (const which of ['right', 'left'] as const) {
          for (let i = 0; i <= 200; i++) {
            const p = hand(id, which, i / 200)
            if (!p) continue
            if (dist(p, SHOULDER[which]) > 0.66 + 1e-9) bad.push(`${id} ${which} ${i} reach ${dist(p, SHOULDER[which]).toFixed(3)}`)
            // (against the head as it's turned up or down about the neck at that moment (the yawn's hand to the mouth, the head back))
            const pitch = sampleAt(motion(id), 'pitch', i / 200)
            const a = Number.isNaN(pitch) ? 0 : pitch
            const head = { x: 0, y: 0.56 + (HEAD.y - 0.56) * Math.cos(a), z: -(HEAD.y - 0.56) * Math.sin(a) }
            if (dist(p, head) < 0.27 + 0.075 - 1e-9) bad.push(`${id} ${which} ${i} head ${dist(p, head).toFixed(3)}`)
          }
        }
      }
      expect(bad).toEqual([])
    })
  })
})

feature('同一隻手同時只歸一個動作管（第 1529 項）', () => {
  scenario('手在忙的時候不做要用手的動作，只用頭的照做', ({ given, then, and }) => {
    const busy: Free = { ...FREE, right: false, left: false }
    given('兩隻手都在忙（拿著手機）', () => expect(busy.right || busy.left).toBe(false))
    then('不揮手、不伸懶腰', () => { expect(startOf('wave', busy, [], 0)).toBeNull(); expect(startOf('stretch', busy, [], 0)).toBeNull() })
    and('點頭、大笑照做', () => { expect(startOf('nod', busy, [], 0)).toBe(0); expect(startOf('laugh', busy, [], 0)).toBe(0) })
  })
  scenario('右手拿著東西，就用左手揮手、打哈欠', ({ given, then, and }) => {
    const rightBusy: Free = { ...FREE, right: false }
    given('右手拿著外帶的袋子', () => expect(rightBusy.right).toBe(false))
    then('揮手換左手（左右鏡像）', () => expect(startOf('wave', rightBusy, [], 0)).toBe(1))
    and('鏡像後用的是左手', () => expect(needsOf('wave', true) & NEEDS.LEFT).toBe(NEEDS.LEFT))
    and('伸懶腰要兩隻手，就不做', () => expect(startOf('stretch', rightBusy, [], 0)).toBeNull())
  })
  scenario('較低順位的動作要不到手就不播；較高順位的動作接手，原本的淡出', ({ given, when, then, and }) => {
    const plays: Play[] = []
    given('正在揮手（順位 3）', () => { begin(plays, 'wave', 0); expect(plays.length).toBe(1) })
    then('打哈欠（順位 2）要不到（揮手占著右手和頭），就不播', () => expect(startOf('yawn', FREE, plays, 400)).toBeNull())
    when('換成先打哈欠，再舉手（順位 3）', () => {
      plays.length = 0
      begin(plays, 'yawn', 0)
      expect(startOf('raise', FREE, plays, 500)).toBe(0)
      begin(plays, 'raise', 500)
    })
    then('打哈欠在 CUT_MS 內淡出', () => {
      const yawn = plays[0]
      expect(yawn.cut).toBe(500)
      expect(playWeight(yawn, 500 + CUT_MS)).toBe(0)
    })
    and('淡出之後就從清單拿掉', () => { prune(plays, 500 + CUT_MS + 1); expect(plays.map((p) => p.id)).toEqual(['raise']) })
  })
  scenario('合掌時兩手合在胸前：其他姿勢把手拉走也蓋得過（第 1526 項的 53 公分）', ({ given, when, then }) => {
    const mix = newMix(), R = { x: 0, y: 0, z: 0 }, L = { x: 0, y: 0, z: 0 }
    given('右手本來在拿飲料的位置（-0.22, 0.34, 0.2）', () => { R.x = -0.22; R.y = 0.34; R.z = 0.2; L.x = 0.31; L.y = 0.26; L.z = 0.05 })
    when('合掌到一半', () => {
      clearMix(mix)
      const k = 0.5
      addClip(mix, 'gassho', k, weightAt(motion('gassho'), k))
      const p = { x: 0, y: 0, z: 0 }
      let w = handOf(mix.right, p)
      R.x += (p.x - R.x) * w; R.y += (p.y - R.y) * w; R.z += (p.z - R.z) * w
      w = handOf(mix.left, p)
      L.x += (p.x - L.x) * w; L.y += (p.y - L.y) * w; L.z += (p.z - L.z) * w
    })
    then('兩手隔不到 5 公分（手心碰手心）', () => expect(dist(R, L)).toBeLessThan(0.05))
  })
  scenario('合掌的長度跟開動的話對得上', ({ then }) => {
    then('合掌的動作跟 pairTalk 的 GASSHO_MS 一樣長', () => expect(motion('gassho').ms).toBe(GASSHO_MS))
  })
  scenario('左右鏡像：揮手換到左手，往另一邊', ({ when, then, and }) => {
    const a = newMix(), b = newMix(), p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0 }
    when('同一刻，一個照原樣、一個鏡像', () => { addClip(a, 'wave', 0.48, 1); addClip(b, 'wave', 0.48, 1, true) })
    then('原樣動右手，鏡像動左手', () => { expect(handOf(a.right, p)).toBe(1); expect(handOf(a.left, p)).toBe(0); expect(handOf(b.left, q)).toBe(1) })
    and('左手的位置是右手的鏡像，手腕也往另一邊轉', () => {
      handOf(a.right, p); handOf(b.left, q)
      expect(q.x).toBeCloseTo(-p.x, 9); expect(q.y).toBeCloseTo(p.y, 9)
      expect(rollOf(b.left)).toBeCloseTo(-rollOf(a.right), 9)
      expect(turnOf(b.left)).toBeCloseTo(turnOf(a.right), 9)
    })
  })
  scenario('坐著才做的動作走路時不做；吃東西時不伸懶腰，但可以笑', ({ then, and }) => {
    then('走路時不伸懶腰、不舉手', () => {
      const walking: Free = { ...FREE, sat: false }
      expect(startOf('stretch', walking, [], 0)).toBeNull(); expect(startOf('raise', walking, [], 0)).toBeNull()
      expect(startOf('wave', walking, [], 0)).toBe(0)
    })
    and('吃東西時不伸懶腰、不揮手，可以笑、可以點頭', () => {
      const eating: Free = { ...FREE, eating: true }
      expect(startOf('stretch', eating, [], 0)).toBeNull(); expect(startOf('wave', eating, [], 0)).toBeNull()
      expect(startOf('laugh', eating, [], 0)).toBe(0); expect(startOf('nod', eating, [], 0)).toBe(0)
    })
    and('同一個動作做到一半不會重來', () => {
      const plays: Play[] = []
      begin(plays, 'nod', 0)
      expect(startOf('nod', FREE, plays, 300)).toBeNull()
    })
  })
  scenario('一個動作只在臉上蓋過一次：份量大於一半時才換臉', ({ then, and }) => {
    const mix = newMix()
    then('大笑的開頭還沒進來，臉不變', () => { addClip(mix, 'laugh', 0.01, weightAt(motion('laugh'), 0.01)); expect(mix.face).toBeNull() })
    and('笑到一半是笑臉', () => { clearMix(mix); addClip(mix, 'laugh', 0.4, 1); expect(mix.face).toBe('laugh') })
  })
})

feature('店裡發生的事讓客人做動作（第 1529 項）', () => {
  scenario('問了客人的動作，等手空出來才做；等太久就算了', ({ given, when, then, and }) => {
    const plays: Play[] = []
    given('要客人揮手，1.5 秒內有效', () => { MOTION_ASKS.clear(); askMotion(7, 'wave', 1000, 1500) })
    when('那時兩隻手都在忙', () => takeAsks(7, 1200, { ...FREE, right: false, left: false }, plays))
    then('先不做，也還留著', () => { expect(plays.length).toBe(0); expect(MOTION_ASKS.get(7)?.length).toBe(1) })
    when('手空了', () => takeAsks(7, 1800, FREE, plays))
    then('就揮手', () => expect(plays.map((p) => p.id)).toEqual(['wave']))
    and('問的也拿掉了', () => expect(MOTION_ASKS.has(7)).toBe(false))
    const later: Play[] = []
    when('再要客人伸懶腰，但客人一直站著（伸懶腰要坐著）', () => { askMotion(7, 'stretch', 5000, 1000); takeAsks(7, 5500, { ...FREE, sat: false }, later) })
    then('還留著等', () => expect(MOTION_ASKS.get(7)?.length).toBe(1))
    when('過了時間', () => takeAsks(7, 6100, { ...FREE, sat: false }, later))
    then('就算了，沒有做', () => { expect(MOTION_ASKS.has(7)).toBe(false); expect(later.length).toBe(0) })
  })
  scenario('同一件事，每位客人每次的反應都一樣（照編號）', ({ then, and }) => {
    then('揮手道別：小孩大多會、大人約三分之一', () => {
      let kid = 0, grown = 0
      for (let id = 1; id <= 2000; id++) { if (doesCue(id, 'wave', true)) kid++; if (doesCue(id, 'wave', false)) grown++ }
      expect(kid / 2000).toBeCloseTo(CUE_SHARE.wave.kid, 1)
      expect(grown / 2000).toBeCloseTo(CUE_SHARE.wave.grown, 1)
    })
    and('同一位客人問兩次答案一樣', () => expect(doesCue(42, 'bow', false)).toBe(doesCue(42, 'bow', false)))
  })
  scenario('深夜想睡的客人隔一陣子打一次哈欠，不會大家同時', ({ when, then, and }) => {
    const at: number[] = []
    when('二十位客人在同一段時間', () => { for (let id = 1; id <= 20; id++) at.push(idleAt(id, YAWN_SALT, YAWN_EVERY, 1000)) })
    then('每位都落在那一段裡', () => {
      const n = Math.floor(1000 / YAWN_EVERY)
      for (const a of at) { expect(a).toBeGreaterThanOrEqual(n * YAWN_EVERY); expect(a).toBeLessThan((n + 1) * YAWN_EVERY) }
    })
    and('同一秒最多兩位，散在那一段的大半裡', () => {
      const per = new Map<number, number>()
      for (const a of at) per.set(Math.floor(a), (per.get(Math.floor(a)) ?? 0) + 1)
      expect(Math.max(...per.values())).toBeLessThanOrEqual(2)
      expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(YAWN_EVERY * 0.5)
    })
  })
})

feature('乾杯：兩人的第一口一起喝，杯子先在中間碰一下（第 1529 項）', () => {
  scenario('拿起杯子後停住碰杯，再接著喝', ({ given, then, and }) => {
    const SIP = 2.4
    given('一口 2.4 秒，乾杯停 TOAST_S 秒', () => expect(TOAST_S).toBeGreaterThan(1))
    then('拿起來之前照平常', () => expect(toastSipK(0.3, SIP, true)).toBeCloseTo(0.3 / SIP, 9))
    and('停在杯子剛離開吧台的那一刻', () => {
      expect(toastSipK(TOAST_K * SIP + 0.5, SIP, true)).toBe(TOAST_K)
      expect(toastK(TOAST_K * SIP + TOAST_S / 2, SIP)).toBeCloseTo(0.5, 9)
    })
    and('停完接著喝，整口多 TOAST_S 秒', () => {
      expect(toastSipK(TOAST_K * SIP + TOAST_S + 0.24, SIP, true)).toBeCloseTo(TOAST_K + 0.1, 9)
      expect(sipLength(SIP, true)).toBeCloseTo(SIP + TOAST_S, 9)
    })
    and('碰杯在停住的時間裡，而且不在頭尾', () => {
      const keys = motion('cheers').keys, clink = keys.find((k) => 'right' in k && k.right && 'to' in k.right && k.right.to.every((v) => v === 0))!
      expect(clink.at).toBeGreaterThan(motion('cheers').in); expect(clink.at).toBeLessThan(1 - motion('cheers').out)
    })
  })
  scenario('兩人都有飲料、都還沒乾杯、手都空著才乾杯', ({ then, and }) => {
    const ready = { drink: true, toasted: false, sipping: false, busy: false }
    then('都準備好就乾杯', () => expect(toastsNow(ready, ready)).toBe(true))
    and('有一位還沒拿到飲料就等', () => expect(toastsNow(ready, { ...ready, drink: false })).toBe(false))
    and('這次來已經乾過杯就不再乾', () => expect(toastsNow(ready, { ...ready, toasted: true })).toBe(false))
    and('有一位正在喝或手在忙就等', () => { expect(toastsNow({ ...ready, sipping: true }, ready)).toBe(false); expect(toastsNow(ready, { ...ready, busy: true })).toBe(false) })
  })
  scenario('杯子碰在兩人中間，伸不到就停在手伸得到的地方', ({ given, then, and }) => {
    const shoulder = { x: -0.2, y: 0.6, z: 0.08 }
    given('兩人中間的點離右肩 0.9', () => undefined)
    then('拉回到手伸得到的 0.66', () => {
      const p = clampReach({ x: -0.2 - 0.9, y: 0.6, z: 0.08 }, shoulder, 0.66)
      expect(dist(p, shoulder)).toBeCloseTo(0.66, 9)
    })
    and('伸得到就照原樣', () => {
      const p = clampReach({ x: -0.5, y: 0.62, z: 0.3 }, shoulder, 0.66)
      expect([p.x, p.y, p.z]).toEqual([-0.5, 0.62, 0.3])
    })
    and('碰杯那一刻，手就在兩人中間那一點', () => {
      const keys = motion('cheers').keys, i = keys.findIndex((k) => k.right && 'to' in k.right && k.right.to.every((v) => v === 0))
      const p = { x: 0, y: 0, z: 0 }
      handAt(motion('cheers'), 'right', keys[i].at, [-0.4, 0.6, 0.5], p)
      expect([p.x, p.y, p.z]).toEqual([-0.4, 0.6, 0.5])
    })
  })
  scenario('滑手機、看書時輪到要用手的動作，手上的東西先收起來；只動頭的照樣滑', ({ given, when, then, and }) => {
    given('要客人 1 秒後揮手，2.5 秒內有效', () => { MOTION_ASKS.clear(); askMotion(9, 'wave', 1000, 2500) })
    then('還早的時候手機照滑', () => expect(handsWanted(9, [], 1000 - HANDS_LEAD - 1)).toBe(false))
    and('快輪到時先收起來', () => expect(handsWanted(9, [], 1000 - HANDS_LEAD)).toBe(true))
    const plays: Play[] = []
    when('揮了手', () => takeAsks(9, 1100, FREE, plays))
    then('揮手時手機不拿出來', () => { expect(plays.map((p) => p.id)).toEqual(['wave']); expect(handsWanted(9, plays, 2000)).toBe(true) })
    and('揮完了就可以再拿出來', () => { prune(plays, 1100 + motion('wave').ms + 1); expect(handsWanted(9, plays, 1100 + motion('wave').ms + 1)).toBe(false) })
    when('要客人點頭（只用頭）', () => { MOTION_ASKS.clear(); askMotion(9, 'nod', 3000, 1500) })
    then('手機照滑', () => expect(handsWanted(9, [], 3000)).toBe(false))
    and('過了時間的也不算', () => { MOTION_ASKS.clear(); askMotion(9, 'raise', 4000, 500); expect(handsWanted(9, [], 4600)).toBe(false) })
  })
  scenario('伸懶腰伸到一半起身，就收掉；張望到一半菜來了，就收掉去吃；笑到一半菜來了照笑', ({ given, when, then, and }) => {
    // (each a customer of their own: two at once would have had the body of one)
    const stretching: Play[] = [], laughing: Play[] = []
    given('一位客人坐著伸懶腰，另一位在笑', () => { begin(stretching, 'stretch', 0); begin(laughing, 'laugh', 0) })
    when('1 秒後兩人都起身（去廁所）', () => { letGo(stretching, { ...FREE, sat: false }, 1000); letGo(laughing, { ...FREE, sat: false }, 1000) })
    then('伸懶腰從那時淡出', () => { expect(stretching[0].cut).toBe(1000); expect(playWeight(stretching[0], 1000 + CUT_MS)).toBe(0) })
    and('笑（站著也能笑）照樣', () => expect(laughing[0].cut).toBe(-1))
    const craning: Play[] = [], still: Play[] = []
    when('一位坐著張望、另一位在笑，兩人的菜都來了', () => {
      begin(craning, 'crane', 0); begin(still, 'laugh', 0)
      letGo(craning, { ...FREE, eating: true }, 800); letGo(still, { ...FREE, eating: true }, 800)
    })
    then('張望收掉', () => expect(craning[0].cut).toBe(800))
    and('笑照樣（吃東西時也能笑）', () => expect(still[0].cut).toBe(-1))
  })
  scenario('乾杯到一半有人起身：那一口從停住的地方接著喝，不會跳', ({ given, then, and }) => {
    const sipS = 2.4, at = TOAST_K * sipS
    given('一口喝 2.4 秒，拿起杯子後停住碰杯', () => expect(toastSipK(at + 0.5, sipS, true)).toBe(TOAST_K))
    then('碰杯停了 0.5 秒時放掉：扣掉 0.5 秒，接著的那一格還在停住的地方', () => {
      const raw = at + 0.5, cut = toastLetGo(raw, sipS)
      expect(cut).toBeCloseTo(0.5, 9)
      expect(toastSipK(raw - cut, sipS, false)).toBeCloseTo(TOAST_K, 9)
    })
    and('還沒停住前放掉：不用扣', () => expect(toastLetGo(at - 0.1, sipS)).toBe(0))
    and('停完才放掉：扣整段停的時間，跟乾杯完照常喝一樣', () => {
      const raw = at + TOAST_S + 0.3, cut = toastLetGo(raw, sipS)
      expect(cut).toBe(TOAST_S)
      expect(toastSipK(raw - cut, sipS, false)).toBeCloseTo(toastSipK(raw, sipS, true), 9)
    })
  })
  scenario('並排坐的兩人乾杯：中間的點有一人伸不到，就移到兩人都伸得到的地方，杯子碰得到', ({ given, when, then, and }) => {
    // (two stools 1.2 apart, both facing +z; each one's right shoulder and where their drink would go out to on its own, the world's: the one
    // on the right reaches across their own body to the other on their left)
    const a = { at: { x: -0.1, y: 0.62, z: 0.45 }, sh: { x: -0.2, y: 0.6, z: 0.08 }, r: 0.66 }
    const b = { at: { x: 1.1, y: 0.62, z: 0.45 }, sh: { x: 1.0, y: 0.6, z: 0.08 }, r: 0.66 }
    const mid = { x: 0.5, y: 0.62, z: 0.45 }
    given('兩人中間的點，右邊那位伸不到', () => expect(dist(mid, a.sh)).toBeGreaterThan(a.r))
    let p = { x: 0, y: 0, z: 0 }
    when('照兩人的手長找碰杯的點', () => { p = toastMeet({ x: 0, y: 0, z: 0 }, a, b) })
    then('兩人都伸得到（差不到 1 公釐）', () => { expect(dist(p, a.sh)).toBeLessThan(a.r + 0.001); expect(dist(p, b.sh)).toBeLessThan(b.r + 0.001) })
    and('兩邊算出來是同一點（順序照編號）', () => {
      const q = toastMeet({ x: 0, y: 0, z: 0 }, a, b)
      expect([q.x, q.y, q.z]).toEqual([p.x, p.y, p.z])
    })
    and('都伸得到時就是正中間', () => {
      const near = { ...b, at: { x: 0.5, y: 0.62, z: 0.45 }, sh: { x: 0.4, y: 0.6, z: 0.08 } }
      const q = toastMeet({ x: 0, y: 0, z: 0 }, { ...a, at: { x: 0.1, y: 0.62, z: 0.45 }, sh: { x: 0, y: 0.6, z: 0.08 } }, near)
      expect(q.x).toBeCloseTo(0.3, 9); expect(q.y).toBeCloseTo(0.62, 9); expect(q.z).toBeCloseTo(0.45, 9)
    })
  })
  scenario('一個動作接著一個動作，混起來不會跳', ({ given, when, then }) => {
    const plays: Play[] = [], mix = newMix(), p = { x: 0, y: 0, z: 0 }
    let worst = 0
    given('先打哈欠，0.8 秒後舉手接手', () => begin(plays, 'yawn', 0))
    when('每 1/60 秒混一次，看右手從原本的位置（休息）被拉到哪', () => {
      let was: { x: number; y: number; z: number } | null = null
      for (let t = 0; t <= 2600; t += 1000 / 60) {
        if (t >= 800 && plays.length === 1) begin(plays, 'raise', t)
        clearMix(mix)
        mixPlays(plays, t, mix)
        const w = handOf(mix.right, p)
        const at = { x: -0.31 + (p.x + 0.31) * w, y: 0.26 + (p.y - 0.26) * w, z: 0.05 + (p.z - 0.05) * w }
        if (was) worst = Math.max(worst, dist(at, was))
        was = at
      }
    })
    then('一格最多動 6 公分（不會瞬移）', () => expect(worst).toBeLessThan(0.06))
  })
})

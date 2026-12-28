import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { MOTION_IDS } from '@/data/motions'
import { PLAIN } from '@/data/moodActs'
import { actAt, readMotion, sized, stillActing, TOUCH_MOST, type Motion } from '@/game/staff/acting'
import { crewGo, newCrewNow, type CrewNow } from '@/game/staff/crewActs'
import { CREW_MOTION_NAMES, CREW_MOTIONS, FROM_WAIST } from '@/game/staff/crewMotions'
import { foundBy } from '@/shops/grill/editor/findMotion'
import { givesChange, LAID, ringsUp, RINGS_TO } from '@/game/staff/floorActs'
import { newGo } from '@/game/staff/player'
import { newStairActs, STAIR, STAIR_GAIT, stairActs } from '@/game/staff/stairWay'
import { CHANGE_STEPS, trayBeats } from '@/game/money/till'

// (第 2026 項，店主：「然後一些細節動作可以加入到編輯器內，不會只有表情也含動作，這樣方便後續動作製作與調整。」)

/** the shop's own code: all of it but the two tables of motions themselves and the editor that shows them */
const code = (() => {
  const files: [string, string][] = []
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f)
      if (statSync(p).isDirectory()) { if (!p.replace(/\\/g, '/').endsWith('grill/editor')) walk(p) }
      else if (/\.tsx?$/.test(f) && !/[\\/](crewMotions|motions|motionNames)\.ts$/.test(p)) files.push([p.replace(/\\/g, '/'), readFileSync(p, 'utf8')])
    }
  }
  for (const d of ['src/game', 'src/scene', 'src/shops/grill', 'src/app']) walk(d)
  return files
})()
/** where a motion's said to be done: its name given as a motion's (an `id`, a choice between two, one asked for), not a word that happens to be the same */
const doneIn = (id: string) => code.filter(([, s]) => (s.includes(`'${id}'`) || s.includes(`S.${id}`)) && new RegExp(`(\\bid: |\\bid = |\\? |: |\\|\\| |askMotion\\([^\\n]*|actsOn\\([^\\n]*|addClip\\([^\\n]*|MOTIONS\\.|CLIPS\\.|\\[\\d?,? ?|, )['"]?${id}\\b['"]?`).test(s)).map(([p]) => p)
const pick = (how: Partial<CrewNow>, walking = false) => { const go = newGo(); crewGo({ ...newCrewNow(), off: false, ...how }, go, walking); return go }

feature('編輯器裡列出來的動作（第 2026 項）', () => {
  scenario('列出來的每一個動作，店裡都真的有人做', ({ then, and }) => {
    then('店員與老闆的每一個，程式裡都有地方在做', () => { expect(CREW_MOTION_NAMES.map((x) => x.id).filter((id) => !doneIn(id).length)).toEqual([]) })
    and('客人的每一個也是', () => { expect(MOTION_IDS.filter((id) => !doneIn(id).length)).toEqual([]) })
    and('店主說的細節動作都在裡面', () => {
      const crew = new Set<string>(CREW_MOTION_NAMES.map((x) => x.id)), guests = new Set<string>(MOTION_IDS)
      for (const id of ['slideOpen', 'slideShut', 'shoveDoor', 'pushDoor', 'openLid', 'fromHigh', 'fromLow', 'carry', 'serve', 'clear', 'heave', 'setDown', 'wipe', 'sweep', 'mop', 'wash', 'till', 'change', 'bow', 'wave', 'call', 'swipe',
        'fan', 'season', 'turn', 'skewer', 'feed', 'climb', 'descend']) expect(crew.has(id), `店員 ${id}`).toBe(true)
      for (const id of ['slideOpen', 'slideShut', 'shoes', 'sitDown', 'standUp', 'raise', 'gassho', 'bite', 'sip', 'pay', 'fridge']) expect(guests.has(id), `客人 ${id}`).toBe(true)
    })
  })

  scenario('用平常會說的話就找得到動作', ({ then, and }) => {
    const staff = (word: string) => CREW_MOTION_NAMES.filter((x) => foundBy(word, x, x.id)).map((x) => x.id)
    then('店主說的每一種都找得到那一個', () => {
      for (const [word, id] of [['開門', 'slideOpen'], ['關門', 'slideShut'], ['開門', 'shoveDoor'], ['開門', 'pushDoor'], ['閘門', 'pushDoor'], ['開櫃', 'openLid'], ['墊腳', 'fromHigh'], ['彎腰', 'fromLow'], ['端盤', 'carry'], ['放盤', 'serve'], ['收盤', 'clear'], ['抱箱', 'heave'], ['放箱', 'setDown'], ['擦桌', 'wipe'], ['掃地', 'sweep'],
        ['洗碗', 'wash'], ['按收銀', 'till'], ['找零', 'change'], ['鞠躬', 'bow'], ['招手', 'wave'], ['接電話', 'call'], ['划手機', 'swipe'], ['搧火', 'fan'], ['撒鹽', 'season'], ['翻面', 'turn'], ['穿串', 'skewer'], ['餵貓', 'feed'], ['樓梯', 'climb'], ['door', 'slideOpen'], ['引き戸', 'slideShut']] as const)
        expect(staff(word), word).toContain(id)
    })
    and('不相干的不會跑出來', () => { expect(staff('掃地')).toEqual(['sweep']); expect(staff('鞠躬')).toEqual(['bow']); expect(staff('沒有這個')).toEqual([]) })
    and('一個字都沒打，全部都在', () => expect(staff(' ').length).toBe(CREW_MOTION_NAMES.length))
  })

  scenario('手上在做什麼，就是那一個動作', ({ then, and }) => {
    then('端著東西走是端盤走，空手走是走路', () => { expect(pick({ walk: 1, holds: true }, true).id).toBe('carry'); expect(pick({ walk: 1 }, true).id).toBe('walk') })
    and('掃地、拖地跟著掃把與拖把的那一下', () => { const a = pick({ sweeps: 2.4, rooted: true }), b = pick({ mops: 0.3, rooted: true }); expect([a.id, a.t]).toEqual(['sweep', 2.4]); expect([b.id, b.t]).toEqual(['mop', 0.3]) })
    and('講電話、滑手機各是一個；走起來就是走路', () => { expect(pick({ phone: 'call' }).id).toBe('call'); expect(pick({ phone: 'swipe', sat: true }).id).toBe('swipe'); expect(pick({ phone: 'call', walk: 1 }, true).id).toBe('walk') })
    and('揮手打招呼是揮手，點頭打招呼是點頭', () => { expect(pick({ greet: 0.3, waves: true, wave: true }).id).toBe('wave'); expect(pick({ greet: 0.3 }).id).toBe('greet') })
    and('從腰部以上做的（坐著、樓梯上、拿著掃把），整個人的搖晃、起伏都不在裡面', () => {
      for (const id of FROM_WAIST) if (id !== 'till' && id !== 'sit') for (const c of ['nod', 'sway', 'turn', 'up', 'squash'] as const) expect(CREW_MOTIONS[id].tracks[c], `${id} ${c}`).toBeUndefined()
    })
  })

  scenario('上下樓梯：一階一步，上到頂就沒有了', ({ then, and }) => {
    const back = (x: number, g: { lead: number }) => (x - 1 - g.lead) * STAIR.run + STAIR.entry - STAIR.nosing
    then('還沒到樓梯、已經上去了，都沒有這個動作', () => { expect(stairActs(newStairActs(), -0.4, true, STAIR_GAIT.crew)).toBeNull(); expect(stairActs(newStairActs(), back(STAIR.steps + 1, STAIR_GAIT.crew), true, STAIR_GAIT.crew)).toBeNull() })
    and('每兩階一輪，踩上每一階時都在動作的一半或一整輪', () => { for (let n = 1; n <= STAIR.steps; n++) { const a = stairActs(newStairActs(), back(n, STAIR_GAIT.crew), true, STAIR_GAIT.crew)!; expect(a.id).toBe('climb'); expect(a.t * 2).toBeCloseTo(Math.round(a.t * 2), 6) } })
    and('往下走時，時間也是往前走的', () => {
      let was = -Infinity
      for (let x = STAIR.steps; x > 0.5; x -= 0.1) { const a = stairActs(newStairActs(), back(x, STAIR_GAIT.crew), false, STAIR_GAIT.crew)!; expect(a.id).toBe('descend'); expect(a.t).toBeGreaterThan(was); was = a.t }
    })
  })

  scenario('找零：手碰到零錢盤的那一刻，身體也剛好在那裡', ({ then, and }) => {
    const at = trayBeats(false).find(([b]) => b === 'change')!
    then('錢放進盤子時，動作在放下的那一格', () => { expect(givesChange(at[1] + (at[2] - at[1]) * CHANGE_STEPS.laid, false)!.t).toBeCloseTo(LAID, 6) })
    and('按收銀機的時候還沒開始找零', () => { expect(ringsUp(RINGS_TO / 2)).not.toBeNull(); expect(givesChange(RINGS_TO / 2, false)).toBeNull() })
  })

  scenario('調過的幅度與碰到的位置記得住，舊的存檔照讀', ({ given, then, and }) => {
    const m: Motion = { ...CREW_MOTIONS.slideOpen, amp: 100, touch: [0.02, -0.03, 0.01] }
    given('一個調到最大、手往旁邊挪一點的開拉門', () => {})
    then('存起來再讀回來一樣', () => { const r = readMotion(JSON.parse(JSON.stringify(m)))!; expect(r.amp).toBe(100); expect(r.touch).toEqual([0.02, -0.03, 0.01]) })
    and('以前存的沒有這兩項：照原本的大小', () => { const r = readMotion({ s: 1, tracks: { nod: [{ t: 0, v: 0 }, { t: 0.5, v: 0.1 }, { t: 1, v: 0 }] } })!; expect(r.amp).toBeUndefined(); expect(r.touch).toBeUndefined(); expect(sized(r)).toBe(r) })
    and('幅度 0 身體不動，但手照樣在門把上、門照樣被拉開', () => {
      const none = sized({ ...m, amp: 0 }), a = actAt(none, 0.5, stillActing())
      expect(Math.abs(a.nod) + Math.abs(a.sway) + Math.abs(a.bend) + Math.abs(a.squash)).toBeCloseTo(0, 9)
      expect(none.tracks.door).toEqual(m.tracks.door); expect(none.tracks.grip).toEqual(m.tracks.grip)
    })
    and('手挪得再遠也只到能碰的範圍', () => { expect(readMotion({ ...m, touch: [9, 0, 0] })!.touch![0]).toBe(TOUCH_MOST) })
    and('原本的大小就是中間那一格', () => { expect(readMotion({ ...m, amp: PLAIN })!.amp).toBeUndefined() })
  })
})

import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { ALARM_MS, BURST_CROWD, crewMood, firstBurstOf, FIRST_BURST, FIRST_SPREAD, HEAR_MOST, HEAR_R, heardAt, loadFor, loadOf, newCrewMood, PRESS_HOLD, SIGH_GAP, SPELL_MS, SWEAT_AFTER_ALARM_MS, SWEAT_MS, TIRED_FIRST_MS, TIRED_GAP, TIRED_SPELL_MS, TIRED_SPREAD, URGE_MS, type CrewMoodIn } from '@/game/staff/crewMood'

/** one of the staff as the shop stands: an ordinary bond, an ordinary shop, nothing going on */
const calm = (now: number, more: Partial<CrewMoodIn> = {}): CrewMoodIn => ({ now, tired: false, load: 0, bond: 50, atmos: 50, rushAt: -1e9, ...more })
/** how they are over a stretch, a frame every `step` ms from `from` to `to`: what showed at each */
const run = (s: ReturnType<typeof newCrewMood>, from: number, to: number, at: (t: number) => Partial<CrewMoodIn>, step = 100) => {
  const seen: string[] = []
  for (let t = from; t <= to; t += step) seen.push(crewMood(s, calm(t, at(t)), 3).emote)
  return seen
}

feature('員工有自己的情緒，頭上看得出來（第 381 項：「員工也得有情緒」）', () => {
  scenario('客人等太久、店裡忙不過來時，員工會趕起來、冒汗', ({ given, when, then, and }) => {
    const T0 = PRESS_HOLD + firstBurstOf(3)
    const w = { s: newCrewMood(0, 3), seen: [] as string[] }
    given('客人的耐心快用完，店裡的忙碌程度很高', () => { expect(loadOf([0.85, 0.6, 0.4, 0.3])).toBeGreaterThan(0.75) })
    when('忙了一陣子', () => { w.seen = run(w.s, 0, T0 + 500, () => ({ load: 0.75 })) })
    then('一開始還沒冒汗（忙一下子不算）', () => { expect(w.seen[0]).toBe('none') })
    and('忙超過一秒半就身體前傾趕工', () => {
      const s = newCrewMood(0, 3)
      run(s, 0, PRESS_HOLD + 200, () => ({ load: 0.75 }))
      expect(crewMood(s, calm(PRESS_HOLD + 300, { load: 0.75 }), 3).hurry).toBe(1)
    })
    and('再過一下（每個人自己的時間）冒出一陣冷汗', () => { expect(w.seen.at(-1)).toBe('sweat') })
    and('忙碌程度稍微降一點不會馬上停（不會一閃一閃）', () => { expect(crewMood(w.s, calm(T0 + 600, { load: 0.5 }), 3).emote).toBe('sweat') })
    and('降到夠低才鬆一口氣', () => { expect(crewMood(w.s, calm(T0 + 700, { load: 0.3 }), 3).emote).toBe('none') })
  })

  scenario('一直很忙時，冷汗是一陣一陣的，不會從頭流到尾（第 510 項：「有一些突發狀況的時候老闆或員工會一直冷汗直流」）', ({ given, when, then, and }) => {
    const w = { s: newCrewMood(0, 3), seen: [] as string[] }
    given('店裡忙了整整一分鐘，一直沒鬆下來', () => { w.seen = run(w.s, 0, 60000, () => ({ load: 0.8 })) })
    when('數每一陣冷汗', () => {})
    then('冒冷汗的時間不到三成', () => { expect(w.seen.filter((e) => e === 'sweat').length / w.seen.length).toBeLessThan(0.3) })
    and('一分鐘裡冒了好幾陣（剛忙起來一陣，之後隔一段又一陣）', () => {
      const bursts = w.seen.filter((e, k) => e === 'sweat' && w.seen[k - 1] !== 'sweat').length
      expect(bursts).toBeGreaterThanOrEqual(3)
    })
    and('每一陣只有幾秒', () => {
      let len = 0, longest = 0
      for (const e of w.seen) { len = e === 'sweat' ? len + 1 : 0; longest = Math.max(longest, len) }
      expect(longest * 100).toBeLessThanOrEqual(SWEAT_MS + 100)
    })
    and('兩陣之間照樣趕工（身體前傾、走得快）', () => {
      const k = w.seen.findIndex((e, j) => j > 40 && e === 'none')
      expect(crewMood(w.s, calm(k * 100, { load: 0.8 }), 3).hurry).toBe(1)
    })
  })
  scenario('突發狀況：客人抱怨的當下先嚇一跳，接著冒一陣冷汗，然後恢復', ({ then, and }) => {
    const s = newCrewMood(0, 3), at = (t: number) => crewMood(s, calm(t, { rushAt: 10000 }), 3).emote
    then('先是驚嘆號', () => { expect(at(10000 + ALARM_MS / 2)).toBe('alarm') })
    and('驚嘆號過了，冒冷汗', () => { expect(at(10000 + ALARM_MS + 300)).toBe('sweat') })
    and('一下子就收', () => { expect(at(10000 + ALARM_MS + SWEAT_AFTER_ALARM_MS + 100)).toBe('none') })
  })

  scenario('沒有客人在等時，店裡不忙', ({ then }) => {
    then('忙碌程度是 0', () => { expect(loadOf([])).toBe(0); expect(loadOf([0, 0])).toBe(0) })
  })

  scenario('烤魚店總有幾位在等菜：人多但都還有耐心，不算忙', ({ then, and }) => {
    then('六位在等、最久的才等了兩成耐心：不到冒汗的程度', () => { expect(loadOf([0.2, 0.15, 0.1, 0.1, 0.05, 0.05])).toBeLessThan(0.4) })
    and('最久的那位用掉四成五的耐心（快要開始生氣了）：員工開始趕', () => { expect(loadOf([0.45, 0.3, 0.2, 0.1, 0.1, 0.05])).toBeGreaterThanOrEqual(0.55) })
  })

  scenario('累壞的員工垂頭喪氣', ({ then }) => {
    then('頭上有烏雲線，垮著肩', () => {
      const o = crewMood(newCrewMood(0, 3), calm(0, { tired: true }), 3)
      expect(o.emote).toBe('gloom')
      expect(o.slump).toBe(1)
    })
  })

  scenario('累了不是一直頂著烏雲線：累起來的時候一下，之後偶爾一下，肩膀一直垮著（第 1654 項）', ({ when, then, and }) => {
    const w = { seen: [] as string[], slump: [] as number[] }
    when('累了兩分鐘', () => {
      const s = newCrewMood(0, 3)
      for (let t = 0; t <= 120000; t += 100) { const o = crewMood(s, calm(t, { tired: true }), 3); w.seen.push(o.emote); w.slump.push(o.slump) }
    })
    then('累起來的時候頭上有烏雲線，一下就收', () => {
      expect(w.seen[0]).toBe('gloom')
      expect(w.seen[TIRED_FIRST_MS / 100 + 1]).toBe('none')
    })
    and('大部分時間頭上什麼都沒有', () => { expect(w.seen.filter((e) => e === 'none').length).toBeGreaterThan(w.seen.length * 0.75) })
    and('之後隔二三十秒才又冒一下，每次不到三秒', () => {
      const starts: number[] = []
      let n = 0, longest = 0
      w.seen.forEach((e, k) => {
        if (e !== 'gloom') { n = 0; return }
        if (k > 0 && w.seen[k - 1] !== 'gloom') starts.push(k * 100)
        n++
        if (starts.length) longest = Math.max(longest, n * 100)
      })
      expect(starts.length).toBeGreaterThanOrEqual(2)
      expect(longest).toBeLessThanOrEqual(TIRED_SPELL_MS + 100)
      expect(starts[0]).toBeGreaterThanOrEqual(TIRED_FIRST_MS + TIRED_GAP - 100)
      for (let k = 1; k < starts.length; k++) expect(starts[k] - starts[k - 1]).toBeGreaterThanOrEqual(TIRED_SPELL_MS + TIRED_GAP - 100)
      for (let k = 1; k < starts.length; k++) expect(starts[k] - starts[k - 1]).toBeLessThanOrEqual(TIRED_SPELL_MS + TIRED_GAP + TIRED_SPREAD + 100)
    })
    and('看得出累：肩膀一直垮著', () => { expect(Math.min(...w.slump)).toBe(1) })
  })

  scenario('被稱讚會害羞，加薪或員工聚餐會開心，被減薪會生氣，一陣子後恢復', ({ then, and }) => {
    then('被稱讚：害羞（臉紅的線），腳步輕快一點', () => {
      const o = crewMood(newCrewMood(0, 3), calm(1000, { feel: { face: 'shy', until: 4000 } }), 3)
      expect(o.emote).toBe('shy')
      expect(o.bounce).toBeGreaterThan(0)
    })
    and('加薪、員工聚餐：閃亮，走路有彈跳', () => {
      const o = crewMood(newCrewMood(0, 3), calm(1000, { feel: { face: 'happy', until: 4000 } }), 3)
      expect(o.emote).toBe('sparkle')
      expect(o.bounce).toBe(1)
    })
    and('減薪：怒氣符號', () => { expect(crewMood(newCrewMood(0, 3), calm(1000, { feel: { face: 'mad', until: 4000 } }), 3).emote).toBe('anger') })
    and('時間到了就恢復平常', () => { expect(crewMood(newCrewMood(0, 3), calm(5000, { feel: { face: 'happy', until: 4000 } }), 3).emote).toBe('none') })
  })

  scenario('客人抱怨等太久時，員工嚇一跳', ({ then, and }) => {
    then('抱怨的當下頭上跳出驚嘆號', () => { expect(crewMood(newCrewMood(0, 3), calm(10000, { rushAt: 9500 }), 3).emote).toBe('alarm') })
    and('過一下就消失', () => { expect(crewMood(newCrewMood(0, 3), calm(10000 + ALARM_MS, { rushAt: 10000 }), 3).emote).not.toBe('alarm') })
    and('嚇一跳比其他情緒優先（累的時候也一樣）', () => { expect(crewMood(newCrewMood(0, 3), calm(10000, { rushAt: 9900, tired: true }), 3).emote).toBe('alarm') })
  })

  scenario('被老闆催促後，趕一陣子', ({ then, and }) => {
    then('剛被催：冒汗、趕工', () => {
      const o = crewMood(newCrewMood(0, 3), calm(1000, { urgedAt: 500 }), 3)
      expect(o.emote).toBe('sweat')
      expect(o.hurry).toBe(1)
    })
    and('冷汗只冒一下，之後照樣趕工', () => {
      const o = crewMood(newCrewMood(0, 3), calm(500 + SWEAT_MS + 100, { urgedAt: 500 }), 3)
      expect(o.emote).toBe('none')
      expect(o.hurry).toBe(1)
    })
    and('幾秒後恢復', () => { expect(crewMood(newCrewMood(0, 3), calm(500 + URGE_MS + 10, { urgedAt: 500 }), 3).emote).toBe('none') })
  })

  scenario('跟老闆關係好、店裡氣氛好又不忙時，偶爾哼歌', ({ when, then, and }) => {
    const w = { seen: [] as string[] }
    when('一段時間都不忙', () => { w.seen = run(newCrewMood(0, 3), 0, 60000, () => ({ bond: 85, atmos: 70 })) })
    then('有時候頭上冒出音符', () => { expect(w.seen.filter((e) => e === 'note').length).toBeGreaterThan(0) })
    and('不是一直哼（大部分時候什麼都沒有）', () => { expect(w.seen.filter((e) => e === 'none').length).toBeGreaterThan(w.seen.length * 0.6) })
    and('每次哼兩秒多', () => {
      let longest = 0, n = 0
      for (const e of w.seen) { n = e === 'note' ? n + 1 : 0; longest = Math.max(longest, n) }
      expect(longest * 100).toBeLessThanOrEqual(SPELL_MS + 100)
      expect(longest * 100).toBeGreaterThanOrEqual(SPELL_MS - 200)
    })
  })

  scenario('跟老闆關係冷淡的員工', ({ then, and }) => {
    then('不忙時偶爾嘆氣（烏雲線一下）', () => {
      const seen = run(newCrewMood(0, 3), 0, 60000, () => ({ bond: 15 }))
      expect(seen.filter((e) => e === 'gloom').length).toBeGreaterThan(0)
      expect(seen.filter((e) => e === 'note').length).toBe(0)
    })
    and('店裡很忙時會不耐煩（怒氣符號）', () => {
      const s = newCrewMood(0, 3)
      run(s, 0, PRESS_HOLD + 200, () => ({ bond: 15, load: 0.9 }))
      expect(crewMood(s, calm(PRESS_HOLD + 300, { bond: 15, load: 0.9 }), 3).emote).toBe('anger')
    })
  })

  scenario('嘆氣是偶爾一口，不是每十幾秒就一次（第 1654 項：「測到這邊明明沒有客人，有點像在瞎忙，不像真人」）', ({ when, then, and, but }) => {
    const w = { starts: [] as number[][], hums: 0 }
    when('跟老闆關係冷淡的幾位員工，在不忙的店裡待十分鐘', () => {
      for (const seed of [3, 7, 11, 19]) {
        const seen = run(newCrewMood(0, seed), 0, 600000, () => ({ bond: 15 }))
        const starts: number[] = []
        seen.forEach((e, i) => { if (e === 'gloom' && seen[i - 1] !== 'gloom') starts.push(i * 100) })
        w.starts.push(starts)
      }
      const hum = run(newCrewMood(0, 3), 0, 600000, () => ({ bond: 85, atmos: 70 }))
      w.hums = hum.filter((e, i) => e === 'note' && hum[i - 1] !== 'note').length
    })
    then('每個人十分鐘裡嘆個幾次（不是三四十次）', () => {
      for (const s of w.starts) { expect(s.length).toBeGreaterThanOrEqual(6); expect(s.length).toBeLessThanOrEqual(20) }
    })
    and('兩次嘆氣之間至少隔半分鐘', () => {
      for (const s of w.starts) for (let i = 1; i < s.length; i++) expect(s[i] - s[i - 1]).toBeGreaterThanOrEqual(SIGH_GAP - 100)
    })
    but('處得好的哼歌照舊（十幾秒一次）', () => { expect(w.hums).toBeGreaterThanOrEqual(20) })
  })

  scenario('一般的員工，店裡平常的時候', ({ then }) => {
    then('頭上什麼都沒有（不會整天冒圖示）', () => { expect(run(newCrewMood(0, 3), 0, 60000, () => ({}))).toEqual(Array(601).fill('none')) })
  })
})

feature('員工的表情有針對的人、事、物，不會好幾個人同時冒出來（第 1118 項：「同時會有很多員工都有表情冒出是什時候? 通常應該會有針對的人、事、物。」）', () => {
  scenario('店裡忙起來時，每個人的第一陣冷汗各在自己的時間，同一刻最多兩個人', ({ given, when, then, and }) => {
    const seeds = [11, 245, 380, 512, 777, 903]
    const w = { first: [] as number[], most: 0 }
    given('六位員工，同一刻一起忙起來', () => {})
    when('一格一格看下去', () => {
      const ss = seeds.map((seed) => newCrewMood(0, seed))
      w.first = seeds.map(() => -1)
      const sweating = seeds.map(() => false)
      for (let t = 0; t <= PRESS_HOLD + FIRST_BURST + FIRST_SPREAD + 3 * SWEAT_MS; t += 100) {
        let n = 0
        ss.forEach((s, k) => {
          const crowd = sweating.filter((on, j) => j !== k && on).length
          const e = crewMood(s, calm(t, { load: 0.8, crowd }), seeds[k]).emote
          sweating[k] = e === 'sweat'
          if (e === 'sweat') { n++; if (w.first[k] < 0) w.first[k] = t }
        })
        w.most = Math.max(w.most, n)
      }
    })
    then('每個人都冒了第一陣', () => { expect(w.first.every((t) => t >= 0)).toBe(true) })
    and('第一陣散在好幾秒裡（最早到最晚超過四秒）', () => { expect(Math.max(...w.first) - Math.min(...w.first)).toBeGreaterThan(4000) })
    and('同一刻冒汗的最多兩個人（第三個人等一下才冒）', () => { expect(w.most).toBeLessThanOrEqual(BURST_CROWD) })
  })

  scenario('客人等菜壓的是做菜、端菜的人，而且是正在忙的那一刻', ({ then, and }) => {
    then('二廚、三廚、外場在忙時會感到壓力', () => {
      for (const role of ['chef', 'sous', 'server'] as const) expect(loadFor(role, false, 0.8)).toBe(0.8)
    })
    and('收銀、倉儲不會因為客人等菜冒汗', () => { expect(loadFor('cashier', false, 0.8)).toBe(0); expect(loadFor('stock', false, 0.8)).toBe(0) })
    and('手上沒事、閒著的那一刻也不會', () => { expect(loadFor('server', true, 0.8)).toBe(0) })
  })

  scenario('客人抱怨等太久時，只有最近、聽得到的員工嚇一跳，越近越早', ({ given, then, and }) => {
    const rush = { at: 10000, x: 0, z: 0 }
    given('一位客人在座位上抱怨', () => {})
    then('旁邊一公尺的員工過一下下就聽到', () => {
      const t = heardAt(rush, 1, 0)
      expect(t).toBeGreaterThan(rush.at)
      expect(t - rush.at).toBeLessThan(500)
    })
    and('三公尺外的晚一點聽到', () => { expect(heardAt(rush, 0, 3)).toBeGreaterThan(heardAt(rush, 1, 0)) })
    and('遠的（超過聽得到的距離）聽不到，不會嚇一跳', () => {
      const t = heardAt(rush, HEAR_R + 1, 0)
      expect(crewMood(newCrewMood(0, 3), calm(10300, { rushAt: t }), 3).emote).not.toBe('alarm')
    })
    and('聽到之前不會先嚇一跳，聽到才冒驚嘆號', () => {
      const t = heardAt(rush, 2, 0)
      expect(crewMood(newCrewMood(0, 3), calm(t - 50, { rushAt: t }), 3).emote).not.toBe('alarm')
      expect(crewMood(newCrewMood(0, 3), calm(t + 50, { rushAt: t }), 3).emote).toBe('alarm')
    })
    and('最近的兩位聽到；第三位就算也在附近，不會跟著一起嚇一跳', () => {
      expect(heardAt(rush, 2, 0, HEAR_MOST - 1)).toBeGreaterThan(rush.at)
      expect(heardAt(rush, 2, 0, HEAR_MOST)).toBeLessThan(0)
    })
    and('不知道在哪裡抱怨的，誰也不嚇一跳', () => { expect(heardAt({ at: 10000, x: NaN, z: NaN }, 0, 0)).toBeLessThan(0) })
  })
})


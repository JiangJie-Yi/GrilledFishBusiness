// 二樓的話要對得上時間、正在做的事、跟誰說（第 1960 項，店主：「若有兩個人時會聊聊天，有時會跟老闆或是其他員工一起打遊戲…整體很生活化」；第 1983 項：說的話要跟時間、做的事、在場的人相符）
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { GAMES } from '@/data/dormGames'
import { DORM_TALK } from '@/data/dormTalk'
import { DORM_LATE, HOME_ALONE, HOME_BOSS, HOME_LAUGH, HOME_TALK, type HomeLine } from '@/data/homeTalk'
import { OWNER_AT_HOME, enterHome, newHome, setAct, stepHome, type Home, type HomeCtx } from '@/game/staff/dormHome'
import { homeWords, partOf } from '@/game/staff/homeWords'
import { ROW_TALK, type RowKind } from '@/data/heartTalk'
import { SCENE_ACTS, SWEETS, THREE_SCENES, sceneLong, type SceneAct, type SweetId } from '@/game/staff/heartScenes'
import { closingOf, heardBy, scriptsFor, sideOf } from '@/game/staff/sceneWords'

const LANGS = ['zh', 'ja', 'en'] as const
const PARTS = ['day', 'late', null] as const
const all: (readonly [string, readonly HomeLine[]])[] = [...Object.entries(HOME_TALK), ...Object.entries(HOME_BOSS).map(([k, v]) => [`boss-${k}`, v] as const)]
const ctx: HomeCtx = { minute: 12 * 60, of: () => ({ nature: 'sunny', worn: false }), bond: () => 60, tvOff: false, table: true, asleep: false }
const go = (h: Home, s: number) => { for (let t = 0; t < s; t += 1 / 30) stepHome(h, 1 / 30, ctx) }

feature('二樓說的話', () => {
  scenario('每一種話題白天、傍晚、深夜都有話可說，三種語言都寫了', ({ then, and }) => {
    then('一來一往兩句，三種語言都不是空的', () => {
      for (const [topic, lines] of all) for (const l of lines) for (const g of LANGS) { expect(l[g].length, topic).toBe(2); for (const x of l[g]) expect(x.trim().length, `${topic} ${g}`).toBeGreaterThan(0) }
    })
    and('不管幾點，一起做的事都找得到能說的', () => {
      for (const [topic, lines] of all) for (const p of PARTS) for (const game of topic.endsWith('game') ? GAMES : [undefined]) {
        expect(lines.some((l) => (!l.at || l.at === p) && (!l.on || l.on === game)), `${topic} ${p} ${game}`).toBe(true)
      }
    })
    and('一個人看漫畫笑出來、自己練習打完也有自己的話', () => { for (const g of LANGS) { expect(HOME_LAUGH[g].length).toBeGreaterThan(1); expect(HOME_ALONE.won[g].length).toBeGreaterThan(1); expect(HOME_ALONE.lost[g].length).toBeGreaterThan(1) } })
  })
  scenario('中午不會說「快四點了，早點睡」，也不會問剛下班的事', ({ then, and }) => {
    then('半夜、清晨是下班後，十點到五點是上班前，傍晚兩種都不算', () => {
      expect([partOf(0), partOf(4 * 60), partOf(23 * 60)]).toEqual(['late', 'late', 'late']); expect([partOf(11 * 60), partOf(16 * 60)]).toEqual(['day', 'day']); expect(partOf(19 * 60)).toBe(null)
    })
    and('兩個人私下的話裡，只有深夜能說的都標了，標的位置三種語言都有那一句', () => {
      for (const [topic, only] of Object.entries(DORM_LATE)) for (const g of LANGS) for (const i of only!) expect(DORM_TALK[topic as keyof typeof DORM_TALK][g][i], `${topic} ${g} ${i}`).toBeTruthy()
      // （說到幾點了、早點睡、今天好累的那幾句，都在標了的裡面）
      for (const [topic, by] of Object.entries(DORM_TALK)) by.zh.forEach(([a, b], i) => { if (/四點|早點睡|今天站了|累死/.test(a + b)) expect(DORM_LATE[topic] ?? [], `${topic}「${a}」`).toContain(i) })
    })
  })
  scenario('老闆在的時候，話是對老闆說的', ({ given, then, and }) => {
    given('老闆上來，跟一個人坐著聊天', (w) => {
      const h = (w.h = newHome(3))
      enterHome(h, 'a', 0, null, ctx); enterHome(h, OWNER_AT_HOME, 2, null, ctx)
      setAct(h, 'a', 'chat', OWNER_AT_HOME, ctx); go(h, 2)
    })
    then('說話的兩個人裡有老闆', (w) => { const t = homeWords(w.h).find((x) => x.topic === 'idle')!; expect([t.a, t.b]).toContain(OWNER_AT_HOME) })
    and('誰贏了都有話說：老闆贏的、員工贏的都有', () => { for (const f of ['owner', 'them']) expect(HOME_BOSS.won.some((l) => l.first === f)).toBe(true) })
    and('上來、下樓都有招呼：下樓是老闆先開口，白天說去準備、晚上才說晚安', () => {
      expect(HOME_BOSS.goes.every((l) => l.first === 'owner')).toBe(true)
      for (const l of HOME_BOSS.goes) { if (/準備/.test(l.zh[0])) expect(l.at).toBe('day'); if (/晚安/.test(l.zh[1])) expect(l.at).toBe('late') }
    })
  })
})

feature('關係有了變化時，在二樓說的話', () => {
  const OVERS = Object.keys(ROW_TALK) as RowKind[], PART = ['day', 'late', null] as const
  const all_: { act: SceneAct; way: SweetId | null; over: RowKind | undefined }[] = SCENE_ACTS.flatMap((act) => (act === 'sweet' ? SWEETS.map((way) => ({ act, way: way as SweetId | null, over: undefined })) : act === 'row' || act === 'mediate' ? OVERS.map((over) => ({ act, way: null, over: over as RowKind | undefined })) : [{ act, way: null, over: undefined }]))
  scenario('打情罵俏、曖昧、恩愛、吵架、和好、攤牌、勸架，不管幾點、老闆在不在，都有話說', ({ then, and }) => {
    then('每一種都找得到能說的，三種語言都寫了', () => {
      for (const s of all_) for (const part of PART) for (const seed of [0.2, 0.8]) for (const owner of [null, ...(s.act === 'mediate' ? [2] : THREE_SCENES.has(s.act) ? [0, 1, 2] : s.act === 'row' || s.act === 'amends' ? [] : [0, 1])] as (0 | 1 | 2 | null)[]) {
        if (s.act === 'mediate' && owner === null) continue
        const l = scriptsFor({ ...s, part, seed, owner })
        expect(l.length, `${s.act} ${s.way} ${s.over} ${part} owner ${owner} ${seed}`).toBeGreaterThan(0)
        for (const x of l) for (const line of x.lines) for (const g of [2, 3, 4]) expect(String(line[g]).trim().length, `${s.act} ${line[2]}`).toBeGreaterThan(0)
      }
    })
    and('每一句都在那一段時間裡，前一句說完才說下一句（同時開口道歉的那兩句除外）', () => {
      for (const s of all_) for (const part of PART) for (const x of scriptsFor({ ...s, part, seed: 0.2, owner: s.act === 'mediate' ? 2 : null })) {
        const long = sceneLong(s.act, s.way)
        x.lines.forEach((l, i) => { expect(l[0], `${s.act} ${l[2]}`).toBeLessThan(long - 1.5); if (i && (s.act !== 'amends' || l[0] !== x.lines[i - 1][0])) expect(l[0] - x.lines[i - 1][0], `${s.act} ${l[2]}`).toBeGreaterThanOrEqual(1.5) })
      }
    })
    and('沒有表情符號、箭頭這類特殊符號', () => { for (const s of all_) for (const x of scriptsFor({ ...s, part: null, seed: 0.2, owner: s.act === 'mediate' ? 2 : null })) for (const l of x.lines) for (const g of [2, 3, 4]) expect(String(l[g])).not.toMatch(/[→←↑↓★☆♥♡❤✓✔✕✖]|\p{Extended_Pictographic}/u) })
  })
  scenario('兩個人各說各的：不會自己問自己答；勸得好、勸不好各有收場的話', ({ then, and }) => {
    then('三個人的時候，兩個搶的在兩邊、被搶的在中間', () => { expect([sideOf('vie', null, 0.9, 'A'), sideOf('vie', null, 0.9, 'B'), sideOf('vie', null, 0.9, 'X')]).toEqual([0, 1, 2]); expect(heardBy('showdown', 0)).toBe(2); expect(heardBy('mediate', 2)).toBe(0) })
    and('兩個人的時候，一人一邊', () => { for (const seed of [0.1, 0.9]) { expect(sideOf('flirt', null, seed, 'A')).not.toBe(sideOf('flirt', null, seed, 'B')); expect(heardBy('flirt', 0)).toBe(1) } expect(sideOf('sweet', 'dryer', 0.1, 'A')).toBe(1) })
    and('收場的話不一樣', () => { expect(closingOf(1)).not.toBe(closingOf(-1)); for (const e of [1, -1] as const) expect(closingOf(e).length).toBeGreaterThan(0) })
  })
})

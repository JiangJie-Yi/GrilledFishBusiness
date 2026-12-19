import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { BOSS_MOVED } from '@/data/bossMoved'
import { MOVED_AGAIN_S, movedKey, movedLine, movedRun } from '@/game/staff/bossMoved'

// (item 1619, the owner's 「被位移的時候不應該這樣說，要有的風趣的回覆」 to 「哦？放這邊啊，好吧。」)
const zh = (r: { set: keyof typeof BOSS_MOVED; i: number }) => BOSS_MOVED[r.set][r.i].zh
const at = (v: number) => () => v

feature('老闆被拎起來放到別處時，說的是他自己被搬的風趣的話（第 1619 項）', () => {
  scenario('不再說像在講擺設的那幾句', ({ then }) => {
    then('「哦？放這邊啊，好吧。」「嗯……換個地方站站也不錯。」「哎呀，被搬來搬去的。」都不在台詞裡', () => {
      const all = Object.values(BOSS_MOVED).flat().map((l) => l.zh)
      for (const old of ['哦？放這邊啊，好吧。', '嗯……換個地方站站也不錯。', '哎呀，被搬來搬去的。']) expect(all).not.toContain(old)
    })
  })

  scenario('照被拎走前在做什麼說', ({ then, and }) => {
    then('在爐前、火上有魚：惦記火上的魚', () => {
      for (const v of [0, 0.5, 0.99]) expect(zh(movedLine('moved', 'fish', 1, null, at(v)))).toMatch(/魚/)
    })
    and('在爐前、火上沒東西：說把大廚從爐前拎走', () => {
      for (const v of [0, 0.99]) expect(movedLine('moved', 'grill', 1, null, at(v)).set).toBe('grill')
    })
    and('坐著被拎起來：說才剛坐下、椅子還熱著', () => {
      for (const v of [0, 0.99]) expect(zh(movedLine('moved', 'seat', 1, null, at(v)))).toMatch(/坐|椅子/)
    })
    and('其他時候：從一般的幾句裡挑', () => {
      expect(movedLine('moved', 'other', 1, null, at(0.3)).set).toBe('moved')
    })
  })

  scenario('短時間內一直被搬，說的話越來越誇張', ({ given, then, and }) => {
    let run: number[] = []
    given(`每次放下後不到 ${MOVED_AGAIN_S} 秒又被拎起來`, () => {
      for (const t of [0, 10, 25, 40, 60]) run = movedRun(run, t)
      expect(run.length).toBe(5)
    })
    then('第二次說「又來」，第三次說裝輪子，第四次說今天你才是老闆', () => {
      expect(zh(movedLine('moved', 'fish', 2, null, at(0)))).toMatch(/又來/)
      expect(zh(movedLine('moved', 'other', 3, null, at(0)))).toMatch(/第三次/)
      expect(zh(movedLine('moved', 'seat', 4, null, at(0)))).toMatch(/你才是老闆/)
    })
    and('第五次以後是最後兩句輪著說，不會連兩次一樣', () => {
      const a = movedLine('moved', 'other', 5, null, at(0))
      const b = movedLine('moved', 'other', 6, movedKey(a.set, a.i), at(0))
      expect(a.set).toBe('again')
      expect(b.set).toBe('again')
      expect(b.i).not.toBe(a.i)
      expect([a.i, b.i].sort()).toEqual([BOSS_MOVED.again.length - 2, BOSS_MOVED.again.length - 1])
    })
    and(`隔了 ${MOVED_AGAIN_S} 秒以上再被搬，重新算起`, () => {
      expect(movedRun(run, 60 + MOVED_AGAIN_S + 1)).toEqual([60 + MOVED_AGAIN_S + 1])
    })
  })

  scenario('放不下去的地方，說的是站不住', ({ then }) => {
    then('不管在做什麼、第幾次，都說站不下', () => {
      for (const v of [0, 0.5, 0.99]) expect(movedLine('cant', 'fish', 3, null, at(v)).set).toBe('cant')
    })
  })

  scenario('不會連兩次說同一句', ({ then }) => {
    then('每一組都換一句', () => {
      for (const [set, from] of [['moved', 'other'], ['fish', 'fish'], ['grill', 'grill'], ['seat', 'seat']] as const) {
        for (let i = 0; i < BOSS_MOVED[set].length; i++) {
          for (const v of [0, 0.5, 0.99]) {
            const r = movedLine('moved', from, 1, movedKey(set, i), at(v))
            expect(movedKey(r.set, r.i)).not.toBe(movedKey(set, i))
          }
        }
      }
      for (let i = 0; i < BOSS_MOVED.cant.length; i++) {
        const r = movedLine('cant', 'other', 1, movedKey('cant', i), at(0))
        expect(r.i).not.toBe(i)
      }
    })
  })

  scenario('每一句都有中日英，一行說得完，不用表情符號', ({ then }) => {
    then('中文 16 字內、英文 44 字內，沒有表情符號', () => {
      for (const l of Object.values(BOSS_MOVED).flat()) {
        expect(l.zh.length).toBeGreaterThan(0)
        expect(l.ja.length).toBeGreaterThan(0)
        expect(l.en.length).toBeGreaterThan(0)
        expect([...l.zh].length).toBeLessThanOrEqual(16)
        expect(l.en.length).toBeLessThanOrEqual(44)
        for (const s of [l.zh, l.ja, l.en]) expect(s).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u)
      }
    })
  })
})

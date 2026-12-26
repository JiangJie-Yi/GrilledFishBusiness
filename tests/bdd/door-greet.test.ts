import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { coolWithOwner, dayPart, DOOR_MOST, DOOR_NEAR, doorGreets, PAT_BOND, type DoorAct, type Mate } from '@/game/staff/doorGreet'
import { DOOR_HI, DOOR_SAY, doorLines } from '@/data/doorGreetLines'
import { CLOSE_AT } from '@/game/staff/romance'

// (item 1701) One of the staff in at the door, or off home: those of their colleagues in and near greet them, each as they stand with them.
const free = (id: string, d: number, more: Partial<Mate> = {}): Mate => ({ id, d, busy: false, ...more })
const of = (acts: DoorAct[], who: string) => acts.filter((a) => a.who === who)

feature('員工進門、下班時，同事彼此打招呼（第 1701 項）', () => {
  scenario('進門時，附近空著的同事看過來點頭，其中一位依時段打招呼，進門的人點頭回應', ({ given, when, then, and }) => {
    let acts: DoorAct[] = []
    given('兩位同事空著站在附近，一位在很遠的地方', () => {})
    when('一位員工從門口進來', () => { acts = doorGreets('in', 'a', [free('b', 2), free('c', 3.5), free('far', DOOR_NEAR + 2)], 0.3) })
    then('附近的兩位都點頭，遠的那位沒反應', () => {
      expect(of(acts, 'b').map((a) => a.act)).toEqual(['nod'])
      expect(of(acts, 'c').map((a) => a.act)).toEqual(['nod'])
      expect(of(acts, 'far')).toEqual([])
    })
    and('只有最近的那位開口打招呼，進來的人點頭回應最先看他的那位', () => {
      expect(acts.filter((a) => a.say).map((a) => [a.who, a.say])).toEqual([['b', 'hi']])
      const back = of(acts, 'a')
      expect(back).toHaveLength(1)
      expect(back[0]).toMatchObject({ act: 'nod', to: 'b' })
      expect(back[0].at).toBeGreaterThan(of(acts, 'b')[0].at)
    })
    and('最多只有幾位同事反應，不會一大群人同時轉頭', () => {
      const many = doorGreets('in', 'a', Array.from({ length: 6 }, (_, i) => free(`m${i}`, 1 + i * 0.5)), 0.3)
      expect(new Set(many.filter((x) => x.who !== 'a').map((x) => x.who)).size).toBe(DOOR_MOST)
    })
  })

  scenario('忙的人只回頭或抬手，不開口', ({ given, when, then }) => {
    let acts: DoorAct[] = []
    given('一位普通交情的同事在走路做事，一位好朋友在忙', () => {})
    when('有人進門', () => { acts = doorGreets('in', 'a', [free('busy', 1.5, { busy: true }), free('pal', 2.5, { busy: true, bond: CLOSE_AT + 5 })], 0.3) })
    then('普通交情的只看一眼，好朋友抬一下手，兩個都不說話，所以也沒人開口', () => {
      expect(of(acts, 'busy').map((a) => a.act)).toEqual(['look'])
      expect(of(acts, 'pal').map((a) => a.act)).toEqual(['hand'])
      expect(acts.some((a) => a.say)).toBe(false)
    })
  })

  scenario('交情好的多聊一句，交往中的害羞揮手說貼心話，吵架的只點頭或撇開', ({ when, then, and }) => {
    when('好朋友、交往中、吵架中的同事各自看到有人進門', () => {})
    then('好朋友揮手微笑，打完招呼後再多說一句', () => {
      const acts = doorGreets('in', 'a', [free('pal', 2, { bond: CLOSE_AT + 2 })], 0.3)
      expect(of(acts, 'pal').map((a) => [a.act, a.say, a.mood])).toEqual([['wave', 'hi', 'happy'], ['look', 'hiMore', 'happy']])
      expect(of(acts, 'a')[0].act).toBe('wave')
    })
    and('交往中的害羞地揮手，說的是貼心話', () => {
      const acts = doorGreets('in', 'a', [free('love', 2, { tie: { n: 3, s: 'dating' } })], 0.3)
      expect(of(acts, 'love').map((a) => [a.act, a.say, a.mood])).toEqual([['wave', 'hi', 'shy'], ['look', 'hiSweet', 'shy']])
    })
    and('吵架中的不說話，只僵硬地點頭，或撇開頭生氣；進門的人也不回應他', () => {
      const nod = doorGreets('in', 'a', [free('ex', 2, { tie: { n: 3, s: 'spat' } })], 0.2)
      const away = doorGreets('in', 'a', [free('ex', 2, { tie: { n: 3, s: 'spat' } })], 0.8)
      expect(nod.map((a) => [a.who, a.act, a.say])).toEqual([['ex', 'nod', undefined]])
      expect(away.map((a) => [a.who, a.act, a.mood])).toEqual([['ex', 'away', 'mad']])
    })
    and('吵架的同事站得最近，開口打招呼的是下一位', () => {
      const acts = doorGreets('in', 'a', [free('ex', 1, { tie: { n: 3, s: 'spat' } }), free('b', 3)], 0.8)
      expect(acts.filter((a) => a.say).map((a) => a.who)).toEqual(['b'])
    })
  })

  scenario('下班時說「先走了」，同事回「辛苦了」，感情很好又站在旁邊的拍拍肩', ({ when, then, and }) => {
    when('有人下班，老闆不在場', () => {})
    then('下班的人先對同事說「先走了」，同事等他說完才回「辛苦了」', () => {
      const acts = doorGreets('out', 'a', [free('b', 2)], 0.3, false)
      expect(acts.map((a) => [a.who, a.say])).toEqual([['a', 'leave'], ['b', 'bye']])
      expect(acts[0].at).toBe(0)
    })
    and('老闆在場時「先走了」已經對老闆說過，不再說一次', () => {
      const acts = doorGreets('out', 'a', [free('b', 2)], 0.3, true)
      expect(acts.map((a) => a.say)).toEqual(['bye'])
    })
    and('感情很好、站在旁邊又空著的同事拍拍他的肩，再說一句「明天見」', () => {
      const acts = doorGreets('out', 'a', [free('pal', 0.9, { bond: PAT_BOND + 3 })], 0.3)
      expect(of(acts, 'pal').map((a) => [a.act, a.say])).toEqual([['pat', 'bye'], ['look', 'byeMore']])
    })
    and('站得遠的好朋友不拍肩，改成揮手', () => {
      const acts = doorGreets('out', 'a', [free('pal', 2.5, { bond: PAT_BOND + 3 })], 0.3)
      expect(of(acts, 'pal')[0].act).toBe('wave')
    })
  })

  // (item 1975: a break in the middle of a shift: out to eat, and in again)
  scenario('出去休息、休息回來，說的不是上班下班的話', ({ when, then, and }) => {
    let off: DoorAct[] = [], back: DoorAct[] = []
    when('一位外場出去吃飯，45 分鐘後回來，旁邊有一位好朋友空著', () => {
      const pal = [free('b', 1, { bond: PAT_BOND + 5 })]
      off = doorGreets('out', 'a', pal, 0.3, false, true); back = doorGreets('in', 'a', pal, 0.3, true, true)
    })
    then('他說去吃個飯，同事說慢慢來；不說「先走了」「辛苦了」，也不拍肩', () => {
      expect(off.filter((x) => x.say).map((x) => [x.who, x.say])).toEqual([['a', 'offEat'], ['b', 'byeEat']])
      expect(off.some((x) => x.act === 'pat')).toBe(false)
    })
    and('回來時同事說一句回來啦，沒有第二句', () => { expect(back.filter((x) => x.say).map((x) => x.say)).toEqual(['backEat']) })
    and('三種話中日英都有', () => { for (const k of ['offEat', 'byeEat', 'backEat'] as const) for (const l of ['zh', 'ja', 'en'] as const) expect(DOOR_SAY[k][l].length).toBeGreaterThan(0) })
  })

  scenario('附近沒人就沒有任何動作', ({ then }) => {
    then('沒有同事在附近時，進門、下班都不打招呼', () => {
      expect(doorGreets('in', 'a', [], 0.5)).toEqual([])
      expect(doorGreets('out', 'a', [free('far', DOOR_NEAR + 0.5)], 0.5, false)).toEqual([])
    })
  })

  scenario('招呼語跟著時段變，中文、日文都有', ({ then, and }) => {
    then('早上、下午、晚上、深夜各有自己的招呼', () => {
      expect([8 * 60, 14 * 60, 19 * 60, 25 * 60].map(dayPart)).toEqual(['morning', 'afternoon', 'evening', 'late'])
      expect(doorLines('hi', 'morning', 'zh')).toEqual(DOOR_HI.morning.zh)
      expect(doorLines('hi', 'morning', 'zh')).not.toEqual(doorLines('hi', 'evening', 'zh'))
    })
    and('每一句都有中文、日文、英文', () => {
      for (const pool of [...Object.values(DOOR_HI), ...Object.values(DOOR_SAY)]) for (const l of ['zh', 'ja', 'en'] as const) expect(pool[l].length).toBeGreaterThan(0)
      expect(DOOR_SAY.leave.ja).toContain('お先に失礼します！')
      expect(DOOR_SAY.bye.zh).toContain('辛苦了！')
    })
  })

  scenario('剛被老闆罵過的人，對老闆比較拘謹', ({ then }) => {
    then('剛被罵、或跟老闆交情冷淡的，進門下班都用拘謹的說法', () => {
      expect(coolWithOwner(70, 30, true)).toBe(true)
      expect(coolWithOwner(20, 30, false)).toBe(true)
      expect(coolWithOwner(70, 30, false)).toBe(false)
    })
  })
})

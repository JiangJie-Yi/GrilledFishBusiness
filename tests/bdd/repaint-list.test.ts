import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { PRUNE_EVERY, dropRepaint, noteRepaint, repaintList, repaintNow, type Weak } from '@/game/system/repaintList'

// (item 1533: a sign's texture stood in for by a plain object; the weak hold by one the test lets go of when it says (as the language does
// once no one holds it, in its own time))
type Sign = { name: string; painted: number }
type Hold = Weak<Sign> & { gone: boolean }
const holds: Hold[] = []
const weak = (s: Sign): Hold => {
  const h: Hold = { gone: false, deref: () => (h.gone ? undefined : s) }
  holds.push(h)
  return h
}
const sign = (name: string): Sign => ({ name, painted: 1 })
const paint = (s: Sign) => { s.painted++ }

feature('招牌字型到了重畫一次，沒人用的招牌畫布不再一直留著', () => {
  scenario('字型還沒到時做的招牌，字型一到各重畫一次，清單隨即清空', ({ given, when, then, and }) => {
    given('字型還沒到，做了燈籠、暖簾兩塊招牌', (w) => {
      w.r = repaintList<Sign>()
      w.a = sign('燈籠')
      w.b = sign('暖簾')
      expect(noteRepaint(w.r, w.a, paint, weak)).toBe(true)
      expect(noteRepaint(w.r, w.b, paint, weak)).toBe(true)
    })
    when('字型到了', (w) => { w.n = repaintNow(w.r) })
    then('兩塊都重畫了一次', (w) => {
      expect(w.n).toBe(2)
      expect(w.a.painted).toBe(2)
      expect(w.b.painted).toBe(2)
    })
    and('清單空了：之後不會再有重畫，清單也不再拿著它們', (w) => {
      expect(w.r.list.length).toBe(0)
      repaintNow(w.r)
      expect(w.a.painted).toBe(2)
    })
  })

  scenario('字型到了以後才做的招牌不登記：已經用字型畫好，不必為了重畫留著它', ({ given, when, then }) => {
    given('字型已經到了', (w) => {
      w.r = repaintList<Sign>()
      repaintNow(w.r)
    })
    when('再做一塊菜單牌', (w) => {
      w.c = sign('菜單牌')
      w.noted = noteRepaint(w.r, w.c, paint, weak)
    })
    then('沒有登記，清單是空的', (w) => {
      expect(w.noted).toBe(false)
      expect(w.r.list.length).toBe(0)
      expect(w.c.painted).toBe(1)
    })
  })

  scenario('React 丟掉重來的那次渲染做的招牌沒人拿著：字型到了不重畫它，清單也不留它', ({ given, when, then }) => {
    given('同一個燈籠做了兩次，第一次那塊沒人拿著了', (w) => {
      w.r = repaintList<Sign>()
      w.old = sign('燈籠（丟掉的那次）')
      w.kept = sign('燈籠')
      noteRepaint(w.r, w.old, paint, weak)
      w.oldHold = holds[holds.length - 1]
      noteRepaint(w.r, w.kept, paint, weak)
      w.oldHold.gone = true
    })
    when('字型到了', (w) => { w.n = repaintNow(w.r) })
    then('只重畫還有人拿著的那塊', (w) => {
      expect(w.n).toBe(1)
      expect(w.kept.painted).toBe(2)
      expect(w.old.painted).toBe(1)
      expect(w.r.list.length).toBe(0)
    })
  })

  scenario('丟掉（dispose）的招牌從清單拿掉，字型到了也不重畫', ({ given, when, then }) => {
    given('做了三塊招牌，字型還沒到', (w) => {
      w.r = repaintList<Sign>()
      w.s = [sign('甲'), sign('乙'), sign('丙')]
      for (const s of w.s) noteRepaint(w.r, s, paint, weak)
    })
    when('乙被丟掉，接著字型到了', (w) => {
      dropRepaint(w.r, w.s[1])
      expect(w.r.list.length).toBe(2)
      repaintNow(w.r)
    })
    then('甲、丙重畫，乙沒有', (w) => {
      expect(w.s.map((s: Sign) => s.painted)).toEqual([2, 1, 2])
    })
  })

  scenario('字型一直沒來、做了很多又多半沒人拿著：清單不會一直長下去', ({ given, when, then, and }) => {
    given('一份清單', (w) => { w.r = repaintList<Sign>() })
    when('做了 1000 塊招牌，每塊做完就沒人拿著（只留最後一塊）', (w) => {
      let last: Sign | null = null
      for (let i = 0; i < 1000; i++) {
        if (last) holds[holds.length - 1].gone = true
        last = sign(`招牌${i}`)
        noteRepaint(w.r, last, paint, weak)
      }
      w.last = last
    })
    then('清單裡的不超過每清一次之間做的數目', (w) => {
      expect(w.r.list.length).toBeLessThanOrEqual(PRUNE_EVERY + 1)
    })
    and('字型到了，還在的那塊照樣重畫', (w) => {
      expect(repaintNow(w.r)).toBe(1)
      expect(w.last.painted).toBe(2)
    })
  })
})

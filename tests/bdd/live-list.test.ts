import { expect, vi } from 'vitest'
import { feature, scenario } from './bdd'
import { liveList } from '@/ui/kit/liveList'

/** a page's element, as much of one as liveList asks for: its names, what's in it, whether a selector of names finds it */
class El {
  nodeType = 1
  parent: El | null = null
  kids: El[] = []
  names: Set<string>
  constructor(names = '') { this.names = new Set(names.split(' ').filter(Boolean)) }
  /** ('.a, .b.c': any of them, each with all its names) */
  matches(sel: string) { return sel.split(',').some((one) => one.trim().split('.').filter(Boolean).every((n) => this.names.has(n))) }
  all(): El[] { return this.kids.flatMap((k) => [k, ...k.all()]) }
  querySelectorAll(sel: string) { looked += this.all().length; return this.all().filter((e) => e.matches(sel)) }
  contains(e: El | null) { for (let q = e; q; q = q.parent) if (q === this) return true; return false }
  top(): El { let q: El = this; while (q.parent) q = q.parent; return q } // eslint-disable-line @typescript-eslint/no-this-alias
  compareDocumentPosition(e: El) { const l = this.top().all(); return l.indexOf(this) < l.indexOf(e) ? 4 : 2 }
}
let looked = 0
type Rec = { type: string; target: El; addedNodes: El[]; removedNodes: El[] }
/** the browser's watcher: what's changed under what it watches, told when it's asked */
let watcher: { root: El; records: Rec[] } | null = null
class Watcher {
  observe(root: El) { watcher = { root, records: [] } }
  takeRecords() { const r = watcher!.records; watcher!.records = []; return r }
  disconnect() { watcher = null }
}
const tell = (r: Partial<Rec> & { target: El }) => { if (watcher?.root.contains(r.target)) watcher.records.push({ type: 'childList', addedNodes: [], removedNodes: [], ...r }) }
const put = (into: El, e: El, i = into.kids.length) => { if (e.parent) take(e); into.kids.splice(i, 0, e); e.parent = into; tell({ target: into, addedNodes: [e] }) }
const take = (e: El) => { const from = e.parent!; from.kids.splice(from.kids.indexOf(e), 1); e.parent = null; tell({ target: from, removedNodes: [e] }) }
const rename = (e: El, name: string, on: boolean) => { if (on) e.names.add(name); else e.names.delete(name); tell({ type: 'attributes', target: e }) }

const SEL = '.sign, .clock, .notice.is-shown'
const list = (page: El) => liveList(SEL, page as unknown as HTMLElement)

feature('對話框要避開的招牌、時鐘，不用每次把整頁找一遍（第 1833 項）', () => {
  scenario('來了、走了、換了名字，名單都跟整頁找一遍的一樣', ({ given, when, then }) => {
    given('一頁，上面有招牌和時鐘', (w) => {
      vi.stubGlobal('MutationObserver', Watcher)
      w.page = new El('page')
      for (const n of ['sign', 'log', 'clock', 'notice']) put(w.page, new El(n))
      w.list = list(w.page)
    })
    when('隨便改一千次：放上去、拿掉、搬家、換名字', (w) => {
      let seed = 7
      const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n) }
      const names = ['sign', 'clock', 'notice', 'is-shown', 'log', 'row'], loose: El[] = []
      w.wrong = 0
      for (let i = 0; i < 1000; i++) {
        const all = [w.page as El, ...(w.page as El).all()], one = all[rnd(all.length)], kind = rnd(6)
        if (kind < 2 && all.length < 60) { const e = new El(names[rnd(6)]); if (rnd(3) === 0) put(e, new El(`${names[rnd(6)]} ${names[rnd(6)]}`)); put(one, e, rnd(one.kids.length + 1)) }
        else if (kind === 2 && one !== w.page) { take(one); loose.push(one) }
        else if (kind === 3 && loose.length) { const e = loose.pop()!; if (rnd(2)) rename(e, names[rnd(6)], rnd(2) === 0); put(one, e) }
        else if (kind === 4 && one !== w.page) { const to = all[rnd(all.length)]; if (!one.contains(to)) put(to, one, rnd(to.kids.length + 1)) }
        else rename(one, names[rnd(6)], rnd(2) === 0)
        // (read now and then, not after every change)
        if (rnd(3) === 0) { const now = w.list.all(), fresh = (w.page as El).all().filter((e: El) => e.matches(SEL)); if (now.length !== fresh.length || now.some((e: unknown, k: number) => e !== fresh[k])) w.wrong++ }
      }
    })
    then('每次讀都一模一樣，順序也一樣', (w) => { expect(w.wrong).toBe(0) })
  })

  scenario('頁面沒變時，讀名單不用再找', ({ given, when, then, and }) => {
    given('一頁五百樣東西，裡面一個時鐘', (w) => {
      vi.stubGlobal('MutationObserver', Watcher)
      w.page = new El('page')
      for (let i = 0; i < 500; i++) put(w.page, new El(i === 250 ? 'clock' : 'row'))
      w.list = list(w.page)
      looked = 0
    })
    when('讀一百次', (w) => { for (let i = 0; i < 100; i++) w.got = w.list.all() })
    then('找到的是那個時鐘，一樣東西都沒重找', (w) => { expect(w.got).toHaveLength(1); expect(looked).toBe(0) })
    and('多了一張通知，只找那張通知裡面', (w) => {
      const n = new El('notice is-shown')
      put(n, new El('row')); put(w.page, n)
      expect(w.list.all()).toHaveLength(2)
      expect(looked).toBe(1)
    })
    and('收掉之後就不再記著', (w) => { w.list.stop(); expect(watcher).toBe(null) })
  })
})

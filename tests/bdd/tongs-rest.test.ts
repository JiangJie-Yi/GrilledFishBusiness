import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LAID, REST_WAY, TAKEN, TONGS_MOVES, restWay, tongsBeat, tongsHome, tongsStart, tongsStep, tongsUp, type TongsNow, type TongsState } from '@/game/staff/tongsRest'

/** at his fire through business, their rest within his reach, that hand free */
const atFire: TongsNow = { want: true, near: true, seen: true, free: true }
const DT = 1 / 60
const run = (s: TongsState, n: TongsNow, secs: number) => { for (let i = 0; i < Math.round(secs * 60); i++) tongsStep(s, n, DT); return s }
const inHand = (): TongsState => ({ at: 'hand', move: null, t: 0, back: false })
/** whether they're in his hand as drawn */
const held = (s: TongsState) => (s.move ? tongsBeat(s.move, s.t).held : s.at === 'hand')

feature('老闆的燒烤夾由手放回夾架、由手拿起來，不自己跑（第 1843 項）', () => {
  scenario('開店：伸手到夾架，手到了夾子才離開架子', ({ given, when, then, and }) => {
    const s = tongsStart()
    given('夾子在架上', () => { expect(tongsHome(s)).toBe(true) })
    when('他要用夾子', () => { tongsStep(s, atFire, DT) })
    then('手伸過去，夾子還在架上', () => {
      expect(s.move).toBe('up')
      run(s, atFire, TAKEN - 0.05)
      expect(held(s)).toBe(false)
      expect(tongsBeat('up', s.t).reach).toBeGreaterThan(0.9)
    })
    and('拿起來以後才能用', () => { run(s, atFire, 0.1); expect(held(s)).toBe(true); expect(tongsUp(s)).toBe(false); run(s, atFire, 0.5); expect(tongsUp(s)).toBe(true) })
    and('不到一秒', () => { expect(TONGS_MOVES.up.s).toBeLessThan(1) })
  })

  scenario('要出去做別的事：先把夾子放回架上，放好就可以走', ({ given, when, then, and }) => {
    const s = inHand(), off = { ...atFire, want: false }
    given('他拿著夾子站在火邊', () => { expect(tongsHome(s)).toBe(false) })
    when('要出門', () => { tongsStep(s, off, DT) })
    then('夾子在手上往架子去，放下之前都在手上', () => {
      expect(s.move).toBe('down')
      while (s.t < LAID - DT) { expect(held(s)).toBe(true); expect(tongsHome(s)).toBe(false); tongsStep(s, off, DT) }
    })
    and('放好就可以走，手還在回來的路上', () => { run(s, off, 2 * DT); expect(tongsHome(s)).toBe(true); expect(held(s)).toBe(false); expect(s.move).toBe('down') })
    and('不用多等半秒以上', () => { expect(LAID).toBeLessThan(0.6) })
    and('之後夾子留在架上', () => { run(s, off, 5); expect(s.at).toBe('rest'); expect(s.move).toBe(null) })
  })

  scenario('放到一半又要用：帶著夾子原路回來，不會一格換到架上', ({ given, when, then }) => {
    const s = inHand()
    given('夾子往架子去到一半', () => { run(s, { ...atFire, want: false }, 0.25); expect(s.move).toBe('down') })
    when('又有東西要夾', () => { tongsStep(s, atFire, DT) })
    then('一路都在手上，回到手邊', () => {
      expect(s.back).toBe(true)
      let was = s.t
      while (s.move) { expect(held(s)).toBe(true); expect(was - s.t).toBeLessThan(2 * DT); was = s.t; tongsStep(s, atFire, DT) }
      expect(tongsUp(s)).toBe(true)
    })
  })

  scenario('伸手到一半又不用了：手空著回來，夾子沒離開過架子；已經拿到了就拿到底，再放回去', ({ given, when, then, and }) => {
    const s = tongsStart()
    given('手伸到一半', () => { run(s, atFire, TAKEN / 2) })
    when('不用了', () => { tongsStep(s, { ...atFire, want: false }, DT) })
    then('手回來，夾子還在架上', () => { while (s.move) { expect(held(s)).toBe(false); tongsStep(s, { ...atFire, want: false }, DT) } expect(tongsHome(s)).toBe(true) })
    and('拿到之後才不用：拿到手上，再由手放回去', () => {
      run(s, atFire, TAKEN + 0.05)
      expect(held(s)).toBe(true)
      const seen: (string | null)[] = []
      for (let i = 0; i < 180; i++) { tongsStep(s, { ...atFire, want: false }, DT); if (seen[seen.length - 1] !== s.move) seen.push(s.move) }
      expect(seen).toEqual(['up', null, 'down', null])
      expect(s.at).toBe('rest')
    })
  })

  scenario('他不在畫面上（在外場、樓上、編輯模式）時夾子在架上，不會留在半空中', ({ given, when, then, and }) => {
    const s = inHand()
    given('夾子在手上', () => {})
    when('他的身影收起來', () => { tongsStep(s, { ...atFire, seen: false }, DT) })
    then('夾子馬上在架上', () => { expect(tongsHome(s)).toBe(true) })
    and('不在的時候一直在架上，回來才伸手去拿', () => {
      run(s, { ...atFire, seen: false }, 3)
      expect(tongsHome(s)).toBe(true)
      tongsStep(s, atFire, DT)
      expect(s.move).toBe('up')
    })
  })

  scenario('那隻手在忙（扇子還沒收好、夾子暫時交到左手）：等它空下來才放、才拿', ({ given, then, and }) => {
    const s = inHand(), busy = { ...atFire, want: false, free: false }
    given('要放回去，手還在忙', () => { run(s, busy, 1) })
    then('還在手上', () => { expect(tongsUp(s)).toBe(true) })
    and('手一空就放', () => { tongsStep(s, { ...busy, free: true }, DT); expect(s.move).toBe('down') })
    and('架上的也等手空了才拿', () => { const r = tongsStart(); run(r, { ...atFire, free: false }, 1); expect(r.move).toBe(null) })
  })

  scenario('他離夾架太遠（被拎走、自己走開）', ({ given, then, and }) => {
    const s = inHand()
    given('營業中拿著夾子被拎走', () => { run(s, { ...atFire, near: false }, 2) })
    then('夾子跟著他，不會自己回架上', () => { expect(tongsUp(s)).toBe(true) })
    and('不再歸他用時才回架上', () => { tongsStep(s, { ...atFire, near: false, want: false }, DT); expect(tongsHome(s)).toBe(true) })
    and('在架上的不會隔空拿', () => { run(s, { ...atFire, near: false }, 2); expect(tongsHome(s)).toBe(true); expect(s.move).toBe(null) })
  })

  scenario('夾架被店主搬到他搆不到的地方（編輯模式）：照舊直接在手上，不會沒有夾子用', ({ given, then, and }) => {
    const s = tongsStart(), apart = { ...atFire, near: false, apart: true }
    given('他在火邊，夾架在搆不到的地方', () => {})
    then('要用就在手上', () => { tongsStep(s, apart, DT); expect(tongsUp(s)).toBe(true) })
    and('不用就在架上', () => { tongsStep(s, { ...apart, want: false }, DT); expect(tongsHome(s)).toBe(true) })
  })

  scenario('手走的路：兩端剛好在手上與架上，中間抬高、從身體前面繞過去，不穿過身體，也不會一格跳很遠', ({ given, then, and }) => {
    // (his own model's units, he about 0.95 tall: as he holds them, his hand at his side, and their rest at his right as he faces the fire)
    const HOLD = { x: 0.21, y: 0.56, z: 0.34 }, SIDE = { x: 0.31, y: 0.3, z: 0.05 }, REST = { x: -0.6, y: 0.4, z: 0.45 }, BODY = 0.345, SCALE = 1.68
    const p = { x: 0, y: 0, z: 0 }
    given('從手邊與從身側出發', () => {
      for (const a of [HOLD, SIDE]) {
        restWay(0, a, REST, p); for (const k of ['x', 'y', 'z'] as const) expect(p[k]).toBeCloseTo(a[k], 6)
        restWay(1, a, REST, p); for (const k of ['x', 'y', 'z'] as const) expect(p[k]).toBeCloseTo(REST[k], 6)
      }
    })
    then('一直在身體外面，而且走前面', () => {
      for (const a of [HOLD, SIDE]) for (let i = 1; i < 40; i++) {
        const q = restWay(i / 40, a, REST, { x: 0, y: 0, z: 0 }), out = Math.hypot(q.x, q.z)
        expect(q.z).toBeGreaterThan(0)
        if (i > 8) expect(out).toBeGreaterThan(BODY + 0.05)
        else expect(out).toBeGreaterThan(Math.min(BODY, Math.hypot(a.x, a.z)) - 1e-6)
      }
    })
    and('從上面放下去', () => { expect(restWay(0.8, HOLD, REST, p).y).toBeGreaterThan(REST.y + REST_WAY.up * 0.5) })
    and('最快也不超過每秒 9 公尺（他沒有轉身時；平常轉過去 6 公尺左右）', () => {
      let most = 0
      for (const kind of ['down', 'up'] as const) {
        const was = { x: NaN, y: 0, z: 0 }
        for (let t = 0; t <= TONGS_MOVES[kind].s; t += DT) {
          const b = tongsBeat(kind, t), taken = kind === 'down' ? t < LAID : t >= TAKEN
          restWay(taken ? b.over : b.reach, taken || kind === 'down' ? HOLD : SIDE, REST, p)
          if (!Number.isNaN(was.x)) most = Math.max(most, (Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) * SCALE) / DT)
          was.x = p.x; was.y = p.y; was.z = p.z
        }
      }
      expect(most).toBeLessThan(9)
    })
  })
})

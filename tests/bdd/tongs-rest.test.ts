import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { LAID, TAKEN, TONGS_MOVES, restWay, tongsBeat, tongsDone, tongsHome, tongsStart, tongsStep, tongsUp, tongsWanted, turnedToRest, type TongsFor, type TongsNow, type TongsState } from '@/game/staff/tongsRest'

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
    and('放好了，手先抬過旁邊的調味碟才走，不是手還伸在架上就走', () => { run(s, off, 2 * DT); expect(tongsHome(s)).toBe(true); expect(held(s)).toBe(false); expect(tongsDone(s)).toBe(false) })
    and('不用等手整個收回來，從開始放算起不到一秒就能走', () => {
      while (!tongsDone(s)) tongsStep(s, off, DT)
      expect(s.move).toBe('down'); expect(tongsHome(s)).toBe(true); expect(s.t).toBeLessThan(0.85)
    })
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

  scenario('什麼時候要夾子：營業中在爐邊一直拿著，叫他去做別的就先放下', ({ given, then, and }) => {
    const f: TongsFor = { at: 'idle', duty: true, closing: false, has: true, takes: false, other: false, asked: false, done: true, near: true }
    const wants = (o: Partial<TongsFor>) => tongsWanted({ ...f, ...o })
    given('營業中他站在爐邊', () => {})
    then('沒事做也拿著，夾東西、跑一圈都拿著', () => { for (const at of ['idle', 'tongs', 'hold', 'cord', 'run', 'walk']) expect(wants({ at })).toBe(true) })
    and('換到左手撒鹽、搧風、穿串時不放回去；本來就在架上的不特地去拿', () => { for (const at of ['dab', 'fan', 'pierce']) { expect(wants({ at })).toBe(true); expect(wants({ at, has: false })).toBe(false) } })
    and('看手機、看書、喝東西時放下', () => { for (const at of ['phone', 'book', 'drink', 'taste', 'wipe', 'stretch', 'wave', 'look']) expect(wants({ at })).toBe(false) })
    and('有人叫他去洗碗：爐上的先弄完才放，手上正夾著的也先放好', () => {
      expect(wants({ asked: true, done: false })).toBe(true)
      expect(wants({ asked: true, at: 'hold' })).toBe(true)
      expect(wants({ asked: true })).toBe(false)
    })
    and('跑一圈跑到一半叫他：先跑回來再放', () => { expect(wants({ asked: true, at: 'run', near: false })).toBe(true); expect(wants({ asked: true, at: 'run', near: true })).toBe(false) })
    and('跑到一半剛好打烊：也是帶著跑回來，回到爐邊才放', () => {
      expect(wants({ at: 'run', duty: false, near: false })).toBe(true)
      expect(wants({ at: 'idle', duty: false })).toBe(false)
    })
    and('收店時已經在架上的不再拿起來，手上的還拿著', () => { expect(wants({ closing: true, has: false })).toBe(false); expect(wants({ closing: true })).toBe(true) })
    and('拿點火槍、人在外場時都不要', () => { expect(wants({ other: true, at: 'tongs' })).toBe(false) })
  })

  scenario('放到一半、拿到一半時：那隻手忙了照樣做完；他被拎走或看不見了，夾子在架上，不留在半空中', ({ given, then, and }) => {
    const half = (move: 'up' | 'down') => { const s = move === 'up' ? tongsStart() : inHand(); run(s, { ...atFire, want: move === 'up' }, 0.3); expect(s.move).toBe(move); return s }
    given('手在半路', () => {})
    then('手忙了：不會停在半路，做完為止', () => {
      const up = half('up'), down = half('down')
      run(up, { ...atFire, free: false }, 1); run(down, { ...atFire, want: false, free: false }, 1)
      expect(tongsUp(up)).toBe(true); expect(tongsHome(down)).toBe(true)
    })
    and('被拎走：當下就在架上', () => { for (const m of ['up', 'down'] as const) { const s = half(m); tongsStep(s, { ...atFire, want: m === 'up', near: false }, DT); expect(s.at).toBe('rest'); expect(s.move).toBe(null) } })
    and('看不見了一下又回來：夾子在架上，要用再伸手去拿', () => {
      const s = half('up')
      tongsStep(s, { ...atFire, seen: false }, DT)
      expect(tongsHome(s)).toBe(true)
      tongsStep(s, atFire, DT)
      expect(s.move).toBe('up'); expect(s.t).toBeLessThan(2 * DT)
    })
  })

  scenario('他不在畫面上（在外場、樓上）時夾子在架上，不會留在半空中', ({ given, when, then, and }) => {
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

  scenario('從夾架收手時：手抬過旁邊的調味碟才轉回去，不會帶著夾子從碟子裡掃過去', ({ given, when, then, and }) => {
    // (his own units again: as he holds them standing by they're over the pots, at his rest his hand's lower than their tops)
    const HOLD = { x: 0.21, y: 0.56, z: 0.34 }, REST = { x: -0.6, y: 0.475, z: 0.45 }, p = { x: 0, y: 0, z: 0 }
    const high = (s: TongsState) => { const b = tongsBeat(s.move!, s.t); return restWay(b.held ? b.over : b.reach, HOLD, REST, p).y }
    const s = tongsStart()
    given('夾子在架上，他面向爐子', () => { expect(turnedToRest(s)).toBe(false) })
    when('伸手去拿', () => { tongsStep(s, atFire, DT); expect(turnedToRest(s)).toBe(true) })
    then('拿到了還面向夾架，手比平常拿著時還高了才轉回去', () => {
      while (turnedToRest(s)) tongsStep(s, atFire, DT)
      expect(s.move).toBe('up'); expect(s.t).toBeGreaterThan(TAKEN)
      expect(high(s)).toBeGreaterThan(HOLD.y)
    })
    and('不用等到整個做完才轉', () => { expect(s.t).toBeLessThan(TONGS_MOVES.up.s - 0.1) })
    and('放下以後空手收回來也一樣', () => {
      const d = inHand(), off = { ...atFire, want: false }
      tongsStep(d, off, DT)
      while (turnedToRest(d)) tongsStep(d, off, DT)
      expect(d.move).toBe('down'); expect(d.t).toBeGreaterThan(LAID)
      expect(high(d)).toBeGreaterThan(HOLD.y)
    })
    and('伸到一半不拿了，帶著或空手原路回來都一樣', () => {
      const up = tongsStart(), down = inHand(), off = { ...atFire, want: false }
      run(up, atFire, TAKEN * 0.8); run(down, off, LAID * 0.8)
      tongsStep(up, off, DT); tongsStep(down, atFire, DT)
      expect(turnedToRest(up)).toBe(true); expect(turnedToRest(down)).toBe(true)
      while (turnedToRest(up)) tongsStep(up, off, DT)
      while (turnedToRest(down)) tongsStep(down, atFire, DT)
      expect(high(up)).toBeGreaterThan(HOLD.y); expect(high(down)).toBeGreaterThan(HOLD.y)
    })
  })

  scenario('手走的路：兩端剛好在手上與架上，中間抬高、從身體前面繞過去，不穿過身體，也不會一格跳很遠', ({ given, then, and }) => {
    // (his own model's units, he about 0.95 tall: as he holds them, his hand at his side, and their rest at his right as he faces the fire, and as he's turned to it)
    const HOLD = { x: 0.21, y: 0.56, z: 0.34 }, SIDE = { x: 0.31, y: 0.3, z: 0.05 }, REST = { x: -0.6, y: 0.4, z: 0.45 }, FACED = { x: -0.17, y: 0.49, z: 0.7 }, BODY = 0.345, SCALE = 1.68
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
    and('先抬過調味架上的碟子與湯匙才伸出去，到夾架旁邊才放下，不從碟子裡穿過去', () => {
      // (the rack's edge before him 0.5 from his middle, what's on it up to 0.2 over the table; his mitt 0.066 either way from its middle, 0.075 over the rest)
      for (const a of [HOLD, SIDE]) for (let i = 1; i < 100; i++) {
        restWay(i / 100, a, FACED, p)
        if (Math.hypot(p.x, p.z) > 0.5 - 0.066 && Math.hypot(p.x - FACED.x, p.z - FACED.z) > 0.2) expect(p.y).toBeGreaterThan(FACED.y - 0.075 + 0.2 + 0.066)
      }
    })
    and('從正上方放下去', () => { for (const a of [HOLD, SIDE]) { restWay(0.9, a, FACED, p); expect(p.y).toBeGreaterThan(FACED.y + 0.08); expect(Math.hypot(p.x - FACED.x, p.z - FACED.z)).toBeLessThan(0.05) } })
    and('最快也不超過每秒 9 公尺（轉過去以後，從身側伸過去、收回來都算）', () => {
      let most = 0
      for (const kind of ['down', 'up'] as const) {
        const was = { x: NaN, y: 0, z: 0 }
        for (let t = 0; t <= TONGS_MOVES[kind].s; t += DT) {
          const b = tongsBeat(kind, t), taken = kind === 'down' ? t < LAID : t >= TAKEN
          restWay(taken ? b.over : b.reach, taken ? HOLD : SIDE, FACED, p)
          if (!Number.isNaN(was.x)) most = Math.max(most, (Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) * SCALE) / DT)
          was.x = p.x; was.y = p.y; was.z = p.z
        }
      }
      expect(most).toBeLessThan(9)
    })
  })
})

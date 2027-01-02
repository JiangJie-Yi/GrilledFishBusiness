// A whole day watched (the owner's, 2026-11-13: "flows and animations"): the shop opened at x2 and left to run itself from AT through closing
// till the staff have gone home (END, the next morning), and meanwhile, every frame:
//   - every figure's place (customers, those waiting on the benches, takeaway customers and riders, staff, the owner): one that moves
//     further in a frame than a walk could (over JUMP, the world's units, and faster than JUMP_SPEED, world units a second of the scene's
//     own time, the steps it was handed between two of our looks: at x2 a slow frame's step is up to 0.2 s of the game's (item 569), a
//     walk's up to about a metre; the fastest walk measured is 5.7 a second (item 587: put against the page's time, a look 88 ms after the
//     last over a step of the scene's 100 ms read 8 a second for a walk of 3.5)) or
//     up or down in one (a step's more than half of it) noted with what it was doing: a customer's phase (GuestBar3D's shown), a staff
//     member's role, every server's phase, how many frames the scene ran in it;
//   - each of the staff and the owner as one person, whichever of their figures has them just then (their own at their place, the walker that
//     plates and cooks, the floor's, the stock room's, the owner's out on a job): where the one drawn now is from where they were last drawn,
//     so one put away here and brought out over there counts as well. (Item 2046: till then the staff weren't looked at at all: a group and
//     the figure in it have the one staffId, each took the other's place in `seen` every frame, and neither was ever put against itself; and
//     nobody handed from one figure to another was. Nine leaps an evening, up to 1.7, had gone unseen);
//   - every notice put up (the bar along the bottom), and every line of the day's log, with the shop's clock;
//   - everyone the cook table's guard put out of the table (Roasting's HearthGuard; tests/e2e/guardlog.mjs for what they were doing): how
//     often, how far, and how often the place it put them at changed sides in a frame (a flip: a leap on the screen; item 54's third cook).
// The figures are gathered afresh every frame (gathered once a second, React handing a customer's group on to the next customer read as a
// leap from one to the other: item 32's first day of "teleports" was that). An overview shot every SHOT ms (0: none).
//
//   npm run dev     (in another terminal)
//   node tests/e2e/dayaudit.mjs        (AT=<min> opening, 995 = 16:35; END=<min after midnight> 325 = 05:25; LIMIT=<ms>; JUMP; SHOT=<ms>;
//                                        OUT=<shot prefix>; JSON=<file>, default dayaudit.json; RUSH=1 busy)
// About 7 minutes for a whole day. Each jump's printed; what it means: a server's way back given the wrong way round (item 36), a seat sat
// on in a frame (37), a step's height twice (42).
import fs from 'node:fs'
import { boot, openShop, rush } from './shop.mjs'
const { browser, page: p } = await boot({ width: 1600, height: 900 })
await openShop(p, { x2: true, at: +(process.env.AT ?? 16 * 60 + 35) })
// (RUSH=1: a busy evening, the benches filled and takeaways coming (shop.mjs's rush))
if (process.env.RUSH) await rush(p)
await p.evaluate(([JUMP, JUMP_SPEED, JUMP_SPEED_Y]) => {
  const T = window.__THREE
  const GUARD_LEAP = 0.45
  // (a member of the staff pushed, named by their id alone (a server, the stock keeper): their job, from their figure's staffRole)
  const jobs = {}
  const jobOf = (who) => {
    if (jobs[who] !== undefined) return jobs[who]
    let o = window.__scene.getObjectByName(who), r = null
    if (!o) window.__scene.traverse((q) => { if (!o && q.userData?.staffId === who) o = q })
    o?.traverse((m) => { if (!r && m.userData?.staffRole) r = m.userData.staffRole })
    return (jobs[who] = r ?? '')
  }
  const A = window.__audit = { jumps: [], notices: [], chat: [], seen: new Map(), maxStep: {}, frames: 0, guard: {}, pushSeen: new WeakSet(), lastPush: {} }
  /** what the owner's out on, if he is (bar.ts's OWNER_OUT); the quickest anybody walks (world units a second of the scene's time) */
  let ownerOut = null
  import('/src/shops/grill/bar.ts').then((m) => { ownerOut = m.OWNER_OUT })
  const WALK = 6.1
  /** the staff's figures and the owner's, the outermost of each (what's in it has the same id) */
  const people = []
  const BY_NAME = new Set(['plater-walker', 'BossFollow', 'owner-floor', 'owner-visit', 'owner-bath', 'owner-safe', 'owner-upstairs', 'owner-alone-upstairs'])
  const isOne = (o) => o.userData?.staffId !== undefined || BY_NAME.has(o.name)
  const figures = () => {
    const out = []
    people.length = 0
    window.__scene.traverse((o) => {
      const u = o.userData
      if (!u) return
      if (isOne(o)) {
        for (let q = o.parent; q; q = q.parent) if (isOne(q)) return
        people.push(o)
        return
      }
      // (a customer's group: theirs alone has `guest` (not `shown` as well: React hands the group a new userData each time the bar's drawn
      // again, `shown` back only at the next frame, and a customer missed in that look was put against where they'd been two looks back,
      // a leap of two or three frames' walk: the second day's audit's 0.6-0.94 at x2)
      if (u.guest !== undefined) out.push(['guest' + u.guest, o])
      // (those waiting on the benches by the genkan)
      else if (o.name.startsWith('bench-sitter-')) out.push(['bench' + o.name.slice(13), o])
    })
    // (and the takeaway customers and riders: their groups have no name, only GuestBar3D's own list)
    for (const [id, o] of window.__visitorObjs?.current ?? []) out.push(['takeout' + id, o])
    return out
  }
  const v = new T.Vector3()
  let prevT = performance.now()
  // (the scene's own frames between two of ours: how many, the biggest step it was handed)
  const R = { calls: 0, maxDelta: 0, sum: 0 }
  window.__r3f().internal.subscribe({ current: (_st, delta) => { R.calls++; R.maxDelta = Math.max(R.maxDelta, delta); R.sum += delta } }, 0, { getState: window.__r3f })
  const clock = () => { const c = window.__clock?.get?.(); return c ? `${String(Math.floor(c.minute / 60) % 24).padStart(2, '0')}:${String(Math.floor(c.minute % 60)).padStart(2, '0')}` : '' }
  const plain = (u) => Object.fromEntries(Object.entries(u).filter(([, b]) => b === null || ['string', 'number', 'boolean'].includes(typeof b)).slice(0, 10))
  const phaseOf = (o, k) => {
    // (one on the bench: what they're about, how far, the place they're going to, where they set out from going (item 411))
    if (k.startsWith('bench')) { const v = window.__sitters?.current?.get(+k.slice(5)); return v ? `${v.phase} t${(+v.t).toFixed(2)}${v.handed ? ' handed' : ''} at${v.at ? `${v.at.x.toFixed(2)},${v.at.z.toFixed(2)}` : '-'}${v.outFrom ? ` from${v.outFrom.x.toFixed(2)},${v.outFrom.z.toFixed(2)}` : ''}` : null }
    if (k?.startsWith('takeout')) { const v = window.__visitors?.current?.get(+k.slice(7)); return v ? `${v.rider ? 'rider' : 'takeout'} ${v.phase} t${(+v.t).toFixed(2)}` : null }
    const id = o.userData.guest
    const s = id !== undefined ? (window.__shown?.current ?? []).find((x) => x.id === id) : null
    return s ? `${s.phase} t${typeof s.t === 'number' ? s.t.toFixed(2) : s.t} seat${s.seat}` : null
  }
  // ---- each of the staff and the owner, as one person
  const inSight = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true }
  /** whose it is just now: the walker that plates is whoever's doing it */
  const whose = (o) => (o.name === 'plater-walker' ? (window.__platerRun?.current?.owner ? 'owner' : window.__platerKept?.current?.id ?? null) : o.userData.staffId ?? 'owner')
  const nameOf = (o) => (o.name || `the ${o.userData.role ?? 'floor'}'s`) + (ownerOut?.on && whose(o) === 'owner' ? ` (${ownerOut.by})` : '')
  /** what that figure's about: the plater's run and the way they're on, or the nearest of the servers' runs */
  const aboutOf = (o) => {
    if (o.name === 'plater-walker') { const r = window.__platerRun?.current; return r ? `${nameOf(o)} ${r.phase} t${(+r.t).toFixed(2)} len${(+r.len).toFixed(2)} path${r.path.length}:${r.path.map((q) => q.x.toFixed(2) + ',' + q.z.toFixed(2)).join(' ')}` : nameOf(o) }
    let best = null, near = 0.3
    for (const w of o.name ? [] : window.__waiters?.current ?? []) { if (!w?.pos) continue; const d = Math.hypot(w.pos.x - o.position.x, w.pos.z - o.position.z); if (d < near) { near = d; best = w } }
    return best ? `${nameOf(o)} ${best.phase} t${(+best.t).toFixed(2)} len${(+best.len).toFixed(2)}` : nameOf(o)
  }
  /** each where they were last drawn, in which of their figures; `gone`, the scene's time since (s) */
  const was = new Map()
  const follow = (dt) => {
    const step = R.calls ? R.sum : dt / 1000, now = new Map()
    for (const o of people) {
      if (!inSight(o) || (o.userData.fade ?? 1) < 0.02) continue
      const id = whose(o), e = o.matrixWorld.elements
      if (id === null || (e[12] === 0 && e[13] === 0 && e[14] === 0)) continue
      // (two of theirs at once, one being put by: the one that was them the frame before)
      const w = was.get(id)
      if (!now.has(id) || w?.o === o) now.set(id, o)
    }
    for (const [id, o] of now) {
      const e = o.matrixWorld.elements, x = e[12], y = e[13], z = e[14], w = was.get(id), about = aboutOf(o)
      if (w && dt < 250) {
        const gone = w.gone + step, d = Math.hypot(x - w.x, z - w.z), dy = Math.abs(y - w.y), speed = d / Math.max(gone, 1e-3), climb = dy / Math.max(gone, 1e-3), same = w.o === o, kind = id === 'owner' ? id : 'staff'
        if (w.gone === 0) A.maxStep[kind] = Math.max(A.maxStep[kind] ?? 0, d)
        // (up onto the till's chair or down off it: 4.6 a second at the quickest; handed from one figure to another: further than they'd have walked meanwhile)
        if ((d > JUMP && speed > JUMP_SPEED) || (same && dy > JUMP * 0.5 && climb > JUMP_SPEED_Y * 2) || (!same && d > JUMP * 0.5 && speed > WALK)) {
          let role = null
          o.traverse((m) => { if (m.userData?.staffRole && !role) role = m.userData.staffRole })
          A.jumps.push({ k: id === 'owner' ? id : 'staff:' + id, at: clock(), d: +d.toFixed(2), dy: +dy.toFixed(2), dt: Math.round(dt), role, from: [w.x, w.y, w.z].map((n) => +n.toFixed(2)), to: [x, y, z].map((n) => +n.toFixed(2)),
            phase: about, prevPhase: w.about, waiters: (window.__waiters?.current ?? []).map((q) => `${q.phase} t${(+q.t).toFixed(2)}`).join(', '), frames: `${R.calls}x${R.maxDelta.toFixed(3)}`, speed: +speed.toFixed(2), climb: +climb.toFixed(2), ud: plain(o.userData) })
        }
      }
      was.set(id, { x, y, z, o, about, gone: 0 })
    }
    for (const [id, w] of was) if (!now.has(id)) w.gone += step
  }
  const tick = () => {
    const now = performance.now(), dt = now - prevT
    prevT = now
    A.frames++
    for (const [k, o] of figures()) {
      // (one just put in the scene and not yet stood anywhere (its group at its parent's origin till the next frame places it): not looked
      // at, else it leapt from there to the door the frame after)
      if (o.position.x === 0 && o.position.y === 0 && o.position.z === 0) { A.seen.delete(k); continue }
      let vis = true
      for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break }
      // (where it was drawn: its world matrix as the last render left it, nothing updated from here)
      v.setFromMatrixPosition(o.matrixWorld)
      // (nor one put in place but not drawn yet: its world matrix still the identity, read at the origin (the Tester's, item 586/587: a
      // customer read as leaping from 0,0,0 to the door on their first look))
      if (v.x === 0 && v.y === 0 && v.z === 0) { A.seen.delete(k); continue }
      const prev = A.seen.get(k)
      // (and only against the look before this one: one missed in it isn't put against an older place)
      if (prev && prev.vis && vis && dt < 250 && prev.o === o && prev.n === A.frames - 1) {
        const d = Math.hypot(v.x - prev.x, v.z - prev.z), dy = Math.abs(v.y - prev.y)
        const kind = k.replace(/[0-9]+$/, '').replace(/:.*/, '')
        A.maxStep[kind] = Math.max(A.maxStep[kind] ?? 0, d)
        // (how fast, in the scene's own time since our last look; the page's if the scene ran no frame between)
        const speed = d / Math.max(R.calls ? R.sum : dt / 1000, 1e-3)
        // (up or down: over half of JUMP in a look and faster than JUMP_SPEED_Y in the scene's time: the genkan's steps climbed at their rate
        // (GuestBar3D's STEP_Y_RATE) in a slow look at x2 came to 0.32 to 0.48, read as leaps (the Tester's, item 587))
        const climb = dy / Math.max(R.calls ? R.sum : dt / 1000, 1e-3)
        if ((d > JUMP && speed > JUMP_SPEED) || (dy > JUMP * 0.5 && climb > JUMP_SPEED_Y)) {
          let role = null
          o.traverse((m) => { if (m.userData?.staffRole && !role) role = m.userData.staffRole })
          A.jumps.push({ k, at: clock(), d: +d.toFixed(2), dy: +dy.toFixed(2), dt: Math.round(dt), role,
            from: [prev.x, prev.y, prev.z].map((n) => +n.toFixed(2)), to: [v.x, v.y, v.z].map((n) => +n.toFixed(2)),
            phase: phaseOf(o, k), prevPhase: prev.phase, waiters: (window.__waiters?.current ?? []).map((w) => `${w.phase} t${(+w.t).toFixed(2)}`).join(', '),
            frames: `${R.calls}x${R.maxDelta.toFixed(3)}`, speed: +speed.toFixed(2), climb: +climb.toFixed(2), ud: plain(o.userData) })
        }
      }
      A.seen.set(k, { x: v.x, y: v.y, z: v.z, vis, o, phase: phaseOf(o, k), n: A.frames })
    }
    follow(dt)
    // (the cook table's guard: each push it's logged since the last look, by who; a flip when where it put them moved more than GUARD_LEAP
    // from where it had put them the frame before)
    for (const e of window.__hearthPushes ?? []) {
      if (A.pushSeen.has(e)) continue
      A.pushSeen.add(e)
      const job = jobOf(e.who)
      const g = A.guard[`${e.who} (${e.role}${job ? `, ${job}` : ''})`] ??= { n: 0, most: 0, flips: 0, first: clock(), last: '' }
      g.n++
      g.most = Math.max(g.most, Math.hypot(e.to[0] - e.from[0], e.to[1] - e.from[1]))
      g.last = clock()
      const l = A.lastPush[e.who]
      if (l && l.f === A.frames - 1 && Math.hypot(e.to[0] - l.to[0], e.to[1] - l.to[1]) > GUARD_LEAP) g.flips++
      A.lastPush[e.who] = { f: A.frames, to: e.to }
    }
    R.calls = 0; R.maxDelta = 0; R.sum = 0
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  const noticeEl = document.querySelector('.notice')
  if (noticeEl) new MutationObserver(() => { const t = noticeEl.textContent?.trim(); if (t && noticeEl.classList.contains('is-shown') && A.notices.at(-1)?.t !== t) A.notices.push({ at: clock(), t }) })
    .observe(noticeEl, { childList: true, characterData: true, subtree: true, attributes: true })
  const seenLines = new WeakSet()
  setInterval(() => {
    for (const li of document.querySelectorAll('.ai-chat .ai-line')) if (!seenLines.has(li)) { seenLines.add(li); A.chat.push({ at: clock(), t: li.textContent }) }
  }, 500)
}, [+(process.env.JUMP ?? 0.6), +(process.env.JUMP_SPEED ?? 8), +(process.env.JUMP_SPEED_Y ?? 3)])
// (a walk's frame at x2 is up to about 0.3: the guard's place for someone moving more than this in a frame is a leap)
const GUARD_LEAP = 0.45
// (the overview: view 1)
await p.keyboard.press('1')
const END = +(process.env.END ?? 5 * 60 + 25), LIMIT = +(process.env.LIMIT ?? 12 * 60000), SHOT = +(process.env.SHOT ?? 60000)
const t0 = Date.now()
let n = 0, lastShot = 0
for (;;) {
  await p.waitForTimeout(2000)
  const c = await p.evaluate(() => window.__clock?.get?.())
  const m = c ? c.minute : 0
  if (SHOT > 0 && Date.now() - lastShot > SHOT) {
    lastShot = Date.now()
    await p.mouse.move(5, 880)
    // (into shots/ by default (item 605): they piled up in the project's root)
    if (!process.env.OUT) fs.mkdirSync('shots', { recursive: true })
    await p.screenshot({ path: `${process.env.OUT ?? 'shots/dayaudit'}-${String(n++).padStart(2, '0')}.png` })
  }
  // (past midnight the clock runs on from 1440, or starts again at 0: stopped either way once it's past END in the morning)
  const after = m >= 24 * 60 ? m - 24 * 60 : m < 12 * 60 ? m : -1
  if (after >= END || Date.now() - t0 > LIMIT) break
}
const A = await p.evaluate(() => { const a = window.__audit; return { jumps: a.jumps, notices: a.notices, chat: a.chat, maxStep: a.maxStep, frames: a.frames, guard: a.guard } })
fs.writeFileSync(process.env.JSON ?? 'dayaudit.json', JSON.stringify(A, null, 1))
console.log(`${A.frames} frames; the most a figure moved in one, by kind: ${JSON.stringify(Object.fromEntries(Object.entries(A.maxStep).map(([k, d]) => [k, +d.toFixed(2)])))}`)
console.log(`${A.jumps.length} jumps (over ${process.env.JUMP ?? 0.6} across in a frame and faster than ${process.env.JUMP_SPEED ?? 8} a second of the scene's time, or half that up or down faster than ${process.env.JUMP_SPEED_Y ?? 3} a second)`)
for (const j of A.jumps) console.log(`  ${j.at} ${j.k}${j.role ? ` (${j.role})` : ''} ${j.d} across ${j.dy} up/down: ${j.from.join(',')} -> ${j.to.join(',')} | ${j.prevPhase ?? ''} => ${j.phase ?? ''} | servers ${j.waiters} | scene ${j.frames}`)
const guard = Object.entries(A.guard).sort((a, b) => b[1].n - a[1].n)
console.log(`${guard.reduce((t, [, g]) => t + g.n, 0)} pushes out of the cook table (who, how many, the farthest, flips over ${GUARD_LEAP}, first and last seen):`)
for (const [k, g] of guard) console.log(`  ${k}: ${g.n}, most ${g.most.toFixed(2)}, flips ${g.flips}, ${g.first}-${g.last}`)
console.log(`${A.notices.length} notices`)
for (const x of A.notices) console.log(`  ${x.at} ${x.t}`)
console.log(`${A.chat.length} lines in the day's log (all in ${process.env.JSON ?? 'dayaudit.json'})`)
await browser.close()

import { FRAME_TEXT, LOOP_NAMES } from '@/data/frameText'
import type { Lang } from '@/data/i18n'
import { FAMILIES, FRAME_MS, KEEP, PART, PARTS, ZONES, familyMs, heldUpBy, lowFps, tallied, waitOf, worstOf, type FamilyId, type Run } from '@/game/system/frameCost'
import { HELD } from '@/game/system/framePace'
import { BEHIND } from './behindRoom'
import { WATCH, type Seen } from './frameWatch'
import { KEPT } from './keptRoom'
import { QUALITY } from './quality'

/**
 * (item 1913) What F unfolds under the FPS line: in a sentence, what holds it up; the last six seconds frame by frame, each as tall as it was long and in the
 * colours of what it went on; what an average frame goes on, by the processor and by the graphics card; the longest one lately and why; and how it goes near
 * by and far off, at rest and on the move. Its own element, written straight to twice a second (the strip some fifteen times), so it's no weight of its own.
 */
/** a colour each for the six (told apart by the colour-blind too, on the dark: the order they stand in is part of that), and what's waited in grey */
const COLOUR: Record<FamilyId | 'wait', string> = { game: '#338ced', shadow: '#e76624', solid: '#00a888', ink: '#d28e05', clear: '#e24d8b', page: '#0aac23', wait: '#4a4a4a' }
/** the strip: a frame's a column of its own; as high as it goes (ms) */
const WIDE = 340, HIGH = 54, TOP_MS = 50

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, into: HTMLElement): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; into.appendChild(e); return e }
const say = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text }
const langNow = (): Lang => { const l = document.documentElement.lang; return l.startsWith('ja') ? 'ja' : l.startsWith('en') ? 'en' : 'zh' }
const one = (n: number) => n.toFixed(1), whole = (n: number) => n.toFixed(0)

export type Panel = { el: HTMLElement; strip: () => void; tell: (s: Seen | null, loops: { name: string; n: number; ms: number }[]) => void; clear: () => void }
export function makePanel(): Panel {
  const el = document.createElement('div')
  el.className = 'fps-box'
  const why = make('p', 'fps-why', el), sum = make('p', 'fps-sum', el), sums = [make('span', '', sum), make('span', '', sum)]
  const canvas = make('canvas', 'fps-strip', el), scale = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)))
  canvas.width = WIDE * scale; canvas.height = HIGH * scale
  const pen = canvas.getContext('2d')!

  const table = make('div', 'fps-table', el)
  const row = (colour: string | null) => {
    const dot = make('i', '', table), name = make('span', 'fps-name', table), bar = make('span', 'fps-bar', table), fill = make('u', '', bar)
    if (colour) dot.style.background = fill.style.background = colour
    return { name, bar, fill, cells: [0, 1, 2, 3].map(() => make('b', '', table)) }
  }
  const head = row(null), rows = FAMILIES.map((f) => ({ ...row(COLOUR[f.id]), of: f.of.length > 1 ? make('small', '', table) : null })), total = row(null), idle = row(COLOUR.wait)
  for (const r of [head, total]) r.bar.classList.add('is-bare')
  const heavy = make('div', 'fps-heavy', el), heavyName = make('small', '', heavy), loopsAt = [0, 1, 2, 3].map(() => ({ name: make('span', '', heavy), ms: make('b', '', heavy) }))
  const slow = make('p', 'fps-note', el), slowName = make('small', '', slow), slowText = make('span', '', slow)
  const zones = make('div', 'fps-zones', el), corner = make('small', '', zones), tops = [make('small', '', zones), make('small', '', zones)]
  const places = ZONES.map(() => ({ name: make('span', '', zones), cells: [make('b', '', zones), make('b', '', zones)] }))
  const last = make('p', 'fps-last', el)

  // ── the strip: the new frames put on at its right, the rest moved along ──
  let done = 0, ran: Run | null = null
  const across = (ms: number) => Math.round(HIGH * scale * (1 - ms / TOP_MS))
  const paper = (x: number, w: number) => {
    pen.fillStyle = '#191919'; pen.fillRect(x, 0, w, canvas.height)
    pen.fillStyle = 'rgba(255,255,255,0.22)'
    for (const ms of [FRAME_MS, 2 * FRAME_MS]) pen.fillRect(x, across(ms), w, 1)
  }
  const strip = () => {
    const r = WATCH.run
    if (r !== ran) { ran = r; done = r.n; paper(0, canvas.width) }
    const k = Math.min(WIDE, KEEP, r.n - done)
    if (k <= 0) return
    pen.globalCompositeOperation = 'copy'
    pen.drawImage(canvas, -k * scale, 0)
    pen.globalCompositeOperation = 'source-over'
    paper((WIDE - k) * scale, k * scale)
    for (let j = 0; j < k; j++) {
      const i = (r.n - k + j) % KEEP, x = (WIDE - k + j) * scale
      let at = 0
      const put = (ms: number, colour: string) => { if (ms <= 0) return; const y = across(at + ms), to = across(at); at += ms; pen.fillStyle = colour; pen.fillRect(x, y, scale, to - y) }
      FAMILIES.forEach((f, n) => put(familyMs(r.parts, n, i * PARTS.length), COLOUR[f.id]))
      put(waitOf(r.ms[i], r.parts, i * PARTS.length), COLOUR.wait)
    }
    done = r.n
  }

  const tell: Panel['tell'] = (s, loops) => {
    const T = FRAME_TEXT[langNow()]
    if (s === null) { say(why, T.wait); return }
    const r = WATCH.run, n = Math.min(r.n, KEEP), low = lowFps(r.ms.subarray(0, n)), worst = worstOf(r, performance.now())
    const by = FAMILIES.map((f, k) => ({ id: f.id, cpu: familyMs(s.ms, k), gpu: f.gpu >= 0 && s.card ? s.card[f.gpu] : null }))
    const sumOf = (a: readonly number[], f: (typeof FAMILIES)[number]) => (f.of as readonly (keyof typeof PART)[]).reduce((m, p) => m + a[PART[p]], 0)
    const draws = s.draws.reduce((a, b) => a + b, 0), tris = s.tris.reduce((a, b) => a + b, 0)
    // what holds it up
    const held = heldUpBy({ fps: s.fps, cpu: s.busy, gpu: s.cardMs, held: HELD.on })
    const most = [...by].sort((a, b) => (held === 'gpu' ? (b.gpu ?? 0) - (a.gpu ?? 0) : b.cpu - a.cpu))[0], took = one((held === 'gpu' ? most.gpu : most.cpu) ?? 0)
    say(why, held === 'fine' ? T.fine(one(Math.max(s.busy, s.cardMs ?? 0)), one(Math.max(0, FRAME_MS - Math.max(s.busy, s.cardMs ?? 0)))) : held === 'held' ? T.held : held === 'sending' ? T.sending(Math.round(draws))
      : held === 'cpu' ? T.cpu(one(s.busy), T.family[most.id], took) : T.gpu(one(s.cardMs ?? 0), T.family[most.id], took))
    why.dataset.held = held
    say(sums[0], T.average(whole(s.fps))); say(sums[1], T.low(whole(low)))
    // what an average frame goes on
    T.heads.forEach((h, k) => say(head.cells[k], h))
    FAMILIES.forEach((f, k) => {
      const w = rows[k], b = by[k], d = sumOf(s.draws, f), t = sumOf(s.tris, f)
      say(w.name, T.family[f.id])
      w.fill.style.width = `${Math.min(100, (100 * b.cpu) / FRAME_MS)}%`
      say(w.cells[0], one(b.cpu)); say(w.cells[1], b.gpu === null ? '' : one(b.gpu))
      say(w.cells[2], f.gpu < 0 ? '' : whole(d)); say(w.cells[3], f.gpu < 0 ? '' : T.many(t))
      if (w.of) say(w.of, f.of.filter((p) => s.ms[PART[p]] >= 0.05).map((p) => `${T.part[p as keyof typeof T.part]} ${one(s.ms[PART[p]])}`).join('　'))
    })
    const rest = Math.max(0, s.frameMs - s.busy)
    say(idle.name, T.family.wait); idle.fill.style.width = `${Math.min(100, (100 * rest) / FRAME_MS)}%`
    say(idle.cells[0], one(rest)); say(idle.cells[1], s.cardMs === null ? '' : one(Math.max(0, s.frameMs - s.cardMs)))
    say(total.name, T.family.total); say(total.cells[0], one(s.busy)); say(total.cells[1], s.cardMs === null ? '' : one(s.cardMs)); say(total.cells[2], whole(draws)); say(total.cells[3], T.many(tris))
    // the heaviest of the shop's own workings, and the longest frame lately
    heavy.hidden = loops.length === 0
    say(heavyName, T.heavy)
    loopsAt.forEach((at, k) => { const l = loops[k]; say(at.name, l ? `${LOOP_NAMES[l.name]?.[langNow()] ?? l.name}${l.n > 1 ? `×${l.n}` : ''}` : ''); say(at.ms, l ? one(l.ms) : '') })
    slow.hidden = worst === null
    if (worst) {
      say(slowName, T.worst(whole(worst.ago / 1000)))
      say(slowText, T.lasted(whole(worst.ms)) + [...worst.by.map((b) => `${T.family[b.id]} ${whole(b.ms)}`), ...worst.news.flatMap((c, k) => (c > 0 ? [T.news[k](c)] : []))].join(T.comma))
    }
    // near by and far off
    say(corner, T.key); say(tops[0], T.rest); say(tops[1], T.moving)
    ZONES.forEach((z, k) => {
      say(places[k].name, T.zone[z])
      for (const m of [0, 1]) { const t = tallied(WATCH.zones[2 * k + m]); say(places[k].cells[m], t ? `${whole(t.fps)}／${whole(t.low)}` : '') }
    })
    const spared = Math.max(0, KEPT.left - KEPT.live) + BEHIND.left
    say(last, [T.drawn(T.tier[QUALITY.tier], Math.round(100 * s.fine), HELD.on), ...(spared > 0 ? [T.spared(spared)] : [])].join(T.comma))
  }
  const clear = () => { ran = null; paper(0, canvas.width); const T = FRAME_TEXT[langNow()]; say(why, T.wait); delete why.dataset.held }
  return { el, strip, tell, clear }
}

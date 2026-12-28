import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { onSalt, SALT } from '@/game/kitchen/hearthBox'
import { combSalt, digSalt, DOT, layBed, levelSalt, newSalt, paintSalt, pipeBack, pipeHole, pourSalt, RAKE_W, RING_FROM, RINGS, SALT_H, SALT_W, settleSalt, siftSalt, type SaltField } from '@/game/kitchen/saltField'

// (item 2025, the owner's 「整個照影片改」「最重要的是前置作業」: the salt itself changes under each tool he takes to it)
const at = (u: number, v: number) => Math.round((v - SALT.v[0]) / DOT - 0.5) * SALT_W + Math.round((u - SALT.u[0]) / DOT - 0.5)
const mean = (a: Float32Array) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length }
const most = (a: Float32Array) => { let m = -Infinity; for (let i = 0; i < a.length; i++) m = Math.max(m, a[i]); return m }
const copy = (f: SaltField): SaltField => ({ high: f.high.slice(), stain: f.stain.slice(), fresh: f.fresh.slice(), dirty: [...f.dirty] })
/** the dots that aren't as they were: how far the furthest is from a line */
const furthest = (a: SaltField, b: SaltField, from: (u: number, v: number) => number) => {
  let far = 0, n = 0
  for (let y = 0, i = 0; y < SALT_H; y++) for (let x = 0; x < SALT_W; x++, i++) if (a.high[i] !== b.high[i] || a.stain[i] !== b.stain[i] || a.fresh[i] !== b.fresh[i]) { n++; far = Math.max(far, from(SALT.u[0] + (x + 0.5) * DOT, SALT.v[0] + (y + 0.5) * DOT)) }
  return { far, n }
}
/** an afternoon's work on it, start to end */
function afternoon(f: SaltField) {
  for (const v of [-1.6, -0.95, -0.3, 0.35]) for (let k = 0; k < 8; k++) digSalt(f, -1 + k * 0.25, v, -0.75 + k * 0.25, v)
  pipeHole(f, 1); pipeBack(f)
  for (const [u, v] of [[0.4, 0.3], [0.3, -0.9], [-0.6, -0.4], [-0.5, 0.4]]) for (let k = 0; k < 20; k++) siftSalt(f, u, v, 0.004)
  for (let k = 0; k < 20; k++) pourSalt(f, 0.35, -0.3, 0.02)
  for (const v of [-1.7, -1.1, -0.5, 0.1, 0.5]) levelSalt(f, -1.1, v, 1, v, 0.34, 0)
  settleSalt(f, 1, 0)
  for (const v of [-1.7, -1.1, -0.5, 0.1, 0.5]) levelSalt(f, -1.1, v, 1, v, 0.34, 1)
  settleSalt(f, 1, 1)
  for (let n = 0; n < RINGS; n++) combSalt(f, n, 0, 2 * Math.PI)
}

feature('爐子的鹽床：每樣工具只改它走過的地方，做完是一片白、一圈圈的紋路（第 2025 項）', () => {
  scenario('一整晚下來，鹽床髒了：爐心灰黑、旁邊有油點，越晚越髒', ({ given, when, then, and }) => {
    given('剛梳好的白鹽', (w) => { w.f = newSalt(); layBed(w.f, 0); w.new = copy(w.f) })
    then('全白，沒有一點髒', (w) => { expect(most(w.f.stain)).toBe(0); expect(mean(w.f.fresh)).toBeCloseTo(1, 5) })
    when('烤了半個晚上、一整個晚上', (w) => { w.half = newSalt(); layBed(w.half, 0.5); w.all = newSalt(); layBed(w.all, 1) })
    then('越烤越髒，也越黃', (w) => { expect(mean(w.half.stain)).toBeGreaterThan(0.03); expect(mean(w.all.stain)).toBeGreaterThan(mean(w.half.stain)); expect(mean(w.all.fresh)).toBeLessThan(mean(w.half.fresh)) })
    and('最髒的是炭火下面，不是角落', (w) => { expect(w.all.stain[at(0, 0)]).toBeGreaterThan(0.8); expect(w.all.stain[at(-1, -1.8)]).toBeLessThan(0.5) })
  })
  scenario('鏟子只翻它走過的那一道', ({ given, when, then, and }) => {
    given('昨晚的鹽床', (w) => { w.f = newSalt(); layBed(w.f, 1); w.was = copy(w.f) })
    when('從客人那邊往回拖一鏟', (w) => { digSalt(w.f, -0.5, -1, 0.5, -1) })
    then('那一道翻起來了，高高低低', (w) => { const h: number[] = []; for (let u = -0.4; u < 0.4; u += 0.02) h.push(w.f.high[at(u, -1)]); expect(Math.max(...h) - Math.min(...h)).toBeGreaterThan(0.04) })
    and('離那一道 42 公分以外，一粒都沒動', (w) => { const d = furthest(w.f, w.was, (u, v) => Math.hypot(u - Math.min(0.5, Math.max(-0.5, u)), v + 1)); expect(d.n).toBeGreaterThan(1000); expect(d.far).toBeLessThanOrEqual(0.42) })
  })
  scenario('過篩：篩過的地方乾淨了', ({ given, when, then }) => {
    given('翻開的髒鹽', (w) => { w.f = newSalt(); layBed(w.f, 1); for (let k = 0; k < 6; k++) digSalt(w.f, -0.6 + k * 0.2, 0, -0.4 + k * 0.2, 0); w.was = copy(w.f) })
    when('在一個地方篩了一陣子', (w) => { for (let k = 0; k < 24; k++) siftSalt(w.f, 0.3, 0.1, 0.004) })
    then('那裡的髒點蓋掉了，別處照舊', (w) => { expect(w.f.stain[at(0.3, 0.1)]).toBeLessThan(0.25 * Math.max(0.1, w.was.stain[at(0.3, 0.1)])); expect(w.f.stain[at(-0.5, 0.1)]).toBe(w.was.stain[at(-0.5, 0.1)]) })
  })
  scenario('倒新鹽：堆成一座白色的小山，不會一下子變高', ({ given, when, then, and }) => {
    given('過篩完的鹽床', (w) => { w.f = newSalt(); settleSalt(w.f, 1, 0, 0) })
    when('袋口往下倒', (w) => { w.tops = []; for (let k = 0; k < 40; k++) { pourSalt(w.f, 0.35, -0.3, 0.012); w.tops.push(w.f.high[at(0.35, -0.3)]) } })
    then('一點一點堆高，最後停在 26 公分左右', (w) => { for (let k = 1; k < w.tops.length; k++) { expect(w.tops[k]).toBeGreaterThanOrEqual(w.tops[k - 1]); expect(w.tops[k] - w.tops[k - 1]).toBeLessThan(0.05) } expect(w.tops[39]).toBeGreaterThan(0.2); expect(w.tops[39]).toBeLessThan(0.3) })
    and('倒下去的是全新的白鹽', (w) => { expect(w.f.fresh[at(0.35, -0.3)]).toBeGreaterThan(0.95) })
  })
  scenario('用磚壓過去就平了，梳過去就有一圈圈的紋路', ({ given, when, then, and }) => {
    given('一整個下午：鏟、清風管、篩、倒、推開、壓', (w) => { w.f = newSalt(); layBed(w.f, 1); afternoon(w.f) })
    then('整床都白了', (w) => { expect(mean(w.f.stain)).toBeLessThan(0.02); expect(mean(w.f.fresh)).toBeGreaterThan(0.95) })
    and('高低差不到兩公分，跟鐵框的口差不多齊', (w) => { let lo = 1, hi = -1; for (const h of w.f.high) { lo = Math.min(lo, h); hi = Math.max(hi, h) } expect(hi - lo).toBeLessThan(0.02); expect(hi).toBeLessThan(0.025) })
    when('從風管往外走一條直線', (w) => { w.ups = 0; let was = 0; for (let v = -0.3; v > -1.8; v -= DOT) { const h = w.f.high[at(0, v)], s = Math.sign(h); if (s > 0 && was < 0) w.ups++; if (s) was = s } })
    then('每 8.5 公分一道溝', (w) => { expect(w.ups).toBeGreaterThanOrEqual(15); expect(w.ups).toBeLessThanOrEqual(19) })
    and('五圈梳得到最遠的角落', () => { expect(RING_FROM + RINGS * RAKE_W).toBeGreaterThan(Math.hypot(SALT.u[0], SALT.v[0])); expect(RINGS).toBeLessThanOrEqual(6) })
  })
  scenario('梳一半的時候，只有梳過的那一半有紋路', ({ given, when, then }) => {
    given('壓平的鹽床', (w) => { w.f = newSalt(); settleSalt(w.f, 1, 1) })
    when('第二圈梳了半圈', (w) => { combSalt(w.f, 1, 0, Math.PI) })
    then('那一半有，另一半還是平的', (w) => {
      const r = RING_FROM + RAKE_W * 1.5, spread = (a: number) => { let lo = 1, hi = -1; for (let k = -0.05; k <= 0.05; k += DOT) { const h = w.f.high[at(Math.cos(a) * (r + k), Math.sin(a) * (r + k))]; lo = Math.min(lo, h); hi = Math.max(hi, h) } return hi - lo }
      expect(spread(0.7)).toBeGreaterThan(0.006)
      expect(spread(-1.2)).toBe(0)
    })
  })
  scenario('同樣的做法，做兩次結果一樣（中途關掉再打開也接得上）', ({ given, when, then }) => {
    given('兩床一樣的鹽', (w) => { w.a = newSalt(); w.b = newSalt(); layBed(w.a, 0.8); layBed(w.b, 0.8) })
    when('照一樣的順序做完', (w) => { afternoon(w.a); afternoon(w.b) })
    then('一粒不差', (w) => { expect(w.a.high).toEqual(w.b.high); expect(w.a.stain).toEqual(w.b.stain) })
  })
  scenario('畫出來的顏色跟做的事對得上', ({ given, then, and }) => {
    given('一晚下來的鹽床和剛梳好的', (w) => {
      const pic = (worn: number) => { const f = newSalt(), c = new Uint8Array(SALT_W * SALT_H * 4), n = new Uint8Array(SALT_W * SALT_H * 4); layBed(f, worn); paintSalt(f, c, n); return { c, n } }
      w.new = pic(0); w.old = pic(1)
    })
    then('新的又白又亮，爐心黑了', (w) => { const lum = (c: Uint8Array, u: number, v: number) => { const i = at(u, v) * 4; return (c[i] + c[i + 1] + c[i + 2]) / 3 }; expect(lum(w.new.c, 0.6, -0.9)).toBeGreaterThan(200); expect(lum(w.old.c, 0, 0)).toBeLessThan(120) })
    and('鹽只在鐵框裡面', () => { expect(onSalt(SALT.u[0] - 0.01, 0)).toBe(false); expect(onSalt(0, 0)).toBe(true) })
  })
})

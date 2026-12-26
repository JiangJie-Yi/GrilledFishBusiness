import { expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { feature, scenario } from './bdd'
import { comesAt, isPupil, KINDS, kindOf, PUPILS, type GuestKind } from '@/data/guests'
import { OUTFITS } from '@/data/outfits'
import { SCHOOLS } from '@/data/schools'
import { DRESS, MATES_SHARE, dressFor, everyLook, isCold, isHot, mateOf, monthFor, outfitNo, schoolOf, schoolmates } from '@/game/guests/dress'
import { DYED, pieceOf, shapeOf, STRIP } from '@/scene/people/folkLooks'
import { COUPLE_HER, COUPLE_HIM } from '@/shops/grill/roasting/guests'

const at = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const pupils = (n = 20000) => Array.from({ length: n }, (_, i) => i + 1).filter(isPupil)
const one = (k: GuestKind) => { for (let id = 1; id < 5000; id++) if (kindOf(id).kind === k) return id; throw new Error(k) }

// (item 1946, the owner's 「像是高中生但有不同學校」)
feature('高中生有三間學校（第 1946 項）', () => {
  scenario('每位高中生念哪一間是固定的，三間差不多多', ({ given, then, and }) => {
    given('兩萬個號碼裡的高中生', (w) => { w.ids = pupils() })
    then('同一位問幾次都是同一間，其他客人沒有學校', (w) => {
      for (const id of (w.ids as number[]).slice(0, 300)) { expect(schoolOf(id)).not.toBeNull(); expect(schoolOf(id)).toBe(schoolOf(id)) }
      expect(schoolOf(one('salaryman'))).toBeNull(); expect(schoolOf(one('kidGirl'))).toBeNull()
    })
    and('三間各有三成上下，每一間都有男生和女生', (w) => {
      for (const s of SCHOOLS) {
        const of = (w.ids as number[]).filter((id) => schoolOf(id) === s)
        expect(of.length / w.ids.length, s.id).toBeGreaterThan(0.3); expect(of.length / w.ids.length, s.id).toBeLessThan(0.37)
        for (const k of PUPILS) expect(of.some((id) => kindOf(id).kind === k), `${s.id} ${k}`).toBe(true)
      }
    })
  })
  scenario('制服看得出是哪一間：書包、校徽、領子跟著學校走', ({ then, and }) => {
    then('同校的兩種穿法用同一種書包，不同學校的書包不一樣', () => {
      for (const kind of PUPILS) SCHOOLS.forEach((s, i) => { for (const n of [2 * i, 2 * i + 1]) expect(OUTFITS[kind]![n].wears.filter((w) => w.startsWith('bag')).map((w) => w.toLowerCase())).toEqual(['bag' + s.id]) })
    })
    and('一位高中生穿的就是自己學校的兩套之一，一年四季都是', () => {
      for (const id of pupils(4000)) for (let month = 1; month <= 12; month++) expect(Math.floor(outfitNo(kindOf(id).kind, id, month, 0) / 2)).toBe(SCHOOLS.indexOf(schoolOf(id)!))
    })
    and('領帶、領結、水手服的領巾，三間各不相同', () => {
      const neck = (n: number) => OUTFITS.schoolgirl![n].wears.filter((w) => /^(bow|scarf|sailor|pipedcollar)/.test(w)).join('+')
      expect(new Set([neck(0), neck(2), neck(4)]).size).toBe(3)
    })
  })
  scenario('同校的會一起來，不會跟大人配成情侶', ({ given, when, then, and }) => {
    given('一位這個時間會來的高中生，旁邊有兩張空凳子', (w) => { w.id = pupils().find((id) => comesAt(id, at('17:30')))! })
    when('照七成的機會找一個同校的', (w) => { w.mate = mateOf(w.id, (id) => comesAt(id, at('17:30'))) })
    then('一起來的是同一間學校、那個時間也會來的另一位', (w) => {
      expect(MATES_SHARE).toBeCloseTo(0.7)
      expect(w.mate).not.toBeNull(); expect(w.mate).not.toBe(w.id); expect(schoolmates(w.id, w.mate)).toBe(true); expect(comesAt(w.mate, at('17:30'))).toBe(true)
    })
    and('半夜沒有高中生，找不到人就自己一個', (w) => { expect(mateOf(w.id, (id) => comesAt(id, at('01:00')))).toBeNull() })
    and('情侶的兩邊都沒有高中生', () => { for (const k of PUPILS) { expect(COUPLE_HIM.has(k)).toBe(false); expect(COUPLE_HER.has(k)).toBe(false) } })
  })
})

// (item 1946, the owner's 「同職業卻有不同類型的服飾」)
feature('同一種職業有不同的穿法，跟著季節（第 1946 項）', () => {
  scenario('冬天的大衣只在冷的月份，風扇外套只在熱的月份', ({ then, and }) => {
    const worn = (kind: GuestKind, month: number) => { const s = new Set<number>(); for (let id = 1; id < 3000; id++) s.add(outfitNo(kind, id, month, id % 4)); return s }
    then('上班族、OL 的大衣：十二月到三月有人穿，四月到十一月沒有', () => {
      for (let m = 1; m <= 12; m++) for (const k of ['salaryman', 'officeLady'] as const) expect(worn(k, m).has(6), `${k} ${m}`).toBe(isCold(m))
    })
    and('工地的風扇外套：六月到九月', () => { for (let m = 1; m <= 12; m++) expect(worn('constructionWorker', m).has(5), `${m}`).toBe(isHot(m)) })
    and('原本的四種穿法都還在，每種新穿法都有人穿', () => {
      for (const k of ['salaryman', 'officeLady', 'collegeStudent', 'constructionWorker'] as const) { const s = worn(k, 1); for (const n of [0, 1, 2, 3, 4]) expect(s.has(n), `${k} ${n}`).toBe(true) }
    })
  })
  scenario('角色預覽裡，不管幾月都看得到每一種客人的每一套；店裡的客人照樣跟著季節穿', ({ given, then, and }) => {
    const fitOf = (id: number) => { const { kind } = kindOf(id); return `${kind}:${outfitNo(kind, id, monthFor(id), id % 4)}` }
    given('十二月、四月、七月各打開一次', (w) => {
      const was = DRESS.month
      w.seen = [12, 4, 7].map((month) => { DRESS.month = month; const of = everyLook(fitOf); return { month, of, fits: new Set([...of.values()].flat().map(fitOf)) } })
      DRESS.month = was
    })
    then('每一套都在，一種客人十二位', (w) => {
      for (const { month, of, fits } of w.seen) for (const { kind } of KINDS) {
        for (const n of Object.keys(OUTFITS[kind] ?? {})) expect(fits.has(`${kind}:${n}`), `${month} ${kind} ${n}`).toBe(true)
        expect(of.get(kind)!.length, kind).toBe(12)
      }
    })
    and('不是這個季節的那幾套，用的是店裡客人輪不到的號碼', (w) => {
      for (const { month, of } of w.seen) for (const id of [...of.values()].flat()) if (id < 100000) expect(monthFor(id), `${month} ${id}`).toBe(DRESS.month)
    })
  })
  scenario('一位客人從進門到離開穿同一套，過了午夜換月也一樣', ({ given, when, then }) => {
    given('十二月初的一個晚上', (w) => { dressFor(1, 20 * 60); w.month = DRESS.month })
    when('過了午夜，還在同一個營業日', () => dressFor(2, 60))
    then('照的還是同一個月份', (w) => { expect(DRESS.month).toBe(w.month); expect(DRESS.day).toBe(1) })
  })
  scenario('每一套要的圖和配件都真的有', ({ given, then, and }) => {
    given('客人的模型', (w) => {
      const b = readFileSync('public/models/folk.glb'), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: { name?: string; mesh?: number }[]; meshes: { primitives: { material: number }[] }[]; materials: { name: string }[] }
      const names = j.nodes.map((n) => n.name ?? '')
      w.hairs = new Set(names.filter((n) => n.startsWith('Folk_hair_'))); w.pieces = new Set(names.map((n) => pieceOf(n)?.of).filter(Boolean))
      w.madeOf = (of: string) => j.nodes.filter((n) => n.mesh !== undefined && pieceOf(n.name ?? '')?.of === of).flatMap((n) => j.meshes[n.mesh!].primitives.map((p) => j.materials[p.material].name))
    })
    then('每一套的圖都在', () => { for (const { kind } of KINDS) for (const n of Object.keys(OUTFITS[kind] ?? {})) expect(existsSync(`public/textures/folk/outfit_${kind}_${n}.webp`), `${kind} ${n}`).toBe(true) })
    and('每一件配件模型裡都有', (w) => {
      for (const { kind } of KINDS) for (const o of Object.values(OUTFITS[kind] ?? {})) for (const a of o.wears) if (a !== STRIP) expect((w.pieces as Set<string>).has(shapeOf(a)), `${kind} ${a}`).toBe(true)
    })
    and('換個顏色的同一件（藍、紅領巾，紅、綠郵差帽），換的材質那一件真的有', (w) => {
      for (const [id, [of, dyes]] of Object.entries(DYED)) { const has = (w.madeOf as (of: string) => string[])(of); for (const m of Object.keys(dyes)) expect(has, `${id} ${m}`).toContain(m) }
    })
    and('每一種髮型模型裡都有', (w) => { for (const { kind } of KINDS) for (const o of Object.values(OUTFITS[kind] ?? {})) for (const h of o.hair ?? []) expect((w.hairs as Set<string>).has(`Folk_hair_${h}`), `${kind} ${h}`).toBe(true) })
  })
})

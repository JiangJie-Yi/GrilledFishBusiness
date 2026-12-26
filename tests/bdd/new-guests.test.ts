import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { comesAlone, comesAt, drinksAlcohol, isChild, isMinor, KINDS, kindOf, pastHour, type GuestKind } from '@/data/guests'
import { OWN_TALK, MATE_TALK } from '@/data/guestTalk'
import { FISH, FOOD_KINDS } from '@/data/foodKinds'
import type { Lang } from '@/data/i18n'
import { avatarOf, pictureOf } from '@/game/guests/avatars'
import { schoolOf } from '@/game/guests/dress'
import { ownPool, soberly } from '@/game/guests/ownTalk'
import { pickSaid, textOf } from '@/game/guests/talkPick'
import { appetite, likes, worthTo } from '@/game/guests/tastes'
import { hasPortrait } from '@/ui/art/Portrait'

const at = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const NEW: GuestKind[] = ['kidGirl', 'shrineMaiden', 'policeOfficer', 'postman', 'fireCorps', 'monk', 'cabinCrew', 'florist', 'ballPlayer', 'wrestler']
const one = (k: GuestKind) => { for (let id = 1; id < 20000; id++) if (kindOf(id).kind === k) return id; throw new Error(k) }
const comes = (k: GuestKind, t: string) => { for (let id = 1; id <= 20000; id++) if (kindOf(id).kind === k && comesAt(id, at(t))) return true; return false }
const LANGS: Lang[] = ['zh', 'ja', 'en']

// (item 1946, the owner's 「增加模型組豐富度: 小學生(女)、神社巫女..還有其他職業」)
feature('街坊的新客人：小學女生、神社巫女、巡警、郵差、消防員、和尚、空服員、花店小姐、草野球選手、相撲力士（第 1946 項）', () => {
  scenario('十種加起來大約兩成，原本的客人還是原本的人', ({ given, then, and }) => {
    given('兩萬個號碼', (w) => { w.kinds = Array.from({ length: 20000 }, (_, i) => kindOf(i + 1).kind) })
    then('新客人佔一成七到兩成二', (w) => { const k = (w.kinds as GuestKind[]).filter((x) => NEW.includes(x)).length / 20000; expect(k).toBeGreaterThan(0.17); expect(k).toBeLessThan(0.22) })
    and('每一種都有人是', (w) => { for (const k of NEW) expect(w.kinds, k).toContain(k) })
    and('總份量跟加進來以前一樣（每個新的都是從一種舊的分出來）', () => { expect(KINDS.reduce((n, k) => n + k.weight, 0)).toBe(173) })
  })
  scenario('照身分的時間來', ({ then, and }) => {
    then('小學女生七點半以後不進來，也不會自己一個人來', () => {
      for (const t of ['19:30', '21:00', '00:30', '04:00']) expect(comes('kidGirl', t), t).toBe(false)
      expect(comes('kidGirl', '17:00')).toBe(true); expect(pastHour(one('kidGirl'), at('19:35'))).toBe(true)
      for (let id = 1; id <= 5000; id++) if (isChild(id)) expect(comesAlone(id, at('17:30'))).toBe(false)
    })
    and('神社五點關門後，巫女傍晚來，午夜以後不在', () => { expect(comes('shrineMaiden', '17:30')).toBe(true); for (const t of ['00:30', '02:30', '04:00']) expect(comes('shrineMaiden', t), t).toBe(false) })
    and('巡警與消防員深夜也有', () => { for (const k of ['policeOfficer', 'fireCorps'] as const) expect(comes(k, '02:30'), k).toBe(true) })
  })
  scenario('值勤中的、守戒的、未成年的不賣酒', ({ then, and }) => {
    then('小學女生、巡警、郵差、空服員、和尚都不行', () => { for (const k of ['kidGirl', 'policeOfficer', 'postman', 'cabinCrew', 'monk'] as const) expect(drinksAlcohol(one(k)), k).toBe(false) })
    and('巫女、花店小姐、選手、力士、下了班的消防員可以', () => { for (const k of ['shrineMaiden', 'florist', 'ballPlayer', 'wrestler', 'fireCorps'] as const) expect(drinksAlcohol(one(k)), k).toBe(true) })
  })
  scenario('點的菜看得出是誰', ({ then, and }) => {
    const meat = FOOD_KINDS.find((k) => k.zh === '肉')!.ids, greens = FOOD_KINDS.find((k) => k.zh === '蔬菜')!.ids
    then('和尚吃素：蔬菜比魚和肉多上百倍，一份裡有肉的也算肉', () => {
      for (const g of greens) for (const m of [...meat, ...FISH]) expect(likes('monk', [{ id: g }])).toBeGreaterThan(100 * likes('monk', [{ id: m }]))
      expect(likes('monk', [{ id: greens[0] }, { id: meat[0] }])).toBeLessThan(0.1)
    })
    and('小朋友不點青椒，愛吃蛋包飯', () => { expect(likes('kidGirl', [{ id: 'Omurice' }], 100)).toBeGreaterThan(20 * likes('kidGirl', [{ id: 'Piman' }], 100)) })
    and('空服員不在乎貴一點，高中生挑便宜的', () => {
      expect(likes('cabinCrew', [{ id: 'Okra' }], 300)).toBeGreaterThan(likes('cabinCrew', [{ id: 'Okra' }], 80))
      expect(likes('schoolboy', [{ id: 'Okra' }], 300)).toBeLessThan(likes('schoolboy', [{ id: 'Okra' }], 80))
      expect(worthTo(one('cabinCrew'), 100)).toBeGreaterThan(100); expect(worthTo(one('schoolboy'), 100)).toBe(100)
    })
    and('力士比別人多點兩道，小朋友少一道但至少一道', () => {
      expect(appetite(one('wrestler'), 3, 3)).toBe(5); expect(appetite(one('salaryman'), 3, 3)).toBe(3)
      expect(appetite(one('kidGirl'), 3, 3)).toBe(2); expect(appetite(one('kidGirl'), 1, 3)).toBe(1)
    })
    and('其他客人照舊', () => { for (const k of ['salaryman', 'uncle', 'nurse'] as const) expect(likes(k, [{ id: 'Piman' }], 300)).toBe(1) })
  })
  scenario('說的話是自己的事，三種語言都有', ({ then, and }) => {
    then('十種新客人和高中生，點菜、坐著聊的話三種語言一樣多句', () => {
      for (const k of [...NEW, 'schoolboy', 'schoolgirl'] as const) for (const w of ['order', 'sat'] as const) { const n = LANGS.map((l) => OWN_TALK[k]![l][w].length); expect(new Set(n).size, `${k} ${w}`).toBe(1); expect(n[0]).toBeGreaterThan(1) }
      expect(new Set(LANGS.map((l) => MATE_TALK[l].length)).size).toBe(1)
    })
    and('點菜的話裡都有菜名的位子', () => { for (const [k, o] of Object.entries(OWN_TALK)) for (const l of LANGS) for (const s of o[l].order) expect(textOf(s), k).toContain('{l}') })
    and('高中生說的是自己學校的名字', () => {
      let said = 0
      for (let id = 1; id < 3000; id++) { const s = schoolOf(id); if (!s) continue; for (const l of LANGS) for (const t of ownPool(id, l, 'sat')!) { expect(textOf(t)).not.toContain('{s}'); if (textOf(t).includes(s.short[l])) said++ } }
      expect(said).toBeGreaterThan(0)
    })
    and('未成年、值勤的、和尚的話裡沒有酒', () => {
      for (let id = 1; id < 2000; id++) if (!drinksAlcohol(id)) for (const l of LANGS) for (const w of ['order', 'sat'] as const) for (const t of ownPool(id, l, w) ?? []) expect(textOf(t)).not.toMatch(/酒|ビール|beer|sake/i)
      expect(soberly(one('schoolboy'), ['配啤酒剛好', '好香']).length).toBe(1); expect(soberly(one('salaryman'), ['配啤酒剛好', '好香']).length).toBe(2)
    })
    and('夜巡天黑以後才說走完了：傍晚五點不說，晚上九點會說', () => {
      const said = (hour: number) => { const s = new Set<string>(); for (const w of ['order', 'sat'] as const) for (let r = 0; r < 1; r += 0.02) s.add(pickSaid(OWN_TALK.fireCorps!.zh[w], { hour }, new Map(), 0, r)); return [...s].filter((t) => t.includes('夜巡')) }
      expect(said(17)).toEqual([]); expect(said(21).length).toBe(2)
    })
    and('不寫死星期幾、幾點、明天的事（哪一天、幾點來都說得通）', () => {
      for (const [k, o] of Object.entries(OWN_TALK)) for (const l of LANGS) for (const w of ['order', 'sat'] as const) for (const t of o[l][w]) expect(textOf(t), k).not.toMatch(/明天|星期|週末|五點|明日|曜|五時|tomorrow|Saturday|Sunday|at five/i)
    })
    and('未成年真的包括小學女生', () => expect(isMinor(one('kidGirl'))).toBe(true))
  })
  scenario('評價的自拍照上認得出是誰', ({ given, then, and }) => {
    given('前三千位放自拍照的客人', (w) => { w.ids = Array.from({ length: 3000 }, (_, i) => i + 1).filter((id) => avatarOf(id).kind === 'selfie') })
    then('新客人與高中生的照片穿著他們來的那一套，畫得出來', (w) => {
      let n = 0
      for (const id of w.ids as number[]) {
        const a = avatarOf(id), k = kindOf(id).kind
        if (a.kind !== 'selfie') continue
        if (NEW.includes(k) || k === 'schoolboy' || k === 'schoolgirl') { n++; expect(a.as?.kind).toBe(k); expect(hasPortrait(k, a.as!.n), `${k} ${a.as!.n}`).toBe(true) } else expect(a.as).toBeUndefined()
      }
      expect(n).toBeGreaterThan(30)
    })
    and('同一位的照片每次都一樣', (w) => { for (const id of (w.ids as number[]).slice(0, 50)) expect(pictureOf(id)).toEqual(pictureOf(id)) })
  })
})

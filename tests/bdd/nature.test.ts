import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { FIT_WORD, MATCHES, NATURE_IDS, NATURES, natureWord, type NatureId } from '@/data/natures'
import { NATURE_PRAISED, NATURE_SELF } from '@/data/natureLines'
import { HELD, WHOLE } from '@/data/moodActs'
import type { Worker } from '@/data/staff'
import { BOND_DELTA, bondAfter, dayBond, dayPairs, pairKey, pairNow } from '@/game/staff/affinity'
import { gladShows, newFaceLife, faceNow } from '@/game/staff/faceLife'
import { makeCandidates, seeded } from '@/game/staff/hiring'
import {
  actSize, bondWith, clashOdds, feltBy, fitOf, fitWhy, keptDown, MANNERS, natureBy, natureOf, pairLevel, PRAISED, REST_SLOT, restFace, setNatures, shortWith, SLIGHT_KEPT, suited, suits,
} from '@/game/staff/nature'
import { NERVE_PLAIN, nerveBy, nerveOf } from '@/game/staff/nerve'
import { crewMood, newCrewMood, type CrewMoodIn } from '@/game/staff/crewMood'
import { dayTies, greetOf, type Mate } from '@/game/staff/romance'
import { NATURE_TEMPER, staffTemper } from '@/game/world/speechPace'

// (item 1969, the owner's 「增加性格系統，有的冷靜睿智、陽剛、活潑樂觀..，這會影響至面部表情，也多少跟EQ、人際關係，這部份需要綜合統籌一下。」)
const many = () => Array.from({ length: 40 }, (_, s) => makeCandidates('grilledfish', seeded(s + 1))).flat()
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
/** how much of ten minutes at ease each face is on one of nature `n` */
const shares = (n: NatureId, seed: number) => {
  const out: Record<string, number> = {}
  let k = 0
  for (let t = 0; t < 600; t += 0.5) { const f = restFace(MANNERS[n], seed, t) ?? 'idle'; out[f] = (out[f] ?? 0) + 1; k++ }
  for (const f in out) out[f] /= k
  return out
}

feature('每個員工有一種性格', () => {
  scenario('照人固定：重載、舊存檔、換一個編號都一樣', ({ given, then, and }) => {
    given('一批應徵者', (w) => { w.all = many() })
    then('看幾次都是同一種', (w) => { for (const x of w.all as Worker[]) expect(natureOf(x)).toBe(natureOf(x)) })
    and('存檔再讀回來（只剩資料、編號不同）也一樣', (w) => {
      for (const x of (w.all as Worker[]).slice(0, 200)) expect(natureOf({ ...JSON.parse(JSON.stringify(x)), id: 'other' })).toBe(natureOf(x))
    })
  })
  scenario('八種都遇得到，沒有一種佔大多數', ({ given, when, then }) => {
    given('一批應徵者', (w) => { w.all = many() })
    when('數每一種性格', (w) => { w.n = Object.fromEntries(NATURE_IDS.map((n) => [n, (w.all as Worker[]).filter((x) => natureOf(x) === n).length / w.all.length])) })
    then('每種 5%～22%', (w) => { for (const n of NATURE_IDS) { expect(w.n[n], n).toBeGreaterThan(0.05); expect(w.n[n], n).toBeLessThan(0.22) } })
  })
  scenario('卡片上寫的跟性格不打架', ({ given, then, and }) => {
    given('一大批應徵者', (w) => { w.all = Array.from({ length: 120 }, (_, s) => makeCandidates('grilledfish', seeded(s + 900))).flat() })
    then('「笑容滿分」的人多半開朗或溫柔，幾乎沒有害羞的', (w) => {
      const of = (w.all as Worker[]).filter((x) => /笑容滿分/.test(x.note)).map(natureOf), share = (k: NatureId) => of.filter((n) => n === k).length / of.length
      expect(of.length).toBeGreaterThan(30); expect(share('sunny') + share('gentle')).toBeGreaterThan(0.45); expect(share('shy')).toBeLessThan(0.04)
    })
    and('「手腳快」的比「慢工出細活」的容易是急性子', (w) => {
      const share = (re: RegExp) => { const of = (w.all as Worker[]).filter((x) => re.test(x.note)); return of.filter((x) => natureOf(x) === 'hasty').length / of.length }
      expect(share(/手腳快|做事很快|跑得快|動作麻利/)).toBeGreaterThan(share(/慢工出細活/) + 0.05)
    })
  })
  scenario('EQ 高的多半冷靜溫柔，急性子的多半 EQ 低', ({ given, then }) => {
    given('一批應徵者，照性格算 EQ 平均', (w) => {
      const all = many()
      w.eq = Object.fromEntries(NATURE_IDS.map((n) => [n, mean(all.filter((x) => natureOf(x) === n).map(nerveOf))]))
    })
    then('冷靜睿智比急性子高 10 以上', (w) => { expect(w.eq.cool - w.eq.hasty).toBeGreaterThan(10); expect(w.eq.gentle).toBeGreaterThan(w.eq.hasty) })
  })
  scenario('名字和說明三種語言都有，女生的陽剛另外叫', ({ then, and }) => {
    then('每種都有名字、說明、自言自語、被誇的回話', () => {
      for (const n of NATURE_IDS) for (const l of ['zh', 'ja', 'en'] as const) {
        expect(NATURES[n].name[l].length).toBeGreaterThan(0); expect(NATURES[n].says[l].length).toBeGreaterThan(5)
        expect(NATURE_SELF[n][l].length).toBeGreaterThanOrEqual(3); expect(NATURE_PRAISED[n][l].length).toBeGreaterThanOrEqual(2)
      }
    })
    and('男生「陽剛直爽」，女生「豪爽直率」', () => { expect(natureWord('bold', false).zh).toBe('陽剛直爽'); expect(natureWord('bold', true).zh).toBe('豪爽直率'); expect(natureWord('cool', true).zh).toBe('冷靜睿智') })
  })
  scenario('說話的快慢跟著性格走', ({ given, then }) => {
    given('一批應徵者', (w) => { w.all = many().slice(0, 100) })
    then('急性子說得快、害羞的小心', (w) => { for (const x of w.all as Worker[]) expect(staffTemper(x)).toBe(NATURE_TEMPER[natureOf(x)]) })
  })
})

feature('性格寫在臉上（平常的表情、動作大小、多久平復）', () => {
  scenario('閒著的時候，臉上偶爾有自己的樣子', ({ when, then, and }) => {
    when('看每種性格閒著十分鐘的臉（二十個人平均）', (w) => {
      w.of = Object.fromEntries(NATURE_IDS.map((n) => {
        const all = Array.from({ length: 20 }, (_, i) => shares(n, i * 7.3 + 1)), of = (f: string) => mean(all.map((x) => x[f] ?? 0))
        return [n, { happy: of('happy'), focused: of('focused'), shy: of('shy'), half: of('half'), idle: of('idle') }]
      }))
    })
    then('活潑的笑最多，冷靜的幾乎不笑', (w) => {
      for (const n of NATURE_IDS) if (n !== 'sunny') expect(w.of.sunny.happy).toBeGreaterThan(w.of[n].happy)
      expect(w.of.sunny.happy).toBeGreaterThan(0.28); expect(w.of.cool.happy).toBeLessThan(0.08)
    })
    and('急性子眉頭皺，害羞的會臉紅，毒舌的半瞇著眼', (w) => {
      expect(w.of.hasty.focused).toBeGreaterThan(0.25); expect(w.of.cool.focused).toBe(0)
      expect(w.of.shy.shy).toBeGreaterThan(0.1); expect(w.of.sharp.half).toBeGreaterThan(0.12)
    })
    and('每個人至少一半的時間還是平常的臉，不會一直做表情', (w) => { for (const n of NATURE_IDS) expect(w.of[n].idle).toBeGreaterThan(0.5) })
  })
  scenario('同一種性格的兩個人不會同時換臉', ({ then }) => {
    then('兩個活潑的人十分鐘裡，臉一樣的時候不到八成', () => {
      let same = 0, n = 0
      for (let t = 0; t < 600; t += REST_SLOT / 4) { n++; if (restFace(MANNERS.sunny, 12.4, t) === restFace(MANNERS.sunny, 371.9, t)) same++ }
      expect(same / n).toBeLessThan(0.8)
    })
  })
  scenario('同一件事，活潑的動作大、冷靜的動作小', ({ then, and }) => {
    then('加薪跳起來：活潑的比冷靜的大一倍以上', () => { expect(actSize(MANNERS.sunny, 60, 'joy', 1)).toBeGreaterThan(2 * actSize(MANNERS.cool, 60, 'joy', 1)) })
    and('忍著的氣再大聲的人也只是忍著，不會變成大罵（店主定的：很嚴重才大怒）', () => {
      for (const n of NATURE_IDS) for (const eq of [0, 35, 60, 97]) expect(actSize(MANNERS[n], eq, 'anger', HELD)).toBeLessThan(WHOLE)
    })
  })
  scenario('EQ 決定壓不壓得住', ({ given, then, and }) => {
    given('同一種性格，EQ 30 和 90', (w) => { w.low = feltBy('hasty', 30, { face: 'mad', ms: 4000 }); w.high = feltBy('hasty', 90, { face: 'mad', ms: 4000 }) })
    then('EQ 低的氣比較久、動作比較大', (w) => {
      expect(w.low.ms).toBeGreaterThan(1.7 * w.high.ms)
      expect(actSize(MANNERS.hasty, 30, 'anger', HELD)).toBeGreaterThan(actSize(MANNERS.hasty, 90, 'anger', HELD))
    })
    and(`EQ ${SLIGHT_KEPT} 以上，同事一句不好聽的只在臉上，手腳不動`, () => {
      expect(feltBy('sunny', SLIGHT_KEPT, { face: 'mad', ms: 4600, size: 0.5 }).act).toBeNull()
      expect(feltBy('sunny', 40, { face: 'mad', ms: 4600, size: 0.5 }).act).toBeUndefined()
    })
    and('高興的事 EQ 不管：高不高興看性格', () => { expect(feltBy('sunny', 30, { face: 'happy', ms: 3000 }).ms).toBe(feltBy('sunny', 90, { face: 'happy', ms: 3000 }).ms); expect(keptDown(60).stay).toBeCloseTo(0.9) })
  })
  scenario('急性子又沒什麼耐性的，忙不過來時一陣一陣地火大', ({ given, when, then, and }) => {
    const at = (now: number, over: Partial<CrewMoodIn> = {}): CrewMoodIn => ({ now, tired: false, load: 0.7, bond: 55, atmos: 50, rushAt: -1e9, ...over })
    given('EQ 45 的急性子與 EQ 80 的急性子', (w) => { w.a = shortWith('hasty', 45); w.b = shortWith('hasty', 80); w.c = shortWith('cool', 30) })
    when('店裡忙了兩分鐘', (w) => {
      const run = (short: boolean) => { const s = newCrewMood(0, 5), seen = new Map<string, number>(); for (let t = 0; t < 120000; t += 100) { const o = crewMood(s, at(t, { short }), 5); seen.set(o.emote, (seen.get(o.emote) ?? 0) + 1) } return seen }
      w.x = run(w.a); w.y = run(w.b)
    })
    then('EQ 低的冒火，不到三成的時間', (w) => { expect(w.a).toBe(true); expect(w.x.get('anger')).toBeGreaterThan(0); expect(w.x.get('anger')).toBeLessThan(0.3 * 1200) })
    and('EQ 高的只冒汗；別的性格不會這樣', (w) => { expect(w.b).toBe(false); expect(w.c).toBe(false); expect(w.y.get('anger')).toBeUndefined(); expect(w.y.get('sweat')).toBeGreaterThan(0) })
  })
  scenario('端菜的笑、看旁邊的眼神也看性格', ({ then, and }) => {
    then('活潑的一路笑得比冷靜的久', () => {
      const on = (n: NatureId) => { let k = 0; for (let s = 0; s < 60; s += 0.1) if (gladShows(33, s, MANNERS[n].serve)) k++; return k }
      expect(on('sunny')).toBeGreaterThan(1.8 * on('cool'))
    })
    and('害羞的比冷靜的常把眼睛移開，浪漫的一看就看很久', () => {
      const away = (n: NatureId) => {
        const l = newFaceLife(9.2)
        l.glance = MANNERS[n].glance; l.gaze = MANNERS[n].gaze
        let k = 0, times = 0, was = 0
        for (let t = 0; t < 600; t += 1 / 30) { const m = faceNow(l, t, 'idle', { free: true }); if (m.look) k++; if (m.look && !was) times++; was = m.look }
        return { share: k / (600 * 30), times }
      }
      expect(away('shy').times).toBeGreaterThan(1.7 * away('cool').times); expect(away('dreamy').share).toBeGreaterThan(1.8 * away('cool').share)
    })
  })
})

feature('老闆做的事，每個人放在心上的不一樣', () => {
  scenario('稱讚、送禮、加薪', ({ then, and }) => {
    then('稱讚一句：活潑、害羞的 +4，毒舌、冷靜的 +2，不知道性格的照舊 +3', () => {
      expect(bondAfter(50, 'praise', 'sunny')).toBe(54); expect(bondAfter(50, 'praise', 'shy')).toBe(54)
      expect(bondAfter(50, 'praise', 'sharp')).toBe(52); expect(bondAfter(50, 'praise', 'cool')).toBe(52); expect(bondAfter(50, 'praise')).toBe(53)
    })
    and('送禮最打動浪漫的；加薪最打動冷靜的', () => {
      for (const n of NATURE_IDS) { expect(bondWith('dreamy', 'gift', 10)).toBeGreaterThanOrEqual(bondWith(n, 'gift', 10)); expect(bondWith('cool', 'raise', 10)).toBeGreaterThanOrEqual(bondWith(n, 'raise', 10)) }
    })
  })
  scenario('挨罵、白跑一趟', ({ then, and }) => {
    then('挨罵：害羞的扣最多，陽剛的不記仇', () => {
      expect(bondWith('shy', 'scold', BOND_DELTA.scold)).toBe(-6); expect(bondWith('bold', 'scold', BOND_DELTA.scold)).toBe(-3)
    })
    and('臨時停業白跑一趟：急性子最氣', () => {
      const a = dayBond(50, { hours: 1, fatigue: 50, wasted: true }, 0, 'hasty').bond, b = dayBond(50, { hours: 1, fatigue: 50, wasted: true }, 0, 'sunny').bond
      expect(a).toBe(46); expect(b).toBe(48)
    })
    and('再怎麼不放在心上，好的壞的都至少算 1，也不會反過來', () => {
      for (const n of NATURE_IDS) for (const [k, v] of Object.entries(BOND_DELTA)) { const x = bondWith(n, k, v); expect(Math.sign(x)).toBe(Math.sign(v)); expect(Math.abs(x)).toBeGreaterThanOrEqual(1); expect(Number.isInteger(x)).toBe(true) }
    })
  })
  scenario('被誇的反應', ({ then }) => {
    then('害羞的只臉紅，活潑的跳起來', () => { expect(PRAISED.shy).toEqual({ face: 'shy', size: 0 }); expect(PRAISED.sunny.size).toBe(1) })
  })
})

feature('誰跟誰合得來', () => {
  scenario('八種兩兩都有答案和原因，誰看誰都一樣', ({ then, and }) => {
    then('36 種組合，三種語言都有一句原因', () => {
      expect(Object.keys(MATCHES)).toHaveLength(36)
      for (const a of NATURE_IDS) for (const b of NATURE_IDS) {
        expect(fitOf(a, b)).toBe(fitOf(b, a)); expect(fitWhy(a, b)).toBe(fitWhy(b, a))
        for (const l of ['zh', 'ja', 'en'] as const) { expect(fitWhy(a, b)[l].length).toBeGreaterThan(4); expect(FIT_WORD[fitOf(a, b)][l].length).toBeGreaterThan(1) }
      }
    })
    and('每種性格都有合的、也有不合的', () => {
      for (const a of NATURE_IDS) { const of = NATURE_IDS.map((b) => fitOf(a, b)); expect(Math.max(...of)).toBeGreaterThan(0); expect(Math.min(...of)).toBeLessThan(0) }
    })
  })
  // (`eq` for both, everything else the same)
  const crew = (a: NatureId, b: NatureId, eq = NERVE_PLAIN) => [{ id: 'a', dorm: false, worn: false, nature: a, nerve: eq }, { id: 'b', dorm: false, worn: false, nature: b, nerve: eq }]
  const days = (a: NatureId, b: NatureId, n: number, eq = NERVE_PLAIN, from?: number) => {
    let p: Record<string, number> = from === undefined ? {} : { [pairKey('a', 'b')]: from }
    for (let i = 0; i < n; i++) p = dayPairs(p, crew(a, b, eq))
    return p[pairKey('a', 'b')]
  }
  scenario('一起上班一星期就看得出來', ({ then, and }) => {
    then('溫柔配害羞：很快變好；陽剛配急性子：越來越僵', () => { expect(days('gentle', 'shy', 7)).toBeGreaterThanOrEqual(74); expect(days('bold', 'hasty', 7)).toBeLessThanOrEqual(26) })
    and('普通的兩個人停在普通', () => { expect(days('cool', 'bold', 40)).toBeCloseTo(52, 0) })
    and('不對盤的，兩個星期後在店裡遇到會別開臉', () => { expect(greetOf(undefined, days('bold', 'hasty', 14))).toBe('snub'); expect(greetOf(undefined, days('cool', 'bold', 14))).toBeNull() })
  })
  scenario('EQ 高的兩個人，不合也處得來一點', ({ then }) => {
    then('同樣不對盤，EQ 90 的停在比較高的地方', () => { expect(days('shy', 'sharp', 60, 90)).toBeGreaterThan(days('shy', 'sharp', 60, 40) + 10) })
  })
  scenario('舊存檔裡已經很要好、其實不合的兩個人', ({ then, and }) => {
    then('不會一夜翻臉，一天降 2', () => { expect(days('bold', 'hasty', 1, NERVE_PLAIN, 80)).toBe(78) })
    and('存檔裡沒寫性格的（別的地方的舊規則）照舊每天 +2', () => { expect(dayPairs({}, [{ id: 'a', dorm: false, worn: false }, { id: 'b', dorm: false, worn: false }])[pairKey('a', 'b')]).toBe(52) })
  })
  scenario('還沒一起上過班的，第一印象就不同', ({ then }) => {
    then('很合拍的從 62 起，不對盤的從 38 起，沒寫性格的 50', () => {
      expect(pairNow({}, 'a', 'b', 'gentle', 'shy')).toBe(62); expect(pairNow({}, 'a', 'b', 'bold', 'hasty')).toBe(38); expect(pairNow(undefined, 'a', 'b')).toBe(50)
      expect(pairNow({ [pairKey('a', 'b')]: 71 }, 'b', 'a', 'bold', 'hasty')).toBe(71)
    })
  })
  scenario('住在同一個屋簷下', ({ given, when, then, and }) => {
    const live = (a: NatureId, b: NatureId, mixed: boolean): Mate[] => [
      { id: 'a', female: true, years: 26, lives: true, on: true, nature: a, nerve: 60 }, { id: 'b', female: !mixed, years: 28, lives: true, on: true, nature: b, nerve: 60 }]
    given('兩個人住二樓、一起上班一個月', (w) => {
      w.run = (a: NatureId, b: NatureId, mixed = true) => {
        let p: Record<string, number> = {}, t = {}
        const m = live(a, b, mixed)
        for (let d = 1; d <= 30; d++) { const r = dayTies(dayPairs(p, m.map((x) => ({ ...x, dorm: true, worn: false }))), t, m, d); p = r.pairs; t = r.ties }
        return p[pairKey('a', 'b')]
      }
    })
    when('一對合得來、一對不對盤', (w) => { w.good = w.run('sunny', 'shy'); w.bad = w.run('hasty', 'dreamy') })
    then('合得來的一男一女近到會動心（80 以上）', (w) => { expect(w.good).toBeGreaterThanOrEqual(80) })
    and('不對盤的住再近也是越看越煩', (w) => { expect(w.bad).toBeLessThan(30) })
  })
  scenario('吵起來的機會（給二樓生活用）', ({ then }) => {
    then('合得來的不會吵；不對盤、EQ 又低、已經很僵的最容易', () => {
      expect(clashOdds('sunny', 'shy', 30, 30, 20)).toBe(0)
      const calm = clashOdds('bold', 'hasty', 90, 90, 40), hot = clashOdds('bold', 'hasty', 40, 90, 20)
      expect(hot).toBeGreaterThan(2 * calm); expect(hot).toBeLessThan(1)
    })
  })
  scenario('合拍的程度和 EQ 一起定出關係停在哪裡', ({ then }) => {
    then('越合停得越高，都在 0～100 裡', () => {
      const at = [['bold', 'hasty'], ['bold', 'shy'], ['cool', 'bold'], ['cool', 'sunny'], ['gentle', 'shy']].map(([a, b]) => pairLevel(a as NatureId, b as NatureId))
      for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThan(at[i - 1])
      for (const a of NATURE_IDS) for (const b of NATURE_IDS) for (const e of [0, 100]) { expect(pairLevel(a, b, e, e)).toBeGreaterThan(0); expect(pairLevel(a, b, e, e)).toBeLessThan(100) }
    })
  })
})

feature('說話挑適合自己的', () => {
  scenario('同一池台詞，害羞的挑小聲的，陽剛的挑大聲的', ({ given, then, and }) => {
    given('六句招呼', (w) => { w.pool = ['來了！', '歡迎光臨～', '好……馬上來。', '交給我！', '嗯，知道了。', '那個……請坐。'] })
    then('害羞的那幾句裡有兩句帶「……」，沒有「！」', (w) => { const s = suited(w.pool as string[], 'shy'); expect(s.filter((x) => x.includes('…'))).toHaveLength(2); expect(s.some((x) => x.includes('！'))).toBe(false) })
    and('陽剛的先挑「！」', (w) => { const s = suited(w.pool as string[], 'bold'); expect(s).toContain('來了！'); expect(s).toContain('交給我！'); expect(s).not.toContain('好……馬上來。') })
    and('至少留一半，不會每次都同一句；不知道性格的（老闆）全部都能說', (w) => {
      for (const n of NATURE_IDS) expect(suited(w.pool as string[], n).length).toBeGreaterThanOrEqual(3)
      expect(suited(w.pool as string[], undefined)).toBe(w.pool)
    })
    and('只有兩三句的就不挑', () => { const p = ['好！', '嗯……']; expect(suited(p, 'shy')).toBe(p); expect(suits('shy', p[1])).toBeGreaterThan(suits('shy', p[0])) })
  })
  scenario('雇了人就查得到，解雇的不留', ({ given, then, and }) => {
    given('雇了兩個人', (w) => { w.two = makeCandidates('grilledfish', seeded(77)).slice(0, 2); setNatures(w.two) })
    then('照編號查得到性格和 EQ', (w) => { for (const x of w.two as Worker[]) { expect(natureBy(x.id)).toBe(natureOf(x)); expect(nerveBy(x.id)).toBe(nerveOf(x)) } })
    and('老闆沒有性格；店裡自己的二廚、外場有', () => { expect(natureBy('owner')).toBeUndefined(); expect(natureBy('house-chef')).toBe('cool'); expect(natureBy('house-server')).toBe('gentle') })
    and('走了一個就查不到他', (w) => { setNatures([w.two[0]]); expect(natureBy(w.two[1].id)).toBeUndefined(); setNatures([]) })
  })
})

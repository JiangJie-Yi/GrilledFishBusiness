import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { NATURE_IDS, type NatureId } from '@/data/natures'
import { BOSS_SEES, IDLE_TALK, IDLE_TOPICS, PHONE_CAUGHT, PHONE_MUTTER, TALK_ENDS, type Say3 } from '@/data/idleTalk'
import { CALL_MORE, CALL_NODS, PHONE_CALLS } from '@/data/phoneCalls'
import { phoneHabit } from '@/game/people/phoneActs'
import { deal, drops, due, HER_PHONE, IDLE_S, type IdleAct, idleFor, idlePick, idleTopic, type IdleWho, kindOfTopic, mayTalk, newPack, nextTalk, OWNER_BY, type Pack, settled, settles, TALK_BY, type TalkKind, type TalkMate, talkRank } from '@/game/staff/idleActs'
import { jobsOf, newQuiet, quietStep, tillWants, type QuietState } from '@/game/staff/quietTill'
import { STAFF_TV, staffTurn } from '@/game/world/tvWatch'

/** a die that goes the same way each time */
const dice = (seed: number) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }
/** a night's worth of standing by for one of them: how much of the time they're at each */
function night(who: IdleWho, can = { talk: true, tv: true, phone: true }, seed = 7, n = 4000) {
  const r = dice(seed), at: Record<IdleAct, number> = { stand: 0, phone: 0, talk: 0, tv: 0 }
  let last: IdleAct | null = null, all = 0
  for (let i = 0; i < n; i++) {
    const act = idlePick(who, can, last, r()), s = act === 'talk' ? 9 : idleFor(act, who.nature, r()), gap = idleFor('gap', who.nature, r())
    at[act] += s; at.stand += act === 'stand' ? 0 : gap; all += s + (act === 'stand' ? 0 : gap)
    last = act
  }
  for (const k of Object.keys(at) as IdleAct[]) at[k] /= all
  return at
}

feature('員工沒事做的時候（第 1958、1959 項）', () => {
  scenario('女店員閒下來多半在用手機，看最多的是短影音', ({ given, when, then, and }) => {
    const w: { share?: number[]; like?: Record<string, number> } = {}
    given('八種性格的女店員，旁邊有人、電視也開著', () => { w.share = NATURE_IDS.map((nature) => night({ nature, female: true }).phone) })
    when('看她們拿手機時在做什麼', () => {
      const like: Record<string, number> = {}
      for (let i = 0; i < 4000; i++) { const h = phoneHabit(i * 37 + 5, { female: true, nature: NATURE_IDS[i % 8] }); like[h] = (like[h] ?? 0) + 1 / 4000 }
      w.like = like
    })
    then('每一種性格都有一半以上的閒暇在手機上', () => { for (const s of w.share!) expect(s).toBeGreaterThan(0.5) })
    and('平均超過六成', () => { expect(w.share!.reduce((a, b) => a + b, 0) / 8).toBeGreaterThan(0.6) })
    and('短影音是最常看的，占四成以上', () => { expect(w.like!.shorts).toBeGreaterThan(0.4); for (const [k, v] of Object.entries(w.like!)) if (k !== 'shorts') expect(v).toBeLessThan(w.like!.shorts) })
  })
  scenario('男店員滑手機、閒聊、看電視、站著都有，沒有一樣占滿', ({ given, then, and }) => {
    const w: { at?: Record<IdleAct, number>[] } = {}
    given('八種性格的男店員', () => { w.at = NATURE_IDS.map((nature) => night({ nature, female: false })) })
    then('每個人四樣都做過', () => { for (const a of w.at!) for (const k of ['phone', 'talk', 'tv', 'stand'] as const) expect(a[k]).toBeGreaterThan(0.03) })
    and('手機都不到四分之三', () => { for (const a of w.at!) expect(a.phone).toBeLessThan(0.75) })
  })
  scenario('同樣沒事做，性格不同做的事也不同', ({ given, then, and }) => {
    const at = {} as Record<NatureId, Record<IdleAct, number>>
    given('八種性格各站一晚', () => { for (const n of NATURE_IDS) at[n] = night({ nature: n }) })
    then('活潑的比害羞的愛聊天', () => { expect(at.sunny.talk).toBeGreaterThan(at.shy.talk * 2) })
    and('害羞的比陽剛的常看手機', () => { expect(at.shy.phone).toBeGreaterThan(at.bold.phone * 1.3) })
    and('愛作夢的看電視比急性子的久', () => { expect(at.dreamy.tv).toBeGreaterThan(at.hasty.tv * 1.5) })
    and('急性子的最快拿出手機，冷靜的最慢', () => { for (const n of NATURE_IDS) { expect(settles('hasty')).toBeLessThanOrEqual(settles(n)); expect(settles('cool')).toBeGreaterThanOrEqual(settles(n)) } })
  })
  scenario('有事做就馬上收起來', ({ given, then, and }) => {
    const calm = { idle: true, free: true, owner: 9, wanted: false }, w: { act?: IdleAct } = {}
    given('正在滑手機的店員', () => { w.act = 'phone' })
    then('沒事的時候繼續滑', () => { expect(drops(w.act!, calm)).toBe(false) })
    and('有工作來、手上要拿東西、客人叫、老闆走到身邊，任何一樣都當下就收', () => {
      expect(drops('phone', { ...calm, idle: false })).toBe(true)
      expect(drops('phone', { ...calm, free: false })).toBe(true)
      expect(drops('phone', { ...calm, wanted: true })).toBe(true)
      expect(drops('phone', { ...calm, owner: OWNER_BY.away - 0.1 })).toBe(true)
    })
    and('有客人進門要招呼，手機、電視當下就放下；聊到一半的先招呼，講完再接著聊', () => {
      expect(drops('phone', { ...calm, greets: true })).toBe(true); expect(drops('tv', { ...calm, greets: true })).toBe(true)
      expect(drops('talk', { ...calm, greets: true })).toBe(false)
    })
    and('閒聊、看電視遇到工作也一樣停下，老闆在旁邊倒是可以聊', () => {
      expect(drops('talk', { ...calm, idle: false })).toBe(true); expect(drops('tv', { ...calm, wanted: true })).toBe(true)
      expect(drops('talk', { ...calm, owner: 1 })).toBe(false)
    })
    and('老闆還在附近時不會又拿出來', () => { expect(OWNER_BY.out).toBeGreaterThan(OWNER_BY.away); const r = dice(3); for (let i = 0; i < 500; i++) expect(idlePick({ female: true, nature: 'shy' }, { talk: true, tv: true, phone: false }, null, r())).not.toBe('phone') })
  })
  scenario('坐在收銀台滑手機：有客人要結帳、電話響、外帶的來拿，當下就收；擦櫃檯、理零錢盤這種小事，等手機收了再做', ({ given, when, then, and, but }) => {
    const calm = { idle: true, free: true, owner: 9 }, w = {} as { s: QuietState; r: () => number; did: number }
    given('客人都在吃，櫃檯沒有人找，掌櫃在滑手機', () => { expect(drops('phone', { ...calm, wanted: tillWants(false, 0, false, false) })).toBe(false) })
    then('有人正在付錢、有人排隊等結帳、櫃檯的電話在響、外帶的客人過來拿，任何一樣都當下就收', () => {
      for (const n of [[true, 0, false, false], [false, 1, false, false], [false, 0, true, false], [false, 0, false, true]] as const) expect(drops('phone', { ...calm, wanted: tillWants(...n) })).toBe(true)
    })
    and('正在跟人閒聊、看電視的也一樣放下', () => { for (const act of ['talk', 'tv'] as const) expect(drops(act, { ...calm, wanted: tillWants(false, 1, false, false) })).toBe(true) })
    when('客人還在吃，只是輪到擦櫃檯、理零錢盤', () => {
      w.s = newQuiet(dice(4)); w.r = dice(5); w.did = 0
      for (let t = 0; t < 44; t += 0.05) if (quietStep(w.s, 0.05, 'service', jobsOf('chair'), w.r, null, true).act !== 'rest') w.did++
    })
    but('那一段手機滑完以前不動手', () => { expect(w.did).toBe(0) })
    and('手機一收就去做', () => { for (let t = 0; t < 4; t += 0.05) quietStep(w.s, 0.05, 'service', jobsOf('chair'), w.r); expect(w.s.act).not.toBe('rest') })
  })
  scenario('忙裡的空檔只有幾秒，閒下來一下子就找到事做', ({ given, then, and }) => {
    const w: { s?: number[] } = {}
    given('八種性格的店員剛做完一件事', () => { w.s = NATURE_IDS.map((n) => settles(n)) })
    then('最多站四秒就會做點什麼，但不是一放下工作就掏手機', () => { for (const s of w.s!) { expect(s).toBeLessThanOrEqual(4); expect(s).toBeGreaterThanOrEqual(1) } })
    and('兩件事之間只愣一下', () => { expect(IDLE_S.gap[1]).toBeLessThanOrEqual(4) })
  })
  scenario('找誰聊：隔著吧台、隔著砧板都聊得到，先找一樣閒著的，再找手上有事但站著不走的，最後是空著手經過的', ({ given, then, and, but }) => {
    const w = {} as { near: TalkMate; cook: TalkMate; by: TalkMate; far: TalkMate }
    given('兩公尺外一個一樣閒著的、一公尺外一個正在切菜的、空著手從旁邊走過的外場、六公尺外一個閒著的', () => {
      const m = { free: false, stays: true, atPost: true, passing: false, quiet: true }
      w.near = { ...m, d: 2, free: true }; w.cook = { ...m, d: 1 }; w.by = { ...m, d: 1, stays: false, atPost: false, passing: true }; w.far = { ...m, d: 6, free: true }
    })
    then('閒著的那個先，再來是切菜的，再來是經過的', () => { expect(mayTalk(w.near, false)).toBe(true); expect(talkRank(w.near)).toBeLessThan(talkRank(w.cook)); expect(talkRank(w.cook)).toBeLessThan(talkRank(w.by)) })
    and('切菜的那個邊切邊回話，經過的邊走邊回', () => { expect(mayTalk(w.cook, false)).toBe(true); expect(mayTalk(w.by, false)).toBe(true); expect(mayTalk({ ...w.by, d: TALK_BY.pass }, false)).toBe(false) })
    and('六公尺外的太遠了', () => { expect(mayTalk(w.far, false)).toBe(false); expect(TALK_BY.far).toBeGreaterThan(TALK_BY.near) })
    and('講到一半廚師走去出餐口擺盤，離收銀台快十公尺，話還是講得完', () => { expect(TALK_BY.far).toBeGreaterThan(Math.hypot(6.25 - 0.75, -5.5 - 2.75) + 0.5) })
    and('坐在收銀台高椅上的，跟站著的算同一層樓', () => { expect(TALK_BY.level).toBeGreaterThan(0.9); expect(TALK_BY.level).toBeLessThan(2.5) })
    but('店裡忙不過來時，不去吵手上有事的、走動的人', () => { expect(mayTalk(w.cook, true)).toBe(false); expect(mayTalk(w.by, true)).toBe(false); expect(mayTalk(w.near, true)).toBe(true) })
    and('端著東西走動的、在招呼客人的外場、正在說話的，都不找', () => {
      expect(mayTalk({ ...w.cook, stays: false }, false)).toBe(false)
      expect(mayTalk({ ...w.cook, atPost: false }, false)).toBe(false)
      expect(mayTalk({ ...w.near, quiet: false }, false)).toBe(false)
    })
  })
  scenario('站在爐前、砧板前手上還有事：不掏手機，抬頭看一眼電視、跟旁邊的人說兩句，手沒有停', ({ given, then, and }) => {
    const got = new Set<IdleAct>(), r = dice(31)
    given('兩件工作中間的廚師，看得到電視、旁邊有人', () => { for (let i = 0; i < 2000; i++) got.add(idlePick({ nature: 'gentle' }, { talk: true, tv: true, phone: false }, null, r())) })
    then('只會看電視、說話、繼續手上的事', () => { expect([...got].sort()).toEqual(['stand', 'talk', 'tv']) })
    and('抬頭只有幾秒，比閒著的人看電視短得多', () => { expect(IDLE_S.glance[1]).toBeLessThanOrEqual(5); expect(IDLE_S.glance[1]).toBeLessThan(IDLE_S.tv[0]) })
  })
  scenario('站著閒下來的外場會整個人轉過去看電視；手上有事的、坐著的只轉頭跟腰', ({ then, and }) => {
    then('背對電視的外場轉得過去', () => { expect(staffTurn(true, true)).toBeGreaterThan(3) })
    and('手上有事或坐著，最多轉不到四分之一圈', () => { for (const [stood, free] of [[true, false], [false, true], [false, false]] as const) { expect(staffTurn(stood, free)).toBe(STAFF_TV.turn); expect(STAFF_TV.turn).toBeLessThan(Math.PI / 2) } })
  })
  scenario('越久沒有人聊天、看電視，就越輪得到', ({ given, then, and }) => {
    const share = (since: { talk: number; tv: number }, act: IdleAct, female = false) => { const r = dice(17); let n = 0; for (let i = 0; i < 4000; i++) if (idlePick({ nature: 'shy', female }, { talk: true, tv: true, phone: true }, null, r(), since) === act) n++; return n / 4000 }
    given('剛剛才有人聊過的店裡，和已經安靜了一陣子的店裡', () => { expect(due('talk', 0)).toBe(1); expect(due('tv', 0)).toBe(1) })
    then('安靜了一陣子之後，連害羞的人也比較會開口、會抬頭看電視', () => { expect(share({ talk: 60, tv: 0 }, 'talk')).toBeGreaterThan(share({ talk: 0, tv: 0 }, 'talk') * 2.5); expect(share({ talk: 0, tv: 90 }, 'tv')).toBeGreaterThan(share({ talk: 0, tv: 0 }, 'tv') * 1.8) })
    and('女店員再久沒人聊，最常做的還是手機，手上的事一停就拿得出來', () => {
      expect(share({ talk: 999, tv: 999 }, 'phone', true)).toBeGreaterThan(0.6)
      for (const n of NATURE_IDS) expect(settles(n, true)).toBeLessThan(settles(n) * 0.6)
      expect(HER_PHONE).toBeGreaterThan(IDLE_S.phone[0])
    })
    and('補貨走到一半在架子前停半秒，不會去摸手機；走回位子站定了就拿', () => {
      expect(settled(1.6, 0.5, 'hasty', true)).toBe(false)
      for (const n of NATURE_IDS) { expect(settled(3, 1, n, true)).toBe(true); expect(settled(settles(n), 1, n)).toBe(true); expect(settled(settles(n) - 0.1, 1, n)).toBe(false) }
    })
  })
  scenario('旁邊沒人就不會自言自語地聊天，電視沒開就不會盯著電視', ({ given, then }) => {
    const got = new Set<IdleAct>()
    given('只有自己一個人、電視關著', () => { const r = dice(11); for (let i = 0; i < 2000; i++) got.add(idlePick({ nature: 'sunny' }, { talk: false, tv: false, phone: true }, null, r())) })
    then('只會滑手機或站著', () => { expect([...got].sort()).toEqual(['phone', 'stand']) })
  })
  scenario('聊天的話題：電視在演什麼就聊什麼，不然聊時事或閒話', ({ given, then, and }) => {
    const w: { on?: string[]; off?: string[] } = {}
    given('電視正在播球賽，兩個人都看得到', () => { const r = dice(5); w.on = Array.from({ length: 2000 }, () => idleTopic('baseball', r())) })
    and('另一次電視是關的', () => { const r = dice(6); w.off = Array.from({ length: 2000 }, () => idleTopic(null, r())) })
    then('有球賽時球賽、時事、閒話三種都聊，差不多各三分之一', () => { for (const k of ['ball', 'affairs', 'small'] as const) { const n = w.on!.filter((t) => t === k).length / 2000; expect(n).toBeGreaterThan(0.27); expect(n).toBeLessThan(0.4) } })
    and('哪一種最久沒聊，多半就輪到哪一種', () => {
      for (const k of ['tv', 'affairs', 'small'] as TalkKind[]) { const r = dice(8), since = { tv: 20, affairs: 20, small: 20, [k]: 200 }; let n = 0; for (let i = 0; i < 1000; i++) if (kindOfTopic(idleTopic('baseball', r(), since)) === k) n++; expect(n / 1000).toBeGreaterThan(0.75) }
    })
    and('關著時不會聊電視', () => { expect(new Set(w.off)).toEqual(new Set(['small', 'affairs'])) })
    and('鎖碼台不拿來聊', () => { const r = dice(9); for (let i = 0; i < 300; i++) expect(['small', 'affairs']).toContain(idleTopic('coded', r())) })
  })
  scenario('同一個話題，全部講過一輪以前不會重複', ({ given, then, and }) => {
    const packs = new Map<string, Pack>()
    given('每個話題都至少十二段', () => { for (const t of IDLE_TOPICS) expect(IDLE_TALK[t].length).toBeGreaterThanOrEqual(12) })
    then('一輪裡每一段剛好一次，換下一輪時也不會連兩次同一段', () => {
      const r = dice(21)
      for (const t of IDLE_TOPICS) {
        const n = IDLE_TALK[t].length
        let last: unknown = null
        for (let round = 0; round < 5; round++) {
          const seen = new Set<unknown>()
          for (let i = 0; i < n; i++) { const x = nextTalk(packs, t, r); expect(x).not.toBe(last); seen.add(x); last = x }
          expect(seen.size).toBe(n)
        }
      }
    })
    and('只有一張牌也發得出來', () => { const p = newPack(); expect(deal(p, 1, Math.random)).toBe(0); expect(deal(p, 1, Math.random)).toBe(0) })
  })
  scenario('每一句三種語言都有，短得放得進一行', ({ given, then, and }) => {
    const all: Say3[] = []
    given('閒聊、時事、電視、結尾、對手機的嘀咕、被老闆看到、講電話的每一句', () => {
      for (const t of IDLE_TOPICS) for (const k of IDLE_TALK[t]) { expect(k.length).toBeGreaterThanOrEqual(2); expect(k.length).toBeLessThanOrEqual(4); all.push(...k) }
      for (const n of NATURE_IDS) all.push(...TALK_ENDS[n])
      for (const l of Object.values(PHONE_MUTTER)) all.push(...l)
      all.push(...PHONE_CAUGHT, ...BOSS_SEES, ...CALL_NODS, ...CALL_MORE)
      for (const l of Object.values(PHONE_CALLS)) for (const s of l) { expect(s.says.length).toBeGreaterThanOrEqual(1); all.push(s.hello, ...s.says, s.bye) }
    })
    then('沒有空的，中文 18 字、日文 26 字、英文 60 字以內', () => {
      for (const [zh, ja, en] of all) {
        expect(zh.trim().length, zh).toBeGreaterThan(0); expect(ja.trim().length, zh).toBeGreaterThan(0); expect(en.trim().length, zh).toBeGreaterThan(0)
        expect(zh.length, zh).toBeLessThanOrEqual(18); expect(ja.length, ja).toBeLessThanOrEqual(26); expect(en.length, en).toBeLessThanOrEqual(60)
        expect(en, en).not.toMatch(/[　-鿿]/)
      }
    })
    and('一個話題裡沒有兩段一樣的開頭', () => { for (const t of IDLE_TOPICS) expect(new Set(IDLE_TALK[t].map((k) => k[0][0])).size).toBe(IDLE_TALK[t].length) })
    and('講電話的五種場合各至少十二段', () => { for (const l of Object.values(PHONE_CALLS)) expect(l.length).toBeGreaterThanOrEqual(12) })
  })
  scenario('每一段閒暇的長度像人：手機十幾秒到四十幾秒，急性子的短一點', ({ then }) => {
    then('手機最短 16 秒、最長 44 秒；急性子的六成', () => { expect(idleFor('phone', 'cool', 0)).toBe(IDLE_S.phone[0]); expect(idleFor('phone', 'cool', 1)).toBe(IDLE_S.phone[1]); expect(idleFor('phone', 'hasty', 1)).toBeCloseTo(IDLE_S.phone[1] * 0.6) })
  })
})

// (item 1140: out of App.tsx) the staff: pairs, applicants, praise, pay, lodging, gifts, meals and hiring
import { useState, useRef, useMemo, useEffect, useCallback } from 'react'
import { BOSS_FATIGUE_KEY } from '@/app/keys'
import { keptText } from '@/ui/kit/saveStore'
import { BOSS_BODY } from '@/game/staff/bossStamina'
import { SAVED } from '@/app/saved'
import { type Rota, type Shift, worksOn } from '@/game/staff/shifts'
import { CANDIDATES, handsOf, ROLLS_PER_DAY, refreshApplicants } from '@/game/staff/hiring'
import { weekPlanned } from '@/game/staff/rotaPlan'
import { atCounter, counterShift } from '@/game/staff/counterCrew'
import { BLESS_AIR } from '@/game/play/blessing'
import { dutyDay, STAFF_BOND, CREW_BONDS, ATMOS, moodFor, URGED, SHOP, LODGERS, COMPANION, LATE } from '@/game/world/shopState'
import { NATURE_PRAISED } from '@/data/natureLines'
import { PART_PRAISED } from '@/data/partLines'
import { linesFor } from '@/data/commuteLines'
import { heardBy, staffIn } from '@/game/staff/hearers'
import { rotaDay } from '@/app/core/rotaDay'
import { bondWith, natureBy, natureOf, PRAISED } from '@/game/staff/nature'
import { bondOf, pairKey, pairNow, atmosphere, bondPace, moodPace, canPraise, bondAfter, bondLogged, CUT_MAX, RAISE_MAX, RAISE_STEP, raiseBond, CUT_BOND, MEAL_COST, MEAL_EVERY, TRIP_COST, TRIP_EVERY, outingPairs, outingWait } from '@/game/staff/affinity'
import { getClock } from '@/ui/kit/clockStore'
import { tiePace, type Tie, type Ties } from '@/game/staff/romance'
import { OWNER, READY, type Three } from '@/game/staff/courtship'
import { heartsPart } from './hearts'
import { TIES_NOW } from '@/game/world/dormNow'
import { AT_HOME, sitDown } from '@/shops/grill/rooms/dorm/homeNow'
import { useDormTalk } from './dormTalk'
import { useNerveTell } from '@/app/domains/nerveTell'
import { useBossTell } from './bossTell'
import { useDrinkTab } from './drinkTab'
import { type SkillId, type Worker as Hand, type Role, effective } from '@/data/staff'
import { personName } from '@/data/people'
import { urgeOk, URGE_BOND } from '@/game/staff/urge'
import { URGE_OWNER, URGE_STAFF } from '@/data/calmLines'
import { type AfterId, afterActs, afterDone } from '@/game/staff/afterWork'
import { businessDay, weatherOf } from '@/game/world/weather'
import { BOOK_DAYS } from '@/game/money/moneyWord'
import { UP_WITH } from '@/shops/grill/bar'
import { AFTER_OWNER, AFTER_REPLY } from '@/data/afterLines'
import type { StaffPopAt } from '@/ui/panels/StaffPop'
import { tl } from '@/data/i18n'
import { lodgeWhy, hasRoom, NO_BOND, takesOffer, wantsLodging, MOVE_OUT_BOND, DORM_CAP } from '@/game/staff/lodging'
import { type GiftId, type Taste, giftOf, canGiftToday, giftOk, giftResult, giftTaste } from '@/game/staff/gifts'
import { answerStay } from '@/game/staff/companion'
import { type Chef, CHEFS } from '@/data/chefs'
import { pullAtOf } from '@/game/kitchen/chefFlow'
import type { ShopCore } from '@/app/core/shop'
import type { ChatCore } from '@/app/core/chat'
import type { ShopDayPart } from './shopDay'
import type { MoneyCore } from '@/app/core/money'
import { money } from '@/data/currency'

/** (item 696) what one of the staff says to a gift, as they take to it (and to the same thing as last time again) */
const GIFT_SAYS: Record<Taste | 'again', { zh: string[]; ja: string[]; en: string[] }> = {
  love: { zh: ['哇，這個我一直很想要！謝謝老闆！', '老闆怎麼知道我喜歡這個……好開心。'], ja: ['わあ、これずっと欲しかったんです！ありがとうございます！', '店長、どうして私の好きなものを……嬉しいです。'],
    en: ['Oh, I have always wanted one of these! Thank you, boss!', 'How did you know I love these... thank you.'] },
  like: { zh: ['謝謝老闆，我會好好珍惜的。', '好漂亮，謝謝！'], ja: ['ありがとうございます、大事にします。', '素敵ですね、ありがとうございます！'],
    en: ['Thank you, boss, I will treasure it.', 'That is lovely, thanks!'] },
  meh: { zh: ['啊，謝謝老闆。', '嗯，謝謝。'], ja: ['あ、ありがとうございます。', 'はい、どうも。'], en: ['Oh, thanks, boss.', 'Right, thank you.'] },
  dislike: { zh: ['呃……謝謝老闆的心意。', '這個……我先收著好了。'], ja: ['えっと……お気持ちだけいただきます。', 'これは……とりあえずいただいておきます。'],
    en: ['Um... it is the thought that counts, boss.', 'This... I will put it somewhere.'] },
  again: { zh: ['又是這個呀……不過還是謝謝老闆。'], ja: ['またこれですか……でも、ありがとうございます。'], en: ['This again... thanks all the same, boss.'] },
}

/** (item 1679) where the staff dinner goes, round in turn (the shop's in Osaka, item 2038: the places a crew goes after a late close), and where the staff
 * trip goes, one a fortnight in turn, the first of them all to Mount Fuji (the photograph that's hung by the door for it): zh, ja, en */
const MEAL_OUT: readonly (readonly [string, string, string])[] = [
  ['巷口的大阪燒店', '路地のお好み焼き屋', 'the okonomiyaki place down the lane'],
  ['漁港邊的海鮮店', '漁港そばの海鮮料理店', 'the seafood place by the harbour'],
  ['開到天亮的火鍋店', '朝までやっている鍋料理店', 'the hotpot place open till dawn'],
  ['燒肉店', '焼肉店', 'the barbecue place'],
]
const TRIP_TO: readonly (readonly [string, string, string])[] = [
  ['有馬溫泉', '有馬温泉', 'the Arima hot springs'],
  ['白濱海邊', '白浜の海', 'the beach at Shirahama'],
  ['琵琶湖', '琵琶湖', 'Lake Biwa'],
  ['奈良', '奈良', 'Nara'],
  ['淡路島', '淡路島', 'Awaji Island'],
]
const FIRST_TRIP: readonly [string, string, string] = ['富士山', '富士山', 'Mount Fuji']

export function useStaff(chatCore: ChatCore, moneyCore: MoneyCore, shopCore: ShopCore, shopDayPart: ShopDayPart) {
  const { lang, langRef, talk } = chatCore
  const { book, cash } = moneyCore
  const { ai, hired, hiredOf, hoursToday, newDay, setHired, staffOf } = shopCore
  const { blessed, sayStaff } = shopDayPart
  // (the owner's own tiredness (item 444, game/bossStamina): kept in its own key, brought back as the page loads; ticked with the staff's;
  // item 1671: kept at the save points with the rest of the game, device's)
  const [bossFatigue, setBossFatigue] = useState(() => {
    let f = 0
    try { f = Math.max(0, Math.min(100, Number(keptText(BOSS_FATIGUE_KEY) ?? 0) || 0)) } catch { /* (storage blocked) */ }
    BOSS_BODY.fatigue = f
    return f
  })
  const hiredNow = useRef(hired)
  hiredNow.current = hired
  // (the staff's feeling for each other, pair by pair, and the business day they last had their meal (game/affinity, item 323))
  const [pairs, setPairs] = useState<Record<string, number>>(() => SAVED?.pairs ?? {})
  const [mealDay, setMealDay] = useState(() => SAVED?.mealDay ?? -1)
  // (item 1679: and of their last staff trip; an older game's had none)
  const [tripDay, setTripDay] = useState(() => SAVED?.tripDay ?? -1)
  // (item 1684: what's between each pair beyond their bond: days shared, going out, at odds (game/staff/romance); an older game's had none)
  const [ties, setTies] = useState<Ties>(() => SAVED?.ties ?? {})
  const tiesNow = useRef(ties)
  tiesNow.current = ties
  // (item 1960: three of them in it at once, how far it's come (game/staff/courtship); an older game's had none)
  const [three, setThree] = useState<Three | null>(() => SAVED?.three ?? null)
  const threeNow = useRef(three)
  threeNow.current = three
  // (in development, `__pairs()`: the staff's feeling for each other as it stands)
  const pairsNow = useRef(pairs)
  pairsNow.current = pairs
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __pairs: () => pairsNow.current })
  // (item 1684, in development: `__ties()` as they stand; `__setPair(a, b, 85)` a pair's bond, `__setTie(a, b, { n: 9, s: 'dating', at: 3 })` their
  // tie, set by hand to try what follows)
  const aiNow = useRef(ai)
  aiNow.current = ai
  // (item 1960: what the player does about it from the relations chart: two at odds sat down for a word, the owner's answer to the two after him)
  const hearts = useMemo(() => heartsPart({ today: () => dutyDay(aiNow.current), langRef, talk, hiredNow, setHired, pairsNow, setPairs, tiesNow, setTies, threeNow, setThree }), [langRef, talk, setHired])
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __ties: () => tiesNow.current,
    __setPair: (a: string, b: string, v: number) => setPairs((p) => ({ ...p, [pairKey(a, b)]: v })),
    __setTie: (a: string, b: string, t: Tie) => setTies((x) => ({ ...x, [pairKey(a, b)]: t })),
    // (item 1960: three of them in it, set by hand: __setThree('owner', a, b, 3), or none: __setThree(); __three() as it stands; __talkTo(a, b) and __choose(id | 'none' | 'bow') as the relations chart's buttons)
    __three: () => threeNow.current, __setThree: (x?: string, a = '', b = '', k: Three['k'] = 0) => setThree(x ? { x, a, b, k, day: dutyDay(aiNow.current) } : null),
    __talkTo: (a: string, b: string) => hearts.talkTo(a, b), __choose: (pick: string) => hearts.chooseThree(pick) })
  // (item 1684: and two living upstairs, sat there awake together, have a word now and then)
  useDormTalk(chatCore, hiredNow, pairsNow, tiesNow, shopCore.visitsNow)
  // (item 1694: the owner tells one off as he sees them let the shop down, and thanks them after a rush got through)
  useBossTell(chatCore, shopCore, hiredNow, sayStaff)
  // (item 1992: a drink of the shop's had by one of them, on their account or the owner's treat)
  const treat = useDrinkTab(chatCore, moneyCore, shopCore, sayStaff)
  useNerveTell(shopCore.ai, sayStaff)
  // (in development, each hand's feeling for the owner set by hand, to try what follows from it: __setBond(id, 90))
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, {
    __setBond: (id: string, v: number) => setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, ws[id] ? { ...ws, [id]: { ...ws[id], bond: v } } : ws]))),
    // (item 696: any of their rota's fields set by hand, to try what follows: __setRota(id, { compAsk: 3 }), __setRota(id, { companion: true, lives: true }))
    __setRota: (id: string, patch: Partial<Rota>) => setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => [shop, ws[id] ? { ...ws, [id]: { ...ws[id], ...patch } } : ws]))),
    // (items 770, 796: who's hired as it stands, each one's sex, living upstairs and bond, for the probes)
    __hired: () => Object.entries(hiredNow.current).flatMap(([shop, ws]) => Object.entries(ws).map(([id, r]) => ({ id, female: !!CANDIDATES[shop]?.find((x) => x.id === id)?.look.female, lives: !!r.lives, bond: r.bond, afterDay: r.afterDay, thankDay: r.thankDay }))),
  })
  // (each one's pace for how they feel, and the shop's air from those on today (game/affinity, item 323): for the 3D's pace
  // (shopState's STAFF_BOND, ATMOS) and the office's meter)
  const atmosNow = useMemo(() => {
    const on: number[] = [], who: Hand[] = []
    for (const [shop, ws] of Object.entries(hired)) for (const [id, r] of Object.entries(ws)) {
      const w = CANDIDATES[shop]?.find((x) => x.id === id)
      if (!worksOn(r, rotaDay(ai)) || !w) continue
      on.push(bondOf(r.bond)); who.push(w)
    }
    const pairBonds: number[] = []
    for (let i = 0; i < who.length; i++) for (let j = i + 1; j < who.length; j++) pairBonds.push(pairNow(pairs, who[i].id, who[j].id, natureOf(who[i]), natureOf(who[j])))
    // (item 2027, the owner's 「店內氣氛也會變得比較好」: and warmer with Ebisu's blessing on the shop)
    return Math.min(100, atmosphere(on, pairBonds) + (blessed ? BLESS_AIR : 0))
  }, [hired, pairs, ai, blessed])
  useEffect(() => {
    STAFF_BOND.clear()
    CREW_BONDS.clear()
    // (item 1684: and a couple on the same day a little quicker, a little slower at odds (game/staff/romance's tiePace))
    const night = rotaDay(ai), on = (id: string) => Object.values(hired).some((ws) => !!ws[id] && worksOn(ws[id], night))
    for (const ws of Object.values(hired)) for (const [id, r] of Object.entries(ws)) { STAFF_BOND.set(id, bondPace(r.bond) * tiePace(id, ties, on)); CREW_BONDS.set(id, bondOf(r.bond)) }
    ATMOS.value = atmosNow
    ATMOS.pace = moodPace(atmosNow)
    // (and the pairs and their ties as they stand, for the shop floor's greetings (shops/grill/staff/CrewGreet))
    TIES_NOW.ties = ties
    TIES_NOW.pairs = pairs
    TIES_NOW.three = three
  }, [hired, atmosNow, ties, pairs, three, ai])
  // (in development, `__rota()`: each one hired's fatigue, shift, run of days and the floor a night's rest won't go below)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __rota: () => hiredNow.current })
  // the applicants: a new lot each day (the game's clock turning a day: game/hiring's refreshApplicants, those taken on staying), and the
  // dice: ROLLS_PER_DAY draws again by hand a day (the owner's); `ver` redraws the office's list as it changes
  const [rolls, setRolls] = useState(() => SAVED?.rolls ?? { day: getClock().day, left: ROLLS_PER_DAY })
  const [, setApplicantsVer] = useState(0)
  const newApplicants = (tag: string) => {
    for (const shop of Object.keys(CANDIDATES)) refreshApplicants(shop, (id) => !!hiredNow.current[shop]?.[id], tag)
    setApplicantsVer((v) => v + 1)
  }
  const rollApplicants = () => {
    if (rolls.left <= 0) return
    newApplicants(`d${rolls.day}r${ROLLS_PER_DAY - rolls.left + 1}`)
    setRolls((r) => ({ ...r, left: r.left - 1 }))
  }
  newDay.current = (day) => {
    newApplicants(`d${day}`)
    setRolls({ day, left: ROLLS_PER_DAY })
  }
  // (in development, `__giveSkill('grilledfish-3', 'nightOwl')`: someone given a skill, to see what it does without waiting for luck)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __giveSkill: (id: string, k: SkillId) => { for (const ws of Object.values(CANDIDATES)) for (const w of ws) if (w.id === id) w.skills = [k] } })
  // (in development, `__fatigue(80)`: every one hired that worn, to see them worn out without a night's work)
  if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __fatigue: (v: number) => setHired((h) => Object.fromEntries(Object.entries(h).map(([k, ws]) => [k, Object.fromEntries(Object.entries(ws).map(([id, r]) => [id, { ...r, fatigue: v }]))]))) })
  /**
   * A word of praise for one of the staff (game/affinity, item 323): once a business day each, their bond up; their thanks in the log. And
   * the staff's meal (まかない) for everyone on today, once a day, paid from the cash: their bonds up
   */
  const praise = (dishId: string, w: Hand) => {
    const today = dutyDay(ai), r = hired[dishId]?.[w.id], nature = natureOf(w)
    if (!r || !canPraise(hoursToday(w.id), r.praised === today)) return
    setHired((h) => {
      const x = h[dishId][w.id], bond = bondAfter(x.bond, 'praise', nature)
      return { ...h, [dishId]: { ...h[dishId], [w.id]: { ...x, bond, praised: today, bondLog: bondLogged(x.bondLog, { d: today, k: 'praise', v: bond - bondOf(x.bond) }) } } }
    })
    // (item 1969: as one like them would take it, mostly; else what anyone says)
    // (item 2029: a part-timer's half the time as one that young would)
    const pool = w.role === 'part' && Math.random() < 0.5 ? PART_PRAISED[lang] : Math.random() < 0.75 ? linesFor(NATURE_PRAISED[nature], heardBy(true, staffIn(w.id)))[lang] : lang === 'ja' ? ['ありがとうございます！頑張ります。', '恐縮です、えへへ。', '店長にそう言ってもらえると嬉しいです。']
      : lang === 'en' ? ['Thanks, boss! I will keep at it.', 'Oh, you flatter me.', 'That makes my day, boss.']
        : ['謝謝老闆！我會繼續加油的。', '老闆過獎了，嘿嘿。', '被老闆這樣說，今天值得了。']
    talk('staff', `${personName(w, lang)}${lang === 'en' ? ': ' : '：'}「${pool[Math.floor(Math.random() * pool.length)]}」`)
    // (and on their face in the room a while: shy at it (item 368))
    // (item 1827: and a jump for joy; item 1969: each in their own way, the shy one only colouring up, the sharp one with their nose in the air)
    moodFor(w.id, PRAISED[nature].face, 3600, { act: 'joy', size: PRAISED[nature].size })
  }
  /** (item 348, game/urge) one of the staff urged on: quicker a while, a little less fond, not again for a while; the owner's word and theirs */
  const urge = (dishId: string, w: Hand) => {
    const now = performance.now()
    if (!urgeOk(URGED.get(w.id), now)) return
    URGED.set(w.id, now)
    setHired((h) => {
      const r = h[dishId]?.[w.id]
      return r ? { ...h, [dishId]: { ...h[dishId], [w.id]: { ...r, bond: Math.max(0, Math.min(100, bondOf(r.bond) + URGE_BOND)) } } } : h
    })
    moodFor(w.id, 'surprised', 1600)
    sayStaff.current('owner', URGE_OWNER, SHOP.day, Math.floor(Math.random() * 3))
    window.setTimeout(() => sayStaff.current(w.id, URGE_STAFF, SHOP.day, Math.floor(Math.random() * 3)), 1100)
  }
  /** (items 770, 796, game/staff/afterWork) one of the staff after work: a word of thanks, or, living upstairs, an hour together (his and
   * hers): fonder by it, what it costs booked, the owner's word and theirs over their heads, a look on their face */
  const afterWith = (dishId: string, w: Hand, id: AfterId) => {
    const r = hired[dishId]?.[w.id]
    if (!r) return
    const c = getClock(), day = businessDay(c.day, Math.floor(c.minute))
    const a = afterActs({ female: w.look.female, lives: !!r.lives, bond: bondOf(r.bond) }, r, day).find((x) => x.act.id === id)
    if (!a || a.why) return
    setHired((h) => {
      const x = h[dishId]?.[w.id]
      if (!x) return h
      const bond = Math.max(0, Math.min(100, bondOf(x.bond) + a.act.bond))
      return { ...h, [dishId]: { ...h[dishId], [w.id]: { ...x, ...afterDone(x, id, day), bond, bondLog: bondLogged(x.bondLog, { d: day, k: id, v: bond - bondOf(x.bond) }) } } }
    })
    if (a.act.cost) book('food', a.act.cost, 'after')
    // (item 770: the hour together, his and hers: down by the staff's door to the stool by the owner's fire once the shop's shut (now, if it
    // is), what they're at on the bar between them (CompanionAtBar); he stays up for it (Boss))
    if (a.act.dorm) Object.assign(UP_WITH, { id: w.id, act: id, day, down: false, up: false, from: -1, done: false })
    const k = Math.floor(Math.random() * 3)
    sayStaff.current('owner', AFTER_OWNER[id], day, k)
    window.setTimeout(() => sayStaff.current(w.id, AFTER_REPLY[id], day, k), 1200)
    moodFor(w.id, id === 'tea' || id === 'hometown' ? 'shy' : 'happy', 4500)
  }
  // (one of the staff clicked in the room (StaffFigure's jgs-staff): the owner's ways with them by the pointer (ui/StaffPop))
  const [staffPop, setStaffPop] = useState<StaffPopAt | null>(null)
  const closeStaffPop = useCallback(() => setStaffPop(null), [])
  useEffect(() => {
    // (item 1960: one of two at odds upstairs: the owner up to sit them down, once a day)
    const on = (e: Event) => { const at = (e as CustomEvent<StaffPopAt>).detail; if (!sitDown(at.id, dutyDay(aiNow.current))) setStaffPop(at) }
    window.addEventListener('jgs-staff', on)
    AT_HOME.talkTo = hearts.talkTo
    return () => { window.removeEventListener('jgs-staff', on); if (AT_HOME.talkTo === hearts.talkTo) AT_HOME.talkTo = null }
  }, [hearts])
  /** (item 370) what they're paid an hour: what they were hired at, and their raise (or cut) */
  const payOf = (dishId: string, w: { id: string; wage: number }) => w.wage + (hired[dishId]?.[w.id]?.raise ?? 0)
  /** a raise (dir 1) or a cut (dir -1) of RAISE_STEP an hour (game/affinity): their bond up as the raise is their first or more, or down at
   * a cut; said in the log */
  const changePay = (dishId: string, w: Hand, dir: 1 | -1) => {
    const r = hired[dishId]?.[w.id]
    if (!r) return
    const was = r.raise ?? 0, now = Math.max(-CUT_MAX, Math.min(RAISE_MAX, was + dir * RAISE_STEP))
    if (now === was) return
    const bond = Math.max(0, Math.min(100, bondOf(r.bond) + bondWith(natureOf(w), dir > 0 ? 'raise' : 'cut', dir > 0 ? raiseBond(Math.max(0, was)) : CUT_BOND)))
    setHired((h) => ({ ...h, [dishId]: { ...h[dishId], [w.id]: { ...h[dishId][w.id], raise: now, bond,
      bondLog: bondLogged(h[dishId][w.id].bondLog, { d: dutyDay(ai), k: dir > 0 ? 'raise' : 'cut', v: bond - bondOf(r.bond) }) } } }))
    // (glad of a raise, cross at a cut, on their face in the room (item 368); item 1827: up in the air at a raise; item 1901: their eyes brimming at a cut,
    // in tears only as it's cut as low as it goes)
    moodFor(w.id, dir > 0 ? 'happy' : 'mad', 3600, dir > 0 ? undefined : { act: 'sorrow', size: now <= -CUT_MAX ? 1 : undefined })
    const name = personName(w, lang), pay = money(w.wage + now)
    talk('staff', dir > 0
      ? tl(lang, `幫${name}加薪到 ${pay}/時。${name}：「真的嗎？謝謝老闆，我會更努力！」`, `${name}の時給を${pay}に上げた。${name}「本当ですか？ありがとうございます、頑張ります！」`,
        `Gave ${name} a raise to ${pay}/h. ${name}: "Really? Thank you, boss, I will work even harder!"`)
      : tl(lang, `把${name}的時薪降到 ${pay}。${name}低下頭，沒有說話。`, `${name}の時給を${pay}に下げた。${name}はうつむいて黙った。`,
        `Cut ${name}'s pay to ${pay}/h. ${name} looked down and said nothing.`))
  }
  /** how many of the staff live upstairs */
  const lodgerCount = (dishId: string) => Object.values(hired[dishId] ?? {}).filter((r) => r.lives).length
  /** living upstairs (game/lodging, item 361): their asking answered yes or no; an offer made; asked to move out. Said in the log */
  const lodge = (dishId: string, w: Hand, act: 'yes' | 'no' | 'offer' | 'out') => {
    const today = dutyDay(ai), r = hired[dishId]?.[w.id]
    if (!r) return
    const name = personName(w, lang), why = lodgeWhy(w.id, w.role)[lang === 'ja' ? 'ja' : lang === 'en' ? 'en' : 'zh']
    const set = (patch: Partial<typeof r>) => setHired((h) => ({ ...h, [dishId]: { ...h[dishId], [w.id]: { ...h[dishId][w.id], ...patch } } }))
    if ((act === 'yes' || act === 'offer') && !hasRoom(lodgerCount(dishId))) return
    if (act === 'yes') {
      set({ lives: true, lodgeAsk: undefined })
      moodFor(w.id, 'happy', 3600)
      // (item 1158: said as an answer to their own asking, not as if the owner had asked them)
      talk('staff', tl(lang, `答應了${name}自己提的住二樓。${name}：「太好了，謝謝老闆！」`, `${name}の住み込みの願いを聞き入れた。${name}「助かります、ありがとうございます！」`,
        `Said yes to ${name}'s own asking to live upstairs. ${name}: "That's a weight off, thank you!"`))
    } else if (act === 'no') {
      const bond = Math.max(0, bondOf(r.bond) + bondWith(natureOf(w), 'lodgeNo', NO_BOND))
      set({ lodgeAsk: undefined, lodgeNo: today, bond, bondLog: bondLogged(r.bondLog, { d: today, k: 'lodgeNo', v: bond - bondOf(r.bond) }) })
      moodFor(w.id, 'mad', 3000, { act: 'sorrow' })
      talk('staff', tl(lang, `沒答應${name}住宿的事。${name}：「……我知道了。」（一星期內不會再提）`, `${name}の住み込みを断った。${name}「……わかりました。」（1週間は言わない）`,
        `Turned down ${name}'s asking to live in. ${name}: "...I see." (Won't ask again for a week)`))
    } else if (act === 'offer') {
      if (takesOffer(w.id, bondOf(r.bond), Math.random(), w.role)) {
        set({ lives: true, lodgeAsk: undefined })
        talk('staff', tl(lang, `邀${name}住二樓。${name}：「可以嗎？那就麻煩老闆了！」`, `${name}に二階に住まないかと誘った。${name}「いいんですか？お世話になります！」`,
          `Offered ${name} the room upstairs. ${name}: "Really? I'd love to!"`))
      } else {
        set({ lodgeNo: today })
        talk('staff', tl(lang, `邀${name}住二樓。${name}：「謝謝老闆，不過我${why}……」婉拒了。`, `${name}に二階に住まないかと誘った。${name}「ありがたいんですが、${why}ので……」と断った。`,
          `Offered ${name} the room upstairs. ${name}: "Thank you, but... ${why}." Declined.`))
      }
    } else {
      set({ lives: false, bond: Math.max(0, bondOf(r.bond) + (wantsLodging(w.id, w.role) ? MOVE_OUT_BOND : 0)) })
      talk('staff', tl(lang, `請${name}搬出二樓。`, `${name}に二階から出てもらった。`, `Asked ${name} to move out from upstairs.`))
    }
  }
  // (who lives upstairs (item 361): the rotas' `lives`, kept for the walks, the room upstairs and the chart; a save from before it, its cooks
  // who lived in as their job had them living in still, three at most)
  useEffect(() => {
    LODGERS.clear()
    for (const ws of Object.values(hired)) for (const [id, r] of Object.entries(ws)) if (r.lives) LODGERS.add(id)
    // (item 696: his companion, living in)
    COMPANION.id = null
    for (const ws of Object.values(hired)) for (const [id, r] of Object.entries(ws)) if (r.companion && r.lives && !COMPANION.id) COMPANION.id = id
  }, [hired])
  const lodgingMoved = useRef(false)
  useEffect(() => {
    if (lodgingMoved.current) return
    lodgingMoved.current = true
    const isChef = (shop: string, id: string) => CANDIDATES[shop]?.find((w) => w.id === id)?.role === 'chef'
    if (!Object.entries(hired).some(([shop, ws]) => Object.entries(ws).some(([id, r]) => r.lives === undefined && isChef(shop, id)))) return
    setHired((h) => Object.fromEntries(Object.entries(h).map(([shop, ws]) => {
      let n = Object.values(ws).filter((r) => r.lives).length
      return [shop, Object.fromEntries(Object.entries(ws).map(([id, r]) => {
        if (r.lives !== undefined || !isChef(shop, id) || n >= DORM_CAP) return [id, r]
        n++
        return [id, { ...r, lives: true }]
      }))]
    })))
  }, [hired, setHired])
  /** (item 696, game/gifts) a gift for one of the staff, one a day each, paid from the cash: what they make of it, their bond with it, their
   * word and their face; what they made of it known from then on (the relations card shows it) */
  const gift = (dishId: string, w: Hand, g: GiftId) => {
    const today = dutyDay(ai), r = hired[dishId]?.[w.id], item = giftOf(g)
    const who = { id: w.id, female: w.look.female, years: w.years, role: w.role }
    if (!r || !item || !canGiftToday(r, today) || !giftOk(who, g) || cash < item.price) return
    const res = giftResult(who, g, r.giftLast), was = bondOf(r.bond), bond = Math.max(0, Math.min(100, was + bondWith(natureOf(w), 'gift', res.bond)))
    book('gift', item.price, g)
    setHired((h) => {
      const x = h[dishId]?.[w.id]
      return x ? { ...h, [dishId]: { ...h[dishId], [w.id]: { ...x, bond, giftDay: today, giftLast: g, gifts: { ...(x.gifts ?? {}), [g]: giftTaste(who, g) },
        bondLog: bondLogged(x.bondLog, { d: today, k: 'gift', v: bond - was, g }) } } } : h
    })
    // (item 1827: a present they love, blushing and up in the air both)
    moodFor(w.id, res.taste === 'dislike' ? 'surprised' : res.taste === 'love' ? 'shy' : 'happy', 3600, res.taste === 'love' ? { act: 'joy' } : res.taste === 'dislike' ? undefined : { size: 0.8 })
    const pool = GIFT_SAYS[res.again && res.taste !== 'dislike' ? 'again' : res.taste][lang === 'ja' ? 'ja' : lang === 'en' ? 'en' : 'zh']
    const name = personName(w, lang), what = tl(lang, item.zh, item.ja, item.en)
    talk('staff', `${tl(lang, `送了${what}給${name}。`, `${name}に${what}を贈った。`, `Gave ${name} the ${what}. `)}${name}${lang === 'en' ? ': ' : '：'}「${pool[Math.floor(Math.random() * pool.length)]}」`)
  }
  /** (item 696, game/companion) her asking to stay answered: yes, she lives upstairs as his companion (downstairs with him while the shop's
   * shut by day, up the stair with him at night); no, a little hurt, she'll wait a week. Or, his companion, asked to be one of the staff
   * again ('end': living in as she was, hurt) */
  const stay = (dishId: string, w: Hand, act: 'yes' | 'no' | 'end') => {
    const today = dutyDay(ai), r = hired[dishId]?.[w.id]
    if (!r) return
    const name = personName(w, lang), was = bondOf(r.bond)
    const set = (patch: Partial<typeof r>) => setHired((h) => ({ ...h, [dishId]: { ...h[dishId], [w.id]: { ...h[dishId][w.id], ...patch } } }))
    // (item 1960: and how far along it they are, with her answer: all the way, or, just colleagues again, back near its start and nothing more for a while)
    if (act !== 'no') setTies((x) => { const k = pairKey(OWNER, w.id), t = x[k] ?? { n: 0 }; return { ...x, [k]: act === 'yes' ? { ...t, h: READY, r: 3 } : { n: t.n, h: 10, no: today } } })
    if (act === 'end') {
      const bond = Math.max(0, was - 6)
      set({ companion: false, bond, bondLog: bondLogged(r.bondLog, { d: today, k: 'stayEnd', v: bond - was }) })
      moodFor(w.id, 'mad', 3600, { act: 'sorrow', size: 1 })
      talk('staff', tl(lang, `跟${name}說，以後還是當同事就好。${name}：「……嗯，我知道了。」`, `${name}に、これからは同僚として、と伝えた。${name}「……はい、わかりました。」`,
        `Told ${name} it's best they stay colleagues. ${name}: "...All right. I understand."`))
      return
    }
    if (act === 'yes' && !r.lives && !hasRoom(lodgerCount(dishId))) return
    const m = answerStay({ id: w.id, female: w.look.female, years: w.years, bond: was, lives: r.lives, companion: r.companion, compAsk: r.compAsk, compNo: r.compNo }, act === 'yes', today)
    set({ bond: m.bond, lives: m.lives, companion: m.companion, compAsk: undefined, compNo: m.compNo,
      bondLog: bondLogged(r.bondLog, { d: today, k: act === 'yes' ? 'stayYes' : 'stayNo', v: m.bond - was }) })
    moodFor(w.id, act === 'yes' ? 'shy' : 'mad', 4000, act === 'yes' ? { act: 'joy', size: 0.8 } : { act: 'sorrow' })
    talk('staff', act === 'yes'
      ? tl(lang, `答應讓${name}住下來。${name}：「真的可以嗎……謝謝你。那，收店以後我就在樓下陪你。」`, `${name}が住むのを承諾した。${name}「本当に……ありがとう。じゃあ、閉店後は下で一緒にいますね。」`,
        `Said yes to ${name} staying. ${name}: "Really...? Thank you. Then after closing, I'll keep you company downstairs."`)
      : tl(lang, `沒答應${name}住下來的事。${name}：「……是我太突然了，對不起。」（一星期內不會再提）`, `${name}の申し出を断った。${name}「……急すぎましたね、ごめんなさい。」（1週間は言わない）`,
        `Turned down ${name}'s asking to stay. ${name}: "...That was too sudden of me. Sorry." (Won't ask again for a week)`))
  }
  const giveMeal = (dishId: string) => {
    const today = dutyDay(ai)
    const on = staffOf(dishId)
    const cost = MEAL_COST * on.length
    if (outingWait(mealDay, today, MEAL_EVERY) > 0 || !on.length || cash < cost) return
    // (item 1679: a meal out is the staff's, not the kitchen's: booked with their gifts, as the staff's perks)
    book('gift', cost, 'meal')
    setMealDay(today)
    setPairs((p) => outingPairs(p, on.map((w) => w.id), 'meal'))
    setHired((h) => ({ ...h, [dishId]: Object.fromEntries(Object.entries(h[dishId] ?? {}).map(([id, r]) => {
      if (!on.some((w) => w.id === id)) return [id, r]
      const bond = bondAfter(r.bond, 'meal', natureBy(id))
      return [id, { ...r, bond, bondLog: bondLogged(r.bondLog, { d: today, k: 'meal', v: bond - bondOf(r.bond) }) }]
    })) }))
    for (const w of on) moodFor(w.id, 'happy', 4000)
    // (item 1247: a dinner together, 員工聚餐, the owner's treat; item 1679, the owner's 「應該是外出吃」: out after closing, a different
    // place each time, round the four)
    const [zh, ja, en] = MEAL_OUT[today % MEAL_OUT.length]
    talk('owner', tl(lang, `員工聚餐，老闆請客：收店後帶今天上班的大家去${zh}吃一頓（${on.length} 人，${money(cost.toLocaleString('en-US'))}）`,
      `スタッフの食事会、店長のおごり：閉店後、今日のみんなを${ja}へ連れて行った（${on.length}人、${money(cost.toLocaleString('en-US'))}）`,
      `A staff dinner, on the boss: today's crew taken out after closing to ${en} (${on.length}, ${money(cost.toLocaleString('en-US'))})`))
  }
  /** (item 1679, the owner's 「可以增加員工旅遊，有更好的的approve 效果」) a day out for every one hired, on a day the shop's shut: the owner pays,
   * they come back rested (tiredness, its floor and their run of days gone), fonder of him (+14) and of each other (+6 a pair) */
  const giveTrip = (dishId: string) => {
    const today = dutyDay(ai)
    const all = hiredOf(dishId)
    const cost = TRIP_COST * all.length
    if (ai || outingWait(tripDay, today, TRIP_EVERY) > 0 || !all.length || cash < cost) return
    book('gift', cost, 'trip')
    setTripDay(today)
    setPairs((p) => outingPairs(p, all.map((w) => w.id), 'trip'))
    setHired((h) => ({ ...h, [dishId]: Object.fromEntries(Object.entries(h[dishId] ?? {}).map(([id, r]) => {
      if (!all.some((w) => w.id === id)) return [id, r]
      const bond = bondAfter(r.bond, 'trip', natureBy(id))
      return [id, { ...r, fatigue: 0, floor: 0, streak: 0, bond, bondLog: bondLogged(r.bondLog, { d: today, k: 'trip', v: bond - bondOf(r.bond) }) }]
    })) }))
    for (const w of all) moodFor(w.id, 'happy', 6000)
    const [zh, ja, en] = tripDay < 0 ? FIRST_TRIP : TRIP_TO[Math.floor(today / TRIP_EVERY) % TRIP_TO.length]
    talk('owner', tl(lang, `員工旅遊，老闆出錢：全店的人包車去${zh}玩一天，回來大家都很有精神（${all.length} 人，${money(cost.toLocaleString('en-US'))}）`,
      `社員旅行、店長のおごり：店のみんなで貸切バスに乗って${ja}へ日帰り旅行、みんな元気いっぱいで帰ってきた（${all.length}人、${money(cost.toLocaleString('en-US'))}）`,
      `A staff trip, on the boss: the whole crew by hired coach for a day at ${en}, all back full of life (${all.length}, ${money(cost.toLocaleString('en-US'))})`))
  }
  /** a new hand's shift: the one of the two short of this job (A first); (item 1549) at the counter, as its two places go (its cashiers' and the
   * manager's together, game/staff/counterCrew's counterShift): the manager on both where there's room on both */
  const shiftFor = (dishId: string, role: Role, h: typeof hired): Shift => {
    const of = (CANDIDATES[dishId] ?? []).filter((x) => x.role === role && h[dishId]?.[x.id])
    const on = (k: 'A' | 'B') => of.filter((x) => { const s = h[dishId][x.id].shift ?? 'A'; return s === k || s === 'both' }).length
    const short = on('B') < on('A') ? 'B' : 'A'
    if (!atCounter(role)) return short
    const hands = (CANDIDATES[dishId] ?? []).filter((x) => atCounter(x.role) && h[dishId]?.[x.id]).map((x) => ({ role: x.role, shift: h[dishId][x.id].shift }))
    return counterShift(role, hands, short) ?? short
  }
  /** taken on; (item 2029) `lodged`, with a place upstairs there and then, as they'd said they'd like as they came for the job (lodging's lodgeAtHiring): as many as there are beds */
  const hire = (dishId: string, ws: Hand[], lodged = false) => {
    if (lodged) for (const w of ws.slice(0, Math.max(0, DORM_CAP - lodgerCount(dishId)))) {
      const name = personName(w, lang)
      talk('staff', tl(lang, `雇用了${name}，並答應供住二樓。${name}：「謝謝老闆！行李不多，今天就能搬進來。」`, `${name}を住み込みで雇った。${name}「ありがとうございます！荷物は少ないので、今日から入れます。」`,
        `Took on ${name}, with a place upstairs. ${name}: "Thank you, boss! I haven't much, I can move in today."`))
    }
    setHired((h) => hiredWith(h, dishId, ws, lodged))
  }
  const hiredWith = (h: typeof hired, dishId: string, ws: Hand[], lodged: boolean) => {
    const next = { ...h, [dishId]: { ...(h[dishId] ?? {}) } }
    for (const w of ws) next[dishId][w.id] = { fatigue: 0, shift: shiftFor(dishId, w.role, next), ...(lodged && hasRoom(Object.values(next[dishId]).filter((r) => r.lives).length) ? { lives: true } : {}) }
    // (item 1858: their week made out among the rest of the crew's, where their job's short)
    next[dishId] = weekPlanned(next[dishId], handsOf(CANDIDATES[dishId] ?? [], next[dishId]), BOOK_DAYS.days, rotaDay(!!ai), (d) => weatherOf(d).sky, { open: !!ai, only: ws.map((w) => w.id) })
    return next
  }
  /** the kitchen's cooking as the simulation needs it: the owner is the head chef; a hired chef (or, failing that,
   * the sous chef) is the hand that works alongside, and every cook in the kitchen speeds things up */
  const chefOf = (dishId: string): Chef => {
    const all = [...staffOf(dishId, 'chef'), ...staffOf(dishId, 'sous')]
    const cooks = staffOf(dishId, 'chef').length ? staffOf(dishId, 'chef') : staffOf(dishId, 'sous')
    if (!cooks.length) return { ...CHEFS[1], id: 'owner', skill: 0.7, cooks: 1, wagePerHour: staffOf(dishId).reduce((n, w) => n + payOf(dishId, w), 0) }
    // (how able each is today: their fatigue, the deep night, and how they feel for the owner and the shop's air (game/affinity, item 323))
    const best = cooks.map((w) => ({ w, e: effective(w, hired[dishId][w.id].fatigue, LATE.on) * bondPace(hired[dishId][w.id].bond) * ATMOS.pace }))
      .sort((a, b) => b.e - a.e)[0]
    const sp = best.w.speed / 100
    return { id: best.w.id, zh: best.w.zh, ja: best.w.ja, pace: Math.max(0.35, 1.7 - best.e * 0.7 - sp * 0.6),
      // (taken off the fire as it's done: the better the hand, the nearer done to the moment (an unsure one leaves it on to be sure), but
      // never short of it (item 841, the Tester window's: a skilled chef with a gift (genius x1.3, craftsman x1.15) and a good bond came to
      // more than 1, took it off at 0.94 half cooked, set before a customer who wouldn't eat it, and kept there by it for hours))
      pullAt: pullAtOf(best.e), seasonChance: Math.min(1, 0.25 + best.e * 0.8),
      wagePerHour: staffOf(dishId).reduce((n, w) => n + payOf(dishId, w), 0), skill: best.e, cooks: all.length + 1 }
  }
  return { afterWith, atmosNow, bossFatigue, changePay, chefOf, closeStaffPop, gift, giveMeal, giveTrip, hire, hiredNow, lodge, lodgerCount, mealDay, tripDay, pairs, pairsNow, ties, tiesNow, setTies, three, threeNow, setThree, hearts, payOf, praise, rollApplicants, rolls, setBossFatigue, setPairs, setStaffPop, staffPop, stay, treat, urge }
}
export type StaffPart = ReturnType<typeof useStaff>

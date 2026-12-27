import { memo, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useSaid } from '@/ui/kit/speechStore'
import { Typed } from '@/ui/kit/Typed'
import { guestBreath, guestPace } from '@/game/world/speechPace'
import { CALM, calmLeft, canCalm, type CalmKind } from '@/game/guests/calm'
import { useFrame } from '@react-three/fiber'
import { Html } from '@/scene/interact/Html'
import * as THREE from 'three'
import { MoodFace } from '@/ui/art/MoodFace'
import type { Face } from '@/game/guests/guestFace'
import { Glyph, StarIcon } from '@/ui/art/GameIcons'
import { joySound, usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { FolkFigure, folkSpec, GRIP_SIDE, GULPS_AS, type DashHand } from '@/scene/people/FolkFigure'
import { chewHeard } from '@/shops/grill/sounds/chewSound'
import { feelOf } from '@/game/guests/chew'
import { MEALS, toEat, type Meal } from '@/game/guests/meal'
import { moodOf } from '@/scene/people/people'
import type { Lang } from '@/data/i18n'
import { DrinkBottle, DrinkCap } from '@/shops/grill/dining/bottles'
import { DrinkCup } from '@/shops/grill/dining/cups'
import { cupped, sipWayOf } from '@/shops/grill/dining/drinkKinds'
import { CALM_ASK, DRINKS, FUMING, EAT_FEEL, FED, KITCHEN, RICE_SEATS, PAY_REACH, WASH_SPOT, WATER_DISP, kidTreat, type DrinkId } from '@/shops/grill/bar'
import { isChild } from '@/data/guests'
import { unitCost } from '@/game/stock/drinkStock'
import { tl } from '@/data/i18n'
import { PEOPLE_SCALE, STAFF_SCALE } from './fixedSizes'
import { LABEL_STYLE, LABEL_Z } from './labelStyle'
import { FOLK_FIT } from './decorTex'
// (item 1795: a type only, so not an import when it runs (tsconfig's verbatimModuleSyntax keeps `import { type … }` as one): seats.tsx's
// hot updates no longer run this file again)
import type { Shown } from './seats'
import { SIP_S, SOUP_SIP_S } from './service'
import { dashHand } from './condiments'
import { OPENING, capOff, nearOf, openHands, placeOpening } from './uncapping'
import { capIs, opensAtPlace } from '@/game/guests/uncap'
import { parcelHand } from './parcelGift'
import { menuHand } from './barMenus'
import { qrHand } from './qrScan'
import type { PlaceAt } from './seatTrays'
import { HELD_CUP_R, HeldCup, PulledCup } from '@/shops/grill/decor/cupTube'
import { PULL_TUG, TOSS_LET, cupFull, pullTurn, waterBeat } from '@/game/guests/waterErrand'
import { waterLeft } from '@/game/service/waterCups'
import { toastK, toastSipK } from '@/game/guests/motionCues'
import { GULPER, sipShare } from '@/game/guests/gulp'
import { useTvWatching } from '@/shops/grill/roasting/tvRound'
import type { GlyphId } from '@/ui/art/glyphs'
import { money } from '@/data/currency'

/** (item 1933) where the one chewing's mouth is, worked out as each beat's heard */
const MOUTH_AT = new THREE.Vector3()
/** (item 1947) what the mouthful they're at is like between the teeth: what's off the fire as Roasting has it, their rice, or the very dish from the stove */
const feelNow = (m: Meal, id: number) => (m.of === 'rice' ? 'soft' : m.of === 'side' ? feelOf(m.ids[m.dish] ?? '') : EAT_FEEL.get(id) ?? 'tender')

/** the whole line (the owner's: said a piece at a time, each piece ended in …, it looked cut short), wrapping inside the bubble, laid out
 * whole and said a character at a time at their `pace`, stopping `breath` as long after a mark (item 1088, ui/kit/Typed; item 1099: their
 * own way of speaking, by their age and temper) */
// (faded out over its last 0.3 s: `ms`, how long it's up)
function Say({ text, who, heart, ms, pace, breath, low, rare }: { text: string; who: string; heart?: boolean; ms: number; pace: number; breath: number; low?: boolean; rare?: boolean }) {
  return <span className={`g3-bubble g3-say${low ? ' is-mutter' : ''}${rare ? ' is-rare' : ''}`} style={{ '--out': `${Math.max(0, ms - 300)}ms` } as CSSProperties}><b className="say-who">{heart && <i className="say-heart"><Glyph id="heart" size="0.9em" /></i>}{who}</b><Typed text={text} pace={pace} breath={breath} /></span>
}

/** what bursts out of their face as they love it (item 209; game/guests/guestFace's 'love') */
const JOY_BITS = ['heart', 'star', 'heart', 'star', 'heart', 'star'] as const
/** one customer's label over their head (what they're saying, or the dots while they wait; their face once they've eaten; their number): drawn
 * again only when one of those changes. Each is a page of its own (drei's Html renders its children into a root of their own), so drawn again
 * with every redraw of the bar, several times a second, every label was laid out again each time. Their face (item 1560): how their visit's
 * going (game/guests/guestFace), a copy of it each face, so each new one pops in */
export const GuestLabel = memo(function GuestLabel({ id, y, dots, rating, angry, face, partner, name, onEl, lang }: { id: number; y: number
  dots: boolean; rating: number | null; angry: boolean; face: Face | null; partner: boolean; name: string
  onEl: (id: number, el: HTMLElement | null) => void; lang: Lang }) {
  // (what they're saying, read here from ui/speechStore: only this label drawn again as it changes, not the bar, nor the page)
  const say = useSaid(id)
  // (item 1857: up at the TV, not waiting with nothing to do: no dots)
  const atTv = useTvWatching(id)
  const at = useMemo(() => [0, y, 0] as [number, number, number], [y])
  // (loved it (item 209): a burst of hearts and stars out of their face as it shows, and a little bell's ding heard)
  const loved = face === 'love'
  useEffect(() => { if (loved) joySound() }, [loved])
  return (
    <Html position={at} center zIndexRange={LABEL_Z} style={LABEL_STYLE}>
      {/* (item 1221: whose it is, for the bubbles' layout (StaffWords' spreadBubbles): their bubble's tail ends on their own face) */}
      <div className="g3-label" data-who={`g${id}`} ref={(el) => onEl(id, el)}>
        {/* (a bubble only while there's something to say (the owner's): a line, or the dots of waiting to order; their kind over it in
            yellow, no number; nothing at all over someone just sitting there, not even their name) */}
        {say ? <Say key={say.key} text={say.text} who={name} heart={partner} ms={say.ms} low={say.low} rare={say.rare} pace={guestPace(id)} breath={guestBreath(id)} />
          : dots && !atTv && <span className="g3-bubble"><b className="say-who">{partner && <i className="say-heart"><Glyph id="heart" size="0.9em" /></i>}{name}</b>…</span>}
        {face && <MoodFace key={face} face={face} />}
        {rating === null && !angry && <CalmButton id={id} lang={lang} />}
        {loved && (
          <span className="boss-joy guest-joy" aria-hidden="true">
            {JOY_BITS.map((c, i) => <i key={i} className={`is-${c}`} style={{ '--i': i } as CSSProperties}>{c === 'star' ? <StarIcon size={17} /> : <Glyph id="heart" size={17} />}</i>)}
          </span>
        )}
      </div>
    </Html>
  )
})

/** (items 1540, 1550) one waiting on the bench: only what they say, over their head (their word as they sit down to wait, a friend's hello
 * and their talk, a start awake), nothing at all while they say nothing (no dots, no face, no button: they've no stool yet). Their words were
 * said into the log alone before, with no bubble over the bench */
export const BenchSay = memo(function BenchSay({ id, y, name }: { id: number; y: number; name: string }) {
  const say = useSaid(id)
  const at = useMemo(() => [0, y, 0] as [number, number, number], [y])
  if (!say) return null
  return (
    <Html position={at} center zIndexRange={LABEL_Z} style={LABEL_STYLE}>
      <div className="g3-label" data-who={`g${id}`}>
        <Say key={say.key} text={say.text} who={name} ms={say.ms} low={say.low} pace={guestPace(id)} breath={guestBreath(id)} />
      </div>
    </Html>
  )
})

/**
 * (item 348) a customer kept waiting, getting cross (game/calm's canCalm: a third and more of their patience gone): a button by their label
 * to see to them, opening its ways (a word, an apology, a dish on the house), each once; asked of the kitchen (bar's CALM_ASK), done there.
 * Its own little clock (FUMING, what they've been given), so only it is drawn again as those change. A child (item 1293): a drink from the
 * fridge in the dish's place, its price what the one they'd take cost the shop; none of the children's in the fridges, not to be had
 */
// (item 374: drawn again only as its own props or state change: it was with every redraw of the label it's in)
/** (item 1610) the ways to calm a customer, each its picture before its word: a word said, a bubble; an apology, a face with a bead of sweat;
 * a dish on the house, a bowl; a drink, a bottle */
const CALM_ICON: Record<CalmKind, GlyphId> = { greet: 'chat', sorry: 'sorry', side: 'bowl', drink: 'bottle' }
const CalmButton = memo(function CalmButton({ id, lang }: { id: number; lang: Lang }) {
  const [st, setSt] = useState<{ f: number; used: CalmKind[] }>({ f: 0, used: [] })
  const [open, setOpen] = useState(false)
  const kid = isChild(id)
  useEffect(() => {
    const t = window.setInterval(() => {
      const f = FUMING.get(id) ?? 0, used = CALM_ASK.used.get(id) ?? []
      setSt((s) => (Math.abs(s.f - f) < 0.02 && s.used.length === used.length ? s : { f, used }))
    }, 300)
    return () => window.clearInterval(t)
  }, [id])
  const shown = canCalm(st.f, st.used, kid)
  usePanelSound(open && shown)
  useEsc(open && shown, () => setOpen(false))
  if (!shown) return null
  const t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const pct = (k: CalmKind) => Math.round(CALM[k].back * 100)
  // (item 1293: the drink a child'd take, as the fridges stand as the ways are opened)
  const treat = kid && open ? kidTreat(id) : null
  const td = treat ? DRINKS.find((d) => d.id === treat) : undefined, tc = treat ? unitCost(treat) : 0
  // (item 1582: the dish a grown-up'd be given, off tonight's menu as the stock stands as the ways are opened (App's, game/calmSide): which,
  // what it's on the menu for and what it costs the shop; none in stock, greyed and said why. It was edamame at a flat NT$30, not on the menu)
  const side = !kid && open ? CALM_ASK.sideNow?.() ?? null : null
  const label: Record<CalmKind, string> = { greet: t3('招呼', '声かけ', 'A word'), sorry: t3('道歉', 'お詫び', 'Apologise'),
    side: side ? t3(`送${side.names.zh}（成本 ${money(side.cost)}）`, `${side.names.ja}をサービス（原価 ${money(side.cost)}）`, `Give ${side.names.en} (cost ${money(side.cost)})`)
      : t3('送小菜（缺貨）', 'サービス（品切れ）', 'A dish (out of stock)'),
    drink: treat ? t3(`給飲料（成本 ${money(tc)}）`, `ジュース（原価 ${money(tc)}）`, `A drink (cost ${money(tc)})`) : t3('給飲料', 'ジュース', 'A drink') }
  const tip: Record<CalmKind, string> = {
    greet: t3(`跟他說馬上就好：可以多等 ${pct('greet')}%`, `すぐですと声をかける：${pct('greet')}% 長く待てる`, `Tell them it's nearly done: ${pct('greet')}% more patience`),
    sorry: t3(`跟他道歉：可以多等 ${pct('sorry')}%`, `お詫びする：${pct('sorry')}% 長く待てる`, `Apologise: ${pct('sorry')}% more patience`),
    side: side ? t3(`招待一份${side.names.zh}（菜單價 ${money(side.price)}，成本 ${money(side.cost)}）：可以多等 ${pct('side')}%`,
      `${side.names.ja}を一皿サービス（メニュー価格 ${money(side.price)}、原価 ${money(side.cost)}）：${pct('side')}% 長く待てる`,
      `${side.names.en} on the house (menu ${money(side.price)}, cost ${money(side.cost)}): ${pct('side')}% more patience`)
      : t3('今晚菜單上的菜都沒有庫存了，沒有小菜可以送', '今夜のメニューの料理はどれも在庫切れで、サービスできる一品がありません',
        "Nothing on tonight's menu is in stock to give"),
    drink: td ? t3(`請他去冰箱拿一瓶${td.zh}，店裡招待（售價 ${money(td.price)}，成本 ${money(tc)}）：可以多等 ${pct('drink')}%`,
      `冷蔵庫の${td.ja}を一本サービス（売価 ${money(td.price)}、原価 ${money(tc)}）：${pct('drink')}% 長く待てる`,
      `A ${td.en.toLowerCase()} from the fridge on the house (sells for ${money(td.price)}, cost ${money(tc)}): ${pct('drink')}% more patience`)
      : t3('冰箱裡沒有小孩喝的飲料了', '冷蔵庫に子ども向けの飲み物がありません', "There's nothing in the fridges for a child to drink"),
  }
  return (
    <span className="calm">
      <button type="button" className="calm-btn" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}
        title={t3('客人等太久了：安撫他', 'お待たせしすぎ：なだめる', 'Kept waiting too long: calm them')}><Glyph id="heart" size={11} className="is-lead" />{t3('安撫', 'なだめる', 'Calm')}</button>
      {open && calmLeft(st.used, kid).map((k) => (
        <button key={k} type="button" className="calm-opt" title={tip[k]} disabled={(k === 'drink' && !treat) || (k === 'side' && !side)}
          onClick={(e) => { e.stopPropagation(); CALM_ASK.q.push({ id, kind: k }); setOpen(false) }}>
          <Glyph id={CALM_ICON[k]} size={11} className="is-lead" />{label[k]}</button>
      ))}
    </span>
  )
})

/**
 * A seated customer's drink on the bar (its sake cup by it): as much left in it as they've not drunk; the one they sip from (the cup, or the
 * bottle) off the bar while it's up in their hand (FolkFigure's sip)
 */
// (item 1947: a bottle they open themselves (guestbar/uncapping), `opened`: before them as they do, its cap off and laid by it, where a cup would be)
export const SeatDrink = memo(function SeatDrink({ s, id, at, cupAt, clock, level, opened }: { s: Shown; id: DrinkId; at: [number, number, number]
  cupAt: [number, number, number] | null; clock: { current: number }; level: number; opened: boolean }) {
  const bottle = useRef<THREE.Group>(null)
  const cup = useRef<THREE.Group>(null)
  const cap = useRef<THREE.Group>(null)
  const theirs = opensAtPlace(id, cupped(id))
  useFrame(() => {
    const k = s.sipAt === undefined ? -1 : sipShare(toastSipK(clock.current - s.sipAt, SIP_S, !!s.toast))
    const up = k >= 0.2 && k < 0.86
    const sipped = cupAt ? cup.current : bottle.current
    if (sipped && sipped.visible === up) sipped.visible = !up
    if (theirs && bottle.current) placeOpening(s, clock.current, k, id, bottle.current, cap.current)
  })
  return (
    <>
      <group ref={bottle} position={at}><DrinkBottle id={id} wet level={level} open={capIs(id, cupped(id), 'set', opened) !== 'on'} /></group>
      {theirs && opened && <group ref={cap} name="drink-cap" position={OPENING.spots[s.seat]?.cap ?? at}><DrinkCap id={id} /></group>}
      {cupAt && <group ref={cup} position={cupAt}><DrinkCup id={id} level={level > 0.01 ? 0.8 : 0} /></group>}
    </>
  )
}, (a, b) => a.s === b.s && a.id === b.id && a.level === b.level && a.opened === b.opened && a.at.every((v, i) => v === b.at[i]) && (a.cupAt === null) === (b.cupAt === null))

/** (item 1717) a cup of water from the dispenser at a place (where a drink would stand): off the bar while it's up at their mouth (`s`: the
 * one sat there, none once they've gone); (item 1792) as much water in it as is left, lower by each sip as it's set down */
export const SeatCup = memo(function SeatCup({ s, seat, at, clock }: { s?: Shown; seat: number; at: [number, number, number]; clock: { current: number } }) {
  const cup = useRef<THREE.Group>(null)
  const sipK = () => (!s || s.drink || s.sipAt === undefined ? -1 : sipShare(toastSipK(clock.current - s.sipAt, SIP_S, !!s.toast)))
  useFrame(() => {
    const k = sipK(), up = k >= 0.2 && k < 0.86
    if (cup.current && cup.current.visible === up) cup.current.visible = !up
  })
  return <group ref={cup} position={at}><HeldCup full={() => waterLeft(WATER_DISP.atSeat.get(seat)?.left ?? 0, sipK())} /></group>
}, (a, b) => a.s === b.s && a.seat === b.seat && a.at.every((v, i) => v === b.at[i]))

/** (item 1792) up for water at the dispenser: whether the paper cup's in their hand just now (out of the tube once it's tugged free, till it's
 * let go of over the bin; the tube empty, none), and how far over it's turned (mouth down as it came out .. mouth up) */
const cupInHand = (s: Shown) => {
  const run = s.wc?.run
  if (!run?.cup) return false
  const b = waterBeat(s.t, run), t = s.t - b.at
  return b.beat === 'pull' ? t >= PULL_TUG : b.beat === 'toss' ? t < TOSS_LET : b.beat === 'done' ? run.keep : true
}
const cupTurnOf = (s: Shown) => {
  const run = s.wc?.run
  if (s.phase !== 'wcIn' || s.wc?.who !== 'water' || !run) return 1
  const b = waterBeat(s.t, run)
  return b.beat === 'pull' ? pullTurn(s.t - b.at) : 1
}
/** (the same) how full it is: under the tap and drunk off there (cupFull); full on its way back to their place, but from a dry tap; sat with
 * it, what's left of it, `sip` through a sip of it (-1: none) */
const cupFullOf = (s: Shown, sip: number) => (s.phase === 'wcIn' ? (s.wc?.run ? cupFull(s.t, s.wc.run) : 0)
  : s.phase === 'wcBack' ? (s.wc?.run && !s.wc.run.dry ? 1 : 0) : waterLeft(WATER_DISP.atSeat.get(s.seat)?.left ?? 0, sip))
/** (the same) their pose at each beat: held under the tap, pressed for nothing, turned from it to take back; drunk off; else as they stand,
 * a hand put out to the tube, the bin (FolkFigure's reach) */
const WATER_POSE: Partial<Record<string, string>> = { pour: 'Pour', dry: 'Pour', turn: 'Pour', drink: 'Gulp' }

const NEAR_AT = new THREE.Vector3()
/** one customer's figure, moved by the bar's clock each frame (read from the ref: nothing re-renders for it) */
// (drawn again only when what's shown of them changes (their phase, eating or not, the drink in hand, who they turn to, how they're
// getting on), not each time the bar above them redraws, several times a second; `phase` and `drink` are passed only so it notices them)
export const PersonClock = memo(PersonClockImpl)
function PersonClockImpl({ s, water, keepCup, beat, eating, clock, talk, mate, mood, plateOf, drinkOf, soupOf, chopsOf, sideOf, place }: { s: Shown; phase: string; drink?: string
  /** (item 1717) a cup of water from the dispenser at their place, none of the fridge's: theirs to sip; and one in hand to take back to it;
   * (item 1792) at the dispenser, the beat they're at (game/guests/waterErrand) */
  water?: boolean; keepCup?: boolean; beat?: string; eating: boolean; clock: { current: number }
  talk: number; mate?: number; mood: ReturnType<typeof moodOf>; plateOf: (seat: number) => THREE.Vector3 | null; drinkOf: (seat: number, cup: boolean) => THREE.Vector3 | null
  soupOf?: (seat: number) => THREE.Vector3 | null
  /** (item 1565) where a place's chopsticks lie on their rest (the world's matrix of its pair's piece), and what's set there besides their
   * plate that's eaten with them (their rice, a dish from the stove: the world's), for the hand to go to */
  chopsOf?: (seat: number) => THREE.Matrix4 | null
  sideOf?: (seat: number) => THREE.Vector3 | null
  /** (item 1964) their place as the bar has it, for the menu before them */
  place?: (seat: number) => PlaceAt | null
  drunk?: number; opened?: boolean }) {
  // (a drink in hand: carried back from the fridge, or up off the bar for a sip (a sake's cup for it, not its bottle); at the size it stands on
  // the bar (the hand's frame is the figure's, smaller), held round its middle)
  const cup = (!!s.drink && cupped(s.drink)) || (!s.drink && !!water)
  // (item 1529: a toast's sip held as the drink's up for it (game/guests/motionCues))
  const sipK = () => (s.sipAt === undefined ? -1 : sipShare(toastSipK(clock.current - s.sipAt, SIP_S, !!s.toast)))
  const sat = s.phase === 'sit'
  // (item 1947: something to eat before them as it is now, by their meal (game/guests/meal) or just set down: the bar isn't drawn again as a portion is)
  const eats = () => s.phase === 'sit' && (FED.has(s.id) || toEat(MEALS.get(s.id)))
  const dashOut = useMemo<DashHand>(() => ({ out: 0, held: false, tip: 0, at: new THREE.Vector3(), look: new THREE.Vector3() }), [])
  // (and the empty taken along to the fridge for the next one (item 210))
  const refill = s.phase === 'wcGo' && s.wc?.who === 'drink'
  // (item 1931: at it, the very one their hand's going in to, in it from when they have it)
  const atFridge = s.phase === 'wcIn' && s.wc?.who === 'drink', fetched = atFridge ? s.wc?.to?.id : undefined
  // (item 1717: at the water dispenser, a cup in hand: filled under the tap, drunk there, or taken back to their place; there, sipped as a
  // drink is. Item 1792: a paper one, pulled out of the tube on the wall (turned mouth up as it comes down), a step over to the taps with it,
  // drunk there and dropped in the bin beside them (or, nothing coming from the taps, dropped in unused); the tube empty, nothing in hand)
  const atWater = s.phase === 'wcIn' && s.wc?.who === 'water'
  const waterHeld = atWater || (s.phase === 'wcBack' && keepCup) || (sat && water && !s.drink)
  const inHand = waterHeld ? (
    <group scale={1 / (1.1 * STAFF_SCALE * folkSpec(s.id).size)}><group position-y={-0.022}>{atWater ? <PulledCup turn={() => cupTurnOf(s)} full={() => cupFullOf(s, -1)} /> : <HeldCup full={() => cupFullOf(s, sipK())} />}</group></group>
  ) : s.wc && s.wc.who !== 'drink' && !sat ? undefined : fetched || (s.drink && (s.phase === 'wcBack' || sat || refill)) ? (
    <group scale={1 / (1.1 * STAFF_SCALE * folkSpec(s.id).size)}>
      <group position-y={cup && sat ? (s.drink === 'beer' ? -0.04 : -0.012) : -0.07}>{cup && sat ? <DrinkCup id={s.drink!} level={0.8} /> : <DrinkBottle id={fetched ?? (s.drink as DrinkId)} wet level={fetched ? 1 : 1 - (s.drunk ?? 0)}
        // (item 1947: its cap off as they drink from it; and a beer's, opened by the fridge, on its way back)
        open={!fetched && capIs(s.drink!, cupped(s.drink!), sat ? 'set' : refill ? 'again' : 'carried', capOff(s)) !== 'on'} />}</group>
    </group>
  ) : undefined
  // (their own boundary: a customer still loading shows nothing a moment, never blanks the shop round them)
  return <Suspense fallback={null}><FolkFigure id={s.id} eating={eating} eats={eats} walking={s.phase !== 'sit' && !s.wcSit} still={() => !!s.still} sat={() => s.phase === 'sit' || !!s.wcSit} clock={clock} talk={talk} partner={mate} gassho={() => s.gassho ?? -1} mood={mood}
    toast={() => (s.phase === 'sit' && s.toast && s.sipAt !== undefined ? toastK(clock.current - s.sipAt, SIP_S) : -1)}
    gear={() => s.gearAt ?? null} gearScale={1 / (FOLK_FIT * folkSpec(s.id).size * PEOPLE_SCALE)}
    fade={() => s.fade ?? 1} slippers={() => s.slippers ?? true} pose={atFridge ? 'Fetch' : atWater ? WATER_POSE[beat ?? ''] : s.phase === 'wcWash' ? 'Wash' : s.phase === 'sit' && s.wipeAt && !s.gave && !s.again && !((s.stretchAt ?? -1) >= 0) ? 'Wipe' : undefined} fit={FOLK_FIT}
    washAt={() => (s.phase === 'wcWash' && (s.wc?.who === 'm' || s.wc?.who === 'f') ? WASH_SPOT[s.wc.who] : null)}
    // (item 1138: and their first second sat again (their clock begins again as they sit down from the toilet or the fridge): their figure's
    // `walking` is told at its next drawing, a frame or two on, and what they'd left by the stool was taken up into their hand that while;
    // kept where it lay, which is where sitting puts it)
    away={() => s.phase === 'wcGo' || s.phase === 'wcIn' || s.phase === 'wcWash' || s.phase === 'wcBack' || (s.phase === 'sit' && s.t < 1)}
    held={inHand} heldShown={() => (s.phase === 'wcIn' && (s.wc?.who === 'water' ? cupInHand(s) : !!s.wc?.got)) || s.phase === 'wcBack' || (s.phase === 'wcGo' && s.wc?.who === 'drink') || (sipK() >= 0.2 && sipK() < 0.86)} cup={cup} sipWay={s.drink ? sipWayOf(s.drink as DrinkId) : 'cup'}
    gulpK={() => { const r = atWater && beat === 'drink' && s.wc?.run ? waterBeat(s.t, s.wc.run) : null; return r?.beat === 'drink' ? r.k : -1 }}
    // (item 1792: a cup of water by its side: open, looked down into, the hand was in the middle of it)
    heldBy={waterHeld ? GRIP_SIDE + HELD_CUP_R / (STAFF_SCALE * folkSpec(s.id).size) : 0}
    // (item 1947: their meal, a mouthful at a time (game/guests/meal): their hand, their jaw and what's on the plate all by its clock)
    sip={() => (s.phase === 'sit' && (s.drink || water) ? sipK() : -1)} drinkAt={() => (s.drink ? (s.capFront && sipK() < 0.5 ? nearOf(s.seat, NEAR_AT) : null) ?? drinkOf(s.seat, cup) : water ? drinkOf(s.seat, false) : null)} meal={() => MEALS.get(s.id)}
    // (item 1933: what their mouthful's like, the dish off the grill's as Roasting has it, else their rice's or the stove's dish's; and each beat of it heard)
    feel={() => { const m = MEALS.get(s.id); return m ? feelNow(m, s.id) : FED.has(s.id) ? EAT_FEEL.get(s.id) ?? 'tender' : RICE_SEATS.has(s.seat) ? 'soft' : feelOf(KITCHEN.seats.get(s.seat)?.[0] ?? '') }}
    chew={(beat, feel, head) => chewHeard(s.id, beat, feel, head.getWorldPosition(MOUTH_AT), GULPER[GULPS_AS[folkSpec(s.id).face]].low)}
    // (item 1979: or both hands on their present for the owner; item 1947: or on their bottle, opening it)
    // (item 1957: or their phone, held to the card at their place; item 1964: or the menu before them)
    dash={() => (s.phase === 'sit' ? parcelHand(s.id, clock.current) ?? openHands(s, clock.current, folkSpec(s.id).size) ?? qrHand(s.id, clock.current, dashOut) ?? (s.menu ? menuHand(s.seat, () => place?.(s.seat) ?? null, clock.current, dashOut) : null) ?? dashHand(s.id, clock.current, dashOut) : null)}
    soup={() => (s.phase === 'sit' && s.soupSipAt !== undefined ? (clock.current - s.soupSipAt) / SOUP_SIP_S : -1)} soupAt={() => soupOf?.(s.seat) ?? null}
    soupKey={s.phase === 'sit' ? `soup:${s.seat}` : undefined} fume={() => FUMING.get(s.id) ?? 0}
    // (item 1565: the chopsticks to what they're eating: the plate off the grill; else their rice or a dish from the stove; and taken up off
    // their place's rest and laid back on it)
    plate={() => (s.phase !== 'sit' ? null : FED.has(s.id) || !eats() ? plateOf(s.seat) : sideOf?.(s.seat) ?? plateOf(s.seat))}
    chops={chopsOf ? () => (s.phase === 'sit' ? chopsOf(s.seat) : null) : undefined}
    // (item 1744: or down to a cat out on the street, crouched by it, its head and along its back: guestbar/guestCat; item 1792: or up to the
    // paper cups' tube on the wall, or out over the bin's mouth)
    reach={() => (PAY_REACH.id === s.id ? PAY_REACH.k : s.petK || s.cupK || 0)}
    reachAt={() => (PAY_REACH.id === s.id ? PAY_REACH.at : s.petK ? s.petHand ?? null : s.cupK ? s.cupAt ?? null : null)}
    reachLong={() => !!s.fan && PAY_REACH.id !== s.id} reachEasy={() => PAY_REACH.id === s.id}
    reachHand={(v) => { if (PAY_REACH.id === s.id) { PAY_REACH.hand.copy(v); PAY_REACH.handAt = performance.now(); PAY_REACH.follow?.(v) } }}
    // (item 1356: a nod with their thanks, their change taken up off the tray: the head alone, the till's top as high as their heads)
    nod={() => (PAY_REACH.nodId === s.id ? PAY_REACH.nod : 0)}
    // (item 1463: bowed to their cubby at the shoe cupboard, the way they face)
    stoop={() => s.stoop ?? 0} /></Suspense>
}

// Over the head of a customer kept waiting: the button to see to them and its ways (item 348), and, one of them pressed, how it's going (item 2023, the owner's, 2026-12-27:
// 「這邊給個回饋感不夠，如果送小菜會真的有人料理有人端去送。」): the one pressed goes down and lights, the others fold away, and in their place a strip of its steps, each lit as it's really
// come to (calmRun: made, carried, set before them; gone over to, bowed to), with the ring of their patience filling up again as it's given back. Pointed at, who's at it.
import { Fragment, memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import { CALM_AWAY, CALM_BY, CALM_STEP } from '@/data/calmLines'
import { money } from '@/data/currency'
import { isChild } from '@/data/guests'
import { CALM, calmLeft, canCalm, type CalmKind } from '@/game/guests/calm'
import { CALM_STEPS } from '@/game/guests/calmServe'
import { unitCost } from '@/game/stock/drinkStock'
import { SPEAKERS } from '@/game/world/shopState'
import { Glyph } from '@/ui/art/GameIcons'
import type { GlyphId } from '@/ui/art/glyphs'
import { usePanelSound } from '@/ui/kit/uiSound'
import { useEsc } from '@/ui/kit/useEsc'
import { CALM_ASK, DRINKS, FUMING, kidTreat } from '@/shops/grill/bar'
import { noSideFor, pressCalm, sideFor, useCalmRun, type CalmRun } from './calmRun'

/** (item 1610) the ways to calm a customer, each its picture before its word: a word said, a bubble; an apology, a face with a bead of sweat;
 * a dish on the house, a bowl; a drink, a bottle */
const CALM_ICON: Record<CalmKind, GlyphId> = { greet: 'chat', sorry: 'sorry', side: 'bowl', drink: 'bottle' }
/** (ms) the one pressed seen going down, the others folding, before its strip's in their place (welcome.css's .calm-opt the same) */
const FOLD_MS = 170

/** how much of their patience is left, round what's in the middle: red down to a third of it, orange to two, green over that; `was`, what was left till some was given back: filled up from there
 * (welcome.css's calm-fill, each time it's a new one) */
function Ring({ left, icon, was = left }: { left: number; icon: GlyphId; was?: number }) {
  return (
    <span className={`calm-ring ${left > 0.66 ? 'is-high' : left > 0.33 ? 'is-mid' : 'is-low'}`} style={{ '--gone': 1 - left, '--was': 1 - was } as CSSProperties}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" /><circle cx="10" cy="10" r="8" pathLength={1} /></svg>
      <Glyph id={icon} size={9} />
    </span>
  )
}

/** one being seen to: the ring of their patience, then its steps, what's done, now and still to come; a word's but the one, so who's saying it */
function Strip({ run, lang, left }: { run: CalmRun; lang: Lang; left: number }) {
  const steps = CALM_STEPS[run.kind], now = steps[run.step], done = run.doneAt > 0
  const who = run.by && run.by !== 'self' ? SPEAKERS.get(run.by) ?? '' : '', dish = run.names?.[lang] ?? ''
  return (
    <span className={done ? 'calm-strip is-done' : 'calm-strip'} title={run.away ? CALM_AWAY[lang][1] : CALM_BY[lang][now](who, dish)}>
      <Ring key={`ring${run.gaveAt}`} left={left} was={run.gave > 0 ? 1 - run.was : left} icon={run.kind === 'side' || run.kind === 'drink' ? CALM_ICON[run.kind] : 'heart'} />
      {steps.map((s, i) => {
        const was = done || i < run.step
        return (
          <Fragment key={s}>
            {i > 0 && <Glyph id="chevR" size={7} className="calm-to" />}
            <b className={was ? 'is-was' : i === run.step ? 'is-now' : undefined}>{was && <Glyph id="check" size={9} />}
              {s === 'word' && !done && who ? CALM_BY[lang].word(who.split(' ')[0], '') : s === 'walk' && run.away ? CALM_AWAY[lang][0] : CALM_STEP[lang][s]}</b>
          </Fragment>
        )
      })}
      {/* (what came back, up off the ring and away; with nothing to give back any more (the first of their food had), a heart as it's done) */}
      {run.gave > 0 ? <i key={`plus${run.gaveAt}`} className="calm-plus">+{Math.round(run.gave * 100)}%</i>
        : done && <i className="calm-plus"><Glyph id="heart" size={13} /></i>}
    </span>
  )
}

/**
 * (item 348) a customer kept waiting, getting cross (game/calm's canCalm: a third and more of their patience gone): a button by their label
 * to see to them, opening its ways (a word, an apology, a dish on the house), each once; asked of the shop (calmRun's pressCalm), done there.
 * Its own little clock (FUMING, what they've been given), so only it is drawn again as those change. A child (item 1293): a drink from the
 * fridge in the dish's place, its price what the one they'd take cost the shop; none of the children's in the fridges, not to be had.
 * (Item 2023: `waiting`, whether there's anything to calm them for; one being seen to shows how it's going whether or no)
 */
// (item 374: drawn again only as its own props or state change: it was with every redraw of the label it's in)
export const CalmButton = memo(function CalmButton({ id, lang, waiting }: { id: number; lang: Lang; waiting: boolean }) {
  const [st, setSt] = useState<{ f: number; used: CalmKind[] }>({ f: 0, used: [] })
  const [open, setOpen] = useState(false)
  /** the one just pressed, and the ways as they stood then */
  const [picked, setPicked] = useState<{ kind: CalmKind; ways: { kind: CalmKind; label: string }[] } | null>(null)
  const folds = useRef(0)
  const run = useCalmRun(id)
  const kid = isChild(id)
  useEffect(() => {
    const t = window.setInterval(() => {
      const f = FUMING.get(id) ?? 0, used = CALM_ASK.used.get(id) ?? []
      setSt((s) => (Math.abs(s.f - f) < 0.02 && s.used.length === used.length ? s : { f, used }))
    }, 300)
    return () => { window.clearInterval(t); window.clearTimeout(folds.current) }
  }, [id])
  const shown = waiting && !run && canCalm(st.f, st.used, kid)
  usePanelSound(open && shown)
  useEsc(open && shown, () => setOpen(false))
  // (theirs as it is this moment, given back since the clock last looked)
  const left = 1 - (run ? FUMING.get(id) ?? 0 : st.f)
  if (picked) return (
    <span className="calm">
      <span className="calm-btn is-off" aria-hidden="true"><Ring left={left} icon="heart" /></span>
      {picked.ways.map((w) => (
        <span key={w.kind} className={w.kind === picked.kind ? 'calm-opt is-picked' : 'calm-opt is-off'}><Glyph id={CALM_ICON[w.kind]} size={11} className="is-lead" />{w.label}</span>
      ))}
    </span>
  )
  if (run) return <span className="calm"><Strip run={run} lang={lang} left={left} /></span>
  if (!shown) return null
  const t3 = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const pct = (k: CalmKind) => Math.round(CALM[k].back * 100)
  // (item 1293: the drink a child'd take, as the fridges stand as the ways are opened)
  const treat = kid && open ? kidTreat(id) : null
  const td = treat ? DRINKS.find((d) => d.id === treat) : undefined, tc = treat ? unitCost(treat) : 0
  // (item 1582: the dish a grown-up'd be given, off tonight's menu as the stock stands as the ways are opened (App's, game/calmSide): which,
  // what it's on the menu for and what it costs the shop; none in stock, greyed and said why. It was edamame at a flat NT$30, not on the menu)
  // (item 2023: which of the reasons (calmSide's NoSide): with nothing on the menu to give, out of stock sent them off to order more of what they'd got)
  const side = !kid && open ? sideFor(id) : null, none = !kid && open && !side ? noSideFor(id) : 'stock'
  const label: Record<CalmKind, string> = { greet: t3('招呼', '声かけ', 'A word'), sorry: t3('道歉', 'お詫び', 'Apologise'),
    side: side ? t3(`送${side.names.zh}（成本 ${money(side.cost)}）`, `${side.names.ja}をサービス（原価 ${money(side.cost)}）`, `Give ${side.names.en} (cost ${money(side.cost)})`)
      : none === 'menu' ? t3('菜單上沒有小菜', 'メニューに小鉢なし', 'No side dishes on the menu') : none === 'pot' ? t3('味噌湯還沒好', '味噌汁は準備中', 'Miso soup not ready')
        : t3('送小菜（缺貨）', 'サービス（品切れ）', 'A dish (out of stock)'),
    drink: treat ? t3(`給飲料（成本 ${money(tc)}）`, `ジュース（原価 ${money(tc)}）`, `A drink (cost ${money(tc)})`) : t3('給飲料', 'ジュース', 'A drink') }
  const tip: Record<CalmKind, string> = {
    greet: t3(`店裡的人跟他說馬上就好：可以多等 ${pct('greet')}%`, `お店の者がすぐですと声をかける：${pct('greet')}% 長く待てる`, `Someone tells them it's nearly done: ${pct('greet')}% more patience`),
    sorry: t3(`有人過去鞠躬道歉：可以多等 ${pct('sorry')}%`, `席まで行ってお詫びする：${pct('sorry')}% 長く待てる`, `Someone goes over to apologise: ${pct('sorry')}% more patience`),
    side: side ? t3(`廚房馬上做一份${side.names.zh}，外場端給他（菜單價 ${money(side.price)}，成本 ${money(side.cost)}）：答應時和端到時各多等 ${pct('side') / 2}%`,
      `すぐに${side.names.ja}を作ってお出しする（メニュー価格 ${money(side.price)}、原価 ${money(side.cost)}）：約束した時とお出しした時に各 ${pct('side') / 2}% 長く待てる`,
      `${side.names.en} made now and brought to them (menu ${money(side.price)}, cost ${money(side.cost)}): ${pct('side') / 2}% more patience when promised, and again when served`)
      : none === 'menu' ? t3('菜單放上毛豆、冷豆腐、漬物或味噌湯，就能送給久等的客人', 'メニューに枝豆、冷奴、お新香か味噌汁を載せると、お待たせしたお客さんにサービスできます',
        'Put edamame, chilled tofu, pickles or miso soup on the menu to have something to give')
      : none === 'pot' ? t3('鍋裡的味噌湯還沒煮好，煮好就能送', '味噌汁がまだ温まっていません。できたらサービスできます', "The miso soup isn't hot yet; once it is, it can be given")
      : t3('今晚菜單上現做的菜和湯都沒有庫存了，沒有小菜可以送', '今夜のメニューですぐ作れる料理も汁物も在庫切れで、サービスできる一品がありません',
        "Nothing on tonight's menu that can be made at once is in stock to give"),
    drink: td ? t3(`請他去冰箱拿一瓶${td.zh}，店裡招待（售價 ${money(td.price)}，成本 ${money(tc)}）：可以多等 ${pct('drink')}%`,
      `冷蔵庫の${td.ja}を一本サービス（売価 ${money(td.price)}、原価 ${money(tc)}）：${pct('drink')}% 長く待てる`,
      `A ${td.en.toLowerCase()} from the fridge on the house (sells for ${money(td.price)}, cost ${money(tc)}): ${pct('drink')}% more patience`)
      : t3('冰箱裡沒有小孩喝的飲料了', '冷蔵庫に子ども向けの飲み物がありません', "There's nothing in the fridges for a child to drink"),
  }
  const ways = open ? calmLeft(st.used, kid) : []
  const press = (kind: CalmKind) => {
    if (!pressCalm(id, kind)) return
    setPicked({ kind, ways: ways.map((k) => ({ kind: k, label: label[k] })) })
    setOpen(false)
    folds.current = window.setTimeout(() => setPicked(null), FOLD_MS)
  }
  return (
    <span className="calm">
      <button type="button" className="calm-btn" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o) }}
        title={t3('客人等太久了：安撫他', 'お待たせしすぎ：なだめる', 'Kept waiting too long: calm them')}><Ring left={left} icon="heart" />{t3('安撫', 'なだめる', 'Calm')}</button>
      {ways.map((k) => (
        <button key={k} type="button" className="calm-opt" title={tip[k]} disabled={(k === 'drink' && !treat) || (k === 'side' && !side)}
          onClick={(e) => { e.stopPropagation(); press(k) }}>
          <Glyph id={CALM_ICON[k]} size={11} className="is-lead" />{label[k]}</button>
      ))}
    </span>
  )
})

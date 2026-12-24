import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from '@/data/i18n'
import { tl } from '@/data/i18n'
import { GUIDE_DOTS, cardAside, dotOf, guideLight, guideStep, type GuideMark, type GuideState, type GuideStep } from '@/game/play/firstDay'
import { Spotlight } from './Spotlight'
import { FitLine } from '@/ui/kit/FitLine'
import { Glyph } from '@/ui/art/GameIcons'
import { usePanelSound } from '@/ui/kit/uiSound'
import { money } from '@/data/currency'

/**
 * The first day's guide (item 175, the owner's: someone who doesn't care for games should want to play on once they see it): a little
 * card at the foot of the screen, one short line at a time, on the quickest way to the first customer; what to click next is lit, all
 * else dark (Spotlight, item 1841), the deepest of the way to it the pointer can reach (the fridge, then its fill-up button; the money,
 * then the staff tab, then hire all...: game/firstDay's guideLight).
 * Each step's worked out from the shop as it is (game/firstDay), so what's done by other ways is passed over. Skipped or finished, it's
 * kept as done (game/firstDay's GUIDE_KEY).
 */
type Props = {
  lang: Lang
  /** how the shop is now (the guide's own two: whether its first and last lines have been read, it keeps itself) */
  shop: Omit<GuideState, 'introSeen' | 'outroSeen'>
  /** the first day's takings so far, for the first sale's line */
  takings: number
  /** the clock moved on to opening time (it's early, all else ready) */
  onSkipTime: () => void
  /** finished, or skipped */
  onDone: () => void
}

/** where each thing the guide lights is on the page (by its own name where it has one: the kitchen's pages were three once, and "the third
 * button" lit nothing from item 1166 on) */
const MARKS: Record<GuideMark, string> = {
  fridge: '.fridge-toggle', fillUp: '.tally-restock.is-full',
  money: '.money-chip', staffTab: '.ofc-tabs [data-tab=staff]', hireAll: '.ofc-hireall',
  kitchenTab: '.ofc-tabs [data-tab=book]', chefPage: '.nb-views [data-view=chef]', makeMenu: '.nb-chef-acts button:first-child',
  shopSwitch: '.ai-toggle', closePanel: '.panel-x',
}

/** one the pointer can reach at its middle: on the screen, not scrolled out of its panel, nothing over it (but the guide's own card, which
 * gets out of its way) */
const reached = (m: GuideMark) => {
  for (const e of document.querySelectorAll<HTMLButtonElement>(MARKS[m])) {
    const b = e.getBoundingClientRect()
    if (b.width < 2 || b.height < 2 || e.disabled) continue
    const top = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).find((x) => !x.closest('.guide-card'))
    if (top && e.contains(top)) return e
  }
  return null
}

/** the card's place over the foot of the screen (px, styles/welcome.css's .guide-card) */
const FOOT = 18

export function FirstDayGuide({ lang, shop, takings, onSkipTime, onDone }: Props) {
  const [introSeen, setIntroSeen] = useState(false)
  const [outroSeen, setOutroSeen] = useState(false)
  const step = guideStep({ ...shop, introSeen, outroSeen })
  const open = step !== 'done'
  usePanelSound(open)
  // (finished: kept, the card gone)
  useEffect(() => { if (step === 'done') onDone() }, [step, onDone])
  const find = useCallback(() => {
    const lit = guideLight(step, (m) => !!reached(m))
    return lit === 'none' ? null : lit === 'card' ? 'all' : reached(lit)
  }, [step])
  // (the card over the dark while there is one, and at the top of the screen while what's lit is where it stands)
  const card = useRef<HTMLDivElement>(null)
  const [dark, setDark] = useState(false)
  const [aside, setAside] = useState(false)
  const onAt = useCallback((at: DOMRect | 'all' | null) => {
    const c = card.current, lit = at === 'all' ? null : at
    setDark(at !== null)
    if (!c) return
    const w = c.offsetWidth, left = (innerWidth - w) / 2
    setAside(cardAside(lit, { left, right: left + w, top: innerHeight - FOOT - c.offsetHeight, bottom: innerHeight - FOOT }))
  }, [])
  if (!open) return null
  const t = (zh: string, ja: string, en: string) => tl(lang, zh, ja, en)
  const sum = money(takings)
  const line: Record<Exclude<GuideStep, 'done'>, [string, string]> = {
    intro: [t('歡迎來到你的烤魚店！', '焼き魚屋へようこそ！', 'Welcome to your grilled fish shop!'),
      t('你是這裡的老闆。先讓第一位客人上門吧，跟著發亮的地方點就好。', 'あなたが店主。まず最初のお客さんを迎えよう。光るところを押すだけ。',
        "You run this place. Let's get your first customer in: just click what glows.")],
    stock: [t('先進貨', 'まず仕入れ', 'Stock up first'),
      t('點發亮的冰箱，再按「補滿」', '光る冷蔵庫を押して「満タン」', 'Click the glowing fridge, then "Fill up"')],
    hire: [t('找人來幫忙', '人を雇おう', 'Hire some help'),
      t('依序點發亮的地方：錢、人事、「一鍵徵人」', '光るところを順に：お金、人事、「おまかせ採用」', 'Click what glows in turn: money, Staff, then "Hire all"')],
    menu: [t('請二廚做一份菜單', '二番手にメニューを頼もう', 'Have your cook make a menu'),
      t('依序點：廚房、料理研製、「一鍵生成菜單 40 道」', '順に：厨房、料理研究、「メニュー40品おまかせ」', 'In turn: Kitchen, Test kitchen, then "Make a 40-dish menu"')],
    wait: [t('都準備好了，16:30 開店', '準備完了、開店は 16:30', 'All set: the shop opens at 16:30'),
      t('不想等的話，按下面的按鈕直接到傍晚', '待ちたくなければ、下のボタンで夕方へ', "Don't want to wait? Skip to the evening below")],
    open: [t('開店！', '開店！', 'Open up!'),
      t('按右上角發亮的按鈕開店，客人就會上門', '右上の光るボタンで開店、お客さんが来る', 'Click the glowing button top right to open')],
    firstSale: [t('開店了，客人快來了', '開店、お客さんがもうすぐ', "You're open: customers are on their way"),
      t('看他們入座、點菜、吃完到櫃檯付錢', '席について、注文して、食べてレジで払う', 'Watch them sit, order, eat and pay at the till')],
    outro: [t(`第一筆收入 ${sum}！`, `初めての売上 ${sum}！`, `Your first takings: ${sum}!`),
      t('之後每天傍晚開店；想自己烤魚，按 2 到灶台', 'これから毎日夕方に開店。自分で焼くなら 2 で炉端へ', 'Open every evening; to grill yourself, press 2 for the hearth')],
  }
  const [title, hint] = line[step]
  const dot = dotOf(step)
  return (<>
    <Spotlight find={find} onAt={onAt} />
    <div ref={card} className={`guide-card is-${step}${dark ? ' is-over' : ''}${aside ? ' is-aside' : ''}`} role="status" aria-live="polite">
      <div className="guide-dots" aria-hidden="true">
        {GUIDE_DOTS.map((d, i) => <span key={d} className={i < dot ? 'is-done' : i === dot ? 'is-now' : ''} />)}
      </div>
      <FitLine className="guide-title">{title}</FitLine>
      <FitLine className="guide-hint">{hint}</FitLine>
      <div className="guide-acts">
        {step === 'intro' && <button type="button" className="guide-go" onClick={() => setIntroSeen(true)}>{t('開始', '始める', 'Start')}<Glyph id="arrowR" size="0.9em" /></button>}
        {step === 'wait' && <button type="button" className="guide-go" onClick={onSkipTime}>{t('直接到 16:30', '16:30 へ進む', 'Skip to 16:30')}<Glyph id="fast" size="0.9em" /></button>}
        {step === 'outro' && <button type="button" className="guide-go" onClick={() => setOutroSeen(true)}>{t('好', 'はい', 'OK')}<Glyph id="check" size="0.9em" /></button>}
        {step !== 'outro' && <button type="button" className="guide-skip" onClick={onDone}><Glyph id="skip" size={11} className="is-lead" />{t('略過引導', 'ガイドを閉じる', 'Skip the guide')}</button>}
      </div>
    </div>
  </>)
}

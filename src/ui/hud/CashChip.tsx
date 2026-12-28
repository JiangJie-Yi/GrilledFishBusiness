import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { coinSound, tabSound } from '@/ui/kit/uiSound'
import { tl, type Lang } from '@/data/i18n'
import { pickCurrency, useCurrency } from '@/ui/kit/currency'
import { debtTone } from '@/game/money/debt'
import { TillGlyph } from '@/ui/panels/TillPanel'
import { CURRENCIES, SYMBOL, money, moneyFigure, type Currency } from '@/data/currency'

/**
 * The cash, top right (item 209, the owner's, 2026-11-16: 「我要讓這遊戲看起來覺得好玩」): money coming in is seen coming in: the figure counts
 * up to it over a moment rather than jumping, bobbing as it does, a coin's ping heard, and what came in floats up out of it (+NT$…); money
 * going out counts down to it, the figure dipping red, and what went out falls away under it in red (−NT$…): (item 1749, the owner's
 * 「扣錢這回饋，統一應由上方」) every sum paid out told here, the stock panel's buttons no longer each raising their own (ui/kit/spend);
 * paid out again within LOSS_MERGE_MS, the one figure adds up rather than a pile of them. Its figure written straight into its text as it counts (item 374: drawn again by React
 * each frame of a count, forty times a count, some five times a second at the busiest), not the page nor the chip. A click opens the ledger (App's), as it did.
 * (item 366: the till's chip beside it, one capsule with it: what's in the register's drawer, counting up as cash customers pay, a click
 * opening the till's own panel (ui/TillPanel))
 */
/** the currencies' names, for the symbol's hint (item 1756) */
const CUR_NAMES: Record<Currency, [string, string, string]> = {
  NTD: ['新台幣', '台湾ドル', 'Taiwan dollar'], JPY: ['日圓', '日本円', 'Japanese yen'], USD: ['美元', '米ドル', 'US dollar'],
}
/** (item 1749) sums paid out this close together (ms) shown as one: a run of clicks on a buy button */
const LOSS_MERGE_MS = 700

export const CashChip = memo(function CashChip({ cash, held, title, open, onClick, tillRead, tillOpen = false, onTill, tillTitle = '', lang }: { cash: number; title: string; lang: Lang
  /** (item 1977) what's to be paid for stock handed over to be ordered, said on a tag at its foot till it's rung in and paid */
  held?: string
  open: boolean; onClick: () => void
  /** what's in the till's drawer (read a few times a second), whether its panel's open, opening it */
  tillRead?: () => number; tillOpen?: boolean; onTill?: () => void; tillTitle?: string }) {
  const shown = useRef(cash)
  // (item 1756, the owner's 「請直接點選數字前的單位做切換即可」: the symbol before the figure is the currency's switch, a click the next of
  // the three (NT$, ¥, US$) and round again; the figure itself opens the ledger as before. Item 1738's list by the clock is gone)
  const cur = useCurrency()
  const next = CURRENCIES[(CURRENCIES.indexOf(cur) + 1) % CURRENCIES.length]
  const curTitle = tl(lang, `顯示的貨幣：${CUR_NAMES[cur][0]}（點一下換成${CUR_NAMES[next][0]}）`, `表示する通貨：${CUR_NAMES[cur][1]}（クリックで${CUR_NAMES[next][1]}に）`,
    `Currency shown: ${CUR_NAMES[cur][2]} (click for ${CUR_NAMES[next][2]})`)
  const flip = (e: { stopPropagation: () => void; preventDefault: () => void }) => { e.stopPropagation(); e.preventDefault(); pickCurrency(next); tabSound() }
  const num = useRef<HTMLSpanElement>(null), chip = useRef<HTMLButtonElement>(null)
  // (item 1363: in the red, its figure light red, and deep red from NT$-10,000 (game/money/debt): by the figure shown, as it counts)
  const paint = (v: number) => {
    shown.current = v
    if (num.current) num.current.textContent = moneyFigure(v)
    const tone = debtTone(v), c = chip.current
    if (c && (c.dataset.debt ?? null) !== tone) { if (tone) c.dataset.debt = tone; else delete c.dataset.debt }
  }
  // (and after every redraw: the figure's span is a new one each time a sum comes in, for its bob)
  useLayoutEffect(() => { paint(shown.current) })
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null)
  const [loss, setLoss] = useState<{ n: number; key: number } | null>(null)
  const was = useRef(cash)
  const raf = useRef(0)
  useEffect(() => {
    const from = was.current, to = cash
    was.current = cash
    if (Math.round(from) === Math.round(to)) { paint(to); return }
    // (a coin's worth or more come in: told; paid out (item 1749): told too, in red, a quick run of buys one sum (its sound the buy's own))
    if (to - from >= 1) { setGain({ n: Math.round(to - from), key: performance.now() }); coinSound() }
    else if (from - to >= 1) {
      const now = performance.now(), n = Math.round(from - to)
      setLoss((l) => ({ n: l && now - l.key < LOSS_MERGE_MS ? l.n + n : n, key: now }))
    }
    const t0 = performance.now(), dur = 650
    cancelAnimationFrame(raf.current)
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - (1 - k) ** 3
      paint(from + (to - from) * e)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cash])
  // (the float gone once it's risen and faded)
  useEffect(() => {
    if (!gain) return
    const t = window.setTimeout(() => setGain(null), 1500)
    return () => window.clearTimeout(t)
  }, [gain])
  useEffect(() => {
    if (!loss) return
    const t = window.setTimeout(() => setLoss(null), 1500)
    return () => window.clearTimeout(t)
  }, [loss])
  return (
    <div className="cash-pair">
      {tillRead && onTill && <TillChip read={tillRead} open={tillOpen} onClick={onTill} title={tillTitle} />}
      <button ref={chip} type="button" className="money-chip" onClick={onClick} aria-expanded={open} title={title}>
        {/* (each its own key: the figure drawn afresh for its bob, the float for its rise, at each sum come in) */}
        <b key={`sum-${gain?.key ?? 0}-${loss?.key ?? 0}`} className={`money${gain ? ' is-up' : loss ? ' is-down' : ''}`}><small className="money-cur" role="button" tabIndex={0} title={curTitle} aria-label={curTitle} onClick={flip}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') flip(e) }}>{SYMBOL[cur]}</small><span ref={num} /></b>
        {gain && <span key={`in-${gain.key}`} className="cash-up" aria-hidden="true">+{money(gain.n)}</span>}
        {loss && <span key={`out-${loss.key}`} className="cash-up is-out" aria-hidden="true">−{money(loss.n)}</span>}
        {held && <span className="cash-held">{held}</span>}
      </button>
    </div>
  )
})

/** the till's chip (item 366): the register drawn small and what's in its drawer, counting up as cash comes in (what came in rising out of
 * it in the coins' gold), counting down as it's taken out; read from the room a few times a second, drawn again only as it changes */
const TillChip = memo(function TillChip({ read, open, onClick, title }: { read: () => number; open: boolean; onClick: () => void; title: string }) {
  const [sum, setSum] = useState(read)
  const shown = useRef(sum)
  const num = useRef<HTMLElement>(null)
  const paint = (v: number) => { shown.current = v; if (num.current) num.current.textContent = moneyFigure(v) }
  useLayoutEffect(() => { paint(shown.current) })
  const [gain, setGain] = useState<{ n: number; key: number } | null>(null)
  const was = useRef(sum)
  const raf = useRef(0)
  useEffect(() => {
    const t = window.setInterval(() => setSum(read()), 300)
    return () => window.clearInterval(t)
  }, [read])
  useEffect(() => {
    const from = was.current, to = sum
    was.current = sum
    if (from === to) return
    if (to - from >= 1) setGain({ n: to - from, key: performance.now() })
    const t0 = performance.now(), dur = 650
    cancelAnimationFrame(raf.current)
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - (1 - k) ** 3
      paint(from + (to - from) * e)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sum])
  useEffect(() => {
    if (!gain) return
    const t = window.setTimeout(() => setGain(null), 1500)
    return () => window.clearTimeout(t)
  }, [gain])
  return (
    <button type="button" className="till-chip" onClick={onClick} aria-expanded={open} title={title}>
      <TillGlyph size={20} />
      <b key={`till-${gain?.key ?? 0}`} ref={num} className={`till-chip-sum${gain ? ' is-up' : ''}`} />
      {gain && <span key={`in-${gain.key}`} className="cash-up is-till" aria-hidden="true">+{moneyFigure(gain.n)}</span>}
    </button>
  )
})

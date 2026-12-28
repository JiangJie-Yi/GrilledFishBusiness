// (item 1775, out of the page's stage (app/screen/AppStage): the full house's card made the card for a buff come on too) A red card stamped
// down over the top of the room, held a moment and gone: the full house's (大入, item 209) and the crowd's buffs' as each comes on (ui/kit/
// stampStore's queue, one up at a time). As an ooiri-bukuro (大入袋, item 319, the owner's: 「稍微優化精美下」): a tall red card in a gold
// double line, gold knots at its corners, two characters down it in the brush; under it a little seal; stamped down with a puff of dust.
import { memo } from 'react'
import type { Lang } from '@/data/i18n'
import { stampDone, useStampUp } from '@/ui/kit/stampStore'
import { BlessingCard } from './BlessingCard'
import { CORNERS } from './cardCorners'
import { blessDoes, stampWords } from './crowdWords'
import { StampHalo } from './StampHalo'
import type { LuckLook } from '@/game/guests/buffStamps'

/** one card: `big` down it (two characters), `small` on the seal under it; `look` the opening's picture in the round
 * behind it (item 1875; none: plain light); `onDone` as its coming and going is over */
function StampCard({ big, small, look, onDone }: { big: string; small: string; look?: LuckLook; onDone: () => void }) {
  return (
    <div className={`ooiri${look ? ' is-luck' : ''}`} aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) onDone() }}>
      <span className="ooiri-card">
        <StampHalo look={look} />
        <svg className="ooiri-corners" viewBox="0 0 84 124" aria-hidden="true">
          {CORNERS.map(([x, y, sx, sy]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
              <path d="M0 13 V0 H13" />
              <path d="M4 4 l3.2 -3.2 l3.2 3.2 l-3.2 3.2 z" transform="translate(-0.6 3.6)" />
            </g>
          ))}
        </svg>
        <b>{big}</b>
      </span>
      <small>{small}</small>
    </div>
  )
}

/** the card up, in the page's language; the next comes up as it goes */
function StampCardsImpl({ lang }: { lang: Lang }) {
  const up = useStampUp()
  if (!up) return null
  const w = stampWords(up, lang)
  // (item 1812: the sake's is Ebisu's own, not the red card)
  if (up.kind === 'buff' && up.buff === 'blessed') return <BlessingCard key={up.key} nth={up.nth} big={w.big} small={w.small} does={blessDoes(lang)} onDone={() => stampDone(up.key)} />
  return <StampCard key={up.key} big={w.big} small={w.small} look={up.kind === 'luck' ? up.look : undefined} onDone={() => stampDone(up.key)} />
}
export const StampCards = memo(StampCardsImpl)

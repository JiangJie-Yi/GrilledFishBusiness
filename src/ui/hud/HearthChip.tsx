// (item 2025, the owner's 「然後最重要的是前置作業」) The shop shut and the owner getting the hearth ready: which of the nine steps he's at, left of the clock, where the crowd's is once it's
// open; clicked, over to the hearth to watch him.
import { memo } from 'react'
import { hearthSays, type HearthStep } from '@/data/hearthText'
import { tl, type Lang } from '@/data/i18n'
import { STEP_NO, STEPS } from '@/game/kitchen/hearthPrep'
import { Glyph } from '@/ui/art/GameIcons'

export const HearthChip = memo(function HearthChip({ lang, step, onLook }: { lang: Lang; step: HearthStep; onLook: () => void }) {
  return (
    <div className="crowd-chip is-hearth">
      <button type="button" className="crowd-chip-pill" onClick={onLook} title={tl(lang, '看老闆整理爐子', '炉の支度を見る', 'Watch the hearth made ready')}>
        <Glyph id="flame" size="13px" className="crowd-chip-icon" />
        <span className="crowd-chip-label">{tl(lang, '整理爐子', '炉の支度', 'The hearth')}</span>
        <span className="crowd-chip-sum">{`${STEP_NO[step]} / ${STEPS}`}</span>
        <span className="crowd-chip-label">{hearthSays(step, lang)}</span>
      </button>
    </div>
  )
})

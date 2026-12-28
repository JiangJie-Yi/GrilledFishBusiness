import { TRIAL_WORDS } from '@/data/chefTalk'
import type { Lang } from '@/data/i18n'
import type { Dish } from '@/data/menu'
import { findItem } from '@/data/recipes'
import { ingredientName } from '@/data/storage'
import { dishName } from '@/game/kitchen/chefChat'
import { waitsReady } from '@/game/kitchen/trialRun'
import type { TalkTrial } from '@/game/types'
import { Glyph } from '@/ui/art/GameIcons'

const STEPS: readonly TalkTrial['step'][] = ['fetch', 'cut', 'fire', 'cook', 'plate', 'serve', 'taste']

/** (item 2028, the owner's 「假設是我手動key字，他不會有反應」) a dish he's been asked for, in the place of his words till it's been tasted: what he's at with it just now in the kitchen, and how far along that is; or what
 * it waits for */
export function TrialLine({ at, dish, lang }: { at: TalkTrial; dish: Dish; lang: Lang }) {
  const food = findItem(dish, at.id), k = at.hold && !waitsReady(at.hold) ? -1 : STEPS.indexOf(at.step)
  return (
    <span className="nb-trial" role="status">
      <span className="nb-trial-now"><Glyph id={k < 0 ? 'clock' : 'flame'} size={13} className="is-lead" />
        {TRIAL_WORDS[lang](at, dishName(dish, at.id, at.dabs, lang), food ? ingredientName(food, lang) : '', !!dish.roast && at.id in dish.roast.times && !dish.roast.net?.includes(at.id))}</span>
      <span className="nb-trial-steps" aria-hidden="true">{STEPS.map((s, i) => <i key={s} className={i < k ? 'is-done' : i === k ? 'is-now' : undefined} />)}</span>
    </span>
  )
}

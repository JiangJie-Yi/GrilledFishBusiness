// (item 2025) Which step of the hearth's making ready the owner's at, while the shop's shut (ui/hud/HearthChip): drawn again only as that changes, not the whole of the screen's buttons with it.
import { memo, useSyncExternalStore } from 'react'
import type { Lang } from '@/data/i18n'
import { hearthStepNow, onHearthStep } from '@/shops/grill/kitchen/hearthStore'
import { HearthChip } from '@/ui/hud/HearthChip'

export const HearthNow = memo(function HearthNow({ lang, onLook }: { lang: Lang; onLook: () => void }) {
  const step = useSyncExternalStore(onHearthStep, hearthStepNow)
  return step ? <HearthChip lang={lang} step={step} onLook={onLook} /> : null
})

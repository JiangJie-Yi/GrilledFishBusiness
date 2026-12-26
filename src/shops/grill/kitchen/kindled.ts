/**
 * (item 1943) How the fire stands, told by its own sticks of charcoal: Roasting's, each frame (each one's heat: game/kitchen/kindle), for whoever goes by it: app/domains/stage
 * (the fire's heat: as much of the bed as is lit), kitchen/torch (when it's to be lit), app/domains/device (a tab taken up again).
 */
import { keep } from '@/game/system/hotKeep'

export const KINDLED = keep(import.meta.hot, 'KINDLED', {
  /** how much of what burns on the bed is lit (0 .. 1: kindle's litShare). All of it till there's a bed to ask: the fire a tab was taken up again with */
  share: 1,
  /** how many sticks lie on the bed, how many of them burn (any of it red), and how many have never caught: charcoal still, once the fire's put out */
  laid: 0, red: 0, fresh: 0,
  /** seconds (the scene's) that none of them has been burning and none's been laid */
  coldFor: 0,
  /** the fire's being put out for the night (stage's dousing): its sticks go dark */
  out: false,
  /** what's on the bed (stage's fire), for the tab */
  bed: 0,
})
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __kindled: KINDLED })

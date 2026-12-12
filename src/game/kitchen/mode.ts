// The three ways the kitchen is: shut and free (the owner looks round, edits the room, reads the menu), shut and in research (研製料理: the owner cooks by hand, tries foods
// out, seasons them, watches how each piece is coming on, and works from the stock fridge, the view held at camera 1), and open (營業: customers order, the
// kitchen's cooks do all the cooking, and none of those hand tools is there, the view free).

export type KitchenMode = 'free' | 'research' | 'service'
export const modeOf = (shopOpen: boolean, research = false): KitchenMode => (shopOpen ? 'service' : research ? 'research' : 'free')

/** whether food can be picked up, put on the fire and seasoned by hand */
export const canCookByHand = (m: KitchenMode) => m === 'research'
/** whether each piece shows its cooking progress over it */
export const showsProgress = (m: KitchenMode) => m === 'research'
/** whether the stock fridge (to take a food out to try, and to call in or top up stock) is on the board */
export const showsStockFridge = (m: KitchenMode) => m === 'research'
/** whether the view is held at camera 1: in research, unless the owner is editing the room (which needs a free view) */
export const holdsCameraOne = (m: KitchenMode, editing: boolean) => m === 'research' && !editing
/** (item 1563, the owner's 「火侯不建了?」 at the grill's view with the shop open) whether the fire's gauge is at the top left: at the grill's
 * view, by hand (research) and open (service) alike (open, it's the shop's own fire, the one the crew minds); never off the grill's view */
export const showsFireGauge = (m: KitchenMode, atGrill: boolean) => atGrill && m !== 'free'
/** (item 1563) whether the gauge asks for the coals to be tapped (charcoal put on by hand): in research only; open, the crew puts it on */
export const fireByHand = (m: KitchenMode) => m === 'research'

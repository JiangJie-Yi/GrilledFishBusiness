// The three ways the kitchen is: shut and free (the owner looks round, edits the room, reads the menu), shut and at the hearth's own view (研製料理: held at camera 1, on the
// fire), and open (營業: customers order, the kitchen's cooks do all the cooking, and none of the hand tools is there, the view free).
// Shut, the owner cooks by hand: tries foods out, seasons them, watches how each piece is coming on, works from the stock fridge; from any view the hearth's seen from (item
// 2000, the owner's 「原本是僅有"火烤造台"這個視角可以操作灶台，這個部份拿掉，變成任何合情況皆可(營業期間除外，畢竟有可能會干涉到老闆or廚師的出餐進度)，這部份也寫進規則」: it was from
// the hearth's own view only). Open, from none: another hand at the fire would hold up the cooks' dishes.

export type KitchenMode = 'free' | 'research' | 'service'
export const modeOf = (shopOpen: boolean, research = false): KitchenMode => (shopOpen ? 'service' : research ? 'research' : 'free')

/** (item 2000) the views (data/views) the hearth isn't in: up in the dormitory, out in the back yard */
const NO_HEARTH: readonly string[] = ['upstairs', 'yard']
export const hearthFrom = (view: string) => !NO_HEARTH.includes(view)

/** whether food can be picked up, put on the fire and seasoned by hand (item 2025: `his`, not while the owner's making the hearth ready of an afternoon: there's nothing to cook over yet) */
export const canCookByHand = (m: KitchenMode, view: string, his = false) => m !== 'service' && hearthFrom(view) && !his
/** (item 2000) how long after the last thing done at the hearth the player's still at it (ms) */
export const HANDS_MS = 20_000
/** (item 2000) whether the player's at the hearth just now, from whatever view: something of its in hand, food of theirs cooking, or only just done (`since`, ms). What
 * waits for them (the owner stays by the fire, his hood on, the seasonings' lids off, the progress and the fire's gauge up) goes by this, not by the view */
export const handsBusy = (h: { open: boolean; inHand: boolean; cooking: number; since: number }) => !h.open && (h.inHand || h.cooking > 0 || h.since < HANDS_MS)
/** whether each piece shows its cooking progress over it: at the hearth's own view, or from another with the player's hands at it (`hands`: handsBusy) */
export const showsProgress = (m: KitchenMode, hands = false) => m === 'research' || (m === 'free' && hands)
/** whether the stock fridge (to take a food out to try, and to call in or top up stock) is on the board */
export const showsStockFridge = (m: KitchenMode) => m !== 'service'
/** whether the view is held at camera 1: at the hearth's own view, unless the owner is editing the room (which needs a free view); worked from another view, it's let be */
export const holdsCameraOne = (m: KitchenMode, editing: boolean) => m === 'research' && !editing
/** (item 1563, the owner's 「火侯不建了?」 at the grill's view with the shop open) whether the fire's gauge is at the top left: at the grill's
 * view, by hand (research) and open (service) alike (open, it's the shop's own fire, the one the crew minds); off the grill's view, only while the
 * player's hands are at it (item 2000) */
export const showsFireGauge = (m: KitchenMode, atGrill: boolean, hands = false) => (atGrill ? m !== 'free' : m === 'free' && hands)
/** (item 1563) whether the gauge asks for the coals to be tapped (charcoal put on by hand): with the shop shut; open, the crew puts it on */
export const fireByHand = (m: KitchenMode) => m !== 'service'

import type { Sprite } from 'three'

/**
 * (item 1221, the owner's 「有辦法能讓表情跟"Speech Bubbles"不穿透嗎?」) the marks drawn over heads in the 3D, each its sprite: the staff's emotes
 * (crewEmote's sticker showing now, not its little bits) and a customer's anger mark (FolkFigure's). They're drawn over everything in the room
 * (depthTest off) but under the page, and the speech bubbles, the staff's badges and the stock keeper's chip are the page's: one of those over
 * a mark hid it. So those are laid out clear of them (shops/grill/staff/StaffWords' spreadBubbles, which carries each onto the page with the
 * room's camera). Put in as made, taken out as their figure goes; whose each is in its userData.who (one of the staff's id, a customer's
 * `g<id>`, as their bubble's label has it in data-who): a bubble's tail ends on its speaker's own
 */
export const OVERHEAD_MARKS = new Set<Sprite>()
/** (item 1221) a sticker's share of its sprite (the canvas's empty margin round its white edge): the box the page keeps clear of is the sprite's
 * size times it (item 1612: crewEmote's Zz sets its room's sprite to its box over it) */
export const MARK_SHARE = 0.8

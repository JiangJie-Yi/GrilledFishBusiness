// The delivery apps the shop's on, all made up (item 77: the owner's 「像日本外送平台的包」, none a real one): the four on the riders' boxes
// (blender/deliverybag.py's LOOKS, guestbar/looks' BAG_LOOKS, in the same order), and on the shop's phone as an order comes in (item 1403)

/** its name as it writes it, its colour, what's written on it, and how a word in the shop's own language is written by its name (a short one) */
export type Platform = { name: string; colour: string; ink: string; brush?: boolean }
export const PLATFORMS: readonly Platform[] = [
  { name: 'Torutto', colour: '#0a9dbb', ink: '#fbfbfb' },
  { name: 'モグゴー', colour: '#17181b', ink: '#3ed06d' },
  { name: 'パクッと便', colour: '#d9286f', ink: '#fdf3f8' },
  { name: 'とどけ丸', colour: '#e03a1c', ink: '#fdf8e8', brush: true },
]
/** the app a rider rides for: by their number, as their box is picked (guestbar/looks' useRiderBag) */
export const platformOf = (id: number) => PLATFORMS[((id % PLATFORMS.length) + PLATFORMS.length) % PLATFORMS.length]

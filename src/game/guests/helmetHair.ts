// (item 1400, the owner's 「刺蝟會穿過帽子」, with a shot from behind a rider: their spiky hair out through the crown of their helmet) the
// hairstyles that come out through a rider's helmet (guestbar/takeoutStand's RiderHelmet: a cap of a ball of 0.34 about the head's middle,
// 0.8 up, down to its band), measured off public/models/folk.glb's Folk_hair_* at rest (tests/e2e/_hairfit1400.mjs, outside git): the spiky
// 6.8 cm out past it at most, the pompadour 5.9, the high bun 5.3, the perm 4.6; the other ten all under it. Under a helmet each is worn
// pressed down to the nearest that goes under it: the spikes and the quiff cut short (the crop), the bun let down to the nape, the perm to a
// bob (the three of them under it, none out)
// (item 1778: the pompadour made again, its roll bigger, and the bōsōzoku's bigger still (pompBig): both cut short under it, as it was)
// (item 1856: the plain hairstyles made again lock by lock: the ponytail tied higher and standing out behind, 8.2 cm out: let down to a low bun
// too, that 4.5 cm inside it)
export const HELMET_HAIR: Readonly<Record<string, string>> = { spiky: 'crop', pomp: 'crop', pompBig: 'crop', bunHigh: 'bunLow', pony: 'bunLow', perm: 'bob' }

/** the hairstyle a customer wears under a rider's helmet: their own if it goes under it, else the nearest that does */
export function hairUnderHelmet(hair: string): string {
  return HELMET_HAIR[hair] ?? hair
}

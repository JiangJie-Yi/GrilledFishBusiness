// (item 1823, the owner's 「然後記得以及會穿雨衣」) a raincoat's hood up over each hairstyle and over what's worn on the head: how big it's drawn, how
// deep front to back, and how far back on the head it sits, so that nothing under it comes out through its cloth. Measured off
// public/models/folk.glb's Folk_hair_* and Folk_acc_* against raincoat.glb's CoatHood (tests/e2e/_hoodfit1823.mjs, outside git): each half a
// centimetre in from it at the least; two tails and a gyaru's curls are let hang out by the cheeks (a hood that took them in would be half the
// size again of the head). Those not named here go under it as it's made (a crop, a low bun). (Item 1856: the plain hairstyles made again lock by
// lock, measured again: long hair comes out from under it over their back. Item 1926: the spiky
// head's points stand higher, a bigger hood over them. Item 1946: measured as it's posed, drawn bigger about the nape (scene/people/rainGear3D's poseHood)
// and not the neck, as it had been: a ponytail was half a centimetre out through the back of it, long hair and the taxi driver's cap a hair's breadth)

/** the hood's size (`k`: times as made, about the nape), its depth (`deep`: times that, front to back) and how far back it sits (`back`: radians
 * about the nape); pushed back off the head, whether it's seen lying on their shoulders (`lies`: not with something worn on the back there,
 * only its painted folds at the nape then) */
export type HoodFit = { k: number; deep: number; back: number; lies: boolean }

/** the hairstyles it's bigger for; the bōsōzoku's pompadour stands up out of it in front, the hood pushed back behind it */
const HAIR_K: Readonly<Record<string, number>> = { bob: 1.1, bunHigh: 1.03, pony: 1.13, perm: 1.11, amaPerm: 1.21, spiky: 1.13, long: 1.09, gyaru: 1.2, twin: 1.2, pomp: 1.16, pompBig: 1.14,
  // (item 1946: two bunches and a side plait let hang out as twin's tails are)
  pigtails: 1.2, sidePlait: 1.05, topknot: 1.04 }
const HAIR_BACK: Readonly<Record<string, number>> = { pompBig: 0.35 }
/** and what's worn on the head, the hood up over it: the hard hat, the market's and the taxi driver's caps (their peaks out in front of it), a child's
 * school hat, the sun hat, headphones */
const HAT_K: Readonly<Record<string, number>> = { hardhat: 1.15, cap: 1.06, drivercap: 1.27, schoolhat: 1.04, sunhat: 1.21, phones: 1.03,
  // (item 1946)
  brimhat: 1.22, policecap: 1.23, postcap: 1.2, postcapGreen: 1.2, ropeband: 1.06, headtowel: 1.05, kerchief: 1.05, cabinhat: 1.04, cabinhatPlum: 1.04, teamcapT: 1.06, teamcapK: 1.06, rescuecap: 1.06 }
/** with a guitar on their back, its neck up behind their head, 1 cm from their hair: the hood flat against it */
const GUITAR_DEEP = 0.77
/** what's worn on the back, up to where it'd lie: a guitar, a schoolchild's satchel, a student's backpack (item 1946: a bat's case) */
const ON_NECK: readonly string[] = ['guitar', 'randoseru', 'backpack', 'batcase']

export function hoodFit(hair: string, wears: readonly string[]): HoodFit {
  let k = HAIR_K[hair] ?? 1
  for (const a of wears) k = Math.max(k, HAT_K[a] ?? 1)
  return { k, deep: wears.includes('guitar') ? GUITAR_DEEP : 1, back: HAIR_BACK[hair] ?? 0, lies: !wears.some((a) => ON_NECK.includes(a)) }
}

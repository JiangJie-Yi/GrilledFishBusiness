/**
 * What goes on a plate beside the grilled food (あしらい; item 1831, 「擺盤完整…照菜搭，不是每盤都一樣」), by the dish it's for, as an izakaya plates
 * it: a mackerel its perilla leaf, grated daikon and lemon; a sweetfish a pickled ginger shoot; yakitori shredded cabbage and shichimi; a
 * Taiwanese blood cake its peanut powder and coriander. Each bit is a thing of public/models/garnish.glb (blender/garnish.py), a set of them
 * made one mesh (shops/grill/guestbar/garnish.tsx). Where a set lies on its plate is found with the food's places (plateSize's platePlan), to
 * its customer's front right where there's room: under a fish's tail.
 */

import { SPECIAL_IDS } from '@/data/specialFish'

export type GarnishBit = 'Leaf' | 'Sasa' | 'Lettuce' | 'Coriander' | 'Nori' | 'Daikon' | 'GingerPaste' | 'Cabbage' | 'Shichimi' | 'Salt' | 'Sesame' | 'Powder' | 'Scallion'
  | 'Mustard' | 'Mayo' | 'Butter' | 'Parsley' | 'Bonito' | 'Sudachi' | 'Lemon' | 'Ginger' | 'GingerRest' | 'Takuan'
/** one bit's place in its set: along the plate (to its customer's right) and toward them from the set's middle, and up (centimetres at the
 * bar); how it's turned about its own middle (degrees, anticlockwise from above); how big against its model; `over`: turned on its face (a
 * lemon squeezed) */
export type GarnishAt = readonly [bit: GarnishBit, x: number, z: number, turn?: number, size?: number, up?: number, over?: boolean]
/** a set: how much of the plate it takes (centimetres, an ellipse: what of it's to be seen; a leaf reaches on under the food), as it's served, and
 * what's left of it once the food's eaten */
export type GarnishSet = { size: readonly [number, number]; full: readonly GarnishAt[]; left: readonly GarnishAt[] }

export const GARNISHES = {
  // fish: a leaf under grated daikon with its drop of soy, and something sour to squeeze over
  sudachi: { size: [7.4, 4.8], full: [['Leaf', -0.6, -0.5, 28, 0.86], ['Daikon', -1.4, 0.1, 0, 0.92, 0.5], ['Sudachi', 2.1, 0.5, 20]],
    left: [['Leaf', -0.6, -0.5, 28, 0.86], ['Daikon', -1.9, -0.1, 80, 0.55, 0.5], ['Sudachi', 1.9, 0.7, 70, 0.96, 0, true]] },
  // (a saury's plate has the most room beside it, the fish as slim as it is: a great mound of daikon on the leaf, a pickled ginger shoot along the front)
  sanma: { size: [13.4, 5.6], full: [['Leaf', -3, -0.6, 26, 0.98], ['Daikon', -3.4, 0.2, 15, 1.22, 0.5], ['Sudachi', 1.2, -0.7, 20, 1.06], ['Ginger', 3.1, 1.6, 5, 0.76]],
    left: [['Leaf', -3, -0.6, 26, 0.98], ['Daikon', -4, 0, 80, 0.66, 0.5], ['Sudachi', 1.1, -0.5, 70, 1, 0, true], ['GingerRest', 3.6, 1.5, 12, 0.84]] },
  lemon: { size: [7.8, 5], full: [['Leaf', -0.8, -0.5, 24, 0.88], ['Daikon', -1.5, 0.1, 40, 0.94, 0.5], ['Lemon', 2.1, 0.7, 24, 0.86]],
    left: [['Leaf', -0.8, -0.5, 24, 0.88], ['Daikon', -2, -0.2, 110, 0.55, 0.5], ['Lemon', 1.9, 0.8, 200, 0.8]] },
  // a pickled ginger shoot laid across its front: the sweetfish's and the finer cuts'
  shoot: { size: [9.4, 3.4], full: [['Ginger', 0, 0.6, 9, 0.84], ['Sudachi', 2.9, -0.8, 40, 0.94]], left: [['GingerRest', 1.6, 0.6, 14, 0.9], ['Sudachi', 2.7, -0.7, 120, 0.9, 0, true]] },
  shootLeaf: { size: [8.8, 4.2], full: [['Leaf', -0.4, -0.8, 18, 0.84], ['Ginger', 0.2, 0.7, 12, 0.8, 0.5]], left: [['Leaf', -0.4, -0.8, 18, 0.84], ['GingerRest', 1.6, 0.5, 22, 0.86, 0.5]] },
  shootDaikon: { size: [8.8, 4.8], full: [['Leaf', -0.9, -0.6, 22, 0.84], ['Daikon', -1.4, -0.5, 0, 0.88, 0.5], ['Ginger', 0.4, 1.5, 8, 0.8]],
    left: [['Leaf', -0.9, -0.6, 22, 0.84], ['Daikon', -1.9, -0.7, 60, 0.5, 0.5], ['GingerRest', 1.8, 1.3, 16, 0.86]] },
  // (item 2024: the lobster's, as one's grilled in its shell: salt heaped on a leaf to dip in, its sudachi, a shoot along the front)
  saltShoot: { size: [9, 4.8], full: [['Leaf', -1.5, -0.6, 24, 0.9], ['Salt', -1.8, -0.4, 0, 1.4, 0.5], ['Sudachi', 2.5, -0.9, 30], ['Ginger', 0.3, 1.5, 7, 0.8]],
    left: [['Leaf', -1.5, -0.6, 24, 0.9], ['Salt', -1.9, -0.4, 0, 0.85, 0.5], ['Sudachi', 2.4, -0.8, 110, 0.96, 0, true], ['GingerRest', 1.8, 1.3, 14, 0.86]] },
  // where there's no room for more
  citrus: { size: [3.3, 3.2], full: [['Sudachi', 0, 0, 20]], left: [['Sudachi', 0, 0, 110, 0.96, 0, true]] },
  // an opened hokke: a great mound of daikon, a wedge of lemon
  hokke: { size: [8, 5], full: [['Daikon', -1.5, 0, 15, 1.12], ['Lemon', 2.2, 0.4, 32, 0.92]], left: [['Daikon', -2, -0.2, 90, 0.62], ['Lemon', 2, 0.5, 205, 0.84]] },
  // off a stick: cabbage in shreds, something hot
  cabbage: { size: [7.6, 5], full: [['Cabbage', -0.7, -0.1, 12, 0.9], ['Shichimi', 3, 0.9, 0, 1.05]], left: [['Cabbage', -1.2, 0, 60, 0.5], ['Shichimi', 2.8, 0.9, 40, 0.7]] },
  cabbageMustard: { size: [7.6, 5], full: [['Cabbage', -0.7, -0.1, -20, 0.9], ['Mustard', 3, 0.8, 35, 1]], left: [['Cabbage', -1.2, 0, 60, 0.5], ['Mustard', 2.8, 0.9, 80, 0.7]] },
  lettuce: { size: [7.4, 5], full: [['Lettuce', -0.2, -0.4, 20, 0.84], ['Mustard', 0.8, 0.6, 20, 1.15, 0.5]], left: [['Lettuce', -0.2, -0.4, 20, 0.84], ['Mustard', 0.8, 0.6, 90, 0.7, 0.5]] },
  peanut: { size: [6, 4.6], full: [['Powder', 0, 0, 10], ['Coriander', 0.3, -0.3, 30, 1, 0.8]], left: [['Powder', 0, 0, 10, 0.62], ['Coriander', 0.6, -0.2, 70, 0.8, 0.5]] },
  // a squid's mayonnaise with shichimi, its lemon; prawns' and scallops' salt and citrus
  mayo: { size: [7.4, 4.4], full: [['Mayo', -1.7, 0.1], ['Lemon', 1.7, 0.2, 28, 0.84]], left: [['Mayo', -1.7, 0.1, 40, 0.62], ['Lemon', 1.6, 0.3, 200, 0.78]] },
  saltLemon: { size: [7, 4.2], full: [['Salt', -2, 0.4, 0, 1.1], ['Lemon', 0.9, 0, 26, 0.9]], left: [['Salt', -2, 0.4, 0, 0.72], ['Lemon', 0.8, 0.1, 204, 0.82]] },
  leafSudachi: { size: [6.4, 4.6], full: [['Leaf', -0.4, -0.3, 30, 0.8], ['Sudachi', 0.9, 0.3, 0, 1, 0.5]], left: [['Leaf', -0.4, -0.3, 30, 0.8], ['Sudachi', 0.9, 0.3, 80, 0.96, 0.5, true]] },
  // vegetables and mushrooms: salt and citrus; daikon with chopped scallion; butter; shavings of bonito and grated ginger; shichimi; mustard
  saltSudachi: { size: [5.8, 3.4], full: [['Salt', -1.5, 0.2, 0, 1.1], ['Sudachi', 1.2, 0, 15]], left: [['Salt', -1.5, 0.2, 0, 0.7], ['Sudachi', 1.2, 0, 95, 0.96, 0, true]] },
  daikonScallion: { size: [7, 4.4], full: [['Daikon', -1.2, 0, 60, 0.92], ['Scallion', -1.2, 0, 0, 0.78, 1.75], ['Sudachi', 2, 0.4, 30, 0.96]], left: [['Daikon', -1.6, 0, 20, 0.55], ['Sudachi', 1.9, 0.5, 110, 0.92, 0, true]] },
  butter: { size: [5.6, 3.8], full: [['Butter', -0.8, 0, 14, 1.05], ['Parsley', 1.6, -0.2, 0, 0.9]], left: [['Butter', -0.8, 0, 14, 0.5], ['Parsley', 1.6, -0.2, 0, 0.9]] },
  parsley: { size: [4.4, 3.4], full: [['Parsley', 0, 0, 20, 1.1]], left: [['Parsley', 0, 0, 20, 1.1]] },
  bonito: { size: [7, 5], full: [['Bonito', -0.7, 0, 0, 0.96], ['GingerPaste', 2.4, 0.7, 0, 1]], left: [['Bonito', -0.9, 0, 40, 0.5], ['GingerPaste', 2.2, 0.8, 0, 0.6]] },
  shichimiSalt: { size: [5.4, 3], full: [['Shichimi', -1.3, 0.1, 0, 1.1], ['Salt', 1.3, 0, 0, 1.05]], left: [['Shichimi', -1.3, 0.1, 0, 0.7], ['Salt', 1.3, 0, 0, 0.7]] },
  sesame: { size: [5.4, 3], full: [['Sesame', -1.2, 0, 0, 1.25], ['Shichimi', 1.4, 0.1, 0, 1.05]], left: [['Sesame', -1.2, 0, 0, 0.8], ['Shichimi', 1.4, 0.1, 0, 0.7]] },
  butterSesame: { size: [6, 3.8], full: [['Butter', -1.1, 0, 12, 1.1], ['Sesame', 1.7, 0.2, 0, 1.2]], left: [['Butter', -1.1, 0, 12, 0.5], ['Sesame', 1.7, 0.2, 0, 0.8]] },
  mustardScallion: { size: [5.6, 3.6], full: [['Mustard', -1.1, 0.4, 20, 1.1], ['Scallion', 1.2, -0.1, 0, 1.15]], left: [['Mustard', -1.1, 0.4, 70, 0.7], ['Scallion', 1.2, -0.1, 0, 0.7]] },
  // rice: pickled daikon with a rice ball; seaweed and sweet soybean flour with rice cakes
  takuan: { size: [6.6, 3], full: [['Takuan', 0, 0, 4, 0.82]], left: [] },
  nori: { size: [5.6, 4], full: [['Nori', 0.2, -0.6, 22, 0.86], ['Powder', -0.2, 0.5, 0, 0.62, 0.3]], left: [['Powder', -0.2, 0.5, 0, 0.45]] },
} as const satisfies Record<string, GarnishSet>
export type GarnishName = keyof typeof GARNISHES

/** the whole fish and the squid, laid on a bamboo leaf (敷き笹): the leaf's place from the fish's own middle */
// (item 2032: the market's rare fish on theirs, the roe and the eel too)
export const ON_LEAF: ReadonlySet<string> = new Set(['Saury', 'Aji', 'Mackerel', 'ExtraFish', 'Nodoguro', 'Squid', 'Kinki', 'OdoriAyu', 'IseEbi', ...SPECIAL_IDS])
export const LEAF_AT: GarnishAt = ['Sasa', -2.6, 2.7, 7]

/** which set each dish has */
export const GARNISH_OF: Readonly<Record<string, GarnishName>> = {
  Saury: 'sanma', Aji: 'sudachi', Iwashi: 'sudachi', Shishamo: 'mayo', Mackerel: 'lemon', Salmon: 'lemon', ExtraFish: 'shoot', Nodoguro: 'shootDaikon', Buri: 'shootDaikon',
  Gindara: 'shootLeaf', Hokke: 'hokke', Squid: 'mayo', ShrimpSkewer: 'saltLemon', Scallop: 'leafSudachi',
  // (item 2024: the kinki, a rich one, the great mound of daikon, its sudachi and a pickled shoot; the opened sardines their lemon and grated daikon; the rolls a leaf of what's in them, a sudachi)
  IseEbi: 'saltShoot', Kinki: 'sanma', OdoriAyu: 'shoot', ToroIwashi: 'lemon', EbiMaki: 'leafSudachi',
  Yakitori: 'cabbage', PorkBelly: 'cabbageMustard', Sausage: 'lettuce', BloodCake: 'peanut',
  GrilledShiitake: 'daikonScallion', KingOyster: 'saltSudachi', GrilledCorn: 'butter', Eggplant: 'bonito', Negi: 'shichimiSalt', Onion: 'bonito', Carrot: 'butter', Gobo: 'sesame',
  Daikon: 'mustardScallion', Tomato: 'leafSudachi', Cucumber: 'mustardScallion', Okra: 'bonito', Shishito: 'saltSudachi', Piman: 'shichimiSalt', Paprika: 'saltSudachi', Asparagus: 'mayo',
  Onigiri: 'takuan', NetMochi: 'nori', Potato: 'parsley', SweetPotato: 'butterSesame',
  Threadfin: 'shootDaikon', Tachiuo: 'sudachi', Karasumi: 'citrus', Sakuradai: 'shoot', Amadai: 'shootLeaf', TunaKama: 'shootDaikon', Unagi: 'shootLeaf', Kue: 'shoot',
}
/** the dishes a plate's set goes by, where there are several on it: the fish before what's off a stick, that before what's beside it */
const FIRST: readonly string[] = ['IseEbi', 'Kinki', ...SPECIAL_IDS, 'Nodoguro', 'Mackerel', 'Saury', 'Aji', 'ExtraFish', 'OdoriAyu', 'Hokke', 'Buri', 'Gindara', 'Salmon', 'Squid', 'ToroIwashi', 'Iwashi', 'Shishamo', 'ShrimpSkewer', 'EbiMaki', 'Scallop', 'Yakitori', 'PorkBelly',
  'Sausage', 'BloodCake']
/** the set for what's on a plate (`ids`) */
export function garnishFor(ids: readonly string[]): GarnishName | undefined {
  const main = FIRST.find((id) => ids.includes(id)) ?? ids.find((id) => GARNISH_OF[id])
  return main ? GARNISH_OF[main] : undefined
}

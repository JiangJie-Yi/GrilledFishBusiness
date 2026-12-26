// (item 1946, the owner's 「同職業卻有不同類型的服飾」) What goes with each of a customer's sets of clothes. A set is a picture round the body
// (public/textures/folk/outfit_<kind>_<n>, blender/uniforms.py), what stands off it in the same cloth (a pleated skirt's hem, a sailor collar, a kimono's
// sleeves), and what's about them with it: a hat, a school's crest and its bag, a trade's tools (blender/folkwear.py's shapes, by their names there). The
// sets not here are the older ones, 0 to 3 of their kind, with what their kind always has (scene/people/FolkFigure's HAIR and ACC). Which of them a
// customer's in is game/guests/dress's
import type { GuestKind } from './guests'

export type Outfit = {
  /** what stands off the clothes and what they've on and about them */
  wears: readonly string[]
  /** their hair with it: one of these (none said: their kind's) */
  hair?: readonly string[]
  /** worn only then: the cold months or the hot ones (game/guests/dress's) */
  when?: 'cold' | 'hot'
  /** its short sleeves another cloth than its shoulders': they've their own strip along the picture's top (scene/people/FolkFigure's) */
  strip?: true
}
const o = (wears: string, more: Omit<Outfit, 'wears'> = {}): Outfit => ({ wears: wears.split(' ').filter(Boolean), ...more })

export const OUTFITS: Partial<Record<GuestKind, Readonly<Record<number, Outfit>>>> = {
  // (two a school, in data/schools' order: Momijidani's blazer or its cream vest; Tsukimibashi's winter sailor suit or a camel cardigan over it, its
  // stand collar done up or open; Shirasagizaka's white sailor blouse and piped stand collar, or its track top)
  schoolgirl: {
    0: o('pleats jackethem bowWine crest_momiji bagMomiji', { hair: ['long', 'pony'] }), 1: o('pleats blousehem bowWine crest_momiji bagMomiji', { hair: ['twin', 'long'] }),
    2: o('pleats blousehem sailor scarfRed bagTsukimi', { hair: ['bob', 'twin'] }), 3: o('pleats jackethem sailor scarfRed bagTsukimi', { hair: ['bob', 'long'] }),
    4: o('pleats blousehem sailor scarfSky bagShirasagi', { hair: ['pony', 'bob'] }), 5: o('pleats blousehem pipedcollar bagShirasagi', { hair: ['pony', 'twin'] }),
  },
  schoolboy: {
    0: o('jackethem crest_momiji bagMomiji'), 1: o('blousehem crest_momiji bagMomiji'),
    2: o('jackethem standcollar crest_tsukimi bagTsukimi'), 3: o('jackethem standcollar bagTsukimi'),
    4: o('jackethem pipedcollar crest_shirasagi bagShirasagi'), 5: o('blousehem pipedcollar bagShirasagi'),
  },
  // (the primary school has no uniform: a skirt with braces and a round collar and the yellow hat, or what her mother put out for her; the satchel and
  // what sticks out of it always)
  kidGirl: {
    0: o('pleats roundcollar bowRed brimhat randoseru schoolthings', { hair: ['pigtails'] }), 1: o('pleats roundcollar bowRed brimhat randoseru schoolthings', { hair: ['pigtails'] }),
    2: o('pleats randoseru schoolthings', { hair: ['twin'] }), 3: o('pleats blousehem hood randoseru schoolthings', { hair: ['pony'] }),
  },
  // (white and vermilion; the thin 千早 over it on a festival's day; a plum haori over it going home of an evening)
  shrineMaiden: {
    0: o('hakama hakamabow miko pouch', { hair: ['hime'] }), 1: o('hakama happihem chihaya miko flowerpin', { hair: ['hime'] }), 2: o('hakama happihem robe pouch', { hair: ['hime'] }),
  },
  policeOfficer: { 0: o('policecap jackethem dutybelt badge', { hair: ['crop'] }), 1: o('policecap blousehem dutybelt', { hair: ['crop'], strip: true }) },
  postman: { 0: o('postcap blousehem pipedcollar postbag', { hair: ['crop'] }), 1: o('postcapGreen blousehem pipedcollar postbagGreen', { hair: ['crop'] }) },
  // (the town's volunteers on their winter round against fire, a happi and a lantern; the rescue squad's orange)
  fireCorps: { 0: o('ropeband happihem happi lantern', { hair: ['crop'], strip: true }), 1: o('rescuecap', { hair: ['crop'] }) },
  // (robed, his stole over one shoulder; or in his 作務衣, the temple swept)
  monk: { 0: o('hakama robe kesa beads', { hair: ['shaven'], strip: true }), 1: o('blousehem towel', { hair: ['shaven'] }), 2: o('hakama robe kesa beads', { hair: ['shaven'], strip: true }) },
  cabinCrew: { 0: o('cabinhat blousehem pencil neckscarf wings trolley', { hair: ['bunLow'] }), 1: o('cabinhatPlum blousehem pencil neckscarfPlum wings trolleyPlum', { hair: ['bunLow'] }) },
  florist: { 0: o('kerchief apronfront flowers', { hair: ['sidePlait'] }), 1: o('kerchief apronfront flowers', { hair: ['sidePlait'] }) },
  ballPlayer: { 0: o('teamcapT blousehem batcase', { hair: ['crop'] }), 1: o('teamcapK blousehem batcase', { hair: ['crop'] }) },
  wrestler: { 0: o('yukata', { hair: ['topknot'] }), 1: o('yukata', { hair: ['topknot'] }) },
  // (the offices' own: his shirt sleeves and his pass, a tweed three-piece, a winter coat and a muffler; her cream trouser suit, a rose cardigan and her
  // pass, a trench coat)
  salaryman: { 4: o('idcard', { strip: true }), 5: o('jackethem'), 6: o('coathem coatcollar muffler', { when: 'cold' }) },
  officeLady: { 4: o('jackethem bowNavy'), 5: o('pleats blousehem idcard'), 6: o('coathem coatcollar mufflerWine', { when: 'cold' }) },
  // (his club's jacket; a riceball on a hooded top)
  collegeStudent: { 4: o('blousehem backpack', { strip: true }), 5: o('blousehem hood backpack') },
  // (a scaffolder's great trousers; the jacket with its two fans, in the heat)
  constructionWorker: { 4: o('headtowel tobi workbelt'), 5: o('hardhat towel blousehem fans', { when: 'hot' }) },
  // (the café's Taishō waitress: the arrow-feather kimono, a hakama and a white apron)
  maidCoser: { 2: o('maidcap hakama yukata'), 3: o('maidcap hakama yukata') },
}

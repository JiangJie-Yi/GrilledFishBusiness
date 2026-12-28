// Which area of the editor's list (one to each view: 火烤灶台區, 玄關區…) each thing of the shop is under: by where it stands, as the shop is now, in the order the list has
// them. A new piece, or one moved to another part of the shop, is put here (tests/bdd/edit-areas sees that none's left out), and each browser's list follows on its own
// (edit.ts's followAreas). It had been left to the views' cameras, whichever saw a piece and looked nearest it, with some said by hand: a piece moved since stayed where it
// was, and one a camera saw through a wall went to that view's (the owner's, for the third time, item 1923: 「G的編輯模式，記得圖層會有些變化要修正」; items 156, 218).

// (item 1965: of each place's, ten; of what two places share, one between every two, each counter's told by its first place)
const each = (kind: string) => Array.from({ length: 10 }, (_, n) => `${kind}${n}`)
const between = (kind: string) => [0, 5].flatMap((first) => Array.from({ length: 4 }, (_, j) => `${kind}${first}-${j}`))
export const AREAS: Record<string, readonly string[]> = {
  // (the cook table, what's within the owner's reach of it (the vegetables on his left, the charcoal's sack, the low rack of plates), the two bars round it)
  grill: ['hearthlamp', 'hoodcord', 'crate', 'coalsack', 'fan', 'tongsrest', 'torch', 'lantern', 'seasoning', 'knives', 'cutboard', 'basket', 'ricedish', 'tastebowl', 'orderprinter', 'trash',
    'notchstep', 'soustep', 'produce', 'vegbasket', 'vegcrate', 'vegcrate2', 'lowrack', 'bucket', 'icebox', 'barlamp0', 'barlamp1', 'barlamp2', 'barlamp3', 'sidelamp0', 'sidelamp1', 'sidelamp2', 'sidelamp3',
    ...each('chopsticks'), ...each('chopstickpair'), ...each('soydish'), ...between('condiments'), ...between('tablebasket')],
  // (the till, the boxes under it, the takeaway's table by it)
  till: ['grp-till', 'till-omamori', 'till-box-bags', 'till-box-napkins', 'till-box-rolls', 'till-box-coasters', 'till-box-chopsticks', 'takeoutstand', 'willow'],
  // (the way in, the wall and the benches of those who wait, and all that's out of doors at the front)
  genkan: ['facade', 'genkandoor', 'noren', 'doortv', 'exitsign', 'lightswitch-room', 'lightswitch-door', 'shoecab', 'kasatate', 'coatrack', 'grp-signboard', 'grp-corkboard', 'outingphoto', 'wallfan',
    'menutags', 'bench', 'bench2', 'paystep', 'doorbamboo', 'stonelantern', 'menuboard', 'scooter', 'frontgarden', 'yardpots', 'yardhose'],
  // (item 2025: the sake stand on its cabinet under the shrine)
  altar: ['grp-altar', 'sakecabinet', 'sakestand', 'art-4.5_-2.43', 'staffdoor'],
  window: ['art-4.5_-1.07', 'grp-doorcats', 'grp-kabuto', 'catclock', 'digiclock', 'specialstrip'],
  drinks: ['drinkfridge0', 'drinkfridge1', 'waterdisp', 'cuptube', 'cupbin'],
  toilet: ['grp-wc-m', 'grp-wc-f', 'wc2-m-doornoren', 'wc2-f-doornoren', 'wcswitch', 'art-2.2_0.84', 'art-2.2_3.52', 'speaker', 'bamboo', 'elecmeter', 'gasmeter'],
  // (the sink and the cold chest along the kitchen's back, the rice station over against the till, the rice and the sake in the corner)
  back: ['grp-sink', 'grp-racks', 'freezer', 'servecounter', 'grp-ricestation', 'grp-ricecorner', 'ricemat', 'ricescreen', 'sake'],
  store: ['storenoren', 'storemat', 'storetv', 'grp-coolposters', 'crates', 'supplies', 'jugrack', 'sweepkit', 'clothhooks'],
  // (item 1976: out behind the shop: the bins, the crates by the back door's steps, the wall and its lamp; item 2011: the cardboard's corner, the cats' box in it, the roof
  // over the recycling)
  yard: ['dumpster', 'recyclecart', 'fooddrum', 'yardpaper', 'catbox', 'yardroof', 'yardcrates', 'yardwall', 'streetlamp', 'watermeter', 'gutter'],
}
/** each thing's area (its view's id) */
export const AREA_OF: Record<string, string> = Object.fromEntries(Object.entries(AREAS).flatMap(([view, ids]) => ids.map((id) => [id, view])))
/** the pieces listed under the piece they're on, not in an area of their own accord: the front's, the shrine's shelf's */
export const ON_OTHERS: readonly string[] = ['doorcam', 'binflood', 'fishlantern', 'shrine', 'ebisu', 'shinkyo', 'shrinelamp-1', 'shrinelamp1', 'vase-1', 'vase1', 'shrinecups', 'sutra', 'flask', 'offerbottle', 'oranges', 'oranges2']
/** things in the order the table has them (any it hasn't, last, as they were) */
export function inOrder(ids: readonly string[]) {
  const at = (id: string) => { const i = AREAS[AREA_OF[id]]?.indexOf(id) ?? -1; return i < 0 ? 1e6 : i }
  return ids.map((id, i) => [id, at(id), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([id]) => id)
}
/** what an area's list goes to as the table's changed: `held` the area each thing's in now (none: loose), `was` the area the table had it in when this browser's list was
 * last laid out by it. Each thing it has somewhere else now goes there; whatever the player's moved about themselves since stays */
export function moves(things: readonly string[], held: Record<string, string | undefined>, was: Record<string, string>): { id: string; from: string | null; to: string }[] {
  return things.filter((id) => AREA_OF[id] && was[id] !== AREA_OF[id] && held[id] !== AREA_OF[id]).map((id) => ({ id, from: held[id] ?? null, to: AREA_OF[id] }))
}

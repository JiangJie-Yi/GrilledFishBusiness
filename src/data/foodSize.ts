/**
 * How big what's grilled really is as it lies on its plate at the bar (item 1131, the owner's, 2026-12-02: 「物件的比例都有對照清楚了嗎?確定有
 * 的不會太大或太小?」): the longest way across all of it there, in metres. A fish head to tail, a fillet (切り身) along its cut, what a skewer
 * held as the row its pieces make once the rod's pulled (each the size of a real robata's, about 12 cm), what's done in foil in its opened
 * foil. Each was drawn at the fire's size times one shrink for all (BAR_FOOD_SCALE), the models not in proportion to each other: on the plate
 * from a hokke 0.94 times its real size to a row of shiitake 3.5 times (blender's grilledfish.glb, measured by material, food alone).
 * What the owner has said of their sizes (looked up, item 1131): none set for any one of them; that what's served has to lie on its plate (a
 * fish's tail hung off the plating table and three mushrooms ran off their plate onto the wood, BAR_FOOD_SCALE), that a plate is to fit
 * what's on it (item 228 「盤子種類自己設計吧，這麼大一個盤子就裝那點東西」, 「較大的料理用大盤，小的或點心類用小盤」), and that the
 * proportions are to be right, not the food bigger (items 250 to 272, 「擺盤跟比例也是，會讓人覺得遊戲有點隨便做的感覺」). The rice ball as
 * item 1132 made the cook table's (9 cm).
 */
export const PLATED_M: Record<string, number> = {
  // (whole fish: ayu, saury, a small mackerel (the model's a whole one), horse mackerel, sardine, shishamo, an opened hokke, nodoguro)
  Fish: 0.2, ExtraFish: 0.2, Saury: 0.32, Mackerel: 0.32, Aji: 0.22, Iwashi: 0.18, Shishamo: 0.13, Hokke: 0.28, Nodoguro: 0.22,
  // (fillets)
  Salmon: 0.11, Buri: 0.11, Gindara: 0.11,
  // (whole things: the cob, the sausage, the squid, the eggplant, a spear's length of asparagus, a cucumber, the blood cake, a mochi puffed
  // up on the net, a rice ball)
  GrilledCorn: 0.18, Sausage: 0.11, Squid: 0.28, Eggplant: 0.14, Asparagus: 0.2, Cucumber: 0.15, BloodCake: 0.09, NetMochi: 0.07, Onigiri: 0.08,
  // (a shrimp with its feelers; the potatoes in their opened foil; a round of onion, a daikon steak)
  ShrimpSkewer: 0.18, Potato: 0.14, SweetPotato: 0.21, Onion: 0.08, Daikon: 0.08,
  // (what a skewer held, its row: chicken and leek, pork belly, shiitake, shishito, eryngii, okra, scallops, leek, carrot, burdock, little
  // tomatoes, green pepper, paprika)
  Yakitori: 0.12, PorkBelly: 0.12, GrilledShiitake: 0.12, Shishito: 0.12, KingOyster: 0.12, Okra: 0.12, Scallop: 0.12, Negi: 0.12,
  Carrot: 0.12, Gobo: 0.12, Tomato: 0.1, Piman: 0.12, Paprika: 0.12,
}

/** what's at a seat is drawn this much bigger than it really is, all of it one measure (item 1131: the chopsticks, their rest, the soy dish,
 * the plates and what's on them; a little over real, so it reads in the people's big hands) */
export const AT_SEAT_K = 1.2

/** the world's units to a real metre: the standing staff (1.78 of them, the median) as 1.7 m tall */
export const WORLD_PER_M = 1.7802 / 1.7

/** the bar's own units are half the world's: the bar, its stools, its places and all on them are drawn GRILL_SCALE (2) times their size in
 * them (shops/grill/bar.ts) */
export const SEAT_FRAME = 2

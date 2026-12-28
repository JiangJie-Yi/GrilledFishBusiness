// Where each dish is on the sheet of the menu's pictures, and each seasoning's layer for it on theirs (item 1861). Written by
// scripts/dish-shots.mjs: run it again rather than change this.
import type { Seasoning } from '@/data/recipes'

export const DISH_SHEET = { file: 'food/dishes.webp?v=ebe33ce9', cols: 8, rows: 10 }
export const DAB_SHEET = { file: 'food/dabs.webp?v=251ac602', cols: 18, rows: 8 }
/** the dishes in the order they are on it, row by row */
export const DISH_ORDER: readonly string[] = [
  'ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Salmon', 'Hokke', 'Buri', 'Gindara', 'Nodoguro',
  'IseEbi', 'Kinki', 'OdoriAyu', 'ToroIwashi', 'GrilledCorn', 'GrilledShiitake', 'Onigiri', 'ShrimpSkewer',
  'EbiMaki', 'Sausage', 'Potato', 'SweetPotato', 'Yakitori', 'PorkBelly', 'Squid', 'Shishito', 'KingOyster',
  'Asparagus', 'Okra', 'Onion', 'Negi', 'Carrot', 'Gobo', 'Daikon', 'Tomato', 'Cucumber', 'Eggplant', 'Piman',
  'Paprika', 'Scallop', 'BloodCake', 'NetMochi', 'Tamagoyaki', 'Omurice', 'HandRoll', 'EggDropSoup', 'Fries',
  'Tempura', 'Edamame', 'Hiyayakko', 'Tsukemono', 'Rice', 'MisoSoup', 'Sake', 'ayu', 'saury', 'mackerel',
]
/** those that suit a wedge of lemon: it's on the dishes' own sheet, as big as they are */
export const LEMON_AT: Readonly<Record<string, number>> = { ExtraFish: 58, Saury: 59, Mackerel: 60, Aji: 61, Iwashi: 62, Shishamo: 63, Salmon: 64, Hokke: 65, Nodoguro: 66, IseEbi: 67, Kinki: 68, OdoriAyu: 69, ToroIwashi: 70, ShrimpSkewer: 71, EbiMaki: 72, Yakitori: 73, Squid: 74, Tomato: 75, Scallop: 76 }
export const DAB_AT: Readonly<Record<string, Partial<Record<Seasoning, number>>>> = {
  ExtraFish: { salt: 0 },
  Saury: { salt: 1, soy: 2 },
  Mackerel: { salt: 3, miso: 4, soy: 5 },
  Aji: { salt: 6 },
  Iwashi: { salt: 7, soy: 8 },
  Shishamo: { salt: 9 },
  Salmon: { salt: 10, miso: 11, soy: 12, wasabi: 13, yuzu: 14 },
  Hokke: { salt: 15, soy: 16 },
  Buri: { soy: 17, miso: 18, salt: 19, yuzu: 20, wasabi: 21 },
  Gindara: { miso: 22, soy: 23, salt: 24 },
  Nodoguro: { salt: 25, yuzu: 26, wasabi: 27 },
  IseEbi: { salt: 28, miso: 29, yuzu: 30, soy: 31, wasabi: 32 },
  Kinki: { salt: 33, soy: 34, yuzu: 35, miso: 36, wasabi: 37 },
  OdoriAyu: { salt: 38 },
  ToroIwashi: { salt: 39, soy: 40 },
  GrilledCorn: { soy: 41, miso: 42, salt: 43, milk: 44 },
  GrilledShiitake: { soy: 45, miso: 46, salt: 47 },
  Onigiri: { soy: 48, miso: 49, wasabi: 50 },
  ShrimpSkewer: { salt: 51 },
  EbiMaki: { salt: 52, yuzu: 53, soy: 54, shichimi: 55, miso: 56 },
  Sausage: { shichimi: 57, peanut: 58 },
  Potato: { salt: 59, miso: 60 },
  SweetPotato: { milk: 61, peanut: 62 },
  Yakitori: { shichimi: 63, yuzu: 64, salt: 65, wasabi: 66, soy: 67, miso: 68 },
  PorkBelly: { miso: 69, shichimi: 70, yuzu: 71, salt: 72, soy: 73, wasabi: 74 },
  Squid: { soy: 75, shichimi: 76, miso: 77, yuzu: 78 },
  Shishito: { salt: 79, soy: 80, shichimi: 81, yuzu: 82 },
  KingOyster: { soy: 83, miso: 84, salt: 85, shichimi: 86 },
  Asparagus: { salt: 87, soy: 88, yuzu: 89 },
  Okra: { salt: 90, soy: 91, miso: 92 },
  Onion: { soy: 93, salt: 94, miso: 95 },
  Negi: { salt: 96, miso: 97, shichimi: 98, soy: 99, yuzu: 100 },
  Carrot: { miso: 101, salt: 102, soy: 103 },
  Gobo: { soy: 104, miso: 105, shichimi: 106, salt: 107 },
  Daikon: { miso: 108, soy: 109, yuzu: 110 },
  Tomato: { salt: 111 },
  Cucumber: { miso: 112, salt: 113, soy: 114 },
  Eggplant: { miso: 115, soy: 116, yuzu: 117, salt: 118, shichimi: 119 },
  Piman: { soy: 120, salt: 121, miso: 122, shichimi: 123 },
  Paprika: { salt: 124, soy: 125, yuzu: 126 },
  Scallop: { soy: 127, wasabi: 128, miso: 129, yuzu: 130, salt: 131 },
  BloodCake: { peanut: 132, soy: 133 },
  NetMochi: { milk: 134, peanut: 135, soy: 136, miso: 137 },
}

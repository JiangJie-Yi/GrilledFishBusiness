// Where each dish is on the sheet of the menu's pictures, and each seasoning's layer for it on theirs (item 1861). Written by
// scripts/dish-shots.mjs: run it again rather than change this.
import type { Seasoning } from '@/data/recipes'

export const DISH_SHEET = { file: 'food/dishes.webp?v=e6895b82', cols: 8, rows: 9 }
export const DAB_SHEET = { file: 'food/dabs.webp?v=48ef3e08', cols: 18, rows: 7 }
/** the dishes in the order they are on it, row by row */
export const DISH_ORDER: readonly string[] = [
  'ExtraFish', 'Saury', 'Mackerel', 'Aji', 'Iwashi', 'Shishamo', 'Salmon', 'Hokke', 'Buri', 'Gindara', 'Nodoguro',
  'GrilledCorn', 'GrilledShiitake', 'Onigiri', 'ShrimpSkewer', 'Sausage', 'Potato', 'SweetPotato', 'Yakitori',
  'PorkBelly', 'Squid', 'Shishito', 'KingOyster', 'Asparagus', 'Okra', 'Onion', 'Negi', 'Carrot', 'Gobo',
  'Daikon', 'Tomato', 'Cucumber', 'Eggplant', 'Piman', 'Paprika', 'Scallop', 'BloodCake', 'NetMochi', 'Tamagoyaki',
  'Omurice', 'HandRoll', 'EggDropSoup', 'Fries', 'Tempura', 'Edamame', 'Hiyayakko', 'Tsukemono', 'Rice',
  'MisoSoup', 'Sake', 'ayu', 'saury', 'mackerel',
]
/** those that suit a wedge of lemon: it's on the dishes' own sheet, as big as they are */
export const LEMON_AT: Readonly<Record<string, number>> = { ExtraFish: 53, Saury: 54, Mackerel: 55, Aji: 56, Iwashi: 57, Shishamo: 58, Salmon: 59, Hokke: 60, Nodoguro: 61, ShrimpSkewer: 62, Yakitori: 63, Squid: 64, Tomato: 65, Scallop: 66 }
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
  GrilledCorn: { soy: 28, miso: 29, salt: 30, milk: 31 },
  GrilledShiitake: { soy: 32, miso: 33, salt: 34 },
  Onigiri: { soy: 35, miso: 36, wasabi: 37 },
  ShrimpSkewer: { salt: 38 },
  Sausage: { shichimi: 39, peanut: 40 },
  Potato: { salt: 41, miso: 42 },
  SweetPotato: { milk: 43, peanut: 44 },
  Yakitori: { shichimi: 45, yuzu: 46, salt: 47, wasabi: 48, soy: 49, miso: 50 },
  PorkBelly: { miso: 51, shichimi: 52, yuzu: 53, salt: 54, soy: 55, wasabi: 56 },
  Squid: { soy: 57, shichimi: 58, miso: 59, yuzu: 60 },
  Shishito: { salt: 61, soy: 62, shichimi: 63, yuzu: 64 },
  KingOyster: { soy: 65, miso: 66, salt: 67, shichimi: 68 },
  Asparagus: { salt: 69, soy: 70, yuzu: 71 },
  Okra: { salt: 72, soy: 73, miso: 74 },
  Onion: { soy: 75, salt: 76, miso: 77 },
  Negi: { salt: 78, miso: 79, shichimi: 80, soy: 81, yuzu: 82 },
  Carrot: { miso: 83, salt: 84, soy: 85 },
  Gobo: { soy: 86, miso: 87, shichimi: 88, salt: 89 },
  Daikon: { miso: 90, soy: 91, yuzu: 92 },
  Tomato: { salt: 93 },
  Cucumber: { miso: 94, salt: 95, soy: 96 },
  Eggplant: { miso: 97, soy: 98, yuzu: 99, salt: 100, shichimi: 101 },
  Piman: { soy: 102, salt: 103, miso: 104, shichimi: 105 },
  Paprika: { salt: 106, soy: 107, yuzu: 108 },
  Scallop: { soy: 109, wasabi: 110, miso: 111, yuzu: 112, salt: 113 },
  BloodCake: { peanut: 114, soy: 115 },
  NetMochi: { milk: 116, peanut: 117, soy: 118, miso: 119 },
}

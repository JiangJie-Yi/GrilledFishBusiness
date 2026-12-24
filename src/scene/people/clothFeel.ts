// (Item 1856, the owner's 「material感可以再細膩些」) What a customer's clothes are made of, as the light finds it: every one of them had the same matt
// toon cloth, a leather jacket, a rubber apron and a satin sukajan with grey stripes painted slantwise across them for their shine. Now a band
// of the lamps' own light on them (FolkFigure's folkMaterial), broken by their folds and moving as they turn or the view does; knits with their
// wool's down caught at the edge; their folds as deep as such a cloth's. No picture and no face more, and one program for them all
import type { GuestKind } from '@/data/guests'

/** `gloss`: how bright the light on it is (times what lights it); `from`: how straight at the lamp it has to face for it (0 to 1: the nearer 1,
 * the smaller the light, the harder the cloth); `fuzz`: its edges' down; `folds`: how deep its folds are, times the picture's; `on`: only where
 * it's that on them (half its width round from the front, how low, how high: 0 at their feet, 1 at the neck, as blender/folk.py's V), and
 * not on a strip down the front, half as wide as `open` (what's worn under it, open) */
export type ClothFeel = { gloss: number; from: number; fuzz: number; folds: number; on?: readonly [half: number, low: number, high: number, open?: number] }

export const COTTON: ClothFeel = { gloss: 0, from: 1, fuzz: 0, folds: 1 }
const WOOL: ClothFeel = { gloss: 0, from: 1, fuzz: 0.1, folds: 0.85 }, KNIT: ClothFeel = { gloss: 0, from: 1, fuzz: 0.26, folds: 0.6 }
const NYLON: ClothFeel = { gloss: 0.12, from: 0.86, fuzz: 0, folds: 1.25 }, SILK: ClothFeel = { gloss: 0.1, from: 0.82, fuzz: 0, folds: 1.2 }
const SATIN: ClothFeel = { gloss: 0.2, from: 0.84, fuzz: 0, folds: 1.6 }
/** the band man's jacket, down to its hem (his jeans below), not his tee; the market hand's apron, its bib (0.21 and 0.15 either side of the middle), or below
 * the waist under his quilted vest */
const LEATHER: ClothFeel = { gloss: 0.26, from: 0.9, fuzz: 0, folds: 1.8, on: [0.5, 0.4, 1, 0.075] }
const RUBBER: ClothFeel = { gloss: 0.24, from: 0.92, fuzz: 0, folds: 0.8 }
/** the raincoat over them, thin vinyl: all of it, whatever's under it */
const VINYL: ClothFeel = { gloss: 0.16, from: 0.85, fuzz: 0, folds: 0.9 }

/** each kind's two ways of dressing (blender/folk.py's `outfit`: its pictures 0 and 1, 2 and 3); those not here are in cotton both ways */
const WEARS: Partial<Record<GuestKind, readonly [ClothFeel, ClothFeel]>> = {
  salaryman: [WOOL, COTTON], officeLady: [WOOL, KNIT], schoolgirl: [COTTON, WOOL], schoolboy: [WOOL, WOOL], nurse: [COTTON, KNIT], collegeStudent: [WOOL, NYLON],
  uncle: [COTTON, KNIT], grandpa: [KNIT, COTTON], grandma: [KNIT, COTTON], ama: [SILK, KNIT], delinquent: [WOOL, SATIN], bosozoku: [COTTON, SATIN], maidCoser: [SILK, COTTON],
  foreignTourist: [COTTON, NYLON], civilServant: [WOOL, NYLON], constructionWorker: [NYLON, NYLON], taxiDriver: [WOOL, WOOL],
  marketWorker: [{ ...RUBBER, on: [0.21, 0, 0.74] }, { ...RUBBER, on: [0.5, 0, 0.44] }], bandman: [LEATHER, WOOL],
}
/** what the clothes called `outfit` (FolkSpec's: outfit_<kind>_<0 to 3>) are made of */
export function feelOf(outfit: string): ClothFeel {
  const [, kind, n] = outfit.split('_')
  return WEARS[kind as GuestKind]?.[Number(n) < 2 ? 0 : 1] ?? COTTON
}
/** what's seen on them: their raincoat while it's on (`coat`), or else their clothes */
export const wornFeel = (outfit: string, coat: boolean) => coat ? VINYL : feelOf(outfit)

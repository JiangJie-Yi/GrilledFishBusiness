// (item 2021, the owner's 「米有不同種類可以選購…也用不同的包裝袋」) The seven rices' bags as the interface shows them, and the bin they go in: off one picture of the game's own models
// (blender/ricesacks.py's `icons`, public/food/rice-sacks.webp), eight across: sewn up, and under them stood open; the eighth the bin. As wide as its box, three to four (.rice-sack-art).
import type { CSSProperties } from 'react'
import { RICE_IDS, type RiceId } from '@/data/rice'

const SHEET = { file: 'food/rice-sacks.webp?v=de4466ee', cols: 8, rows: 2 }
const PIC = `url(${import.meta.env.BASE_URL + SHEET.file})`
const at = (col: number, row: number): CSSProperties => ({
  backgroundImage: PIC, backgroundSize: `${SHEET.cols * 100}% ${SHEET.rows * 100}%`, backgroundPosition: `${(col / (SHEET.cols - 1)) * 100}% ${(row / (SHEET.rows - 1)) * 100}%`,
})
/** a rice's bag, sewn up or stood open */
export const RiceSackArt = ({ id, open = false }: { id: RiceId; open?: boolean }) => <i className="rice-sack-art" aria-hidden="true" style={at(RICE_IDS.indexOf(id), open ? 1 : 0)} />
/** the bin, its lid on */
export const RiceBinArt = () => <i className="rice-sack-art" aria-hidden="true" style={at(RICE_IDS.length, 0)} />

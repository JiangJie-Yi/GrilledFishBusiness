// (item 1979) One of the treasure chest's things, off the picture of them all (scripts/treasure-art.mjs, from blender/treasures.py's models): as wide and as high as the
// squares it takes, a square `--q` across (its box's to set).
import { memo, type CSSProperties } from 'react'
import { TREASURE_BY, type TreasureId } from '@/data/treasures'
import { SHEET_AT, TREASURE_SHEET } from './treasureSheet'

const PIC = `url(${import.meta.env.BASE_URL + TREASURE_SHEET.file})`
export const TreasurePic = memo(function TreasurePic({ id }: { id: TreasureId }) {
  const [x, y] = SHEET_AT[id], [w, h] = TREASURE_BY[id].size
  return <i className="treasure-pic" aria-hidden="true" style={{ '--x': x, '--y': y, '--w': w, '--h': h, '--side': TREASURE_SHEET.side, backgroundImage: PIC } as CSSProperties} />
})

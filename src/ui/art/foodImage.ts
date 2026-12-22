import { createElement } from 'react'
import { paintAhead } from '@/scene/render/paintAhead'
import { CUTE_IDS, CuteFood } from './CuteFood'
import { svgText } from './svgText'

/**
 * (item 1833) A food's picture as one image of its own lines, sharp at any size. Drawn into the page itself each was some 170 shapes (the
 * edamame's 1,828), and the menu has one on every tag: 10,200 of the page's 10,900 elements were theirs. The browser goes over everything
 * painted on the page again each time anything over the 3D changes its layers (nearly every frame with the shop full: a line being said, a
 * ring of patience running down): 3.5 ms of a frame's 28 here, some 9 on a weak laptop, nearly all of it those pictures, not one of them changed
 */
/** the 128 square with room all round it: some of the drawings reach out past it, and show (their svg's overflow does) */
export const FOOD_IMAGE = { x: -64, y: -64, width: 256, height: 256 }
/** each one made: where it is ('': it couldn't be, drawn into the page as before), and the image itself, held so it's at hand when a tag or a bubble comes up with it */
const MADE = new Map<string, { url: string; held?: HTMLImageElement }>()
/** a food's picture's address, made as it's first asked for; null where there are no images to be had (a test) or it couldn't be made */
export function foodImage(id: string): string | null {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null
  const was = MADE.get(id)
  if (was) return was.url || null
  const made: { url: string; held?: HTMLImageElement } = { url: '' }
  MADE.set(id, made)
  try {
    const { x, y, width, height } = FOOD_IMAGE
    // (its size told large: a browser that draws an image within a drawing at its own size and stretches it has points to spare)
    const text = `<svg xmlns="http://www.w3.org/2000/svg" lang="${document.documentElement.lang}" viewBox="${x} ${y} ${width} ${height}" width="${4 * width}" height="${4 * height}">${svgText(createElement(CuteFood, { id, u: 'f' }))}</svg>`
    made.url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }))
    made.held = new Image()
    made.held.onerror = () => { made.url = '' }
    made.held.src = made.url
  } catch (e) { console.error('[foodImage]', id, e) }
  return made.url || null
}
// (all of them made as the page loads, whatever's on the menu: the pantry opened for the first time shows them at once)
paintAhead(...[...CUTE_IDS].map((id) => () => { foodImage(id); return null }))

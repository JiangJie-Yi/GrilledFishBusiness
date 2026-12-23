// The two of the game's own mouse pointers the owner kept when the rest were put back as they were (item 1804: the browser's, and the hands and
// the stair of items 376, 428, 624), drawn as items 1672 and 1747 had them: the dark ink 2 units wide round a shape of its own colours, no pale
// rim and no shadow, on 32 units shown 32 CSS px across (no bigger: Chrome won't show a bigger one near the page's edge).
//   LENS_CURSOR (item 1805, 「有個後來做的去毛邊放大鏡可以保留，可以加在類似細節或是尋寶的地方，比方說招財貓台下面的寶箱，是可點開的。」「或是書籍類，
//   收銀機底下的兩本書。」): only over what a click opens to look closer or to find something in (bar's lensOver): the two books under the till, the
//   helmet's cabinet, the box the kitten plays in (the chest under the beckoning cats has had the hand since item 1879, the owner's 「然後是一個
//   手勢」). Never over what's only named (the arrow's),
//   nor over a door, a switch or what opens a panel (the hand's)
//   TALK_CURSOR (item 1806, 「對話部份也可以拿來用，再美化一下icon即可。」): over one of the staff, a click a word with them. Never over a customer (only
//   named), nor over one asleep in the dorm (item 1043)
// Both named in tests/bdd/pointer-art.test.ts's lists: a new place for either goes there too.
const INK = '#24160c'
const svg = (parts: string) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke-linecap="round" stroke-linejoin="round">'
  + `${parts}</svg>`
const css = (picture: string, x: number, y: number) => `url("data:image/svg+xml,${encodeURIComponent(picture)}") ${x} ${y}, pointer`

/** the magnifier: its handle, its glass, the light on it; its point the glass's middle */
export const LENS_SVG = svg(`<path d="M19 19L26 26" stroke="${INK}" stroke-width="7"/><path d="M19 19L26 26" stroke="#b27b45" stroke-width="3"/>`
  + `<circle cx="13" cy="13" r="8" fill="#d3ebf4" stroke="${INK}" stroke-width="2"/><path d="M8.3 11.29A5 5 0 0 1 11.29 8.3" stroke="#fff6e6" stroke-width="2"/>`)
export const LENS_CURSOR = css(LENS_SVG, 13, 13)

/** a word and its answer: two bubbles, the near one cream, its tail's tip the point (whom it's said to), a shade along its foot, three dots in it;
 * the far one vermilion behind it, its tail the other way */
export const TALK_SVG = svg(`<path d="M29.8 29.6Q26.6 29.1 24.3 27A7.2 5.6 0 1 1 27.9 25.2Q28.3 27.6 29.8 29.6Z" fill="#d2492e" stroke="${INK}" stroke-width="2"/>`
  + '<path d="M26.9 19.6A5.6 4.1 0 0 1 27.9 21.7" stroke="#f4a88c" stroke-width="1.3"/>'
  + `<path d="M2.8 2.6Q6.7 2.9 8.98 5.48A10.6 8.4 0 1 1 5 9.05Q4.8 5.4 2.8 2.6Z" fill="#fff8ea" stroke="${INK}" stroke-width="2"/>`
  + '<path d="M7 16.2A9 6.9 0 0 0 23.5 13.6" stroke="#f2cfa4" stroke-width="1.7"/>'
  + [10, 14.6, 19.2].map((x) => `<circle cx="${x}" cy="12.4" r="1.5" fill="${INK}"/>`).join(''))
export const TALK_CURSOR = css(TALK_SVG, 3, 3)

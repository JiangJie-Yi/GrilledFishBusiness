/**
 * The game's small drawn icons as plain path data (the owner's: designed pictures, never an emoji or a special character), so one drawing
 * serves everywhere: React (GameIcons' Glyph), the DOM-built developer panel (glyphSvg), and pictures painted on a canvas for the 3D scene
 * (drawGlyph). Each is a 16-unit square; a part is filled or stroked in the colour of what's around it, or cut out of it (`cut`: the
 * background's colour, --icon-cut, for the hole in a coin, the lines on a receipt). `eo`: filled by the even-odd rule, its inner shapes
 * true holes through it (what's under it seen through them, whatever the button's colour: item 1610's, on the tabs' see-through wood);
 * `o`: a part drawn fainter (one behind another).
 */
export type GlyphPart = { d: string; stroke?: number; cut?: boolean; o?: number; eo?: boolean }
export type GlyphId =
  | 'fast' | 'menu' | 'close' | 'minus' | 'chevL' | 'chevR' | 'caretR' | 'caretD' | 'refresh' | 'undo'
  | 'note' | 'notes' | 'heart' | 'coin' | 'bolt' | 'drop' | 'flame' | 'receipt' | 'tissue' | 'globe' | 'box'
  | 'tools' | 'person' | 'group' | 'search' | 'arrowR' | 'arrowU' | 'ban' | 'lock' | 'plus' | 'eye' | 'gamepad' | 'thumb' | 'towel' | 'soap' | 'check' | 'calendar' | 'list' | 'people'
  | 'fish' | 'steam' | 'crossFace' | 'gladFace' | 'climb' | 'handOpen' | 'handShake' | 'handFist' | 'call' | 'bag' | 'pause'
  | 'ledger' | 'staff' | 'bonds' | 'pot' | 'book' | 'snow' | 'fridge' | 'sack' | 'bottle' | 'bowl' | 'star' | 'info' | 'restart'
  | 'hire' | 'dismiss' | 'swap' | 'cheers' | 'raise' | 'cut' | 'home' | 'moveOut' | 'clock' | 'arrowD' | 'spark' | 'image' | 'coins'
  | 'heartBreak' | 'gift' | 'send' | 'chat' | 'cart' | 'play' | 'skip' | 'lantern' | 'chef' | 'flag' | 'delivery' | 'shogi' | 'baseball'
  | 'tea' | 'sorry' | 'autoplay' | 'autosave' | 'trip' | 'volume' | 'back' | 'tidy' | 'truck' | 'rings' | 'clipboard'

const S = 1.6
export const GLYPHS: Record<GlyphId, GlyphPart[]> = {
  // (item 1610, the owner's 「Button 都要加入 icon」: a picture before the words of every tab and button that had only words)
  // (the office's tabs: the books, a ledger bound down its spine, ruled; the staff, two, one behind the other; how they feel for each other,
  // two hearts; the kitchen, a pot under its lid; the recipes, a book open)
  ledger: [{ d: 'M4 1.6h8.2a1 1 0 0 1 1 1v10.8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2.6a1 1 0 0 1 1-1ZM5.2 1.6v12.8H6V1.6ZM7.4 4.6v1.1h4V4.6ZM7.4 7.3v1.1h4V7.3ZM7.4 10v1.1H10V10Z', eo: true }],
  staff: [{ d: 'M11.4 2.5a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 1 1 0-4.2ZM15.4 13.2c-.2-2.8-1.8-4.6-4-4.6-.8 0-1.5.2-2 .5 1 .9 1.8 2.3 2.2 4.1Z', o: 0.7 },
    { d: 'M6 2.4a2.6 2.6 0 1 1 0 5.2A2.6 2.6 0 1 1 6 2.4ZM1 14.6c.3-3.2 2.4-5.2 5-5.2s4.7 2 5 5.2Z' }],
  bonds: [{ d: 'M10.8 10.2 7.38 6.84A2.04 2.04 0 0 1 10.8 4.14a2.04 2.04 0 0 1 3.42 2.7Z', stroke: 1.3 },
    { d: 'M6.4 14.6 1.95 10.23A2.65 2.65 0 0 1 6.4 6.72a2.65 2.65 0 0 1 4.45 3.51Z' }],
  pot: [{ d: 'M2.8 7.2a5.2 3.2 0 0 1 10.4 0ZM7 3h2v1.6H7Z' }, { d: 'M2.6 8.2h10.8v3a3 3 0 0 1-3 3H5.6a3 3 0 0 1-3-3ZM1 8.4h1.6V10H1ZM13.4 8.4H15V10h-1.6Z' }],
  book: [{ d: 'M1.2 3.4c2.5-.6 4.8-.3 6.2.9v9.6c-1.4-1-3.7-1.3-6.2-.7ZM2.8 6v1H6V6ZM2.8 8.6v1H6V8.6Z', eo: true },
    { d: 'M14.8 3.4c-2.5-.6-4.8-.3-6.2.9v9.6c1.4-1 3.7-1.3 6.2-.7ZM10 6v1h3.2V6ZM10 8.6v1h3.2V8.6Z', eo: true }],
  // (the stock's: the freezer, a snowflake; the fridge, its two doors; the larder at room temperature, a sack tied at its neck; the drinks, a
  // bottle; the tableware, a bowl, chopsticks over it; the supplies are the box's)
  snow: [{ d: 'M8 1.6v12.8M2.46 4.8l11.08 6.4M2.46 11.2l11.08-6.4M6.5 2.1 8 3.6l1.5-1.5M12.36 3.75l-.55 2.05 2.05.55M13.86 9.65l-2.05.55.55 2.05M9.5 13.9 8 12.4l-1.5 1.5M3.64 12.25l.55-2.05-2.05-.55M2.14 6.35l2.05-.55-.55-2.05', stroke: 1.3 }],
  fridge: [{ d: 'M4.2 1.4h7.6A1.2 1.2 0 0 1 13 2.6v10.8a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 13.4V2.6a1.2 1.2 0 0 1 1.2-1.2ZM3 5.4v.9h10v-.9ZM5 2.8v1.6h.9V2.8ZM5 7.6v3.6h.9V7.6Z', eo: true }],
  sack: [{ d: 'M5.2 1.6c1.8.6 3.8.6 5.6 0L9.9 4.6H6.1ZM5.6 5.2h4.8v1.2H5.6Z' },
    { d: 'M5.6 7c-2.4 1.2-3.6 3.2-3.4 5.2.1 1.4 1.2 2.2 2.6 2.2h6.4c1.4 0 2.5-.8 2.6-2.2.2-2-1-4-3.4-5.2ZM6.2 9.4V12h3.6V9.4Z', eo: true }],
  bottle: [{ d: 'M6.9 1.2h2.2v1.2h-.2v2.2c0 .6.3 1.1.8 1.5 1.2 1 1.9 2 1.9 3.6v4.1c0 .8-.6 1.4-1.4 1.4H5.8c-.8 0-1.4-.6-1.4-1.4V9.7c0-1.6.7-2.6 1.9-3.6.5-.4.8-.9.8-1.5V2.4h-.2ZM6 9.4v2.8h4V9.4Z', eo: true }],
  bowl: [{ d: 'M1.8 7.6h12.4a6.2 5.6 0 0 1-3.6 5.1l.3 1.5H5.1l.3-1.5a6.2 5.6 0 0 1-3.6-5.1Z' }, { d: 'M3.8 6.4 14.6 1.8M6.4 6.7l8.8-3.1', stroke: 1.1 }],
  // (the rating drawer's: the shop's stars; about the game, an i in a ring; 另起爐灶, a fire in a ring that turns back on itself, as the
  // button beside the sign turned)
  star: [{ d: 'M8 1.4 10 5.7l4.7.5-3.5 3.2 1 4.6L8 11.6 3.8 14l1-4.6L1.3 6.2 6 5.7Z' }],
  info: [{ d: 'M8 1.6a6.4 6.4 0 1 1 0 12.8A6.4 6.4 0 1 1 8 1.6ZM8 3.9a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 1 0 0-2.1ZM7.1 7.1v5.3h1.8V7.1Z', eo: true }],
  restart: [{ d: 'M2.55 10.58A5.8 5.8 0 1 0 5.55 3.34', stroke: 1.5 }, { d: 'M4.1 4.02 5.55 1.46 6.99 4.54Z' },
    { d: 'M8 5c.4 1.6 2.6 2.6 2.6 5a2.6 2.6 0 0 1-5.2 0c0-1.2.6-2 1.3-2.6-.1.8.2 1.5.8 1.8C7.3 7.8 7.4 6.2 8 5Z' }],
  // (the staff's own: taken on, let go (one with a plus, a minus); one swapped for another; a dinner together, two glasses clinked; a raise and
  // a cut, a coin and which way; the room upstairs offered, a house, and moving out of it)
  hire: [{ d: 'M6 2.2a2.5 2.5 0 1 1 0 5A2.5 2.5 0 1 1 6 2.2ZM1 14.4c.3-3 2.3-4.9 5-4.9s4.7 1.9 5 4.9Z' }, { d: 'M12.6 3.2v5.2M10 5.8h5.2', stroke: 1.6 }],
  dismiss: [{ d: 'M6 2.2a2.5 2.5 0 1 1 0 5A2.5 2.5 0 1 1 6 2.2ZM1 14.4c.3-3 2.3-4.9 5-4.9s4.7 1.9 5 4.9Z' }, { d: 'M10 5.8h5.2', stroke: 1.6 }],
  swap: [{ d: 'M2.4 5h10.2M10 2.4 12.6 5 10 7.6M13.6 11H3.4M6 8.4 3.4 11 6 13.6', stroke: 1.5 }],
  cheers: [{ d: 'M3.12 3.93 7.76 5.17 4.9 13.52 1.42 12.58Z' }, { d: 'M12.88 3.93 8.24 5.17 11.1 13.52 14.58 12.58Z' },
    { d: 'M8 .9v2.2M5.9 1.6l1 1.3M10.1 1.6l-1 1.3', stroke: 1 }],
  raise: [{ d: 'M6 5a4.6 4.6 0 1 1 0 9.2A4.6 4.6 0 1 1 6 5ZM4.9 8.5v2.2h2.2V8.5Z', eo: true }, { d: 'M13 9.4V2.6M10.8 4.8 13 2.6l2.2 2.2', stroke: 1.5 }],
  cut: [{ d: 'M6 5a4.6 4.6 0 1 1 0 9.2A4.6 4.6 0 1 1 6 5ZM4.9 8.5v2.2h2.2V8.5Z', eo: true }, { d: 'M13 2.6v6.8M10.8 7.2 13 9.4l2.2-2.2', stroke: 1.5 }],
  home: [{ d: 'M8 1.6 1.2 7.6h1.9v6.8h9.8V7.6h1.9ZM6.6 10v4.4h2.8V10Z', eo: true }],
  moveOut: [{ d: 'M6.2 2.4 1 7h1.5v6.8h7.4V7h1.5ZM5 10v3.8h2.4V10Z', eo: true }, { d: 'M10.8 10.6h4.4M13 8.4l2.2 2.2-2.2 2.2', stroke: 1.5 }],
  // (a clock's face: the newest, later; down, as arrowU up; what's picked out, a spark; a picture in its frame (the textures); coins stacked)
  clock: [{ d: 'M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 1 1 8 1.8Z', stroke: 1.4 }, { d: 'M8 4.6V8l2.4 1.6', stroke: 1.5 }],
  arrowD: [{ d: 'M8 2.2v10.6M4 8.8l4 4 4-4', stroke: S }],
  spark: [{ d: 'M8 1.2c.5 3.6 3.2 6.3 6.8 6.8-3.6.5-6.3 3.2-6.8 6.8-.5-3.6-3.2-6.3-6.8-6.8 3.6-.5 6.3-3.2 6.8-6.8Z' }],
  image: [{ d: 'M2.4 2.6h11.2a1 1 0 0 1 1 1v8.8a1 1 0 0 1-1 1H2.4a1 1 0 0 1-1-1V3.6a1 1 0 0 1 1-1ZM2.9 4.1v7.8h10.2V4.1Z', eo: true },
    { d: 'M2.9 11.9 6.4 7.4l2.5 3 1.7-1.9 2.5 3.4ZM11 5.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 1 1 0-2.4Z' }],
  coins: [{ d: 'M3.6 11.4h8.8a1.4 1.4 0 0 1 0 2.8H3.6a1.4 1.4 0 0 1 0-2.8ZM4.6 7.8h8.8a1.4 1.4 0 0 1 0 2.8H4.6a1.4 1.4 0 0 1 0-2.8ZM2.6 4.2h8.8a1.4 1.4 0 0 1 0 2.8H2.6a1.4 1.4 0 0 1 0-2.8Z' }],
  // (her asking answered no, only colleagues: a heart cracked in two; a gift, its ribbon and bow; said to the chef, sent; a thing said, a
  // bubble; bought in, a cart; the phone's orders taken again, played on; the guide skipped to its end)
  heartBreak: [{ d: 'M8 14.2 2.3 8.6A3.4 3.4 0 0 1 8 4.1a3.4 3.4 0 0 1 5.7 4.5ZM8 4.1 8.5 6.8 6.7 9.4 7.8 12 8 14.2 8.6 12 7.5 9.4 9.4 6.8Z', eo: true }],
  gift: [{ d: 'M2 4.8h12V7H2ZM7.3 4.8V7h1.4V4.8Z', eo: true }, { d: 'M2.8 7.6h10.4v6.6H2.8ZM7.3 7.6v6.6h1.4V7.6Z', eo: true },
    { d: 'M8 4.8C6.6 2.6 4.4 1.8 4.4 3.3c0 1 1.6 1.5 3.6 1.5ZM8 4.8c1.4-2.2 3.6-3 3.6-1.5 0 1-1.6 1.5-3.6 1.5Z' }],
  send: [{ d: 'M1.8 2.4 14.6 8 1.8 13.6l1.8-5.6ZM4.6 7.5v1h4v-1Z', eo: true }],
  chat: [{ d: 'M2.6 2.4h10.8A1.6 1.6 0 0 1 15 4v6.2a1.6 1.6 0 0 1-1.6 1.6H7.4l-3.6 2.8v-2.8H2.6A1.6 1.6 0 0 1 1 10.2V4a1.6 1.6 0 0 1 1.6-1.6ZM4.4 6.4V8H6V6.4ZM7.2 6.4V8h1.6V6.4ZM10 6.4V8h1.6V6.4Z', eo: true }],
  cart: [{ d: 'M1 2.4h2.2l2.2 8.6h7.8', stroke: 1.3 }, { d: 'M4.1 4.4H15l-1.4 5H5.3Z' },
    { d: 'M6.2 11.9a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 1 1 0-2.6ZM12 11.9a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 1 1 0-2.6Z' }],
  play: [{ d: 'M4.4 2.6 13.4 8l-9 5.4Z' }],
  skip: [{ d: 'M2.6 2.8 10.4 8l-7.8 5.2ZM11.6 2.8h2v10.4h-2Z' }],
  // (item 1682, the speaker's card: the song before, the skip turned round; how loud, a speaker's cone and two waves off it)
  back: [{ d: 'M13.4 2.8 5.6 8l7.8 5.2ZM4.4 2.8h-2v10.4h2Z' }],
  volume: [{ d: 'M1.6 5.8h2.8L8.2 2.8v10.4L4.4 10.2H1.6Z' }, { d: 'M10.4 5.5a3.6 3.6 0 0 1 0 5', stroke: 1.4 }, { d: 'M12.4 3.4a6.4 6.4 0 0 1 0 9.2', stroke: 1.4 }],
  // (opening the shop: its paper lantern, its ribs; the chef's own view: a chef's hat; the guide's first page, a flag; a delivery, a box sped
  // along; the staff's evenings after work: a shogi piece, a baseball, a cup of tea; an apology, a face with a bead of sweat)
  lantern: [{ d: 'M5.8 1.2h4.4v1.4H5.8ZM5.8 13.4h4.4v1.4H5.8Z' },
    { d: 'M3.57 5.25A5.4 4.8 0 0 1 12.43 5.25ZM3.12 5.95h9.76a5.4 4.8 0 0 1 .51 1.7H2.61a5.4 4.8 0 0 1 .51-1.7ZM2.61 8.35h10.78a5.4 4.8 0 0 1-.51 1.7H3.12a5.4 4.8 0 0 1-.51-1.7ZM3.57 10.75h8.86A5.4 4.8 0 0 1 3.57 10.75Z' }],
  chef: [{ d: 'M4.2 9.6C2.4 9.2 1.5 7.8 1.9 6.3 2.3 4.9 3.7 4.1 5.1 4.4 5.5 2.9 6.6 1.9 8 1.9s2.5 1 2.9 2.5c1.4-.3 2.8.5 3.2 1.9.4 1.5-.5 2.9-2.3 3.3v2.6H4.2Z' },
    { d: 'M4.2 13h7.6v1.6H4.2Z' }],
  // (item 1679: the staff trip, two peaks under the sun, snow on the higher)
  trip: [{ d: 'M12.2 1.6a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 1 1 0-3.8Z' }, { d: 'M.8 14.4 6 5.4l2.7 4.6 1.7-2.6 4.8 7Z' },
    { d: 'M6 5.4 7.6 8.2 6.7 7.6 6 8.4 5.3 7.6 4.4 8.2Z', cut: true }],
  flag: [{ d: 'M3.6 1.6v12.8', stroke: 1.5 }, { d: 'M4.4 2.2h9.4l-2.2 3.1 2.2 3.1H4.4Z' }],
  delivery: [{ d: 'M6.2 3.6h8.4v9.2H6.2ZM9.7 3.6v3.2h1.4V3.6Z', eo: true }, { d: 'M1 6h3.4M2 8.6h2.4M1 11.2h3.4', stroke: 1.3 }],
  // (item 1977: the suppliers' box van, facing right: its box, its cab's window, two wheels clear of the body)
  truck: [{ d: 'M.8 3.2h8.8v7.4H7.1a2.6 2.6 0 0 0-5 0H.8ZM10.4 5.4h2.5l2.3 3v2.2h-.4a2.6 2.6 0 0 0-4.4-.9ZM11.5 6.6v1.8h2.2l-1.4-1.8Z', eo: true },
    { d: 'M4.6 9.8a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2ZM12.4 9.8a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2Z' }],
  shogi: [{ d: 'M8 1.4 12.4 3.4l1.8 11.2H1.8L3.6 3.4Z' }],
  baseball: [{ d: 'M8 1.8a6.2 6.2 0 1 1 0 12.4A6.2 6.2 0 1 1 8 1.8Z', stroke: 1.3 }, { d: 'M4.6 3.2c1.7 1.5 1.7 8.1 0 9.6M11.4 3.2c-1.7 1.5-1.7 8.1 0 9.6', stroke: 1.1 }],
  tea: [{ d: 'M2.6 6.4h10.8l-.9 6.2a2 2 0 0 1-2 1.7H5.5a2 2 0 0 1-2-1.7Z' }, { d: 'M6 4.6c-.7-.8.7-1.5 0-2.6M10 4.6c-.7-.8.7-1.5 0-2.6', stroke: 1.1 }],
  sorry: [{ d: 'M7.4 3a5.6 5.6 0 1 1 0 11.2A5.6 5.6 0 1 1 7.4 3Z', stroke: 1.3 }, { d: 'M4.4 8q1 .9 2 0M8.4 8q1 .9 2 0M6 11.4q1.4-.9 2.8 0', stroke: 1.2 },
    { d: 'M13.8.8c.9 1.3 1.6 2.1 1.6 3a1.6 1.6 0 0 1-3.2 0c0-.9.7-1.7 1.6-3Z' }],
  // (the HUD's round signs: the shop running itself, a ring going round with a play in it; the shop's own sign is the lantern, the language
  // the globe)
  autoplay: [{ d: 'M12.8 9.2A5 5 0 1 1 11 4.2', stroke: S }, { d: 'M13.4 1.8v4.4H9Z' }, { d: 'M6.6 5.7 10.3 8 6.6 10.3Z' }],
  // (item 1671: the game saved at the day's end, the tag under the sign: two arrows chasing each other round, clockwise, each its arrowhead
  // on its leading end; it turns as it saves)
  autosave: [{ d: 'M3.11 6.22A5.2 5.2 0 0 1 12.5 5.4M12.89 9.78A5.2 5.2 0 0 1 3.5 10.6', stroke: S }, { d: 'M13.87 4.27 13.55 7.22 10.83 6.02ZM2.13 11.73 2.45 8.78 5.17 9.98Z' }],
  // (item 1977: a clipboard, its clip over the top, two lines ticked off down it)
  clipboard: [{ d: 'M4.2 2.8h7.6A1.3 1.3 0 0 1 13.1 4.1v9A1.3 1.3 0 0 1 11.8 14.4H4.2a1.3 1.3 0 0 1-1.3-1.3v-9A1.3 1.3 0 0 1 4.2 2.8ZM8 6.9v1.1h3.2V6.9ZM8 10.5v1.1h3.2v-1.1Z', eo: true },
    { d: 'M6 1.4h4v2.8H6Z' }, { d: 'M4.7 7.4 5.6 8.3 7 6.4M4.7 11 5.6 11.9 7 10', stroke: 1, cut: true }],
  // (item 1403, the shop's phone: a telephone's handset, its ear and mouth ends to the top left and bottom right; a carrier bag, its handles over it)
  call: [{ d: 'M3.6 2.2 5.9 1.7c.4-.1.8.1 1 .5l1 2.4c.2.4.1.8-.2 1.1L6.4 6.8c.6 1.2 1.6 2.2 2.8 2.8l1.1-1.3c.3-.3.7-.4 1.1-.2l2.4 1c.4.2.6.6.5 1l-.5 2.3c-.1.5-.5.8-1 .8C7.6 13.2 2.8 8.4 2.8 3.2c0-.5.3-.9.8-1Z' }],
  // (item 1552: the game paused, two upright bars, their corners rounded a little)
  pause: [{ d: 'M3.6 3.2a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v9.6a.8.8 0 0 1-.8.8h-2a.8.8 0 0 1-.8-.8Z' },
    { d: 'M8.8 3.2a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v9.6a.8.8 0 0 1-.8.8h-2a.8.8 0 0 1-.8-.8Z' }],
  bag: [{ d: 'M2.8 5.6h10.4l-.9 8.6H3.7Z' }, { d: 'M5.5 7.4V4.2a2.5 2.5 0 0 1 5 0v3.2', stroke: 1.4 }, { d: 'M5.5 7v.6M10.5 7v.6', stroke: 1.3, cut: true }],
  // (item 624, the owner's 「hover 會變成手的符號，需另外設計 cursor」: the hands for taking hold of the owner. Open: four fingers up off a round
  // palm, the thumb out to the left; shaking: the same smaller with a swing mark either side; closed: the fingers folded over, their
  // knuckles' lines cut in)
  handOpen: [{ d: 'M5 8.4V3.6M7.4 8V2.6M9.8 8V3M12 8.8V4.8', stroke: 1.9 }, { d: 'M4 8.2h9.2v3.3a3.3 3.3 0 0 1-3.3 3.3H7.3A3.3 3.3 0 0 1 4 11.5Z' },
    { d: 'M4.6 10.6 2.3 8', stroke: 1.9 }],
  handShake: [{ d: 'M6 8.6V4.6M8 8.2V3.8M10 8.2V4.2M11.8 8.8V5.6', stroke: 1.6 }, { d: 'M5.2 8.4h7.4v2.8a2.8 2.8 0 0 1-2.8 2.8H8a2.8 2.8 0 0 1-2.8-2.8Z' },
    { d: 'M5.6 10.4 3.8 8.4', stroke: 1.6 }, { d: 'M1.6 5.6a6.5 6.5 0 0 0 0 5.4M15 5.6a6.5 6.5 0 0 1 0 5.4', stroke: 1.1 }],
  handFist: [{ d: 'M4 6.6h8.6a1.6 1.6 0 0 1 1.6 1.6v3.3a3.3 3.3 0 0 1-3.3 3.3H7.3A3.3 3.3 0 0 1 4 11.5Z' },
    { d: 'M6.7 6.9v2.2M9.1 6.9v2.2M11.5 6.9v2.2', stroke: 0.8, cut: true }, { d: 'M4.5 9.8 2.9 8.3', stroke: 1.8 }],
  // (fast forward: two filled wedges, nose to tail)
  fast: [{ d: 'M1.8 3.4 8 8 1.8 12.6Z' }, { d: 'M8 3.4 14.2 8 8 12.6Z' }],
  // (the tools' menu: three bars)
  menu: [{ d: 'M2.5 4.2h11M2.5 8h11M2.5 11.8h11', stroke: S }],
  close: [{ d: 'M4 4l8 8M12 4l-8 8', stroke: S }],
  minus: [{ d: 'M3.5 8h9', stroke: S }],
  plus: [{ d: 'M8 3.5v9M3.5 8h9', stroke: S }],
  chevL: [{ d: 'M10 3.2 5.2 8 10 12.8', stroke: S }],
  chevR: [{ d: 'M6 3.2 10.8 8 6 12.8', stroke: S }],
  // (a group shut or open in a list: a small filled wedge)
  caretR: [{ d: 'M5.5 3.8 11 8l-5.5 4.2Z' }],
  caretD: [{ d: 'M3.8 5.5h8.4L8 11Z' }],
  // (pull to refresh: a circling arrow, clockwise; undo: the same the other way)
  refresh: [{ d: 'M12.8 9.2A5 5 0 1 1 11 4.2', stroke: S }, { d: 'M13.4 1.8v4.4H9Z' }],
  undo: [{ d: 'M3.2 9.2A5 5 0 1 0 5 4.2', stroke: S }, { d: 'M2.6 1.8v4.4H7Z' }],
  // (item 1979: things of several sizes put away close side by side)
  tidy: [{ d: 'M2 2.8c0-.4.4-.8.8-.8h5c.4 0 .8.4.8.8v5c0 .4-.4.8-.8.8h-5a.8.8 0 0 1-.8-.8Z' }, { d: 'M10.2 2.8c0-.4.4-.8.8-.8h2.2c.4 0 .8.4.8.8v5c0 .4-.4.8-.8.8H11a.8.8 0 0 1-.8-.8Z' }, { d: 'M2 11c0-.4.4-.8.8-.8h2.2c.4 0 .8.4.8.8v2.2c0 .4-.4.8-.8.8H2.8a.8.8 0 0 1-.8-.8Z' }, { d: 'M7.4 11c0-.4.4-.8.8-.8h5c.4 0 .8.4.8.8v2.2c0 .4-.4.8-.8.8h-5a.8.8 0 0 1-.8-.8Z' }],
  // (a quaver, its head leaning, its flag curling down; two beamed together)
  note: [{ d: 'M5.4 13.6c-1.5.4-2.8-.2-2.8-1.3s1.1-2 2.6-2.3c.6-.1 1.1-.1 1.6.1V2.2h1.6c.4 1.8 1.6 2.9 3.4 3.8.9.5 1.4 1.4 1.3 2.6-.6-1.3-2-2-3.5-2.4v5.6c0 1-.9 1.6-2.2 1.8Z' }],
  notes: [{ d: 'M4.4 14.2c-1.4.3-2.6-.2-2.6-1.2s1-1.8 2.4-2c.4-.1.8 0 1.2.1V3.6l8-1.8v8.8c0 .9-.9 1.6-2.2 1.8-1.4.3-2.6-.2-2.6-1.2s1-1.8 2.4-2c.4-.1.8 0 1.2.1V5.2l-5.2 1.2v6c0 .9-.9 1.6-2.6 1.8Z' }],
  heart: [{ d: 'M8 14.2 2.3 8.6A3.4 3.4 0 0 1 8 4.1a3.4 3.4 0 0 1 5.7 4.5Z' }],
  // (item 2007: a married couple's two rings, one through the other, a stone on the one)
  rings: [{ d: 'M5.8 6.2a3.9 3.9 0 1 1 0 7.8A3.9 3.9 0 1 1 5.8 6.2ZM10.6 6.2a3.9 3.9 0 1 1 0 7.8A3.9 3.9 0 1 1 10.6 6.2Z', stroke: 1.5 }, { d: 'M9.2 1.4h2.8l1.2 1.6-2.6 2.7L8 3Z' }],
  // (an old coin, a square hole through it)
  coin: [{ d: 'M8 1.6a6.4 6.4 0 1 1 0 12.8A6.4 6.4 0 1 1 8 1.6Z' }, { d: 'M8 3.4a4.6 4.6 0 1 1 0 9.2A4.6 4.6 0 1 1 8 3.4Z', stroke: 0.8, cut: true },
    { d: 'M6.6 6.6h2.8v2.8H6.6Z', cut: true }],
  // (electricity: a bolt; water: a drop with a gleam; gas (item 1970): a flame, its heart)
  bolt: [{ d: 'M9.4 1.4 3.4 9.2h4l-1.2 5.4 6.4-8.4H8.6Z' }],
  drop: [{ d: 'M8 1.6c2.7 3.6 4.7 6 4.7 8.6a4.7 4.7 0 0 1-9.4 0c0-2.6 2-5 4.7-8.6Z' }, { d: 'M5.8 10.2c0 1.2.7 2.1 1.6 2.4', stroke: 1.1, cut: true }],
  flame: [{ d: 'M8.6 1.2c.3 2.7 4 4.3 4 8.3a4.6 4.6 0 0 1-9.2 0c0-1.9 1-3.2 2-4.2.1 1.2.6 1.9 1.3 2.2-.3-2.3.3-4.7 1.9-6.3Z' },
    { d: 'M8 13.4c-1.1 0-1.9-.8-1.9-1.9 0-1.2 1-1.8 1.6-3 .9 1 2.1 1.7 2.1 3 0 1.1-.8 1.9-1.8 1.9Z', cut: true }],
  // (a receipt: a slip torn in zigzags at its foot, printed lines)
  receipt: [{ d: 'M3.4 1.6h9.2v12.8l-1.53-1.1-1.53 1.1-1.54-1.1L6.47 14.4l-1.53-1.1-1.54 1.1Z' },
    { d: 'M5.4 4.8h5.2M5.4 7.3h5.2M5.4 9.8h3.2', stroke: 1.1, cut: true }],
  // (a roll of tissue stood on end, its core showing, a sheet hanging off its side)
  tissue: [{ d: 'M2.4 5v7.2a4.3 1.8 0 0 0 8.6 0V5Z' }, { d: 'M6.7 3.2a4.3 1.8 0 1 1 0 3.6a4.3 1.8 0 1 1 0-3.6Z', stroke: 0.9, cut: true },
    { d: 'M6.7 4.5a1.3.55 0 1 1 0 1.1a1.3.55 0 1 1 0-1.1Z', cut: true }, { d: 'M11.6 6.6h2.4v7.8l-.8-.5-.8.5-.8-.5Z' }],
  // (paper towels: a stack of folded sheets, the top one drawn up out of it, its fold showing)
  towel: [{ d: 'M2.2 9.4h11.6v4.8H2.2Z' }, { d: 'M2.2 11.8h11.6', stroke: 0.9, cut: true }, { d: 'M4.4 2.2h7.2l1.4 6.2H3Z' },
    { d: 'M4.2 5.4h7.6', stroke: 0.8, cut: true }],
  // (hand soap: a pump bottle, its head and spout on its neck, a label across it)
  soap: [{ d: 'M4.6 6.8h6.8a1.3 1.3 0 0 1 1.3 1.3v5.6a1.3 1.3 0 0 1-1.3 1.3H4.6a1.3 1.3 0 0 1-1.3-1.3V8.1a1.3 1.3 0 0 1 1.3-1.3Z' },
    { d: 'M6.9 4.2h2.2v2.6H6.9Z' }, { d: 'M5.4 2.4h5.6v1.8H5.4ZM11 2.4h2.4v1.1H11Z' }, { d: 'M5.2 9.6h5.6v2.6H5.2Z', cut: true }],
  // (world space: a globe, its meridian and parallels; object space: a box seen from a corner)
  globe: [{ d: 'M8 2a6 6 0 1 1 0 12A6 6 0 1 1 8 2Z', stroke: 1.3 }, { d: 'M8 2c-2.2 2-2.2 10 0 12M8 2c2.2 2 2.2 10 0 12M2.3 6h11.4M2.3 10h11.4', stroke: 1 }],
  box: [{ d: 'M8 1.8 13.6 4.6v6.8L8 14.2 2.4 11.4V4.6ZM2.4 4.6 8 7.4l5.6-2.8M8 7.4v6.8', stroke: 1.3 }],
  // (the developer's tools: a spanner; the character view: a bust)
  tools: [{ d: 'M10.8 1.8a3.4 3.4 0 0 0-3.2 4.5L2.2 11.7a1.5 1.5 0 0 0 2.1 2.1l5.4-5.4a3.4 3.4 0 0 0 4.5-3.2l-2 2-2-.5-.5-2Z' }],
  person: [{ d: 'M8 1.8a3 3 0 1 1 0 6A3 3 0 1 1 8 1.8Z' }, { d: 'M2.4 14.2c.4-3.2 2.6-5 5.6-5s5.2 1.8 5.6 5Z' }],
  // (a group: a frame with a filled square in it)
  group: [{ d: 'M2.4 2.4h11.2v11.2H2.4Z', stroke: 1.3 }, { d: 'M5.2 5.2h5.6v5.6H5.2Z' }],
  search: [{ d: 'M6.8 2.2a4.6 4.6 0 1 1 0 9.2A4.6 4.6 0 1 1 6.8 2.2Z', stroke: S }, { d: 'M10.2 10.2 14 14', stroke: 2 }],
  arrowR: [{ d: 'M2.2 8h10.6M8.8 4 12.8 8l-4 4', stroke: S }],
  // (a tick: a step done (the editor's start-up, item 190))
  check: [{ d: 'M3 8.6 6.3 11.6 13 4.6', stroke: S }],
  // (the back office's (item 184): a day's page, a list, two people)
  calendar: [{ d: 'M2.8 4.2h10.4v9H2.8zM2.8 7h10.4M5.4 2.6v3M10.6 2.6v3', stroke: S }],
  list: [{ d: 'M6 4.5h7.2M6 8h7.2M6 11.5h7.2M2.9 4.5h.2M2.9 8h.2M2.9 11.5h.2', stroke: S }],
  people: [{ d: 'M6 7.4a2.1 2.1 0 1 0 0-4.2 2.1 2.1 0 0 0 0 4.2ZM2.3 13.2c0-2.1 1.7-3.7 3.7-3.7s3.7 1.6 3.7 3.7M10.9 7a1.8 1.8 0 1 0 0-3.6M12 9.7c1.2.4 1.9 1.7 1.9 3.3', stroke: S }],
  arrowU: [{ d: 'M8 13.8V3.2M4 7.2 8 3.2l4 4', stroke: S }],
  // (no entry: a ring struck through)
  ban: [{ d: 'M8 2a6 6 0 1 1 0 12A6 6 0 1 1 8 2Z', stroke: 1.8 }, { d: 'M3.8 3.8l8.4 8.4', stroke: 1.8 }],
  lock: [{ d: 'M5.2 7.4V5.2a2.8 2.8 0 0 1 5.6 0v2.2', stroke: 1.7 }, { d: 'M4.3 7.2h7.4a1 1 0 0 1 1 1v4.6a1 1 0 0 1-1 1H4.3a1 1 0 0 1-1-1V8.2a1 1 0 0 1 1-1Z' }, { d: 'M8 9.6v1.9', stroke: 1.5, cut: true }],
  // (a game pad: a rounded body, a cross on its left, two buttons on its right: one of the staff slacking at their handheld game)
  gamepad: [{ d: 'M4.6 4.4h6.8c2 0 3.3 1.6 3.6 3.6l.6 3.4c.2 1.4-1.3 2.4-2.4 1.5L11.2 11H4.8l-2 1.9c-1.1.9-2.6-.1-2.4-1.5L1 8c.3-2 1.6-3.6 3.6-3.6Z' },
    { d: 'M4.6 6.4v3M3.1 7.9h3', stroke: 1.1, cut: true }, { d: 'M10.6 7.3a.75.75 0 1 1 0 1.5a.75.75 0 1 1 0-1.5ZM12.4 8.6a.75.75 0 1 1 0 1.5a.75.75 0 1 1 0-1.5Z', cut: true }],
  // (an eye: the view's, as on the views button)
  eye: [{ d: 'M1.4 8S3.8 3.6 8 3.6 14.6 8 14.6 8 12.2 12.4 8 12.4 1.4 8 1.4 8Z', stroke: 1.3 }, { d: 'M8 5.9a2.1 2.1 0 1 1 0 4.2A2.1 2.1 0 1 1 8 5.9Z' }],
  // (a review found useful: a thumb up, its cuff beside it)
  thumb: [{ d: 'M1.6 7.2h2.8v6.6H1.6Z' }, { d: 'M5.4 7.2 8.2 2.3c.5-.9 2-.6 2 .6v3.3h3.1c.9 0 1.6.8 1.4 1.7l-1.1 5.1c-.2.7-.8 1.2-1.5 1.2H5.4Z' }],
  // (the game's guide (item 388): a fish, head to the left, its eye and gill cut out of it, its tail forked)
  fish: [{ d: 'M1.2 8C2.8 4.7 5.9 3.6 8.4 3.9c2 .2 3.3 1.5 4.2 2.6L15.2 4.4v7.2l-2.6-2.1c-.9 1.1-2.2 2.4-4.2 2.6C5.9 12.4 2.8 11.3 1.2 8Z' },
    { d: 'M5.5 7.2a.95.95 0 1 1-1.9 0a.95.95 0 1 1 1.9 0Z', cut: true }, { d: 'M7.4 5.4Q8.7 8 7.4 10.6', stroke: 1.1, cut: true }],
  // (a customer's steam: three wisps rising; their cross face: brows down, a frown; their delight: eyes shut with smiling, mouth wide)
  steam: [{ d: 'M4 14c-1.6-2 1.6-3 0-5s1.6-3 0-5M8 13c-1.6-2 1.6-3 0-5s1.6-3 0-5M12 14c-1.6-2 1.6-3 0-5s1.6-3 0-5', stroke: 1.4 }],
  crossFace: [{ d: 'M8 1.9a6.1 6.1 0 1 1 0 12.2A6.1 6.1 0 1 1 8 1.9Z', stroke: 1.3 }, { d: 'M4.6 5.4l2.2 1.2M11.4 5.4l-2.2 1.2', stroke: 1.3 },
    { d: 'M6 8.4h.1M10 8.4h.1', stroke: 1.9 }, { d: 'M5.6 11.9q2.4-1.9 4.8 0', stroke: 1.3 }],
  gladFace: [{ d: 'M8 1.9a6.1 6.1 0 1 1 0 12.2A6.1 6.1 0 1 1 8 1.9Z', stroke: 1.3 }, { d: 'M4.7 7.4q1.1-1.5 2.2 0M9.1 7.4q1.1-1.5 2.2 0', stroke: 1.3 },
    { d: 'M4.8 9.4h6.4a3.2 3 0 0 1-6.4 0Z' }],
  // (one going up a stair (item 428, the owner's 「cursor 需克制化，一個人走樓梯的樣子」): four treads rising to the right, filled; on them one
  // climbing, leaning into it, the back foot on the first tread, the front on the second, the arms swinging)
  climb: [{ d: 'M1 15v-2.6h3.5V9.9H8V7.4h3.5V4.9H15V15Z' },
    { d: 'M6.6 1.3a1.45 1.45 0 1 1 0 2.9a1.45 1.45 0 1 1 0-2.9Z' },
    { d: 'M6.3 4.9 5.3 8.2M5.3 8.2 4.4 10.3 3.6 12.2M5.3 8.2 7.4 8.7 7.7 9.7M6.1 5.6 4.3 7.1M6.1 5.6 8.1 6.3', stroke: 1.25 }],
}

/** the icon as SVG markup, for the DOM the developer panel builds by hand */
export function glyphSvg(id: GlyphId, size = 12) {
  const parts = GLYPHS[id].map((p) => {
    const col = p.cut ? 'var(--icon-cut, #fff)' : 'currentColor'
    const more = `${p.o !== undefined ? ` opacity="${p.o}"` : ''}${p.eo ? ' fill-rule="evenodd"' : ''}`
    return p.stroke ? `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${p.stroke}" stroke-linecap="round" stroke-linejoin="round"${more}/>`
      : `<path d="${p.d}" fill="${col}"${more}/>`
  }).join('')
  return `<svg class="game-icon" viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true">${parts}</svg>`
}

/** the icon as the mouse's pointer draws it (glyphCursor's picture; item 1376, drawn on the page where it can't be: a stray cat's scruff held
 * in it): an svg's data url, `size` across, dark with a pale halo round it so it reads on any ground; its own 16 units 1 in from its edge */
export function glyphPicture(id: GlyphId, size = 32) {
  const INK = '#24160c', HALO = '#fff6e6'
  const halo = GLYPHS[id].filter((p) => !p.cut).map((p) => (p.stroke
    ? `<path d="${p.d}" fill="none" stroke="${HALO}" stroke-width="${p.stroke + 1.5}" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<path d="${p.d}" fill="${HALO}" stroke="${HALO}" stroke-width="1.5" stroke-linejoin="round"/>`)).join('')
  // (a hole of an even-odd part shows the halo under it, as a cut part's colour does)
  const ink = GLYPHS[id].map((p) => (p.stroke
    ? `<path d="${p.d}" fill="none" stroke="${p.cut ? HALO : INK}" stroke-width="${p.stroke}" stroke-linecap="round" stroke-linejoin="round"${p.o !== undefined ? ` opacity="${p.o}"` : ''}/>`
    : `<path d="${p.d}" fill="${p.cut ? HALO : INK}"${p.eo ? ' fill-rule="evenodd"' : ''}${p.o !== undefined ? ` opacity="${p.o}"` : ''}/>`)).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 18 18" width="${size}" height="${size}">${halo}${ink}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
/** the icon as the mouse's pointer (a CSS cursor): glyphPicture's, its point at `hot` (its own 16 units); the hand after it where a picture's
 * not taken */
export function glyphCursor(id: GlyphId, hot: [number, number] = [2, 2], size = 32) {
  const k = size / 18
  return `url("${glyphPicture(id, size)}") ${Math.round((hot[0] + 1) * k)} ${Math.round((hot[1] + 1) * k)}, pointer`
}

/** the icon painted on a canvas: its top left at (x, y), `size` across, in `ink` (cut parts in `cut`, the background's colour) */
export function drawGlyph(g: CanvasRenderingContext2D, id: GlyphId, x: number, y: number, size: number, ink: string, cut = 'transparent') {
  g.save()
  g.translate(x, y)
  g.scale(size / 16, size / 16)
  g.lineCap = 'round'; g.lineJoin = 'round'
  // (a fainter part fainter than whatever the canvas was set to)
  const alpha = g.globalAlpha
  for (const p of GLYPHS[id]) {
    const path = new Path2D(p.d)
    const col = p.cut ? cut : ink
    if (col === 'transparent') {
      // (a hole: cut through what's under it)
      g.globalCompositeOperation = 'destination-out'
    }
    g.globalAlpha = alpha * (p.o ?? 1)
    if (p.stroke) { g.lineWidth = p.stroke; g.strokeStyle = col === 'transparent' ? '#000' : col; g.stroke(path) }
    else { g.fillStyle = col === 'transparent' ? '#000' : col; g.fill(path, p.eo ? 'evenodd' : 'nonzero') }
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = alpha
  }
  g.restore()
}

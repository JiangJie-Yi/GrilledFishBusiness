// What's drawn on each of the shop's notes and coins (item 1978): scripts/cash-art.mjs's `L` has the pens (its fine lines, its engravings, the
// shop's fish, flame and lantern), here is what they draw, currency by currency. Sizes in millimetres, the real money's.

/** each currency's notes (value in its smallest unit, millimetres across and down) and coins (value, millimetres across, its hole's) */
export const NOTES_MM = {
  JPY: [[10000, 160, 76], [5000, 156, 76], [1000, 150, 76]],
  NTD: [[1000, 160, 70], [500, 155, 70], [100, 145, 70]],
  USD: [[2000, 156, 66], [1000, 156, 66], [500, 156, 66], [100, 156, 66]],
}
export const COINS_MM = {
  JPY: [[500, 26.5], [100, 22.6], [50, 21, 4], [10, 23.5], [5, 22, 5], [1, 20]],
  NTD: [[50, 28], [10, 26], [5, 22], [1, 20]],
  USD: [[25, 24.3], [10, 17.9], [5, 21.2], [1, 19]],
}

const doc = (W, H, body, bg = null) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg ? `<rect width="${W}" height="${H}" fill="${bg}"/>` : ''}${body}</svg>`
const stops = (cs) => cs.map((c, i) => `<stop offset="${(i / (cs.length - 1)).toFixed(3)}" stop-color="${c}"/>`).join('')
const line = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"/>`
const text = (L, s, x, y, size, { font = L.ROMAN, fill = '#000', anchor = 'middle', weight = 400, space = 0, stroke = null, sw = 0, style = '' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${space ? ` letter-spacing="${space}"` : ''}${stroke ? ` stroke="${stroke}" stroke-width="${sw}" paint-order="stroke"` : ''} ${style}>${L.esc(s)}</text>`
/** letters set round a circle, reading clockwise over its top (or, `under`, along its foot, reading left to right) */
function round(L, s, cx, cy, r, mid, step, size, { font = L.ROMAN, fill = '#fff', weight = 700, under = false } = {}) {
  const cs = [...s]
  return cs.map((c, i) => {
    const a = mid + (i - (cs.length - 1) / 2) * step * (under ? -1 : 1), t = (a * Math.PI) / 180
    const x = cx + Math.sin(t) * r, y = cy - Math.cos(t) * r
    return `<text transform="translate(${L.f1(x)},${L.f1(y)}) rotate(${L.f1(under ? a + 180 : a)})" y="${L.f1(size * 0.35)}" text-anchor="middle" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}">${L.esc(c)}</text>`
  }).join('')
}
/** the red round seal with the bream in it, as the bank's stamp is on a real one */
const seal = (L, x, y, r, red) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${red}"/><circle cx="${x}" cy="${y}" r="${r * 0.88}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${r * 0.05}"/>${L.breamSolid(x - r * 0.72, y - r * 0.4, r * 1.44, '#fff', red)}`

/** how a person's engraved: lighter than a cat is, their faces read small */
const SKIN = { gamma: 0.62, lift: 0.1 }

// ================================================================ yen
async function yen(L, o) {
  const { MM, f1 } = L, W = o.w * MM, H = o.h * MM, A = 30, ink = o.ink
  const px = W - 318, pic = await L.engraving(o.who, 680, ink, { flip: o.flip, under: o.light, ...o.cut })
  const kx = o.kx ?? 1000
  const ground = `
    <defs><linearGradient id="p" x1="0" x2="1" y1="0" y2="0.25">${stops(o.paper)}</linearGradient>
      <clipPath id="in"><rect x="${A}" y="${A}" width="${W - 2 * A}" height="${H - 2 * A}" rx="14"/></clipPath>
      <radialGradient id="wm"><stop offset="0" stop-color="#f2ebda" stop-opacity=".84"/><stop offset=".68" stop-color="#f2ebda" stop-opacity=".76"/><stop offset="1" stop-color="#f2ebda" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="#f6f0e1"/>
    <g clip-path="url(#in)"><rect width="${W}" height="${H}" fill="url(#p)"/>
      ${line(L.waves(W, H, { step: 11, amp: 13, len: 420, amp2: 4, len2: 130, drift: 0.16 }), o.c1, 3, 0.5)}
      ${line(L.waves(W, H, { step: 17, amp: 20, len: 610, amp2: 6, len2: 170, drift: -0.21, y0: 6 }), o.c2, 2.6, 0.4)}
      ${line(L.seigaiha(W - 700, 60, W, H, 46), o.c3, 3, 0.42)}
      ${line(L.flower(kx, H * 0.5, 330, 16, { sx: 1.22 }), o.c3, 2.6, 0.62)}${line(L.flower(kx, H * 0.5, 205, 12, { sx: 1.3, from: 0.1 }), o.c1, 2.8, 0.7)}
      ${line(L.flower(px, 380, 360, 20), o.c1, 2.8, 0.55)}
      <ellipse cx="560" cy="560" rx="215" ry="250" fill="url(#wm)"/>
      <g opacity=".26">${L.breamInk(420, 480, 280, ink, { line: 4 })}</g>
      ${line(L.plait(A, W - A, 62, 40, 7, 34), o.c1, 2.8, 0.9)}${line(L.plait(A, W - A, H - 62, 40, 7, 34), o.c1, 2.8, 0.9)}
    </g>`
  const n = String(o.v)
  const inkOn = `
    <rect x="${A + 5}" y="${A + 5}" width="${W - 2 * A - 10}" height="${H - 2 * A - 10}" rx="10" fill="none" stroke="${ink}" stroke-width="4"/>
    <rect x="${A + 62}" y="${A + 62}" width="${W - 2 * A - 124}" height="${H - 2 * A - 124}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-opacity=".7"/>
    <image x="${f1(px - pic.w / 2)}" y="${H - 38 - pic.h}" width="${pic.w}" height="${pic.h}" href="${pic.url}"/>
    ${text(L, n, 330, 252, n.length > 4 ? 160 : 182, { font: L.PALA, weight: 700, fill: ink, anchor: 'start', stroke: '#fbf5e6', sw: 12 })}
    ${text(L, o.kanji, kx, 540, 214, { font: L.BRUSH, fill: ink, stroke: '#f8f0dc', sw: 14, space: 4 })}
    ${text(L, '居酒屋火鉢券', kx + 26, 238, 72, { font: L.BRUSH, fill: ink, space: 6 })}
    ${text(L, '遊戲用', kx - 66, 704, 52, { font: L.KAI, fill: ink, space: 6, anchor: 'end' })}${text(L, 'IZAKAYA', kx + 60, 686, 32, { font: L.PALA, fill: ink, weight: 700, space: 3, anchor: 'start' })}${text(L, 'HIBACHI', kx + 60, 722, 32, { font: L.PALA, fill: ink, weight: 700, space: 4, anchor: 'start' })}
    ${seal(L, kx, 690, 44, o.red)}
    ${text(L, o.no, 338, 782, 58, { font: L.ROMAN, weight: 700, fill: '#2a2420', anchor: 'start', space: 5 })}
    ${text(L, o.no, W - 118, 146, 52, { font: L.ROMAN, weight: 700, fill: '#2a2420', anchor: 'end', space: 4 })}
    ${text(L, n, W - 112, H - 108, 104, { font: L.PALA, weight: 700, fill: ink, anchor: 'end', stroke: '#fbf5e6', sw: 12 })}
    ${Array.from({ length: o.marks }, (_, i) => `<rect x="${112 + i * 26}" y="${H - 132}" width="13" height="34" fill="${ink}"/><rect x="${W - 128 - i * 26}" y="${H - 132}" width="0" height="0"/>`).join('')}`
  // (the silver strip down its left with the fish and the flame over and over: a real one's hologram)
  const X = 150, w = o.strip === 'patch' ? 132 : 104, y0 = o.strip === 'patch' ? 330 : A + 8, y1 = o.strip === 'patch' ? 560 : H - A - 8
  const shape = `<rect x="${X}" y="${y0}" width="${w}" height="${y1 - y0}" rx="${o.strip === 'patch' ? 20 : 4}"/>`
  let figures = ''
  for (let y = y0 + 18, i = 0; y < y1 - 60; y += 78, i++) figures += i % 2 ? L.at(X + w / 2 - 30, y, 0.6, `<path d="${L.FLAME}"/>`) : L.breamSolid(X + 7, y + 6, w - 14, 'currentColor', 'none')
  const strip = `<defs><linearGradient id="h" x1="0" x2="1" y1="0" y2="1">${stops(['#cfe3ea', '#e9e2f1', '#f4efd9', '#cde8dc', '#dfe0f2', '#f3e2e4', '#d5e6ee'])}</linearGradient></defs>
    <g fill="url(#h)">${shape}</g><g color="#8fa3ad" fill="#8fa3ad" opacity=".75">${figures}</g>`
  return { W, H, ground, under: '', ink: inkOn, over: strip, shine: `<g fill="#fff">${shape}</g><g color="#777" fill="#777">${figures}</g>` }
}

// ================================================================ NT$
async function ntd(L, o) {
  const { MM, f1 } = L, W = o.w * MM, H = o.h * MM, ink = o.ink
  const ground = `
    <defs><linearGradient id="p" x1="0" x2="1" y1="0.1" y2="0">${stops(o.paper)}</linearGradient>
      <radialGradient id="wm"><stop offset="0" stop-color="#f3efe4" stop-opacity=".82"/><stop offset=".62" stop-color="#f3efe4" stop-opacity=".72"/><stop offset="1" stop-color="#f3efe4" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#p)"/>
    ${line(L.waves(W, H, { step: 10, amp: 16, len: 520, amp2: 5, len2: 140, drift: 0.14 }), o.c1, 3.2, 0.46)}
    ${line(L.waves(W, H, { step: 15, amp: 24, len: 700, amp2: 7, len2: 190, drift: -0.2, y0: 5 }), o.c2, 2.8, 0.42)}
    <ellipse cx="250" cy="500" rx="225" ry="240" fill="url(#wm)"/><g opacity=".28">${L.at(160, 390, 1.9, `<path d="${L.FLAME}" fill="${ink}"/>`)}</g>
    ${line(L.flower(o.kx, 470, 300, 18, { sx: 1.35 }), o.c3, 2.8, 0.7)}${line(L.flower(o.kx, 470, 180, 13, { sx: 1.45, from: 0.15 }), o.c1, 3, 0.75)}
    ${line(L.flower(o.px, 420, 390, 22), o.c2, 2.8, 0.6)}${line(L.flower(o.px, 420, 250, 15, { from: 0.1 }), o.c1, 2.8, 0.5)}
    ${line(L.plait(0, W, 40, 46, 8, 30), ink, 2.8, 0.75)}${line(L.plait(0, W, H - 40, 46, 8, 30), ink, 2.8, 0.75)}
    ${line(L.plait(0, W, 84, 22, 4, 60), o.c1, 2.4, 0.9)}${line(L.plait(0, W, H - 84, 22, 4, 60), o.c1, 2.4, 0.9)}`
  const n = String(o.v)
  let people = ''
  for (const [who, x, h, flip, up] of o.who) { const p = await L.engraving(who, h, ink, { flip, under: o.light, ...(who === 'cat' ? {} : SKIN) }); people += `<image x="${f1(x - p.w / 2)}" y="${H - 62 - (up ?? 0) - p.h}" width="${p.w}" height="${p.h}" href="${p.url}"/>` }
  const inkOn = `
    ${o.behind ? o.behind(L, W, H) : ''}${people}${o.front ? o.front(L, W, H) : ''}
    ${text(L, n, 74, 262, 190, { font: L.PALA, weight: 700, fill: ink, anchor: 'start', stroke: o.light, sw: 12 })}
    ${text(L, o.kanji, o.kx, 540, 214, { font: L.BRUSH, fill: ink, stroke: o.light, sw: 16, space: 8 })}
    ${text(L, '居酒屋火鉢', o.kx, 214, 84, { font: L.BRUSH, fill: ink, space: 20, stroke: o.light, sw: 6 })}
    ${text(L, '遊戲幣　不可流通', o.kx - 20, 652, 44, { font: L.KAI, fill: ink, space: 6 })}${seal(L, o.kx + 236, 636, 40, o.red)}
    ${text(L, o.no, 74, 706, 56, { font: L.ROMAN, weight: 700, fill: '#23201e', anchor: 'start', space: 5 })}
    ${text(L, o.no, W - (o.strip ? 200 : 74), 162, 50, { font: L.ROMAN, weight: 700, fill: o.red, anchor: 'end', space: 4 })}
    ${text(L, n, W - (o.strip ? 200 : 70), H - 116, 118, { font: L.PALA, weight: 700, fill: ink, anchor: 'end', stroke: o.light, sw: 14 })}`
  // (the thread through it, in and out of the paper; the thousand's silver strip down its right)
  const tx = o.thread
  let thread = ''
  for (let y = 0, i = 0; y < H; y += 74, i++) thread += `<rect x="${tx}" y="${y}" width="17" height="40"/>`
  const s = o.strip ? `<rect x="${W - 168}" y="0" width="96" height="${H}"/>` : ''
  let fig = ''
  if (o.strip) for (let y = 26, i = 0; y < H - 60; y += 86, i++) fig += i % 2 ? L.at(W - 150, y, 0.6, `<path d="${L.FLAME}"/>`) : L.breamSolid(W - 162, y + 8, 84, 'currentColor', 'none')
  return { W, H, ground, ink: inkOn, under: `<g fill="#aeb9bf">${thread}</g>`, over: `<defs><linearGradient id="h" x1="0" x2="1" y1="0" y2="1">${stops(['#c8dbea', '#e4e2f0', '#eef0dc', '#c6e2dc', '#dadcf0', '#efe0e6', '#cfe0ee'])}</linearGradient></defs><g fill="url(#h)">${s}</g><g color="#7f96a5" fill="#7f96a5" opacity=".8">${fig}</g>`,
    shine: `<g fill="#fff">${thread}${s}</g><g color="#777" fill="#777">${fig}</g>` }
}

// ================================================================ US$
async function usd(L, o) {
  const { MM, f1 } = L, W = o.w * MM, H = o.h * MM, ink = '#1d2822', green = '#2f6b48', px = o.px
  const pic = await L.engraving(o.who, o.tall ?? 510, ink, { flip: o.flip, under: '#eef0e2', ...(o.oval ? {} : SKIN) })
  const n = o.face
  const ground = `
    <defs><linearGradient id="p" x1="0" x2="1" y1="0" y2="0">${stops(o.paper)}</linearGradient>
      <radialGradient id="c" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${o.glow}" stop-opacity=".9"/><stop offset=".65" stop-color="${o.glow}" stop-opacity=".45"/><stop offset="1" stop-color="${o.glow}" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="#e9ead9"/><rect x="58" y="58" width="${W - 116}" height="${H - 116}" fill="url(#p)"/>
    <ellipse cx="${W * 0.5}" cy="${H * 0.5}" rx="${W * 0.44}" ry="${H * 0.52}" fill="url(#c)"/>
    ${line(L.waves(W, H, { step: 12, amp: 10, len: 480, amp2: 4, len2: 150, drift: 0.12 }), o.c1, 2.4, 0.3)}
    ${line(L.flower(W * 0.76, H * 0.47, 250, 18, { sx: 1.15 }), o.c1, 2.6, 0.5)}
    ${o.v === 100 ? '' : `<g opacity=".3">${L.breamInk(W * 0.6, 150, 560, o.c2, { line: 5, flip: true })}</g>`}`
  // (the frame: a dark band with plaits cut into it, a flower at each corner behind its figure)
  const B = 50, frame = `
    <path fill-rule="evenodd" fill="${ink}" d="M22,22H${W - 22}V${H - 22}H22ZM${B + 22},${B + 22}V${H - B - 22}H${W - B - 22}V${B + 22}Z"/>
    ${line(L.plait(22, W - 22, 47, 36, 5, 44) + L.plait(22, W - 22, H - 47, 36, 5, 44), '#e9ead9', 3, 0.95)}
    ${[[47, 0], [W - 47, 1]].map(([x]) => { let d = ''; for (let k = 0; k < 5; k++) { const p = []; for (let i = 0; i <= 90; i++) { const u = i / 90; p.push([x + 17 * Math.sin(u * Math.PI * 2 * 17 + (k / 5) * Math.PI * 2), 22 + (H - 44) * u]) } d += L.pathOf(p) } return line(d, '#e9ead9', 3, 0.95) }).join('')}
    <rect x="16" y="16" width="${W - 32}" height="${H - 32}" fill="none" stroke="${ink}" stroke-width="4"/>
    <rect x="${B + 30}" y="${B + 30}" width="${W - 2 * B - 60}" height="${H - 2 * B - 60}" fill="none" stroke="${ink}" stroke-width="3"/>`
  const corner = (x, y, size) => `<ellipse cx="${x}" cy="${y}" rx="${size * 0.36 * n.length + size * 0.34}" ry="${size * 0.58}" fill="#e9ead9"/>${line(L.rosette(x, y, size * 0.42, size * 0.12, 14, 5, { sx: 0.62 + n.length * 0.36 }), ink, 2.2, 0.7)}${text(L, n, x, y + size * 0.36, size, { font: L.PALA, weight: 700, fill: ink, stroke: '#e9ead9', sw: 12 })}`
  const inkOn = `${frame}
    ${line(L.flower(px, H * 0.5, 262, 24, { sx: 0.92, sy: 1.12 }), ink, 2, 0.35)}
    ${o.oval ? `<ellipse cx="${px}" cy="${H * 0.5}" rx="238" ry="296" fill="#e6e8d8" stroke="${ink}" stroke-width="9"/>${line(L.rosette(px, H * 0.5, 262, 12, 40, 3, { sx: 0.92, sy: 1.16 }), ink, 2.6, 0.8)}<defs><clipPath id="ov"><ellipse cx="${px}" cy="${H * 0.5}" rx="232" ry="290"/></clipPath></defs>` : ''}
    <g${o.oval ? ' clip-path="url(#ov)"' : ''}><image x="${f1(px - pic.w / 2)}" y="${H - 126 - pic.h}" width="${pic.w}" height="${pic.h}" href="${pic.url}"/></g>
    ${corner(178, 158, 128)}${corner(W - 178, 158, 128)}${corner(168, H - 152, 104)}
    ${text(L, 'THE IZAKAYA HIBACHI', W * 0.5, 138, 66, { font: L.ROMAN, weight: 700, fill: ink, space: 7, stroke: '#e9ead9', sw: 8 })}
    ${text(L, 'GRILLED FISH NOTE', W * 0.72, 194, 34, { font: L.PALA, weight: 700, fill: ink, space: 3 })}
    ${text(L, 'FOR USE IN THE GAME ONLY', W * 0.72, 230, 25, { font: L.PALA, weight: 700, fill: ink, space: 1 })}
    ${text(L, o.words, W * 0.735, H * 0.555, 122, { font: L.ROMAN, weight: 700, fill: '#8d978c', space: 10 })}
    ${(() => { const X = px - 470, Y = H * 0.56, r = 86; return `${line(L.rosette(X, Y, r, 9, 30, 2), ink, 5)}<circle cx="${X}" cy="${Y}" r="${r * 0.8}" fill="none" stroke="${ink}" stroke-width="4"/>${L.breamSolid(X - 58, Y - 33, 116, ink, '#e9ead9')}` })()}
    ${(() => { const X = W * 0.735, Y = H * 0.5, r = 104; return `${line(L.rosette(X, Y, r, 10, 34, 2), green, 6)}<circle cx="${X}" cy="${Y}" r="${r * 0.82}" fill="none" stroke="${green}" stroke-width="5"/><g opacity=".92">${L.at(X - 56, Y - 60, 1.12, `<path d="${L.FLAME}" fill="${green}"/><path d="${L.FLAME_IN}" fill="#e9ead9"/>`)}</g>` })()}
    ${text(L, o.no, 100, 300, 42, { font: L.ROMAN, weight: 700, fill: green, anchor: 'start', space: 2 })}
    ${text(L, o.no, W - 100, H - 232, 46, { font: L.ROMAN, weight: 700, fill: green, anchor: 'end', space: 4 })}
    <rect x="${W * 0.5 - 340}" y="${H - 158}" width="680" height="74" fill="#e9ead9" stroke="${ink}" stroke-width="4"/>${text(L, `${o.words} DOLLAR${o.v === 100 ? '' : 'S'}`, W * 0.5, H - 101, 58, { font: L.ROMAN, weight: 700, fill: ink, space: 6 })}
    ${text(L, 'IN FISH WE TRUST', W * 0.735, H - 184, 32, { font: L.PALA, weight: 700, fill: ink, space: 4 })}
    ${o.v === 100 ? corner(W - 168, H - 152, 104) : text(L, n, W - 106, H - 96, 150, { font: L.PALA, weight: 700, fill: 'url(#shift)', anchor: 'end', stroke: '#e9ead9', sw: 12 }).replace('<text', '<defs><linearGradient id="shift" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#b5713e"/><stop offset=".55" stop-color="#8a7a45"/><stop offset="1" stop-color="#3f7a55"/></linearGradient></defs><text')}`
  // (the thread shows faintly; the figure at the foot shifts in the light)
  return { W, H, ground, under: o.v === 100 ? '' : `<rect x="${o.thread}" y="60" width="13" height="${H - 120}" fill="#b9bfae" opacity=".75"/>`, ink: inkOn, over: '', shine: '' }
}

// ================================================================ their backs, at half the size: the fish over the waves, their figures
function back(L, o, W, H) {
  const ink = o.back ?? o.ink, n = o.face ?? String(o.v), us = o.usd
  const bg = us ? '#e6e8d6' : null
  return `${bg ? `<rect width="${W}" height="${H}" fill="${bg}"/>` : `<defs><linearGradient id="p" x1="1" x2="0" y1="0" y2="0.2">${stops(o.paper)}</linearGradient></defs><rect width="${W}" height="${H}" fill="${o.margin ?? 'url(#p)'}"/><rect x="${o.margin ? 30 : 0}" y="${o.margin ? 30 : 0}" width="${W - (o.margin ? 60 : 0)}" height="${H - (o.margin ? 60 : 0)}" fill="url(#p)"/>`}
    <clipPath id="b"><rect x="${o.margin ? 30 : 0}" y="${o.margin ? 30 : 0}" width="${W - (o.margin ? 60 : 0)}" height="${H - (o.margin ? 60 : 0)}"/></clipPath><g clip-path="url(#b)">${line(L.waves(W, H, { step: 13, amp: 12, len: 430, amp2: 4, len2: 140, drift: 0.2 }), o.c1, 3, 0.45)}
    ${line(L.flower(W * 0.5, H * 0.48, 380, 22, { sx: 1.5 }), us ? ink : o.c2, 3, 0.55)}
    ${line(L.seigaiha(60, H * 0.7, W - 60, H - 90, 60), ink, 4, 0.75)}</g>
    ${L.breamInk(W * 0.5 - 330, H * 0.5 - 190, 660, ink, { paper: us ? '#eceedd' : o.light, line: 6, flip: true })}
    ${us ? `<path fill-rule="evenodd" fill="${ink}" d="M24,24H${W - 24}V${H - 24}H24ZM84,84V${H - 84}H${W - 84}V84Z"/>${line(L.plait(24, W - 24, 54, 42, 5, 40) + L.plait(24, W - 24, H - 54, 42, 5, 40), '#e6e8d6', 4)}` : `<rect x="44" y="44" width="${W - 88}" height="${H - 88}" fill="none" stroke="${ink}" stroke-width="5"/>`}
    ${[[210, 230], [W - 210, 230], [210, H - 150], [W - 210, H - 150]].map(([x, y]) => text(L, n, x, y, 150, { font: L.PALA, weight: 700, fill: ink, stroke: us ? '#e6e8d6' : o.light, sw: 16 })).join('')}
    ${text(L, us ? 'THE IZAKAYA HIBACHI' : '居酒屋火鉢', W * 0.5, us ? 186 : 200, us ? 84 : 110, { font: us ? L.ROMAN : L.BRUSH, weight: us ? 700 : 400, fill: ink, space: us ? 8 : 30, stroke: us ? '#e6e8d6' : o.light, sw: 12 })}`
}

// ================================================================ coins
/** a coin's metal: its colour, its shade in the hollows, how smooth */
const METAL = {
  gold: { on: '#dcb765', low: '#8a6426', edge: '#c49a48', rough: 0.3 },
  brass: { on: '#d9b04e', low: '#7f5a1c', edge: '#bb913a', rough: 0.33 },
  silver: { on: '#d3d6d8', low: '#70757a', edge: '#b4b8bb', rough: 0.27 },
  copper: { on: '#c2794a', low: '#6b3519', edge: '#a5603a', rough: 0.34 },
  bronze: { on: '#b57645', low: '#5f3417', edge: '#996036', rough: 0.36 },
  alu: { on: '#dfe2e3', low: '#8b9194', edge: '#c3c8ca', rough: 0.46 },
}
const leaves = (cx, cy, r, from, to, n, size) => { let s = ''; for (let i = 0; i < n; i++) { const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180, x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r, dir = Math.sign(to - from) || 1; for (const o of [-1, 1]) s += `<ellipse cx="0" cy="0" rx="${size * 0.36}" ry="${size}" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${((a * 180) / Math.PI + dir * 90 + o * 38).toFixed(1)}) translate(0,${-size * 0.75})"/>` } return s }
/** what stands up on each coin, in a square of 512 with its middle at 256: white on nothing */
const COIN_FACE = {
  JPY: {
    500: (L) => `<g fill="#fff">${text(L, '500', 256, 340, 146, { font: 'Arial Black', fill: '#fff', weight: 900 })}${L.breamSolid(160, 112, 192, '#fff', '#000')}${round(L, '居酒屋火鉢', 256, 256, 214, 0, 19, 42, { font: L.SONG })}${round(L, '五百円', 256, 256, 214, 180, 20, 42, { font: L.SONG, under: true })}${[90, 270].map((a) => { const t = (a * Math.PI) / 180; return `<g transform="translate(${256 + 214 * Math.sin(t)},${256 - 214 * Math.cos(t)}) scale(.3)">${L.sakura()}</g>` }).join('')}</g>`,
    100: (L) => `<g fill="#fff">${text(L, '100', 256, 322, 182, { font: 'Arial Black', fill: '#fff', weight: 900 })}<g transform="translate(256,122) scale(1.02)">${L.sakura()}</g>${round(L, '居酒屋火鉢', 256, 256, 176, 180, 21, 48, { font: L.SONG, under: true })}</g>`,
    50: (L) => `<g fill="#fff">${text(L, '50', 256, 176, 150, { font: 'Arial Black', fill: '#fff', weight: 900 })}${leaves(256, 256, 176, 118, 66, 4, 26)}${leaves(256, 256, 176, 242, 294, 4, 26)}${round(L, '居酒屋火鉢', 256, 256, 176, 180, 20, 46, { font: L.SONG, under: true })}</g>`,
    10: (L) => `<g fill="#fff">${text(L, '10', 256, 322, 208, { font: 'Arial Black', fill: '#fff', weight: 900 })}${leaves(256, 256, 190, 160, 24, 8, 27)}${leaves(256, 256, 190, 200, 336, 8, 27)}<path d="M206,452C230,430 282,430 306,452L282,470L256,456L230,470Z"/><g transform="translate(222,70) scale(.68)"><path d="${L.FLAME}"/></g></g>`,
    5: (L) => `<g fill="#fff" color="#fff">${text(L, '五', 118, 292, 116, { font: L.SONG, weight: 900, fill: '#fff' })}${text(L, '円', 394, 292, 116, { font: L.SONG, weight: 900, fill: '#fff' })}${leaves(256, 262, 176, -56, 46, 9, 21)}<path d="M104,166A182,182 0 0 1 400,154" fill="none" stroke="#fff" stroke-width="8"/>${[0, 1, 2, 3].map((i) => `<rect x="${120 + i * 14}" y="${356 + i * 26}" width="${272 - i * 28}" height="11"/>`).join('')}</g>`,
    1: (L) => `<g fill="#fff">${text(L, '1', 256, 318, 236, { font: 'Arial Black', fill: '#fff', weight: 900 })}<circle cx="256" cy="242" r="132" fill="none" stroke="#fff" stroke-width="13"/>${leaves(256, 256, 190, 72, 26, 3, 24)}${leaves(256, 256, 190, 288, 334, 3, 24)}${round(L, '居酒屋火鉢', 256, 256, 186, 180, 20, 46, { font: L.SONG, under: true })}</g>`,
  },
  NTD: {
    50: (L) => `<g fill="#fff">${text(L, '50', 256, 330, 224, { font: 'Arial Black', fill: '#fff', weight: 900 })}${leaves(256, 256, 192, 128, 86, 3, 26)}${leaves(256, 256, 192, 232, 274, 3, 26)}${round(L, '居酒屋火鉢', 256, 256, 196, 0, 20, 48, { font: L.SONG })}${text(L, '伍拾圓', 256, 436, 58, { font: L.SONG, weight: 900, fill: '#fff', space: 6 })}</g>`,
    10: (L) => `<g fill="#fff">${text(L, '10', 256, 322, 226, { font: 'Arial Black', fill: '#fff', weight: 900 })}${text(L, '拾圓', 256, 430, 66, { font: L.SONG, weight: 900, fill: '#fff', space: 8 })}${round(L, '居酒屋火鉢', 256, 256, 190, 0, 21, 50, { font: L.SONG })}${leaves(256, 256, 188, 136, 84, 4, 25)}${leaves(256, 256, 188, 224, 276, 4, 25)}</g>`,
    5: (L) => `<g fill="#fff">${text(L, '5', 256, 326, 250, { font: 'Arial Black', fill: '#fff', weight: 900 })}${text(L, '伍圓', 256, 438, 70, { font: L.SONG, weight: 900, fill: '#fff', space: 8 })}${round(L, '居酒屋火鉢', 256, 256, 188, 0, 22, 52, { font: L.SONG })}${leaves(256, 256, 176, 132, 70, 5, 26)}${leaves(256, 256, 176, 228, 290, 5, 26)}</g>`,
    1: (L) => `<g fill="#fff">${text(L, '1', 256, 326, 250, { font: 'Arial Black', fill: '#fff', weight: 900 })}${text(L, '壹圓', 256, 438, 70, { font: L.SONG, weight: 900, fill: '#fff', space: 8 })}${round(L, '居酒屋火鉢', 256, 256, 186, 0, 22, 54, { font: L.SONG })}<g transform="translate(66,196) scale(1.05)"><path d="${L.FLAME}"/></g><g transform="translate(342,196) scale(1.05)"><path d="${L.FLAME}"/></g></g>`,
  },
  USD: {
    25: (L) => `<g fill="#fff">${L.breamSolid(112, 92, 288, '#fff', '#000', { flip: true })}${text(L, '25¢', 256, 376, 138, { font: 'Arial Black', fill: '#fff', weight: 900 })}${round(L, 'IZAKAYA HIBACHI', 256, 256, 214, 0, 9.4, 40, { font: L.ROMAN })}${round(L, 'QUARTER DOLLAR', 256, 256, 214, 180, 9.6, 40, { font: L.ROMAN, under: true })}</g>`,
    10: (L) => `<g fill="#fff">${L.at(206, 84, 1.0, `<path d="${L.FLAME}"/>`)}<path d="M232,190H280L268,232H244Z"/>${text(L, '10¢', 256, 352, 132, { font: 'Arial Black', fill: '#fff', weight: 900 })}${leaves(256, 256, 176, 76, 34, 3, 25)}${leaves(256, 256, 176, 284, 326, 3, 25)}${round(L, 'ONE DIME', 256, 256, 206, 180, 13, 52, { font: L.ROMAN, under: true })}</g>`,
    5: (L) => `<g fill="#fff"><path d="M96,196C158,188 206,158 232,118H280C306,158 354,188 416,196L402,212H110ZM222,100H290V112H222Z"/>${[0, 1, 2, 3].map((i) => `<path d="M${172 + i * 43},222H${211 + i * 43}V${272 - (i % 2) * 5}H${172 + i * 43}Z"/>`).join('')}<rect x="138" y="218" width="14" height="84"/><rect x="360" y="218" width="14" height="84"/><ellipse cx="122" cy="248" rx="12" ry="19"/><ellipse cx="390" cy="248" rx="12" ry="19"/><rect x="112" y="298" width="288" height="12"/>${text(L, '5¢', 256, 414, 122, { font: 'Arial Black', fill: '#fff', weight: 900 })}${round(L, 'IN FISH WE TRUST', 256, 256, 212, 0, 9.4, 42, { font: L.ROMAN })}${round(L, 'FIVE CENTS', 256, 256, 214, 180, 10.5, 44, { font: L.ROMAN, under: true })}</g>`,
    1: (L) => `<g fill="#fff">${L.breamSolid(132, 118, 248, '#fff', '#000')}${text(L, '1¢', 256, 378, 142, { font: 'Arial Black', fill: '#fff', weight: 900 })}${round(L, 'IN FISH WE TRUST', 256, 256, 210, 0, 9.8, 44, { font: L.ROMAN })}${round(L, 'ONE CENT', 256, 256, 212, 180, 12, 48, { font: L.ROMAN, under: true })}</g>`,
  },
}
const COIN_METAL = {
  JPY: { 500: ['silver', 'gold'], 100: ['silver'], 50: ['silver'], 10: ['bronze'], 5: ['brass'], 1: ['alu'] },
  NTD: { 50: ['gold'], 10: ['silver'], 5: ['silver'], 1: ['copper'] },
  USD: { 25: ['silver'], 10: ['silver'], 5: ['silver'], 1: ['copper'] },
}
/** which coins' edges are milled */
const MILLED = { JPY: [500, 100, 50], NTD: [50, 10], USD: [25, 10] }

/** a coin struck: its face `size` px across on the page, its colour out of how high each spot stands and what's lodged in its hollows */
async function strike(L, cur, v, mm, hole, size) {
  const S = 512, M = COIN_METAL[cur][v].map((k) => METAL[k]), R = 250
  const h0 = await L.grey(doc(S, S, COIN_FACE[cur][v](L), '#000000'), S, S)
  const soft = L.blurred(h0, S, S, 2), crisp = L.blurred(h0, S, S, 1, 1), wide = L.blurred(h0, S, S, 13)
  const r = L.seeded(L.crc(`${cur}${v}`)), hR = hole ? (hole / mm) * R : 0
  const H = new Float32Array(S * S), low = new Float32Array(S * S), col = Buffer.alloc(S * S * 3), met = new Float32Array(S * S), rough = new Float32Array(S * S)
  // (a few hairlines of a coin that's been round a while)
  const hair = await L.grey(doc(S, S, `<g stroke="#fff" fill="none" stroke-width="1.6">${Array.from({ length: 34 }, () => { const x = r() * S, y = r() * S, a = r() * 6.28, l = 20 + r() * 90; return `<path d="M${x},${y}l${Math.cos(a) * l},${Math.sin(a) * l}" stroke-opacity="${0.25 + r() * 0.5}"/>` }).join('')}</g>`, '#000000'), S, S)
  const hexed = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const on = M.map((m) => hexed(m.on)), dn = M.map((m) => hexed(m.low))
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, d = Math.hypot(x + 0.5 - 256, y + 0.5 - 256)
    // (the rim, the field a little dished, what's struck on it; a ring round the hole)
    const rim = L.ss(R * 0.905, R * 0.935, d) * (1 - L.ss(R * 0.985, R * 1.01, d))
    const ringed = hole ? (1 - L.ss(hR * 1.28, hR * 1.42, d)) * L.ss(hR * 0.98, hR * 1.06, d) : 0
    const inner = M.length > 1 ? L.ss(R * 0.665, R * 0.68, d) : 0
    H[i] = Math.max(rim, ringed, 0.16 * (d / R) ** 2 + soft[i] * 0.66) - (M.length > 1 ? 0.3 * Math.exp(-(((d - R * 0.672) / 4) ** 2)) : 0)
    // (dirt and shade where it's low beside what's high)
    low[i] = Math.min(1, Math.max(0, (wide[i] - crisp[i]) * 1.75 + 0.55 * Math.exp(-(((d - R * 0.885) / 9) ** 2)) + (hole ? 0.4 * Math.exp(-(((d - hR * 1.5) / 7) ** 2)) : 0) + (M.length > 1 ? 0.5 * Math.exp(-(((d - R * 0.672) / 5) ** 2)) : 0)))
    const gx = (n) => crisp[Math.min(S * S - 1, Math.max(0, n))]
    const lit = gx(i + 3 + 3 * S) - gx(i - 3 - 3 * S)
    const wheel = 0.03 * Math.cos(Math.atan2(y - 256, x - 256) * 2 + 0.9) * (1 - crisp[i])
    const up = 0.84 + 0.17 * crisp[i] + 0.11 * rim + 0.13 * lit + wheel - 0.1 * hair[i] * (1 - low[i])
    const a = on[0], b = on[M.length - 1], la = dn[0], lb = dn[M.length - 1]
    // (its very edge the drawn line round it, as everything in the shop has)
    const ringInk = Math.max(L.ss(R * 0.972, R * 0.992, d), hole ? 1 - L.ss(hR * 1.03, hR * 1.12, d) : 0)
    for (let c = 0; c < 3; c++) {
      const hi = (a[c] + (b[c] - a[c]) * inner) * up, lo = la[c] + (lb[c] - la[c]) * inner
      const m = hi + (lo - hi) * low[i] * 0.86
      col[i * 3 + c] = Math.round(Math.min(255, m + ([38, 24, 14][c] - m) * ringInk))
    }
    met[i] = 1 - ringInk
    rough[i] = M[0].rough + 0.34 * low[i] + 0.12 * hair[i] + 0.5 * ringInk
  }
  const down = async (f) => { const b = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i++) b[i * 3] = b[i * 3 + 1] = b[i * 3 + 2] = Math.round(255 * Math.min(1, Math.max(0, f[i]))); const o = await L.sharp(b, { raw: { width: S, height: S, channels: 3 } }).resize(size, size, { kernel: 'lanczos3' }).raw().toBuffer(); return Float32Array.from({ length: size * size }, (_, i) => o[i * 3] / 255) }
  const bump = await down(H), mm1 = await down(met), rr = await down(rough)
  const face = await L.sharp(col, { raw: { width: S, height: S, channels: 3 } }).resize(size, size, { kernel: 'lanczos3' }).raw().toBuffer()
  if (L.SHOW) await L.sharp(col, { raw: { width: S, height: S, channels: 3 } }).png().toFile(`${L.SHOW}/${cur}-coin${v}.png`)
  for (let i = 0; i < bump.length; i++) bump[i] *= 5.2
  return { col: face, bump, mask: (i) => [0.94 * mm1[i], rr[i]] }
}
/** ten coins on edge, one behind another (their edges as they lie in a row), `w` px round and `h` along: each coin's own tone, the dark
 * between two, the glint on either rim, its milling */
function rowOf(L, cur, v, w, h) {
  const M = METAL[COIN_METAL[cur][v].at(-1)], r = L.seeded(L.crc(`${cur}row${v}`)), hexed = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const e = hexed(M.edge), lo = hexed(M.low), on = hexed(M.on), col = Buffer.alloc(w * h * 3), bump = new Float32Array(w * h), met = new Float32Array(w * h), rg = new Float32Array(w * h)
  const milled = MILLED[cur].includes(v), tone = Array.from({ length: 10 }, () => 0.86 + r() * 0.24), out = Array.from({ length: 10 }, () => r()), n = h / 10
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = Math.min(9, Math.floor(y / n)), u = (y + 0.5) / n - k, s = Math.min(u, 1 - u) * 2
    const gap = 1 - L.ss(0.05, 0.24, s), lip = L.ss(0.2, 0.3, s) * (1 - L.ss(0.42, 0.56, s))
    const mill = milled ? 0.5 + 0.5 * Math.cos((x / w) * Math.PI * 2 * 30 + k * 1.3) : 1
    const t = tone[k] * (0.92 + 0.16 * lip) * (milled ? 0.8 + 0.26 * mill : 1)
    for (let c = 0; c < 3; c++) { const m = (e[c] + (on[c] - e[c]) * lip * 0.6) * t; col[i * 3 + c] = Math.round(Math.min(255, m + (lo[c] * 0.34 - m) * gap)) }
    bump[i] = (Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, s * 1.5)) ** 2)) * 3.4 + (milled ? mill * 0.55 * (1 - gap) : 0) + out[k] * 0.7) * 0.9
    met[i] = 0.92 * (1 - gap * 0.7); rg[i] = M.rough + 0.04 + 0.3 * gap
  }
  return { col, bump, mask: (i) => [met[i], rg[i]] }
}

// ================================================================ the paper: a pile's side, the band round a hundred
/** the side of a hundred notes, `w` px along and `h` up: sheet on sheet, each a hair in or out and its own shade, the print showing at its
 * edge here and there (`tint`) */
function sheets(L, key, w, h, tint) {
  const r = L.seeded(L.crc(`side${key}`)), hexed = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16)), col = Buffer.alloc(w * h * 3), bump = new Float32Array(w * h)
  let y = 0
  while (y < h) {
    const t = 1 + Math.floor(r() * 2.4), shade = 0.76 + r() * 0.24, deep = r() < 0.2 ? 0.72 : 1, ph = r() * 9, dyed = r() < 0.5 ? 0.1 + r() * 0.34 : 0.05
    for (let j = 0; j < t && y < h; j++, y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, u = 0.5 + 0.5 * Math.sin(x * 0.021 + ph) * Math.sin(x * 0.057 + ph * 2), k = shade * deep * (j === t - 1 ? 0.8 : 1) * (0.97 + 0.03 * u), d = dyed * u
      for (let c = 0; c < 3; c++) col[i * 3 + c] = Math.round(Math.min(255, ([240, 233, 214][c] * (1 - d) + hexed[c] * d) * k))
      bump[i] = (shade * 1.4 + (j === t - 1 ? -0.7 : 0)) * 0.8
    }
  }
  return { col, bump }
}
const paperBump = (L, key, n) => { const r = L.seeded(L.crc(key)); return Float32Array.from({ length: n }, () => r() * 0.16) }
/** the band round a bundle: paper in its bank's colour, a stripe down either edge, what's in it */
const band = (L, o) => doc(680, 240, `<rect width="680" height="240" fill="${o.paper}"/><rect y="0" width="680" height="26" fill="${o.ink}"/><rect y="214" width="680" height="26" fill="${o.ink}"/><rect y="36" width="680" height="5" fill="${o.ink}"/><rect y="199" width="680" height="5" fill="${o.ink}"/>
  ${text(L, o.text, 300, 152, o.size ?? 86, { font: o.font ?? L.SONG, weight: 700, fill: o.ink, space: 4 })}${o.stamp ? seal(L, 596, 120, 56, '#b5382c') : ''}`)
/** a little plate with a lane's figure on it: bone, the figure as big as it takes (it's read from the stool) */
const plate = (L, s, w, h) => doc(w * 4, h * 4, `<rect width="${w * 4}" height="${h * 4}" fill="#2a180d"/><rect x="8" y="8" width="${w * 4 - 16}" height="${h * 4 - 16}" rx="10" fill="#f1e6ca"/>${text(L, s, w * 2, h * 2 + h * 1.08, h * 3, { font: L.PALA, weight: 700, fill: '#1c0f06' })}`)

/** the plate on the lid behind the notes: brass, screwed down at its two ends, the shop's bream and what the drawer's for cut into it and filled in dark.
 * `cut` what's cut, white on nothing (its bumps) */
function plaque(L, [a, b], cut) {
  const W = 1040, H = 400, on = cut ? '#fff' : '#3a2612', roman = b.length > 5
  const words = `${L.breamSolid(128, 118, 262, on, cut ? '#000' : '#c79a4a')}${text(L, a, 676, roman ? 150 : 146, roman ? 58 : 92, { font: roman ? L.ROMAN : L.SONG, weight: 700, fill: on, space: roman ? 3 : 10 })}<rect x="452" y="178" width="448" height="5" fill="${on}"/>${text(L, b, 676, roman ? 296 : 334, roman ? 88 : 172, { font: roman ? L.ROMAN : L.SONG, weight: 700, fill: on, space: roman ? 3 : 18 })}`
  const screw = (x) => `<circle cx="${x}" cy="200" r="27" fill="${cut ? '#8a8a8a' : '#e2bb6c'}" stroke="${cut ? '#000' : '#7a5820'}" stroke-width="6"/><path d="M${x - 17},${x < 500 ? 188 : 210}L${x + 17},${x < 500 ? 212 : 190}" stroke="${cut ? '#fff' : '#5a3f16'}" stroke-width="8"/>`
  if (cut) return doc(W, H, `<rect x="26" y="26" width="${W - 52}" height="${H - 52}" rx="22" fill="none" stroke="#fff" stroke-width="7"/>${words}${screw(66)}${screw(W - 66)}`, '#000000')
  return doc(W, H, `<defs><linearGradient id="b" x1="0" x2="1" y1="0" y2=".35">${stops(['#c4974a', '#d9b266', '#c89c4e', '#dcb76c', '#c09145'])}</linearGradient></defs><rect width="${W}" height="${H}" fill="#24160c"/>
    <rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="30" fill="url(#b)"/><rect x="26" y="26" width="${W - 52}" height="${H - 52}" rx="22" fill="none" stroke="#6b4a1c" stroke-width="7"/>${words}${screw(66)}${screw(W - 66)}`)
}
/** walnut, oiled: broad soft bands of its grain running up the picture, fine streaks in them, short pores here and there */
function walnut(L, w, h) {
  const r = L.seeded(20261226), col = Buffer.alloc(w * h * 3), bump = new Float32Array(w * h)
  const knots = Array.from({ length: 3 }, () => [r() * w, r() * h, 40 + r() * 70, r() * 6.28])
  // (fine streaks: a value for each column of the grain, a few columns run together)
  const streak = Float32Array.from({ length: 4096 }, () => r()), at = (u) => { const i = Math.floor(u), f = u - i, g = (n) => streak[((n % 4096) + 4096) % 4096]; return g(i) + (g(i + 1) - g(i)) * f }
  const pores = new Float32Array(w * h)
  for (let k = 0; k < (w * h) / 260; k++) { const x = Math.floor(r() * w), y = Math.floor(r() * h), n = 3 + Math.floor(r() * 9); for (let j = 0; j < n && y + j < h; j++) pores[(y + j) * w + x] = 0.35 + 0.5 * r() }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let u = x + 5 * Math.sin(y * 0.0085 + 1.3) + 1.6 * Math.sin(y * 0.027 + x * 0.012)
    for (const [kx, ky, kr, a] of knots) u += 7 * Math.exp(-(((x - kx) / kr) ** 2 + ((y - ky) / (kr * 2.8)) ** 2)) * Math.sin(a + (x - kx) * 0.03)
    const ring = 0.5 + 0.5 * Math.sin(u * 0.085 + 1.1 * Math.sin(u * 0.031)), fine = at(u * 0.55) * 0.6 + at(u * 1.7 + 900) * 0.4, i = y * w + x
    const k = 0.8 + 0.13 * ring + 0.1 * fine - 0.2 * pores[i]
    for (let c = 0; c < 3; c++) col[i * 3 + c] = Math.round(Math.min(255, [126, 78, 47][c] * k + [9, 4, 0][c] * ring))
    bump[i] = 0.1 * ring + 0.1 * fine - 0.5 * pores[i]
  }
  return { col, bump, mask: () => [0, 0.5] }
}
const flat = (w, h, c, m = 0, r = 0.85) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), col = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) col[i * 3 + k] = v[k]; return { col, bump: null, mask: () => [m, r] } }

// ================================================================ a currency's page
const KIND = { JPY: yen, NTD: ntd, USD: usd }
async function page(L, S) {
  const { cur, room, ON, MM } = L
  /** set on the page wherever there's room, two pixels of itself run on all round it */
  const put = (name, w, h, what) => { const [x, y] = room.take(w + 4, h + 4); L.put(name, x + 2, y + 2, w, h, what) }
  const notes = NOTES_MM[cur], coins = COINS_MM[cur]
  for (const [v, w, h] of notes) {
    const n = await KIND[cur](L, { ...S.notes[v], v, w, h }), pw = Math.round(w * ON), ph = Math.round(h * ON)
    const whole = doc(n.W, n.H, n.ground + n.under + n.ink + n.over)
    await L.saveBig(`note${v}`, whole)
    const col = await L.rgb(whole, pw, ph), inkH = await L.grey(doc(n.W, n.H, n.ink, '#ffffff'), pw, ph), sh = n.shine ? await L.grey(doc(n.W, n.H, n.shine, '#000000'), pw, ph) : null
    const fibre = paperBump(L, `paper${cur}${v}`, pw * ph), bump = Float32Array.from({ length: pw * ph }, (_, i) => (1 - inkH[i]) * 0.85 + fibre[i] + (sh ? sh[i] * 0.3 : 0))
    put(`note${v}`, pw, ph, { col, bump, mask: sh ? (i) => [0.82 * sh[i], 0.86 - 0.56 * sh[i]] : null })
  }
  const cs = coins.length > 4 ? 172 : 190, rw = coins.length > 4 ? 82 : 88, rh = 160
  for (const [v, mm, hole] of coins) put(`coin${v}`, cs, cs, await strike(L, cur, v, mm, hole ?? 0, cs))
  // (each back at half the size)
  for (const [v, w, h] of notes) {
    const pw = Math.round((w * ON) / 2), ph = Math.round((h * ON) / 2), W = w * MM, H = h * MM, s = doc(W, H, back(L, { ...S.notes[v], v }, W, H))
    await L.saveBig(`back${v}`, s)
    put(`back${v}`, pw, ph, { col: await L.rgb(s, pw, ph), bump: paperBump(L, `back${cur}${v}`, pw * ph) })
  }
  for (const [v] of coins) put(`row${v}`, rw, rh, rowOf(L, cur, v, rw, rh))
  // (a pile's sides, along it and across its end: NT$'s notes are printed out to their edges, each its own colour there; the others' edges are
  // paper, one pile's sides as good as another's)
  for (const [v, w, h] of cur === 'NTD' ? notes : notes.slice(0, 1)) for (const [k, l] of [['long', w], ['short', h]]) put(`${k}${v}`, Math.round(l * ON), 34, sheets(L, `${cur}${v}${k}`, Math.round(l * ON), 34, S.notes[v].c1))
  for (const [v] of notes) { const s = band(L, S.notes[v].band); await L.saveBig(`band${v}`, s, 680); put(`band${v}`, 170, 60, { col: await L.rgb(s, 170, 60), bump: paperBump(L, `band${v}`, 170 * 60) }) }
  for (const t of S.plates) put(`plate${t}`, 82, 34, { col: await L.rgb(plate(L, t, 82, 34), 82, 34), bump: null, mask: () => [0, 0.45] })
  {
    const w = 182, h = 70, s = plaque(L, S.plaque), cut = await L.grey(plaque(L, S.plaque, true), w, h)
    await L.saveBig('plaque', s)
    put('plaque', w, h, { col: await L.rgb(s, w, h), bump: Float32Array.from(cut, (k) => 1.6 * (1 - k)), mask: (i) => [0.9 - 0.75 * cut[i], 0.34 + 0.3 * cut[i]] })
  }
  // (and what the trays are made of: plain colours (the drawn line's, brass, the shade in a groove), and walnut in the biggest place left)
  put('ink', 16, 16, flat(16, 16, '#24160c')); put('brass', 16, 16, flat(16, 16, '#c79a4a', 0.85, 0.35)); put('felt', 16, 16, flat(16, 16, '#5b1f1c', 0, 0.95))
  const [x, y, w, h] = room.rest()
  if (Math.min(w, h) < 90) throw new Error(`${cur}: only ${w} by ${h} left for the walnut`)
  L.put('wood', x + 2, y + 2, w - 4, h - 4, walnut(L, w - 4, h - 4))
}

// ================================================================ who and what is on each
const paperY = '#f6f0e1'
export const CASH_ART = {
  JPY: {
    plates: ['500', '100', '50', '10', '5', '1', '10000', '5000', '1000'], plaque: ['居酒屋 火鉢', '予備金'],
    notes: {
      10000: { ink: '#46301a', paper: ['#f3e6c8', '#ecd6a4', '#f0dcc0', '#e6c795', '#eed9ae'], c1: '#a87832', c2: '#8a9a5a', c3: '#c07a60', light: '#f7ecd2', kanji: '壱万円', who: 'cat', red: '#b5382c', no: 'HB100005F', marks: 3, margin: paperY, band: { paper: '#f7f2e4', ink: '#7a5524', text: '壱万円 百枚', stamp: true, size: 78 } },
      5000: { ink: '#3f2454', paper: ['#ece0ee', '#d6c0e0', '#e8d8e6', '#cbb4da', '#dfcde6'], c1: '#8359a4', c2: '#b0669a', c3: '#5e74b4', light: '#f1e8f3', kanji: '五千円', who: 'manager', cut: SKIN, red: '#b5382c', no: 'HB050005F', marks: 2, margin: paperY, band: { paper: '#f7f2e4', ink: '#6a4488', text: '五千円 百枚', stamp: true, size: 78 } },
      1000: { ink: '#14344f', paper: ['#e2edf0', '#bcd6e2', '#d9e6ea', '#accbdc', '#c8dee8'], c1: '#357aa2', c2: '#4e9c8e', c3: '#6a7cb4', light: '#e8f1f4', kanji: '千円', who: 'boss', cut: SKIN, kx: 960, red: '#b5382c', no: 'HB010005F', marks: 1, strip: 'patch', margin: paperY, band: { paper: '#f7f2e4', ink: '#2c6488', text: '千円 百枚', stamp: true, size: 86 } },
    },
    paint: (L) => page(L, CASH_ART.JPY),
  },
  NTD: {
    plates: ['50', '10', '5', '1', '1000', '500', '100'], plaque: ['居酒屋 火鉢', '備用金'],
    notes: {
      1000: { ink: '#182c66', paper: ['#c9dcee', '#93b8e0', '#bcd0ea', '#dfcbdc', '#9fbfe4'], c1: '#2a5fae', c2: '#3f9cb0', c3: '#ae5c88', light: '#e4ecf6', kanji: '壹仟圓', kx: 770, px: 1390, who: [['chef', 1215, 470, false], ['server', 1580, 490, true], ['manager', 1400, 430, false, 0]], strip: true, thread: 1100, red: '#b5342c', no: 'HB100005F', band: { paper: '#f4f1e8', ink: '#23489a', text: '壹仟圓 壹佰張', stamp: true, size: 72 } },
      500: { ink: '#47291a', paper: ['#ead8bf', '#d0ad86', '#e4c9a6', '#c79f78', '#dcc09c'], c1: '#9a6236', c2: '#7f8a4c', c3: '#b56a52', light: '#f0e3ce', kanji: '伍佰圓', kx: 800, px: 1400, who: [['cat', 1440, 600, false]], thread: 610, red: '#b5342c', no: 'HB050005F', band: { paper: '#f4f1e8', ink: '#7c4a28', text: '伍佰圓 壹佰張', stamp: true, size: 72 } },
      100: { ink: '#6a1220', paper: ['#f2d0c8', '#e08f8a', '#eebcb0', '#d9807e', '#ebb0a8'], c1: '#b83a40', c2: '#c98a3e', c3: '#a0509a', light: '#f6dfd8', kanji: '壹佰圓', kx: 740, px: 1310, who: [['boss', 1320, 620, true]], thread: 556, red: '#8a1420', no: 'HB010005F', band: { paper: '#f4f1e8', ink: '#a02a34', text: '壹佰圓 壹佰張', stamp: true, size: 72 } },
    },
    paint: (L) => page(L, CASH_ART.NTD),
  },
  USD: {
    plates: ['25', '10', '5', '1', '$20', '$10', '$5', '$1'], plaque: ['IZAKAYA HIBACHI', 'SPARE CASH'],
    notes: {
      2000: { usd: true, ink: '#1d2822', back: '#35664a', face: '20', words: 'TWENTY', paper: ['#d9e4d2', '#cddfcf', '#efd9bd', '#cfe0d4', '#dce6d8'], glow: '#efc79c', c1: '#6f9a78', c2: '#4f7f98', px: 760, who: 'boss', thread: 420, no: 'HB20262026F', band: { paper: '#efe9f2', ink: '#5d3f8e', text: '$2,000', font: 'Palatino Linotype', size: 120 } },
      1000: { usd: true, ink: '#1d2822', back: '#35664a', face: '10', words: 'TEN', paper: ['#e9dcc4', '#f0c892', '#f3d6a4', '#eccaa0', '#e9dcca'], glow: '#ee9e60', c1: '#c28a4c', c2: '#b8503c', px: 760, who: 'manager', flip: true, thread: 1240, no: 'HB10262026F', band: { paper: '#f7efd8', ink: '#a87a1a', text: '$1,000', font: 'Palatino Linotype', size: 120 } },
      500: { usd: true, ink: '#1d2822', back: '#35664a', face: '5', words: 'FIVE', paper: ['#dcd8e2', '#c9c0da', '#ddd4e2', '#ccd0de', '#dcdce4'], glow: '#b9a4d2', c1: '#8a7aa8', c2: '#5e6aa0', px: 760, who: 'chef', flip: true, thread: 1240, no: 'HB05262026F', band: { paper: '#f7e6e2', ink: '#b5342c', text: '$500', font: 'Palatino Linotype', size: 120 } },
      100: { usd: true, ink: '#1d2822', back: '#35664a', face: '1', words: 'ONE', paper: ['#e6e8d6', '#e2e5d2', '#e6e8d6'], glow: '#dfe4cf', c1: '#8b9a84', c2: '#5e6a5a', px: 800, who: 'cat', tall: 540, oval: true, no: 'HB01262026F', band: { paper: '#e4ecf4', ink: '#2c5a94', text: '$100', font: 'Palatino Linotype', size: 120 } },
    },
    paint: (L) => page(L, CASH_ART.USD),
  },
}

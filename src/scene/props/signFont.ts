import * as THREE from 'three'
import { replaces } from '@/scene/kit/hot'
import { whenDrawn } from '@/scene/render/flatGate'
import { dropRepaint, noteRepaint, repaintList, repaintNow } from '@/game/system/repaintList'

/**
 * The shop's lettering: Zen Antique, a retro Mincho with the pen's swell in every stroke (index.html asks for it in a
 * subset of just the characters the signs use: add a new sign's characters to SIGN_CHARS there, and here).
 */
export const SIGN_FONT = '"Zen Antique", "Noto Serif TC", "Noto Serif JP", serif'
/** every character the signs set in it (kept in step with the font request in index.html) */
export const SIGN_CHARS = '火鉢居屋聞野炭火銘酒男女廁飲料お手洗い会計結帳生ビール清酒烏龍茶ラムネ缶ハイボール珈琲茶コーラ乳酸菌紀州備長炭千萬兩ごみ屑食堂麵包鼎沸いらっしゃいませ甲粗飽深夜燒烤魚日式令¥0123456789ドリンク·MENWO類牛スポツチュ大漁旬名物本推薦鮭鯖焼歓迎営業中秋刀自慢のすめ御神裏口関係者専用鳥刺身定でん祭呑限員工專觀世音菩薩普門品開運招福守衛紙潔劑美人團扇市川十郎橋夕立壹両光次三味線白米新冷や各種緑抹厳選倉雪月凪山廃鶴古蔵原吟醸純芋麦酎梅ゆ夏だなぎさキにえて爽快かもはレモサワ青空氷じた！半額入荷韓国放題分季引き'

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void
/** (item 1533) the signs to paint again once the font's in, held weakly (game/system/repaintList): a texture no one holds any more (made in a
 * render React threw away and made again, or in development's second run of it, never disposed) goes with its canvas, where a list of them
 * kept every one for good (the door's three lanterns had twelve canvases kept, the wall's pictures nine for three: tests/e2e/_canvas1533.mjs);
 * let go once they're painted again, and none noted after (painted in the font from the first, they're never painted again) */
const toRepaint = repaintList<THREE.CanvasTexture>()
/** each sign's own canvas, the one it's painted on (a large one's sent to the GPU smaller: scene/render/textureCap draws it into another as
 * it's marked changed), for as long as its texture's held */
const canvasOf = new WeakMap<THREE.Texture, HTMLCanvasElement>()
let fontsOk = false

/** a sign painted again by `draw`, now the font's here (it was first drawn in whatever stood in for it); holding nothing of the texture */
const repaintBy = (draw: Draw) => (tex: THREE.CanvasTexture) => {
  const c = canvasOf.get(tex)
  if (!c) return
  const g = c.getContext('2d')!
  g.clearRect(0, 0, c.width, c.height)
  g.setTransform(1, 0, 0, 1, 0, 0)
  draw(g, c.width, c.height)
  tex.needsUpdate = true
  for (const f of followers.get(tex) ?? []) f.needsUpdate = true
}
/** clones of a sign texture (cut to a part of it, say): they keep their own version, so are told when it's repainted */
const followers = new WeakMap<THREE.Texture, THREE.Texture[]>()
export function followSign(tex: THREE.Texture, clone: THREE.Texture) {
  followers.set(tex, [...(followers.get(tex) ?? []), clone])
}
if (typeof document !== 'undefined' && document.fonts) {
  // (load() answers with no faces at all while the font's page hasn't been asked for yet: not loaded, try again later)
  const ask = () => document.fonts.load('bold 40px "Zen Antique"', SIGN_CHARS).then((faces) => {
    if (!faces.length) return
    fontsOk = true
    repaintNow(toRepaint)
  }).catch(() => {})
  // (the font's page may not have been asked for yet when this runs: once the page has, and the font's in)
  void ask()
  void document.fonts.ready.then(() => { if (!fontsOk) void ask() })
  const done = () => { if (!fontsOk) void ask() }
  document.fonts.addEventListener('loadingdone', done)
  replaces(import.meta.hot, () => document.fonts.removeEventListener('loadingdone', done))
}

/** a canvas texture painted by `draw`, painted again by it once the sign font has loaded */
export function signTexture(w: number, h: number, draw: Draw, repeat = false) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  // (drawn now with the font already in if it is; otherwise repainted once it arrives, until the texture is let go; on a phone at the start,
  // with no 3D, only once it's drawn (scene/flatGate): the signs' letters asked for the whole of the shop's lettering, 2.2 MB of it, item 516)
  canvasOf.set(tex, c)
  let gone = false
  whenDrawn(() => {
    if (gone) return
    draw(c.getContext('2d')!, w, h)
    tex.needsUpdate = true
    noteRepaint(toRepaint, tex, repaintBy(draw))
  })
  tex.addEventListener('dispose', () => {
    gone = true
    dropRepaint(toRepaint, tex)
  })
  return tex
}

/**
 * Lettering with some design to it, as a signwriter paints it: a drop shadow under it, an edge round it in a second
 * colour, the fill, and a thin bright line along the top of the strokes (the paint catching the light).
 */
export function brushText(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, o: {
  fill: string; edge?: string; shadow?: string; shine?: string; weight?: string; spacing?: number } ) {
  g.save()
  g.font = `${o.weight ?? 'bold'} ${size}px ${SIGN_FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  if (o.spacing) (g as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing}px`
  const off = Math.max(1.2, size * 0.04)
  if (o.shadow) {
    g.fillStyle = o.shadow
    g.fillText(text, x + off, y + off * 1.3)
  }
  if (o.edge) {
    g.strokeStyle = o.edge
    g.lineWidth = Math.max(2, size * 0.1)
    g.strokeText(text, x, y)
  }
  g.fillStyle = o.fill
  g.fillText(text, x, y)
  if (o.shine) {
    g.globalAlpha = 0.5
    g.fillStyle = o.shine
    g.save()
    g.beginPath()
    g.rect(x - size * 3, y - size * 0.62, size * 6, size * 0.2)
    g.clip()
    g.fillText(text, x, y - off * 0.8)
    g.restore()
  }
  g.restore()
}

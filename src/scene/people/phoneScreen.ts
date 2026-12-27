import * as THREE from 'three'
import type { Lang } from '@/data/i18n'
import { BOARD as BOARD_AT, type PhoneApp, type PhoneDoes, VIDEOS } from '@/game/people/phoneActs'
import {
  ACTOR, APP_H, APP_W, ATLAS, BOARD_BG, CALLS_H, CALL_BG, CALL_BTN, CHAT_BAR, CHAT_BG, CLIP, FIELD, GAME_BG, GEM, GEMS, KEYS_H, LAST_H, LIST_BG, LIST_NAME, MAP_H, MAP_YOU, NAME_H, NEWS_H, NOTE, type PartId, PARTS, POST_H,
  ROW_H, SIDE, SPOTS, TYPED_AT, paintApps,
} from './phoneApps'
import { pageLang } from './phoneDraw'
import { GLASS } from './phoneLook'
import { replaces } from '@/scene/kit/hot'

/*
 * (item 1951, the owner's 「每個人在使用手機的時候要有點回饋感」) What's on a phone's glass, put together on the card each frame from one picture (phoneApps: painted once, never as the game goes on):
 * its app's top and foot where they stay and its long middle as far up as the finger's taken it; a short video going to and fro, the next one up under it as it's flicked; the game's
 * columns falling; the keyboard up, what's typed coming out letter by letter, the other's three dots; a call's rings; a message's banner down over it; a ring where it's touched.
 * All of it from four numbers' worth of uniforms a phone (showScreen, from game/people/phoneActs' PhoneDoes): no picture's drawn again, nothing's made as it runs. The same few lines
 * of the card's own language are in the customers' program (FolkFigure's paint 4) and in the one the other phones have (phoneGlass), so every phone in the shop is the same phone.
 */

// ---------------------------------------------------------------------------------------------------- the picture
let SCREENS: { t: THREE.CanvasTexture; c: CanvasRenderingContext2D; lang: Lang } | null = null
/**
 * The apps' picture: made the first time it's asked for and kept for the page, one for everybody. Painted once, in the page's language; again only if that's switched (the game's
 * settings), never as the game goes on (item 1541: its smaller copies made for far off, and seen at a slant as sharp as the till's)
 */
export function phoneScreens() {
  if (SCREENS || typeof document === 'undefined') return SCREENS?.t ?? null
  const cv = document.createElement('canvas')
  cv.width = cv.height = ATLAS
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  // (its lettering held whole whatever the textures' cap: scene/render/textureCap)
  t.userData.capScale = 2
  SCREENS = { t, c: cv.getContext('2d')!, lang: pageLang() }
  paintApps(SCREENS.c, SCREENS.lang)
  t.needsUpdate = true
  const watch = new MutationObserver(() => {
    const l = pageLang()
    if (!SCREENS || l === SCREENS.lang) return
    SCREENS.lang = l
    paintApps(SCREENS.c, l)
    SCREENS.t.needsUpdate = true
  })
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
  // (a hot update's fresh copy of this file watches for itself: the copy before's watch let go, not one more left going with each edit)
  replaces(import.meta.hot, () => watch.disconnect())
  return t
}

// ---------------------------------------------------------------------------------------------------- the card's side of it
const f = (x: number) => { const s = String(Math.round(x * 1e6) / 1e6); return /[.e]/.test(s) ? s : `${s}.0` }
const LIN = new THREE.Color()
/** a colour as the card reckons with it */
const rgb = (c: string) => { LIN.set(c); return `vec3(${f(LIN.r)}, ${f(LIN.g)}, ${f(LIN.b)})` }
const spot = (id: PartId) => { const s = SPOTS[id]; return `vec4(${f(s.x)}, ${f(s.y)}, ${f(s.w)}, ${f(s.h)})` }
/** a part's rows `y` down it (px of the screen), `x` across */
const part = (id: PartId, x: string, y: string) => `phPart(${spot(id)}, vec2(${x}, ${y}), ${f(SPOTS[id].w / PARTS[id].w)})`
/** the apps' numbers on the card */
export const APP_NO: Readonly<Record<PhoneApp, number>> = { feed: 0, chat: 1, short: 2, game: 3, map: 4, news: 5, cam: 6, call: 7 }
const N = VIDEOS.length
const HEAD = PARTS.feedHead.h, FOOT = APP_H - PARTS.feedFoot.h
/** the game's board: where it is on the screen (phoneActs' BOARD, in its pixels), its goal under it; how far the short videos' actor is across the screen, and down it; their words and marks */
const BOARD = { x: (APP_W * (1 - BOARD_AT.x)) / 2, y: Math.round((APP_H * (1 - BOARD_AT.top)) / 2) }, GOAL = BOARD.y + GEM * GEMS + 14, SHOWN = { s: 218, y: 250 }, WORDS_Y = 446, SIDE_AT = { x: APP_W - SIDE.w - 6, y: 236 }
/** the camera's window; what it sees is the first post's fish */
const SEES = { y: 76, h: 296 }

/** what the card's to be told before phoneScreen's lines: the four uniforms (showScreen's) */
export const PHONE_UNIFORMS = 'uniform vec4 phoneA;\nuniform vec4 phoneB;\nuniform vec4 phoneC;\nuniform vec4 phoneD;\n'
/**
 * The card's own lines: `vec3 phoneScreen(vec2 uv)`, the screen's colour at `uv` (0 to 1 across it and up it), and `vec3 phoneOver(vec3 page, vec2 p)`, what comes over whatever's on it (the touch's
 * ring, the banner, how it's lit, its round corners), `p` in the screen's pixels down from its top left; `phFrom(uv)` before either, outside any branch: how fast the pixels go by. PHONE_PIC in them:
 * the picture's name in the program they're put in.
 */
export const PHONE_SCREEN = /* glsl */ `
vec2 phDx, phDy;
void phFrom(vec2 uv) { vec2 p = uv * vec2(${f(APP_W)}, ${f(APP_H)}); phDx = dFdx(p); phDy = dFdy(p); }
vec3 phAt(vec4 s, vec2 p, float k) {
  vec2 q = (s.xy + clamp(p * k, vec2(0.5), s.zw - 0.5)) / ${f(ATLAS)};
  return textureGrad(PHONE_PIC, vec2(q.x, 1.0 - q.y), phDx * k / ${f(ATLAS)}, phDy * k / ${f(ATLAS)}).rgb;
}
vec3 phPart(vec4 s, vec2 p, float k) { return phAt(s, p, k); }
float phBox(vec2 p, vec2 c, vec2 h, float r) { vec2 d = abs(p - c) - h + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
float phIn(float d) { return 1.0 - smoothstep(-0.6, 0.6, d); }
float phHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec4 phActor(float i) { return i < 0.5 ? ${spot('actor0')} : i < 1.5 ? ${spot('actor1')} : i < 2.5 ? ${spot('actor2')} : i < 3.5 ? ${spot('actor3')} : i < 4.5 ? ${spot('actor4')} : ${spot('actor5')}; }
vec4 phClip(float i) { return i < 0.5 ? ${spot('clip0')} : i < 1.5 ? ${spot('clip1')} : i < 2.5 ? ${spot('clip2')} : i < 3.5 ? ${spot('clip3')} : i < 4.5 ? ${spot('clip4')} : ${spot('clip5')}; }
// a short video, the page's number and how far down it: its ground, what's in it going to and fro, its words and marks over it
vec3 phVideo(float page, vec2 p, float t, float liked) {
  float i = mod(page, ${f(N)}), pace = i < 0.5 ? 1.1 : i < 1.5 ? 3.8 : i < 2.5 ? 0.9 : i < 3.5 ? 2.4 : i < 4.5 ? 3.0 : 0.55;
  vec4 s = phActor(i);
  float beat = fract(t * pace * 0.5), flip = step(0.5, beat), k = ${f(ACTOR / SHOWN.s)}, sway = sin(t * pace * 3.14159);
  vec3 ground = phAt(vec4(s.xy, 3.0, 3.0), vec2(1.5) / k, k);
  vec2 a = p - vec2(${f((APP_W - SHOWN.s) / 2)}, ${f(SHOWN.y - SHOWN.s / 2)});
  a.x -= 5.0 * sway * step(0.5, i) * step(i, 3.5); a.y += 4.0 * abs(sway);
  vec3 c = ground * (0.72 + 0.5 * smoothstep(${f(APP_H)}, 0.0, p.y));
  if (a.x > 1.0 && a.x < ${f(SHOWN.s - 1)} && a.y > 1.0 && a.y < ${f(SHOWN.s - 1)}) {
    vec3 seen = phAt(vec4(s.x + flip * ${f(ACTOR)} + 1.0, s.y + 1.0, ${f(ACTOR - 2)}, ${f(ACTOR - 2)}), a - 1.0, k);
    c = mix(c, seen, clamp(length(seen - ground) * 14.0, 0.0, 1.0));
  }
  c *= 1.0 - 0.45 * smoothstep(${f(WORDS_Y - 60)}, ${f(APP_H)}, p.y);
  vec2 w = p - vec2(12.0, ${f(WORDS_Y)}), m = p - vec2(${f(SIDE_AT.x)}, ${f(SIDE_AT.y)});
  if (w.x > 0.0 && w.x < ${f(CLIP.w)} && w.y > 0.0 && w.y < ${f(CLIP.h)}) c = mix(c, vec3(1.0), phAt(phClip(i), w, 1.0).g);
  if (m.x > 0.0 && m.x < ${f(SIDE.w)} && m.y > 0.0 && m.y < ${f(SIDE.h)}) {
    vec3 mark = phAt(${spot('sideIcons')}, m, 1.0);
    c = m.y < 40.0 ? mix(c, mark, phIn(length(m - 20.0) - 15.4)) : mix(c, m.y < 74.0 ? mix(vec3(1.0), vec3(1.0, 0.03, 0.09), liked) : vec3(1.0), mark.g);
  }
  if (p.y > 480.0 && p.y < 482.4) c = p.x < fract(t * 0.11) * ${f(APP_W)} ? vec3(1.0) : mix(c, vec3(1.0), 0.3);
  return c;
}
// (one way out of it, not one from each branch: the card's compiler took what it gives back for something never given)
vec3 phPage(vec2 p) {
  float gone = phoneA.y, t = phoneA.w, body = gone * ${f(APP_H)};
  int app = int(phoneA.x + 0.5);
  vec3 c = vec3(0.0);
  if (app == 0) {
    if (p.y < ${f(HEAD)}) c = ${part('feedHead', 'p.x', 'p.y')};
    else if (p.y > ${f(FOOT)}) c = ${part('feedFoot', 'p.x', `p.y - ${f(FOOT)}`)};
    else c = ${part('feedBody', 'p.x', `mod(p.y - ${f(HEAD)} + body, ${f(POST_H * 3)})`)};
  } else if (app == 1) {
    // (the keyboard's as far up as it's come, the bar over it; the other's dots over that; the lines up from there)
    float keys = phoneC.y * ${f(KEYS_H - 14)}, bar = ${f(APP_H - 44)} - keys, dots = 36.0 * phoneC.w, foot = bar - dots;
    if (p.y < 60.0) c = ${part('chatHead', 'p.x', 'p.y')};
    else if (p.y > bar + 30.0) { if (keys > 0.5) c = ${part('chatKeys', 'p.x', 'p.y - bar - 30.0')}; else c = ${rgb(CHAT_BAR)}; }
    else if (p.y > bar) {
      vec2 q = vec2(p.x, p.y - bar);
      float to = ${f(TYPED_AT.x)} + phoneC.z * ${f(TYPED_AT.w)};
      c = ${part('chatInput', 'q.x', 'q.y')};
      if (q.x > ${f(TYPED_AT.x - 2)} && q.x < ${f(TYPED_AT.x + TYPED_AT.w + 6)} && abs(q.y - ${f(TYPED_AT.y)}) < 8.0) {
        if (q.x > to) c = ${rgb(FIELD)};
        if (phoneC.y > 0.5 && abs(q.x - to - 1.5) < 0.9) c = mix(c, ${rgb('#06a650')}, step(fract(t * 1.1), 0.6));
      }
    } else if (p.y > foot) {
      c = ${rgb(CHAT_BG)};
      float y = bar - 18.0;
      c = mix(c, vec3(1.0), phIn(phBox(p, vec2(62.0, y), vec2(28.0, 13.0), 13.0)));
      for (int i = 0; i < 3; i++) c = mix(c, vec3(0.13), phIn(length(p - vec2(50.0 + 12.0 * float(i), y - 3.5 * max(0.0, sin(t * 7.0 - 0.9 * float(i))))) - 3.4));
    } else c = ${part('chatBody', 'p.x', `mod(gone * ${f(ROW_H)} + p.y - foot, ${f(ROW_H * 12)})`)};
  } else if (app == 2) { float y = p.y / ${f(APP_H)} + fract(gone); c = phVideo(floor(gone) + floor(y), vec2(p.x, fract(y) * ${f(APP_H)}), t, phoneD.y); }
  else if (app == 3) {
    vec2 b = p - vec2(${f(BOARD.x)}, ${f(BOARD.y)});
    if (p.y < 98.0) c = ${part('gameHead', 'p.x', 'p.y')};
    else if (b.x > 0.0 && b.x < ${f(GEM * GEMS)} && b.y > 0.0 && b.y < ${f(GEM * GEMS)}) {
      // (a move of theirs at a time (phoneActs' moveColumn): the three it brings together white, and gone; what was over them down a place, with a little bounce. Each column's
      // as far down as moves have met in it)
      float n = floor(b.x / ${f(GEM)}), i = floor(gone + 0.001), k = gone - i, d = clamp((k - 0.35) / 0.65, 0.0, 1.0), here = step(abs(n - 1.0 - mod(3.0 * i, ${f(GEMS - 2)})), 1.5), fell = here * d * d * (1.0 + 0.6 * (1.0 - d));
      for (int j = 0; j < ${GEMS - 2}; j++) fell += step(abs(n - 1.0 - mod(3.0 * float(j), ${f(GEMS - 2)})), 1.5) * (floor(i / ${f(GEMS - 2)}) + step(float(j) + 0.5, mod(i, ${f(GEMS - 2)})));
      c = ${part('gameBoard', 'b.x', `mod(b.y - ${f(GEM)} * fell, ${f(GEM * GEMS)})`)};
      c = mix(c, vec3(1.0, 0.97, 0.85), 0.9 * here * step(abs(b.y - ${f(GEM)} * (phoneA.z + 0.5)), ${f(GEM / 2)}) * smoothstep(0.0, 0.1, k) * (1.0 - smoothstep(0.25, 0.4, k)));
    } else {
      c = mix(${rgb(GAME_BG[0])}, ${rgb(GAME_BG[1])}, p.y / ${f(APP_H)});
      c = mix(c, ${rgb(BOARD_BG)}, phIn(phBox(p, vec2(${f(APP_W / 2)}, ${f(BOARD.y + (GEM * GEMS) / 2)}), vec2(${f((GEM * GEMS) / 2 + 5)}), 10.0)));
      if (p.y > ${f(GOAL)} && p.y < ${f(GOAL + 44)}) c = ${part('gameFoot', 'p.x', `p.y - ${f(GOAL)}`)};
    }
  } else if (app == 4) {
    if (p.y < 60.0) c = ${part('mapHead', 'p.x', 'p.y')};
    else {
      float y = mod(p.y - 60.0 + body, ${f(MAP_H)});
      c = ${part('mapBody', 'p.x', 'y')};
      float d = length(vec2(p.x, y) - vec2(${f(MAP_YOU.x)}, ${f(MAP_YOU.y)})), r = fract(t * 0.55);
      c = mix(c, vec3(0.05, 0.23, 0.9), 0.4 * (1.0 - r) * step(8.0, d) * phIn(d - 8.0 - 22.0 * r));
    }
  } else if (app == 5) { if (p.y < 88.0) c = ${part('newsHead', 'p.x', 'p.y')}; else c = ${part('newsBody', 'p.x', `mod(p.y - 88.0 + body, ${f(NEWS_H)})`)}; }
  else if (app == 6) {
    // (the camera: what it sees between its two black bars, its button; the picture white a moment as it's taken)
    c = vec3(0.004);
    vec2 q = vec2((p.x - ${f(APP_W / 2)}) * ${f(116 / SEES.h)} + ${f(APP_W / 2)}, 30.0 + (p.y - ${f(SEES.y)}) * ${f(116 / SEES.h)});
    if (p.y > ${f(SEES.y)} && p.y < ${f(SEES.y + SEES.h)}) {
      c = ${part('feedBody', 'q.x', 'q.y')};
      vec2 e = abs(p - vec2(121.0, 224.0));
      float side = max(e.x, e.y);
      c = mix(c, vec3(1.0, 0.75, 0.05), step(abs(side - 40.0), 1.1) * step(22.0, min(e.x, e.y)) * (1.0 - phoneD.z));
    }
    float b = length(p - vec2(121.0, 446.0));
    c = mix(c, vec3(1.0), max(phIn(abs(b - 27.0) - 1.6), phIn(b - 21.0 * (1.0 - 0.18 * phoneD.x))));
    c = mix(c, vec3(1.0), phoneD.x * step(${f(SEES.y)}, p.y) * step(p.y, ${f(SEES.y + SEES.h)}));
  } else if (phoneD.z > 3.5) {
    // (the calls before it, to pick one from)
    if (p.y < 60.0) {
      // (its name on its bar; over it the time and the rest, the news' in white)
      vec3 bar = ${part('newsHead', 'p.x', 'p.y')};
      c = ${rgb(LIST_BG)};
      if (p.y < 22.0) c = mix(c * smoothstep(0.02, 0.3, bar.r), vec3(1.0), bar.g);
      else if (p.x > 14.0 && p.x < ${f(14 + LIST_NAME.w)} && p.y > 28.0 && p.y < ${f(28 + LIST_NAME.h)}) c = ${part('listName', 'p.x - 14.0', 'p.y - 28.0')};
    } else c = ${part('lastCalls', 'p.x', `mod(p.y - 60.0 + body, ${f(LAST_H * 3)})`)};
  } else {
    // (a call: rung, ringing them, talking, over)
    float at = phoneD.z, y = p.y - ${f(CALL_BTN.y - CALL_BTN.h / 2)};
    c = ${rgb(CALL_BG)};
    vec2 o = p - vec2(121.0, 132.0);
    float d = length(o);
    if (at < 1.5) for (int i = 0; i < 2; i++) { float r = fract(t * 0.7 + 0.5 * float(i)); c = mix(c, vec3(0.16, 0.55, 0.48), 0.5 * (1.0 - r) * phIn(d - 44.0 - 44.0 * r)); }
    if (abs(o.x) < 44.0 && abs(o.y) < 44.0 && d < 43.0) c = ${part('callFace', 'o.x + 44.0', 'o.y + 44.0')};
    // (the name and what it's at, light on dark, over the rings)
    if (p.y > 196.0 && p.y < ${f(196 + NAME_H)}) c = max(c, ${part('callNames', 'p.x', `p.y - 196.0 + ${f(NAME_H)} * phoneD.w`)});
    else if (p.y > 226.0 && p.y < ${f(226 + CALLS_H)}) c = max(c, ${part('callWords', 'p.x', `p.y - 226.0 + ${f(CALLS_H)} * at`)});
    else if (at > 1.5 && at < 2.5 && abs(p.x - 121.0) < 40.0 && abs(p.y - 290.0) < 26.0) {
      // (their voice, going up and down)
      float n = floor((p.x - 81.0) / 16.0), h = 4.0 + 18.0 * abs(sin(t * (3.1 + phHash(n) * 2.6) + n * 1.7));
      c = mix(c, vec3(0.4, 0.85, 0.72), phIn(phBox(p, vec2(89.0 + 16.0 * n, 290.0), vec2(3.2, h), 3.2)));
    } else if (y > 0.0 && y < ${f(CALL_BTN.h)}) { if (at < 0.5) c = ${part('callRung', 'p.x', 'y')}; else c = mix(c, ${part('callTalk', 'p.x', 'y')}, at > 2.5 ? 0.35 : 1.0); }
  }
  return c;
}
vec3 phoneOver(vec3 c, vec2 p) {
  // (a ring out from where it's touched, a soft press under it: blue on what's light, white on what's dark; a heart given on a short video)
  if (phoneB.z >= 0.0) {
    float k = phoneB.z, d = length(p - phoneB.xy), r = 6.0 + 34.0 * k, light = dot(c, vec3(0.3, 0.59, 0.11));
    vec3 ink = light > 0.35 ? vec3(0.05, 0.22, 0.75) : vec3(1.0);
    c = mix(c, ink, (1.0 - k) * (0.75 * phIn(abs(d - r) - 2.6) + 0.28 * phIn(d - r)));
  }
  if (phoneD.y > 0.001) {
    vec2 q = (p - vec2(121.0, 236.0)) / (62.0 * (0.4 + 0.6 * min(1.0, phoneD.y * 1.6)));
    q.y = -q.y; q.x = abs(q.x);
    float d = q.y + q.x > 1.0 ? length(q - vec2(0.25, 0.75)) - 0.353553 : min(length(q - vec2(0.0, 1.0)), length(q - 0.5 * max(q.x + q.y, 0.0))) * sign(q.x - q.y);
    c = mix(c, vec3(1.0, 0.03, 0.1), (1.0 - smoothstep(-0.02, 0.02, d)) * min(1.0, phoneD.y * 3.0) * 0.92);
  }
  if (phoneC.x > 0.001) {
    vec2 q = p - vec2(${f((APP_W - NOTE.w) / 2)}, -${f(NOTE.h + 6)} + ${f(NOTE.h + 14)} * phoneC.x);
    float d = phBox(q, vec2(${f(NOTE.w / 2)}, ${f(NOTE.h / 2)}), vec2(${f(NOTE.w / 2)}, ${f(NOTE.h / 2)}), 13.0);
    c *= 1.0 - 0.3 * phoneC.x * (1.0 - smoothstep(0.0, 9.0, d));
    if (d < 0.6) c = mix(c, phAt(${spot('note')}, q, 1.0), phIn(d));
  }
  c *= phoneB.w;
  return mix(c, vec3(0.003), 1.0 - phIn(phBox(p, vec2(${f(APP_W / 2)}, ${f(APP_H / 2)}), vec2(${f(APP_W / 2)}, ${f(APP_H / 2)}), 19.0)));
}
vec3 phoneScreen(vec2 uv) { vec2 p = vec2(uv.x * ${f(APP_W)}, (1.0 - uv.y) * ${f(APP_H)}); return phoneOver(phoneB.w > 0.004 ? phPage(p) : vec3(0.0), p); }
`

// ---------------------------------------------------------------------------------------------------- a phone's own numbers
export type ScreenUniforms = { phoneA: { value: THREE.Vector4 }; phoneB: { value: THREE.Vector4 }; phoneC: { value: THREE.Vector4 }; phoneD: { value: THREE.Vector4 } }
/** a phone's own, its screen off */
export const screenUniforms = (): ScreenUniforms => ({ phoneA: { value: new THREE.Vector4() }, phoneB: { value: new THREE.Vector4(0, 0, -1, 0) }, phoneC: { value: new THREE.Vector4() }, phoneD: { value: new THREE.Vector4() } })
/** what's seen (`d`) put on a phone's screen, at `clock` (s) */
export function showScreen(u: ScreenUniforms, d: PhoneDoes, clock: number) {
  u.phoneA.value.set(APP_NO[d.app], d.gone, d.gonex, clock % 600)
  u.phoneB.value.set((d.rx * 0.5 + 0.5) * APP_W, (0.5 - d.ry * 0.5) * APP_H, d.ring, d.lit)
  u.phoneC.value.set(d.banner, d.keys, d.typed, d.dots)
  u.phoneD.value.set(d.flash, d.app === 'short' && d.ring >= 0 && d.rx === 0 ? 1 - d.ring * 0.4 : 0, d.page, d.who)
}
/** a phone's screen lit on the face over it: how much, and its colour (the card's own reckoning), by what's on it */
const TINTS: Readonly<Record<PhoneApp, readonly [number, number, number]>> = {
  feed: [0.62, 0.74, 1], chat: [0.5, 0.72, 1], short: [0.95, 0.7, 0.8], game: [0.66, 0.5, 1], map: [0.8, 0.86, 0.9], news: [0.8, 0.84, 0.95], cam: [0.5, 0.42, 0.3], call: [0.3, 0.7, 0.6],
}
export function screenGlow(d: PhoneDoes, out: THREE.Vector3) {
  const [r, g, b] = TINTS[d.app], k = d.lit * d.up * (1 - d.ear) * (d.app === 'short' ? 0.8 + 0.2 * Math.sin(d.gone * 9) : 1) * (1 + 0.6 * d.banner)
  return out.set(r * k, g * k, b * k)
}

// ---------------------------------------------------------------------------------------------------- the one material of the phones not drawn with their customer
/**
 * A phone's glass: `own`, a picture of its own (the owner's market prices, the till's orders) with everything that comes over it; none, the apps. One program for them all. Its own
 * numbers in `u`; `turnTo`: a phone with a picture of its own to that, or to the apps (a message opened on it, a call).
 */
export function phoneGlass(own: THREE.Texture | null = null, u: ScreenUniforms = screenUniforms()) {
  const m = new THREE.MeshBasicMaterial({ map: own ?? phoneScreens(), toneMapped: false }), mine = { value: own ? 1 : 0 }
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { phoneOwn: mine })
    // (where on the glass a point is: from its place on the phone, whatever its own picture's places are)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGlass;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlass = vec2(0.5 - position.x / ${f(GLASS.x * 2)}, 0.5 + position.y / ${f(GLASS.y * 2)});`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGlass;\nuniform float phoneOwn;\n${PHONE_UNIFORMS}`)
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\n${PHONE_SCREEN.replaceAll('PHONE_PIC', 'map')}`)
      .replace('#include <map_fragment>', `phFrom(vGlass);
  vec2 glassAt = vec2(vGlass.x * ${f(APP_W)}, (1.0 - vGlass.y) * ${f(APP_H)});
  vec3 ownPage = texture2D(map, vMapUv).rgb;
  diffuseColor.rgb = phoneOwn > 0.5 ? phoneOver(ownPage, glassAt) : phoneScreen(vGlass);`)
  }
  m.customProgramCacheKey = () => 'phone-glass'
  const turnTo = (its: boolean) => {
    if (!own || (mine.value > 0.5) === its) return
    mine.value = its ? 1 : 0
    m.map = its ? own : phoneScreens()
  }
  return { material: m, u, turnTo }
}

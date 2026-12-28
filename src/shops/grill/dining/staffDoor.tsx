import { slideDoorSound } from '@/shops/grill/sounds/restroomSound'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { createPortal, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeByMaterial } from '@/scene/render/StaticBatch'
import { glowLeave, glowOnly } from '@/scene/interact/hoverGlow'
import { inkBoxes, inkModel, inkTogether } from '@/scene/render/inkHull'
import { OUTING_PX, paintBigFrame, whenWallPic } from '@/shops/grill/decor/wallPics'
import { useWallTrip } from '@/ui/kit/wallFameStore'
import { cordFaces, facesGeometry, framedFaces } from './framedPicture'
import { WallGlass, WallShade } from './wallShade'
import { useGLTF } from '@react-three/drei'
import { brushText, signTexture } from '@/scene/props/signFont'
import { STAFF_DOOR_HOLD, tipOver, WC_W, nameOver } from '@/shops/grill/bar'
import { STAIR_DRAWN, stairSeenNow } from '@/shops/grill/staff/stairTrip'
import { OPEN_FRAME, STAIR, stairDepth, stairTop } from '@/game/staff/stairWay'
import { getEdit } from '@/shops/grill/edit'
import { askView } from '@/shops/grill/rooms/askView'
import { setTip } from '@/scene/interact/hoverTip'
import { glyphCursor } from '@/ui/art/glyphs'
import { LENS_CURSOR } from '@/scene/interact/pointerArt'
import { skyNow } from './ambient'
import { canvasTex, WC_H, plankBoard, ROOM_K } from './base'
import { DOOR_LIFT, DOOR_OUT, useWcDoor } from './wc'

/** the staff's door, its width along the wall (the toilets' own: the owner found it too narrow at 0.66) */
export const STAFF_W = 0.82
/**
 * (item 1815, the owner's 「拉門應該朝外，所以小神龕應該跟美人圖換位置。」) The staff's door is on the room's side of the wall (アウトセット引戸): its panel
 * its own (blender/wcdoor.py's StaffDoorPanel, 4 cm wider than the doorway each side), sliding aside over the plaster before what hangs flat
 * there (the beauty scroll, 2 cm deep; the shrine's shelf, 33 cm, now past where it reaches: edit.ts's SHRINE_X). (Item 1200 had it slide into
 * the wall, cut at the post, for the shrine then hung just beside the doorway.) (Item 1968, the owner's 「滑輪統一改在地板」: it hung from a dark
 * rail under the frieze, 1.8 long, out over the scroll. Item 2018: it runs in a groove down a sill in the floor and one under its head now, as
 * the toilets' doors do: wc.tsx's DOOR_OUT, DOOR_LIFT.)
 */
/** how far it slides open: its edge with the pull 4 cm in over the doorway, its other 5 cm short of the shrine's shelf */
const STAFF_SLIDE = 0.82
/** the pointer over the stair up (item 428, the owner's 「cursor 需克制化，一個人走樓梯的樣子」): one going up a stair, drawn (ui/glyphs' climb) */
const STAIR_CURSOR = glyphCursor('climb', [3, 2])
/**
 * Behind the staff's door, inside its frame: the stair up to the floor above (the owner's: as the round window's view is, a picture in depth
 * on one flat pane, costing nothing; a stair painted flat on it once was only right from straight in front). The pane's two triangles find,
 * for each point, where the eye's line through it meets the stairwell behind: its side walls (cedar wainscot under plaster), the entry's
 * floor, the steps (treads and risers) climbing away to a landing, the ceiling sloping up over them, the far wall; and shade it there: warm
 * light from a paper lamp up on the landing (a shoji glowing on the far wall, and the way on round the corner to the left lit), the room's
 * own light coming in a little way at the door, the corners and the stair's creases darker, and the edges where the frame meets it darkest.
 * Units are the pane's (its middle at 0, the opening STAFF_W across and WC_H + 0.03 high; depth back into the wall).
 */
/**
 * (item 1366) And the depth of what it shows, for whoever goes through the door (the owner up to change of a morning, to his bath, to her):
 * seen on in the stairwell, up its steps, its walls, its ceiling and the steps before them coming between as they would (they were behind
 * the pane the moment they were through the door, hidden by it, and the owner was drawn no more from a step past it). Its measure is
 * game/staff/stairWay's, the way up it walked by the same. What's really behind the wall is the lot outside the shop, so it's drawn in turn
 * (stairTrip's STAIR_DRAWN): after all else that's opaque, its picture as ever, the doorway marked in the stencil where it's seen (STAIR_MARK);
 * there only, the depth of what it shows (STAFF_STAIRS_DEPTH); whoever's at the door or on it, as near as they are; the doorway held
 * (STAFF_STAIRS_HOLD); whoever's wholly through the door, drawn only there (out on the lot where they really are, nothing); then the pane's
 * own depth back, the mark gone (STAFF_STAIRS_SEAL). With no one at the door, only the picture. (Item 1391: the owner, of a morning, to his
 * bath, to her, to bed; those of the staff who live upstairs, to work and back: whoever's at it, stairTrip's atStair)
 */
const STAFF_EYE = new THREE.Vector3(), STAFF_EYE2 = new THREE.Vector3()
/** the stencil's bit marking the doorway where the stair's picture is seen (the toilets' warm light has the low ones, item 733) */
const STAIR_MARK = 0x80
/** the eye in the pane's frame, the landing's lamp a little up as it's pointed at: the picture's and its depth's alike */
const STAIR_UNIFORMS = { uCam: { value: new THREE.Vector3(0, 0, 3) }, uHover: { value: 0 } }
/** the stair's picture (`depth`: the depth of what it shows instead, nothing of its colour) */
function stairPane(depth: boolean) {
  const H = WC_H + 0.03, hw = STAFF_W / 2, yf = -H / 2
  const N = STAIR.steps, rise = STAIR.rise, run = STAIR.run, s0 = STAIR.entry, D = stairDepth()
  const top = yf + stairTop(), yc = yf + STAIR.ceiling, sc = s0 + STAIR.ceilingFlat, k = rise / run, ycap = top + STAIR.capOver
  const f = (v: number) => v.toFixed(4)
  return new THREE.ShaderMaterial({
    uniforms: STAIR_UNIFORMS,
    defines: depth ? { STAIR_DEPTH: '' } : {},
    ...(depth
      // (only where the picture's seen; its depth over what's there, nearer or not)
      ? { colorWrite: false, depthFunc: THREE.AlwaysDepth, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: STAIR_MARK, stencilFuncMask: STAIR_MARK, stencilWriteMask: 0 }
      // (where it's seen, the doorway marked; the mark asked for only with someone at the door, StaffDoor's frame)
      : { stencilWrite: false, stencilFunc: THREE.AlwaysStencilFunc, stencilRef: STAIR_MARK, stencilFuncMask: STAIR_MARK, stencilWriteMask: STAIR_MARK, stencilZPass: THREE.ReplaceStencilOp }),
    vertexShader: `varying vec3 vLocal;
#ifdef STAIR_DEPTH
// (item 1366: the model-view's row giving a point's depth before the eye from the pane's own frame, and the projection's giving its depth in
// the buffer from that: the same all over it)
varying vec4 vMVz;
varying vec4 vPz;
#endif
void main() {
  vLocal = position;
#ifdef STAIR_DEPTH
  vMVz = vec4(modelViewMatrix[0][2], modelViewMatrix[1][2], modelViewMatrix[2][2], modelViewMatrix[3][2]);
  vPz = vec4(projectionMatrix[2][2], projectionMatrix[3][2], projectionMatrix[2][3], projectionMatrix[3][3]);
#endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform vec3 uCam;
uniform float uHover;
#ifdef STAIR_DEPTH
varying vec4 vMVz;
varying vec4 vPz;
#endif
varying vec3 vLocal;
const float HW = ${f(hw)}, YF = ${f(yf)}, RISE = ${f(rise)}, RUN = ${f(run)}, S0 = ${f(s0)}, D = ${f(D)}, TOP = ${f(top)};
const float YC = ${f(yc)}, SC = ${f(sc)}, K = ${f(k)}, YCAP = ${f(ycap)};
// (the opening on round the corner at the top: from OPF before the far wall to OPT before it, OPH high)
const float OPF = ${f(STAIR.openFrom)}, OPT = ${f(STAIR.openTo)}, OPH = ${f(STAIR.openH)}, SHOJI = ${f(STAIR.shoji)}, OFR = ${f(OPEN_FRAME)};
const int N = ${N};
// (item 714, the owner's 「2樓入口處有簡單的腳踏墊，用幾何形狀構成。」: a doormat on the entry's floor before the first step, a low box of
// its own (its top and its edges where the eye's line meets them, so it has its thickness from any side): MX across from the middle,
// from MZ0 to MZ1 in from the sill, MT thick)
const float MX = ${f(hw - 0.14)}, MZ0 = 0.07, MZ1 = 0.45, MT = 0.014;
// (each tread's board: how thick, and how far its front (the nosing) stands out over the riser below it)
const float NT = 0.028, OV = ${f(STAIR.nosing)};
float stairY(float s) { return s < S0 ? YF : YF + min(float(N), floor((s - S0) / RUN) + 1.0) * RISE; }
// (the stair's line along the walls, straight up its slope, not stepped (the owner's: the wainscot's top went up in a saw, plaster in its
// notches): from the floor a step before the first riser, up through the steps' nosings, level again over the landing)
float lineY(float s) { return YF + clamp(s - S0 + RUN, 0.0, float(N) * RUN) * K; }
// (a board's straight grain running along it, its lines across it (the owner's: the treads' grain had gone into waves): fine lines
// that waver only a little, a slower drift of colour along it)
vec3 grain(float along, float across, vec3 a, vec3 b) {
  float ph = across * 45.0 + sin(along * 1.7) * 0.4;
  // (soft, and faded as it's seen from further off, finer than the pixels: else the far treads' lines beat into a zigzag)
  float g = 0.5 + 0.3 * sin(ph) * (1.0 - smoothstep(0.25, 0.8, fwidth(ph)));
  float drift = 0.5 + 0.5 * sin(along * 1.3 + across * 3.7);
  return mix(a, b, g * 0.45 + drift * 0.25);
}
void main() {
  vec3 dir = normalize(vLocal - uCam);
  // (x along the opening, y up, z here is depth back into the wall)
  vec3 o = vec3(vLocal.x, vLocal.y, 0.0);
  vec3 d = vec3(dir.x, dir.y, max(-dir.z, 0.001));
  float best = 1e9; int kind = 0; float t;
  vec3 p;
  // side walls (kind 1 left, 2 right)
  if (d.x > 0.0) { t = (HW - o.x) / d.x; if (t < best) { best = t; kind = 2; } }
  if (d.x < 0.0) { t = (-HW - o.x) / d.x; if (t < best) { best = t; kind = 1; } }
  // the entry's floor (3), the far wall (4)
  if (d.y < 0.0) { t = (YF - o.y) / d.y; if (t > 0.0 && t < best) { best = t; kind = 3; } }
  t = (D - o.z) / d.z; if (t < best) { best = t; kind = 4; }
  // the ceiling: flat over the entry, sloping up over the stair, flat again over the landing (5)
  if (d.y > 0.0) {
    t = (YC - o.y) / d.y; p = o + d * t; if (t < best && p.z < SC) { best = t; kind = 5; }
    t = (YCAP - o.y) / d.y; p = o + d * t; if (t < best && YC + (p.z - SC) * K >= YCAP) { best = t; kind = 5; }
  }
  float den = d.y - d.z * K;
  if (abs(den) > 1e-5) { t = (YC + (o.z - SC) * K - o.y) / den; p = o + d * t; if (t > 0.0 && t < best && p.z >= SC && p.y <= YCAP) { best = t; kind = 5; } }
  // the steps (the owner's: two-tone, the tread's nosing standing out over the riser): each one's riser (6), dark, up to its tread's
  // underside; the tread a board NT thick, its front (8) OV out over the riser, its top (7) from there back, the nosing's underside (9)
  for (int i = 0; i < N; i++) {
    float si = S0 + float(i) * RUN, y0 = YF + float(i) * RISE, y1 = y0 + RISE;
    t = (si - o.z) / d.z; p = o + d * t;
    if (t > 0.0 && t < best && p.y >= y0 && p.y <= y1 - NT) { best = t; kind = 6; }
    t = (si - OV - o.z) / d.z; p = o + d * t;
    if (t > 0.0 && t < best && p.y >= y1 - NT && p.y <= y1) { best = t; kind = 8; }
    if (d.y < 0.0) {
      t = (y1 - o.y) / d.y; p = o + d * t;
      float s1 = i == N - 1 ? D : si + RUN - OV;
      if (t > 0.0 && t < best && p.z >= si - OV && p.z <= s1) { best = t; kind = 7; }
    } else {
      t = (y1 - NT - o.y) / d.y; p = o + d * t;
      if (t > 0.0 && t < best && p.z >= si - OV && p.z <= si) { best = t; kind = 9; }
    }
  }
  // the doormat (item 714): its top (10), its front and its sides (11), wherever they come before what's behind
  if (d.y < 0.0) { t = (YF + MT - o.y) / d.y; p = o + d * t; if (t > 0.0 && t < best && abs(p.x) <= MX && p.z >= MZ0 && p.z <= MZ1) { best = t; kind = 10; } }
  t = (MZ0 - o.z) / d.z; p = o + d * t; if (t > 0.0 && t < best && abs(p.x) <= MX && p.y >= YF && p.y <= YF + MT) { best = t; kind = 11; }
  if (abs(d.x) > 1e-5) { t = ((d.x < 0.0 ? MX : -MX) - o.x) / d.x; p = o + d * t; if (t > 0.0 && t < best && p.z >= MZ0 && p.z <= MZ1 && p.y >= YF && p.y <= YF + MT) { best = t; kind = 11; } }
  p = o + d * best;
#ifdef STAIR_DEPTH
  // (item 1366: the depth of the point shown (in the pane's frame its depth back into the wall is the pane's -z), never nearer than the pane
  // itself (behind the frame's posts, either side, the line back meets the side wall's plane before the pane: it'd have been in front))
  float zv = dot(vMVz, vec4(p.x, p.y, -p.z, 1.0));
  gl_FragDepth = max(gl_FragCoord.z, clamp(0.5 + 0.5 * (vPz.x * zv + vPz.y) / (vPz.z * zv + vPz.w), 0.0, 1.0));
  return;
#endif
  vec3 n = kind == 1 ? vec3(1, 0, 0) : kind == 2 ? vec3(-1, 0, 0) : (kind == 3 || kind == 7 || kind == 10) ? vec3(0, 1, 0) : (kind == 5 || kind == 9) ? vec3(0, -1, 0) : vec3(0, 0, -1);
  // its own colour (linear)
  vec3 c;
  float glow = 0.0;
  if (kind == 1 || kind == 2) {
    float lift = p.y - lineY(p.z);
    // (the wainscot's top straight along the slope, carried on down past the stair's foot (the owner's: it bent up there, plaster in the bend))
    float slope = YF + (p.z - S0 + RUN) * K;
    float wt = min(slope, lineY(p.z)) + 0.95;
    c = p.y < wt ? grain(p.y + floor(p.z * 6.0) * 1.9, p.z + float(kind) * 0.37, vec3(0.12, 0.065, 0.032), vec3(0.18, 0.1, 0.05)) * (0.92 + 0.08 * step(0.5, fract(p.z * 6.0)))
      : vec3(0.42, 0.37, 0.29) * (0.96 + 0.04 * sin(p.z * 40.0 + p.y * 23.0));
    // (the skirting along the stair: a dark board its whole length, its top edge catching a little light)
    if (lift < 0.11) c = vec3(0.07, 0.04, 0.02) * (lift > 0.095 ? 1.8 : 1.0);
    // (no handrail: the left wall plain (the owner's))
    // (round the corner at the top, the way on (the owner's: the stair turns at the landing into the floor above, not a dead end): an
    // opening on the left, a corridor going off into the dim, warm light from deep in it, and a shoji slid half open across its near half)
    if (kind == 1 && p.z > D - OPF && p.z < D - OPT && p.y > TOP && p.y < TOP + OPH) {
      float u = (p.z - (D - OPF)) / (OPF - OPT), v = (p.y - TOP) / OPH;
      vec3 deep = mix(vec3(0.05, 0.03, 0.02), vec3(0.95, 0.62, 0.3), smoothstep(0.15, 0.95, u) * smoothstep(1.0, 0.25, v) * 0.85);
      c = deep; glow = 0.85;
      if (u < SHOJI) {
        vec2 q = vec2(u / SHOJI, v);
        float bar = max(step(0.9, fract(q.x * 2.0)), step(0.93, fract(q.y * 6.0)));
        c = mix(vec3(0.85, 0.62, 0.36), vec3(0.12, 0.07, 0.035), bar);
        glow = 0.75 - bar * 0.6;
      }
      // (the frame of the opening, dark wood)
      if (u < OFR || u > 1.0 - OFR || v > 1.0 - OFR) { c = vec3(0.08, 0.045, 0.02); glow = 0.0; }
    }
  } else if (kind == 3) {
    // (the entry's floor: boards laid across, parallel to the sill (the owner's: as the room's run), a dark seam between each two)
    float bd = floor(p.z / 0.115);
    c = grain(p.x + bd * 1.7, p.z, vec3(0.13, 0.072, 0.035), vec3(0.2, 0.11, 0.052)) * (0.93 + 0.07 * fract(sin(bd * 12.9) * 43.7));
    c *= 1.0 - 0.55 * step(0.95, fract(p.z / 0.115));
  } else if (kind == 7) {
    // (the treads a warm honey wood (the owner's: two-tone, light treads over dark risers), two boards to each, a seam between them, the
    // nosing's edge rounded and catching the light)
    float f = fract((p.z - S0 + OV) / RUN);
    c = grain(p.x + floor((p.z - S0 + OV) / RUN * 2.0) * 1.3, p.z, vec3(0.36, 0.21, 0.1), vec3(0.5, 0.32, 0.16));
    c *= 1.0 - 0.45 * smoothstep(0.03, 0.0, abs(f - 0.5)) * step(p.z, S0 + float(N) * RUN);
    c *= 1.0 + 0.3 * smoothstep(0.06, 0.0, f) * step(p.z, S0 + float(N) * RUN);
  }
  else if (kind == 8) {
    // (the nosing's front: the tread's edge, rounded over at its top, lit there)
    float e = (p.y - (YF + (floor((p.z - S0 + OV) / RUN + 0.5) + 1.0) * RISE - NT)) / NT;
    c = grain(p.x + floor((p.z - S0) / RUN + 0.5) * 1.3, p.y, vec3(0.33, 0.19, 0.09), vec3(0.46, 0.29, 0.14)) * (0.8 + 0.45 * smoothstep(0.4, 1.0, e));
  }
  else if (kind == 9) { c = vec3(0.04, 0.025, 0.012); }
  else if (kind == 10) {
    // (the mat's top: indigo woven, a lattice of lighter diamonds over it, a cream rule inside its dark binding all round; the weave fine,
    // faded out where it's finer than the pixels)
    vec2 m = vec2(p.x, p.z - (MZ0 + MZ1) * 0.5), hs = vec2(MX, (MZ1 - MZ0) * 0.5);
    float edge = min(hs.x - abs(m.x), hs.y - abs(m.y));
    vec2 r = m / 0.06;
    float lat = min(abs(fract(r.x + r.y) - 0.5), abs(fract(r.x - r.y) - 0.5));
    c = mix(vec3(0.035, 0.05, 0.11), vec3(0.1, 0.13, 0.25), 1.0 - smoothstep(0.04, 0.09, lat));
    c = mix(c, vec3(0.5, 0.44, 0.33), 1.0 - smoothstep(0.003, 0.006, abs(edge - 0.042)));
    c = mix(c, vec3(0.022, 0.02, 0.024), step(edge, 0.026));
    float wv = 0.5 + 0.5 * sin(p.x * 640.0) * sin(p.z * 640.0);
    c *= 1.0 - 0.14 * (1.0 - wv) * (1.0 - smoothstep(0.3, 1.0, fwidth(p.x * 640.0)));
  }
  else if (kind == 11) { c = vec3(0.03, 0.028, 0.032); }
  else if (kind == 6) { c = grain(p.x + floor((p.z - S0) / RUN + 0.5) * 2.1, p.y, vec3(0.035, 0.03, 0.026), vec3(0.06, 0.052, 0.045)); }
  else if (kind == 5) { c = vec3(0.12, 0.08, 0.05) * (0.9 + 0.1 * step(0.5, fract(p.z * 3.0))); }
  else {
    // (the landing's far wall plain plaster (the owner's: a shoji straight ahead there looked a dead end); the way on is round to the left)
    c = vec3(0.42, 0.37, 0.29);
  }
  // the lamp up on the landing: warm, falling off with distance; a little of the room's light at the door; a dim warmth over all
  vec3 L = vec3(-HW - 0.25, TOP + 1.0, D - 0.4);
  vec3 toL = L - p;
  float dl = length(toL);
  float lamp = (5.0 + 2.5 * uHover) / (1.0 + dl * dl * 1.3) * (0.35 + 0.65 * max(dot(n, toL / dl), 0.0));
  float door = 0.5 * exp(-p.z * 2.2);
  // (and its light spilling down the stair: the steps further up and in the warmer, the treads most, what's seen of it through the door
  // lit from above)
  // (dim and quiet below, the owner's: only up toward the landing does the lamp's warmth come down)
  float spill = smoothstep(S0 + 4.0 * RUN, S0 + 10.0 * RUN, p.z) * (kind == 7 ? 1.2 : 0.7);
  vec3 light = vec3(0.075, 0.062, 0.05) + vec3(1.0, 0.58, 0.25) * (lamp * smoothstep(S0 + 2.0 * RUN, D, p.z) + spill) + vec3(0.85, 0.8, 0.72) * door;
  // the creases darker: the steps' inner corners, along the walls' feet, the walls' corners
  float ao = 1.0;
  if (kind == 7 || kind == 3) {
    float back = kind == 7 ? (S0 + (floor((p.z - S0 + OV) / RUN) + 1.0) * RUN - OV - p.z) : (S0 - OV - p.z);
    ao *= mix(0.45, 1.0, smoothstep(0.0, 0.07, back));
    ao *= mix(0.5, 1.0, smoothstep(0.0, 0.09, HW - abs(p.x)));
  }
  // (the floor darker right round the mat's foot, where it lies on it)
  if (kind == 3) ao *= mix(0.5, 1.0, smoothstep(0.0, 0.035, max(abs(p.x) - MX, max(MZ0 - p.z, p.z - MZ1))));
  if (kind == 6) {
    float ri = floor((p.z - S0) / RUN + 0.5);
    ao *= mix(0.55, 1.0, smoothstep(0.0, 0.06, p.y - (YF + ri * RISE)));
    // (the nosing's shadow along the riser's top)
    ao *= mix(0.3, 1.0, smoothstep(0.0, 0.05, YF + (ri + 1.0) * RISE - NT - p.y));
  }
  if (kind == 1 || kind == 2) ao *= mix(0.55, 1.0, smoothstep(0.0, 0.12, p.y - lineY(p.z)));
  if (kind == 4) ao *= mix(0.5, 1.0, smoothstep(0.0, 0.1, HW - abs(p.x)));
  vec3 col = mix(c * light * ao, c, glow);
  // (the treads' and the floor's varnish: a soft sheen where they turn the lamp's light toward the eye)
  if (kind == 7 || kind == 3) {
    float sh = pow(max(dot(reflect(-toL / dl, n), -normalize(d)), 0.0), 18.0);
    col += vec3(1.0, 0.7, 0.4) * sh * (lamp + spill) * 0.12 * ao;
  }
  // the frame's edge: darker where the opening meets the posts, the sill and the head
  float edge = min(min(HW - abs(vLocal.x), vLocal.y - YF), ${f(H / 2)} - vLocal.y);
  col *= mix(0.25, 1.0, smoothstep(0.0, 0.07, edge));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
  })
}
const STAFF_STAIRS = stairPane(false)
/** (item 1366) the depth of what the picture shows, where it's seen */
const STAFF_STAIRS_DEPTH = stairPane(true)
/** (item 1366) and the pane's own depth back over it, after whoever's on the stair, the doorway's mark taken off (what's before the pane
 * kept: only what's further) */
const STAFF_STAIRS_SEAL = new THREE.MeshBasicMaterial({ colorWrite: false, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: STAIR_MARK,
  stencilFuncMask: STAIR_MARK, stencilWriteMask: STAIR_MARK, stencilZPass: THREE.ZeroStencilOp, stencilZFail: THREE.ZeroStencilOp })
/** (item 1391) the doorway held, drawn after whoever's at the door and not wholly through it and before whoever is (stairTrip's stairTurn):
 * nothing of its own, the stencil's test left as the depth's (only where the doorway's marked) */
const STAFF_STAIRS_HOLD = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc,
  stencilRef: STAIR_MARK, stencilFuncMask: STAIR_MARK, stencilWriteMask: 0 })
/** the pane the three are drawn on: the opening and on behind the posts, the head and the sill */
const STAIR_PANE = new THREE.PlaneGeometry(STAFF_W + 0.06, WC_H + 0.03)
/** (item 1366) anyone wholly through the door: what's drawn next (them) only where the doorway's seen, the stencil's test as the hold left
 * it held so (three's own lock: what's drawn sets it no more) till the seal lets go. Nothing of the doorway seen (its wall hidden, the camera
 * round behind it out on the lot), nothing of them. (Item 1391: held after the depth's pass as the owner went through, all at the door with
 * him then; one of the staff at the door behind him, half still in the room, would have been cut off at the doorway's edge; the hold's its
 * own now, after them. Who's through as it's drawn, not as the frame began: the door's frame may be before theirs) */
const holdToDoorway = (r: THREE.WebGLRenderer) => { if (stairSeenNow().deep) r.state.buffers.stencil.setLocked(true) }
const letDoorwayGo = (r: THREE.WebGLRenderer) => r.state.buffers.stencil.setLocked(false)
const STAFF_BOARD = plankBoard(13, ['#a2704a', '#8f6040', '#a87a52', '#966846'])
/** 員工專用 on the staff's door, across its board below the waist (the owner's: on the door itself, on black; it was a plaque over it, half
 * behind the banner hung there), STAFF ONLY small under it: cream on a black plate with a fine cream rule round it, worn a little */
const STAFF_SIGN = canvasTex(512, 256, (g) => {
  g.save()
  g.fillStyle = '#141112'
  g.beginPath(); g.roundRect(6, 6, 500, 244, 14); g.fill()
  g.strokeStyle = 'rgba(243,231,204,0.75)'; g.lineWidth = 3
  g.beginPath(); g.roundRect(18, 18, 476, 220, 9); g.stroke()
  g.restore()
  brushText(g, '員工專用', 256, 104, 104, { fill: '#f3e7cc', shadow: 'rgba(0,0,0,0.5)', spacing: 10 })
  g.save()
  g.fillStyle = '#efe0c0'; g.font = '700 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  ;(g as unknown as { letterSpacing: string }).letterSpacing = '9px'
  g.fillText('STAFF ONLY', 260, 196)
  g.restore()
  // (the paint worn: specks and short scuffs along the grain taken out of it; the canvas's state put back after, as it's painted again on
  // the same canvas once the sign font is in, and would rub everything out)
  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  g.save()
  g.globalCompositeOperation = 'destination-out'
  for (let k = 0; k < 900; k++) {
    g.globalAlpha = 0.25 + rnd() * 0.55
    g.fillRect(rnd() * 512, rnd() * 256, 1 + rnd() * 2.5, 1 + rnd() * 1.2)
  }
  for (let k = 0; k < 70; k++) {
    g.globalAlpha = 0.18 + rnd() * 0.3
    g.fillRect(rnd() * 512, rnd() * 256, 8 + rnd() * 26, 0.8 + rnd() * 0.8)
  }
  g.restore()
})
/**
 * The staff's door (the owner's: in the side wall by the corner, where the koi print hung; a sliding door like the toilets'): the toilets'
 * door, its dark cedar frame on the plaster, the dark of the passage inside it, 員工專用 on black on its board; clicked it slides away from
 * the corner along the wall all the way open and back again, with the runners' sound (the owner's: it slid toward the corner, behind the
 * bamboo's pot, then only part way; run into the wall it was gone, and they wanted it seen), the panel turned about so its pull is at the
 * edge it's pulled by.
 */
/** the staff door's washi, its own (the toilets' doors keep theirs): a faint warm glow by night (the owner's: the stair's lamp behind it) */
const STAFF_PAPER = new THREE.MeshToonMaterial({ name: 'StaffDoorPaper', color: '#ffffff', emissive: '#b08654', emissiveIntensity: 0, side: THREE.DoubleSide })
/** and that light spilling round the door on the wall and its frame: a soft warm patch, laid on additively, by night only */
const STAFF_SPILL = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(64, 54, 6, 64, 64, 64)
  gr.addColorStop(0, 'rgba(255,200,130,0.55)'); gr.addColorStop(0.55, 'rgba(255,190,120,0.18)'); gr.addColorStop(1, 'rgba(255,190,120,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const STAFF_SPILL_MAT = new THREE.MeshBasicMaterial({ map: STAFF_SPILL ?? undefined, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
/**
 * The little wooden stand just past the staff's door, the samurai helmet on it (the owner's, 2026-11-12: off the cats' stand, onto a small
 * wooden stand beside this door): blender/kabutostand.py, in the wall's own units, its foot's middle at its origin. It stands off the wall
 * (KSTAND_OFF, its middle) clear of the door's panel, which slides open along the wall behind it, and along from the door's middle past its
 * frame (KSTAND_ALONG); its top KSTAND_H up. Nothing else: the scroll beyond it hangs higher than the helmet's crest.
 * A low cabinet now (item 292, the owner's, 2026-11-17: 「台座的模型太複雜了」「武士頭盔底下的台座有拉門」): clean boxes, its kumiko lattice
 * and pulls in its picture; its two sliding doors each slid open by a click (the left in the back track to the right, the right in the
 * front one to the left), the helmet's lacquered box and a shelf inside
 */
const KSTAND_URL = import.meta.env.BASE_URL + 'models/kabutoStand.glb'
useGLTF.preload(KSTAND_URL)
// (its back 6 mm clear of the panel slid open (out 0.065, its face 0.109 off the wall), its front 0.315 out: 0.28 deep and 0.28 out, its
// front was 0.42 out, and all who went along the wall into the side counter's aisle (the servers to their gate, the stock keeper, the staff
// coming in) brushed it, their middles 2 cm off it (item 48, tests/e2e/_nearpiece.mjs))
export const KSTAND_H = 0.7, KSTAND_OFF = 0.215, KSTAND_ALONG = 0.68
/**
 * The photograph of the owner and the staff out together (item 296, the owner's, 2026-11-17: 「員工專用與美人圖這邊加一張老闆與員工出遊的
 * 合照」), in the middle of the plaster between the staff's door's frame and the beauty scroll: a thin board, its face the photograph in its
 * frame and mount (wallPics' paintBigFrame; item 1880, the owner's 「員工合照…可以更細緻、自然、真實些」: a photograph of the game's own figures by a lake
 * under Fuji, blender/wallphotos.py, its frame in its own round and its print set back in it behind glass, on a cord from a nail), hung a
 * little off the wall (clear of the light that spills from the stair by it, behind where the door's panel slides open past it). As big as
 * the koi print on the other wall (item 1170, the owner's 「員工旅遊照大小要跟版畫差不多大」: it was 0.46 by 0.36, the print 0.65 by 0.51
 * with its frame), the photograph's own shape kept (its picture 640 by 500); slid open, the panel still hides it all (along and up)
 */
export const OUTING_W = 0.65, OUTING_H = 0.51, OUTING_T = 0.02
/** its middle along the wall from the staff door's (the door's frame ends 0.47 along, the scroll starts 1.38 along: the middle of between) */
export const OUTING_ALONG = 0.93
/** (item 2034, the owner's 「剛開業時是在門口拍張照」: which photograph's in it, the opening day's till the staff's first trip; null, none yet) */
let OUTING_ZH = true, OUTING_TRIP: boolean | null = null
const OUTING_TEX = signTexture(OUTING_PX[0], OUTING_PX[1], (g, w, h) => paintBigFrame(g, w, h, OUTING_ZH, !!OUTING_TRIP))
/** its canvas painted again: its file in, the page's language another (the board the owner holds up in it), or another photograph in it */
function repaintOuting() {
  if (!OUTING_TEX || OUTING_TRIP === null) return
  const c = OUTING_TEX.image as HTMLCanvasElement
  paintBigFrame(c.getContext('2d')!, c.width, c.height, OUTING_ZH, !!OUTING_TRIP)
  OUTING_TEX.needsUpdate = true
}
/** (item 2034) a photograph put in it: its file asked for as it's first wanted, the one before it left there till it's in */
function putInFrame(trip: boolean) {
  if (OUTING_TRIP === null) { OUTING_TRIP = trip; repaintOuting() }
  whenWallPic(trip ? 'outing' : 'opening', () => { OUTING_TRIP = trip; repaintOuting() })
}
whenWallPic('pieces', repaintOuting)
const OUTING_FACE = new THREE.MeshToonMaterial({ color: '#ffffff', map: OUTING_TEX })
const OUTING_EDGE = new THREE.MeshToonMaterial({ color: '#3a2416' }), OUTING_CORD = new THREE.MeshToonMaterial({ color: '#a98a5c' }), OUTING_NAIL = new THREE.MeshToonMaterial({ color: '#c89a48' })
/** its frame's rail; its cord's nail this far over its top edge */
const OUTING_RAIL = 0.026, OUTING_NAIL_UP = 0.052
/** where its shade lies behind it: its back's 1.35 cm off the wall (DiningRoom hangs it) */
const OUTING_BACK = 0.0115
export function OutingPhoto() {
  const obj = useMemo(() => {
    const g = new THREE.Group()
    // (its face to the room (-x): the photograph with its frame's face, and the frame's four sides the wood's: two meshes, one a material (item
    // 804), drawn with the room's plain colours)
    const f = framedFaces(OUTING_W, OUTING_H, OUTING_T, OUTING_RAIL, [0, 0, 1, 1])
    const frame = new THREE.Mesh(facesGeometry(f.sides), OUTING_EDGE), photo = new THREE.Mesh(facesGeometry(f.face), OUTING_FACE)
    // (its cord up either side to a brass nail's head)
    const cord = new THREE.Mesh(facesGeometry(cordFaces(OUTING_W * 0.27, OUTING_NAIL_UP, 0.004, 0.006, [[0, 0], [1, 0], [1, 1], [0, 1]])), OUTING_CORD)
    cord.position.y = OUTING_H / 2
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0045, 0.012, 10), OUTING_NAIL)
    nail.rotation.z = Math.PI / 2
    nail.position.set(-0.005, OUTING_H / 2 + OUTING_NAIL_UP, 0)
    g.add(cord, nail)
    frame.name = 'outing-photo'
    photo.name = 'outing-photo-face'
    g.add(frame, photo)
    const ink = inkTogether([frame, photo], { width: 0.0012, weld: true })
    if (ink) g.add(ink)
    return g
  }, [])
  useEffect(() => () => { obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose()) }, [obj])
  // (its board in the page's language, painted again as that changes)
  const lang = useRef('')
  useFrame(() => {
    const l = document.documentElement.lang
    if (l === lang.current || !OUTING_TEX) return
    lang.current = l
    OUTING_ZH = l !== 'ja' && l !== 'en'
    repaintOuting()
  })
  const trip = useWallTrip()
  useEffect(() => { putInFrame(trip) }, [trip])
  return (
    <group position-x={OUTING_T / 2}>
      <primitive object={obj} {...(trip ? nameOver('【照片】員工旅遊合照', '老闆與店裡的大家一起出遊，在湖邊與富士山合影') : nameOver('【照片】開店紀念', '開店第一天，老闆在店門口拍的'))} />
      <WallShade x={OUTING_BACK} w={OUTING_W} h={OUTING_H} soft={0.02} drop={0.011} side={0.004} />
      <WallGlass x={-OUTING_T * 0.6} w={OUTING_W - 2 * OUTING_RAIL} h={OUTING_H - 2 * OUTING_RAIL} />
    </group>
  )
}
/** how far each sliding door goes to open (the inside's half, less where they overlap) */
const KSTAND_SLIDE = 0.126
export function KabutoStandModel() {
  const gltf = useGLTF(KSTAND_URL) as unknown as { scene: THREE.Group }
  const model = useMemo(() => {
    const r = (gltf.scene.getObjectByName('KabutoStand') ?? gltf.scene).clone(true)
    r.position.set(0, 0, 0)
    const made = new Map<THREE.Material, THREE.Material>()
    r.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const src = m.material as THREE.MeshStandardMaterial
      let t = made.get(src)
      if (!t) {
        // (its lattice's and pulls' relief kept: the normal map its picture came with)
        t = new THREE.MeshToonMaterial({ color: src.map ? '#ffffff' : src.color.clone(), map: src.map ?? null, normalMap: src.normalMap ?? null,
          normalScale: src.normalMap ? src.normalScale.clone() : undefined })
        t.name = src.name
        made.set(src, t)
      }
      m.material = t
      m.castShadow = true
      m.receiveShadow = true
    })
    inkModel(r, () => false, { width: 0.0016, weld: true })
    // (the doors left as they are, to slide; the rest drawn by material)
    const isDoor = (o: THREE.Object3D) => /^KabutoStandDoor[LR]$/.test(o.name)
    mergeByMaterial(r, isDoor)
    const doors = (['L', 'R'] as const).map((k) => r.getObjectByName(`KabutoStandDoor${k}`) ?? null)
    return { r, doors, home: doors.map((d) => d?.position.x ?? 0) }
  }, [gltf])
  /** each door: whether it's to be open, and how far it is */
  const st = useRef({ open: [false, false], k: [0, 0] })
  useFrame((_, dt) => {
    const s = st.current
    model.doors.forEach((d, i) => {
      if (!d) return
      const want = s.open[i] ? 1 : 0
      if (s.k[i] === want) return
      s.k[i] += Math.sign(want - s.k[i]) * Math.min(Math.abs(want - s.k[i]), Math.min(dt, 0.1) * 3.2)
      const e = s.k[i] * s.k[i] * (3 - 2 * s.k[i])
      // (the left door along to the right, behind the right one; the right along to the left, in front of it)
      d.position.x = model.home[i] + (i === 0 ? 1 : -1) * KSTAND_SLIDE * e
    })
  })
  const which = (o: THREE.Object3D | null) => { for (let q = o; q; q = q.parent) { if (q === model.doors[0]) return 0; if (q === model.doors[1]) return 1 } return -1 }
  const says = (i: number) => (st.current.open[i] ? '點一下關上' : '點一下拉開・裡面是頭盔的收納盒')
  return (
    <primitive object={model.r}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        const i = which(e.object)
        if (i < 0 || getEdit().on) return
        e.stopPropagation()
        st.current.open[i] = !st.current.open[i]
        // (the two in their tracks only pass each other: one opened, the other's slid back shut, so its half's the one that's open)
        if (st.current.open[i]) st.current.open[1 - i] = false
        slideDoorSound(st.current.open[i], 0.35, 0.32)
        setTip({ title: '頭盔木櫃的拉門', hint: says(i) })
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        const i = which(e.object)
        if (i < 0 || getEdit().on) return
        e.stopPropagation()
        // (item 1805: the magnifier: a cupboard opened to find what's in it)
        document.body.style.cursor = LENS_CURSOR
        glowOnly(model.doors[i]!)
        setTip({ title: '頭盔木櫃的拉門', hint: says(i) })
      }}
      onPointerOut={() => { for (const d of model.doors) if (d) glowLeave(d); document.body.style.cursor = ''; setTip(null) }} />
  )
}
/**
 * Whether what the pointer's on is the first thing it meets (item 106, the owner's, 2026-11-14: the staff's door named itself over the grill:
 * the pointer's ray goes on through the wall, which takes no pointer, and found the door on the far side of it): the nearest of everything
 * the ray meets inside the one handling it
 */
function inFront(ev: { intersections: { object: THREE.Object3D }[]; eventObject: THREE.Object3D }) {
  const first = ev.intersections[0]?.object
  for (let o: THREE.Object3D | null = first ?? null; o; o = o.parent) if (o === ev.eventObject) return true
  return false
}
export function StaffDoor() {
  const door = useWcDoor()
  const frame = useMemo(() => door.frame(), [door]), rail = useMemo(() => door.staffRail(), [door])
  const { panel, sign } = useMemo(() => {
    const panel = door.staffPanel()
    // (its own lower board, a natural grain of planks, and its pull a dark brown lacquer (the owner's), not the toilets' doors' black)
    panel.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const name = (m.material as THREE.Material).name
      if (name === 'WcDoorBoard') m.material = new THREE.MeshToonMaterial({ name, color: '#ffffff', map: STAFF_BOARD })
      else if (name === 'WcDoorLacquer') m.material = new THREE.MeshToonMaterial({ name, color: '#3a2215' })
      // (its own washi: by night it glows faintly warm, the stair's lamp behind it (StaffDoor's frame eases it in))
      else if (name === 'WcDoorPaper') { const src = m.material as THREE.MeshStandardMaterial; m.material = STAFF_PAPER; STAFF_PAPER.map = src.map ?? null; STAFF_PAPER.emissiveMap = src.map ?? null }
    })
    // (item 1810, the owner's 「只要是可以互動的物件，均有邊線」: its ink line, round the whole leaf as one board: its grid's and planks' own drawn over it)
    panel.add(inkBoxes(panel, [[panel]], 0.0026))
    // (the sign rides on the panel)
    const sign = new THREE.Group()
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.24),
      new THREE.MeshToonMaterial({ color: '#ffffff', map: STAFF_SIGN, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
    // (high on the board, just under the waist rail: the owner's; it sat in the board's middle. Item 1096: with the door ROOM_K as high,
    // as much lower and smaller)
    plate.position.set(-DOOR_OUT - 0.0072, 0.84 * ROOM_K, 0)
    plate.scale.setScalar(ROOM_K)
    plate.rotation.y = -Math.PI / 2
    sign.add(plate)
    return { panel, sign }
  }, [door])
  useEffect(() => () => { for (const o of sign.children) (o as THREE.Mesh).geometry.dispose() }, [sign])
  const g = useRef<THREE.Group>(null)
  const root = useRef<THREE.Group>(null)
  const stairs = useRef<THREE.Mesh>(null)
  const stairsDepth = useRef<THREE.Mesh>(null)
  const stairsHold = useRef<THREE.Mesh>(null)
  const stairsSeal = useRef<THREE.Mesh>(null)
  const scene = useThree((st) => st.scene)
  // (item 1366: the depth's pass and the seal drawn wherever the picture is, as it's drawn (three works out where each is to the eye after
  // this), out of the wall's group: drawn even with the wall hidden, so the hold on the stencil's test is always let go again)
  useLayoutEffect(() => {
    const a = stairs.current, b = stairsDepth.current, h = stairsHold.current, c = stairsSeal.current
    if (!a || !b || !h || !c) return
    b.onBeforeRender = () => { b.matrixWorld.copy(a.matrixWorld) }
    h.onBeforeRender = () => { h.matrixWorld.copy(a.matrixWorld) }
    h.onAfterRender = holdToDoorway
    c.onBeforeRender = (r) => { c.matrixWorld.copy(a.matrixWorld); letDoorwayGo(r) }
  }, [])
  const stairsHot = useRef(false)
  const st = useRef({ open: false, k: 0 })
  const heldWas = useRef(false)
  const narrow = STAFF_W / WC_W
  useFrame(({ camera, gl }, dt) => {
    // (by night (dusk a little), the washi glows faintly with the stair's lamp, and its light spills round the door)
    // (only while it's shut over the stair: slid open it's off the lamp, just paper in the room's light (the owner's))
    const sky = skyNow(), nightK = sky === 'night' ? 1 : sky === 'dusk' ? 0.4 : 0
    const shut = Math.max(0, 1 - st.current.k * 4)
    STAFF_PAPER.emissiveIntensity += (0.35 * nightK * shut - STAFF_PAPER.emissiveIntensity) * Math.min(1, dt * 6)
    STAFF_SPILL_MAT.opacity += (0.5 * nightK - STAFF_SPILL_MAT.opacity) * Math.min(1, dt * 2)
    // (pointed at: the landing's lamp eased a little brighter)
    const hv = STAFF_STAIRS.uniforms.uHover
    hv.value += ((stairsHot.current ? 1 : 0) - hv.value) * Math.min(1, dt * 8)
    // (the eye, in the stair's pane's own frame: where its lines through the pane run on into the stairwell)
    if (stairs.current) STAFF_STAIRS.uniforms.uCam.value.copy(stairs.current.worldToLocal(STAFF_EYE.copy(camera.position)))
    // (item 1366: anyone at the door, going through or on the stair behind (item 1391: the owner's, the staff's, stairTrip's atStair): the
    // doorway marked where the picture's seen, the depth of what it shows drawn there, the hold, the pane's own back after them; no one
    // there, the picture alone, as ever. The lock's let go of here too, before the frame's drawn: held over (the seal not drawn after the
    // depth), the stencil was never cleared again)
    // (its frame counted as it asks: one at it not heard from in two of them is let go of, stairTrip's)
    const on = stairSeenNow(true).through
    STAFF_STAIRS.stencilWrite = on
    if (stairsDepth.current) stairsDepth.current.visible = on
    if (stairsHold.current) stairsHold.current.visible = on
    if (stairsSeal.current) stairsSeal.current.visible = on
    letDoorwayGo(gl)
    const s = st.current
    // (open as one of the staff goes up or comes down the stair, shut again after, its runners heard either way)
    const held = performance.now() < STAFF_DOOR_HOLD.until
    if (held !== heldWas.current) { heldWas.current = held; if (!s.open) slideDoorSound(held, Math.max(0, 1 - (g.current ? g.current.getWorldPosition(STAFF_EYE2).distanceTo(camera.position) : 8) / 8)) }
    const want = s.open || held ? 1 : 0
    s.k += Math.sign(want - s.k) * Math.min(Math.abs(want - s.k), Math.min(dt, 0.1) * 1.8)
    STAFF_DOOR_HOLD.k = s.k
    const ss = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (s.k - a) / (b - a))); return t * t * (3 - 2 * t) }
    // (item 1815: over the wall; item 2018: along its groove)
    if (g.current) g.current.position.z = ss(0, 1) * STAFF_SLIDE
  })
  const says = () => (st.current.open ? '點一下關上（員工休息室）' : '點一下打開（員工休息室）')
  return (
    <group ref={root} name="staff-door">
      {/* (item 1096: the toilets' door's frame, ROOM_K as high with the room (made so in blender/wcdoor.py since item 1131), as wide as the
          way through) */}
      <group scale={[1, 1, narrow]}><primitive object={frame} /></group>
      <primitive object={rail} />
      {/* (the dark of the passage: right across the opening and on behind the posts, the head and the sill, so no plaster shows round its
          edges (the owner saw a pale strip down the side; it stopped 2.5 cm short of each post)) */}
      {/* (pointed at, through the open door (the shut door's in front and takes the pointer first): what's up there, and its light a little up) */}
      <mesh position={[-0.012, WC_H * 0.62, 0]} rotation-y={-Math.PI / 2} material={STAFF_SPILL_MAT} renderOrder={3} raycast={() => {}}>
        <planeGeometry args={[STAFF_W * 2.4, WC_H * 1.4]} />
      </mesh>
      {/* (item 1366: drawn after all else that's opaque, in turn with whoever's at the door or on the stair (stairTrip's STAIR_DRAWN): the picture,
          the depth of what it shows, those not wholly through (+2), the hold, those wholly through (+4), the pane's own depth) */}
      <group renderOrder={STAIR_DRAWN}>
        <mesh ref={stairs} position={[-0.004, (WC_H + 0.03) / 2, 0]} rotation-y={-Math.PI / 2} material={STAFF_STAIRS} geometry={STAIR_PANE}
          onPointerOver={(ev) => { ev.stopPropagation(); if (getEdit().on) return; stairsHot.current = true; document.body.style.cursor = STAIR_CURSOR; setTip({ title: '2F 員工休息室／倉庫', hint: '閒人勿進・禁止進入', warn: true }) }}
          onPointerOut={() => { stairsHot.current = false; document.body.style.cursor = ''; setTip(null) }}
          onClick={(ev) => { ev.stopPropagation(); if (getEdit().on) return; setTip(null); askView('upstairs') }} />
      </group>
      {/* (the three after it never left out of a frame: at the scene's top, not under the wall's group (hidden as the camera's round behind
          it), the hold holds the stencil's test for whoever's wholly through, the seal lets go of it) */}
      {createPortal(<>
        <group renderOrder={STAIR_DRAWN + 1}>
          <mesh ref={stairsDepth} material={STAFF_STAIRS_DEPTH} geometry={STAIR_PANE} visible={false} frustumCulled={false} raycast={() => {}} userData={{ noWorld: true }} />
        </group>
        <group renderOrder={STAIR_DRAWN + 3}>
          <mesh ref={stairsHold} material={STAFF_STAIRS_HOLD} geometry={STAIR_PANE} visible={false} frustumCulled={false} raycast={() => {}} userData={{ noWorld: true }} />
        </group>
        <group renderOrder={STAIR_DRAWN + 5}>
          <mesh ref={stairsSeal} material={STAFF_STAIRS_SEAL} geometry={STAIR_PANE} visible={false} frustumCulled={false} raycast={() => {}} userData={{ noWorld: true }} />
        </group>
      </>, scene)}
      <group ref={g} onClick={(ev) => {
        ev.stopPropagation()
        if (getEdit().on || !inFront(ev)) return
        st.current.open = !st.current.open
        slideDoorSound(st.current.open, Math.max(0, 1 - ev.distance / 8))
        setTip({ title: '員工專用門', hint: says() })
      }}
        onPointerOver={(ev) => { if (getEdit().on || !inFront(ev)) return; tipOver('員工專用門', says()).onPointerOver(ev) }}
        onPointerOut={(ev) => { tipOver('員工專用門', '').onPointerOut(ev) }}>
        <group position={[-DOOR_OUT, DOOR_LIFT, 0]} scale={[1, 1, -1]}><primitive object={panel} /></group>
        {/* (on the board's face, a little above its middle, just clear of it) */}
        <primitive object={sign} />
      </group>
    </group>
  )
}

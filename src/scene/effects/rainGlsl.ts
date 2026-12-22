// Rain falling past a window, for the views in depth through the shop's windows (item 623, the owner's 「有時候窗外會下雨」: the round
// window's (shops/grill/DiningRoom's ROUND_VIEW) and the room upstairs' (scene/alleyView)): a GLSL chunk of their fragment shaders. A layer of
// rain is streaks falling through cells of a grid at a depth: only some cells have one, each its own place across, its own length and
// phase, slanting a little with the wind; the view's colours dulled and greyed under it. Its strength `uRain` (0 dry: nothing of it drawn)
// and its time `uRainT` are uniforms, set each frame from the day's weather (game/weather): no program's made again as it starts or stops.
// (Item 1686: and `uRainSlant`, how far across a typhoon's wind drives it for a unit down, more in its gusts; 0 any other day)
// (Item 1707: and `uFlash`, a lightning strike's flash on the sky behind it all (scene/effects/lightning's FLASH_NOW.sky), 0 none: flashSky over
// the sky's layer before the rest is laid over it, the street's shapes dark against it, and flashAll a little over all of it after)
// (Item 1821, the owner's 「下雨細節得做到，可以用0-100%來量化。」: its strength was how bright it was and no more, as many streaks and as long in a
// drizzle as in a downpour, at 10 % too faint to see. Now how many of the cells have one, how long each is and how plain go by it
// (game/world/rainLook's PANE), one coming or going as it turns heavier or lighter faded in or out; how fast, by its time's own pace
// (rainPane: panePace). `rainLit` is how plain the whole layer is, what a view's main lays it on by. And the cloud it falls from, `uCloud` of it
// (rainLook's cloudOver, the harder it rains the more; a thunderstorm's over before its first drop: cloudNow), over the sky's picture before the rest is
// laid on it (cloudOn): the picture's own light spread wide (skyWide: its smallest copy but two, 8 by 8, no sun, moon or star to be told in it), greyed)
import type { IUniform } from 'three'
import { PANE, cloudOver, panePace } from '@/game/world/rainLook'
import { FLASH_NOW } from './lightning'

const n2 = (x: number) => x.toFixed(3)
/** the chunk: its uniforms and its functions; a view's main calls rainLayer at a depth for each layer and rainDull over what's behind */
export const RAIN_GLSL = `
uniform float uRain;
uniform float uRainT;
uniform float uRainSlant;
uniform float uFlash;
uniform float uCloud;
float rainHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// (a layer of streaks over the point p (the window's units at its depth): falling 'fall' a second through cells 'cell' (across, up), each
// streak 'len' of its cell long and 'width' wide)
float rainLayer(vec2 p, float t, vec2 cell, float fall, float len, float width, float seed) {
  p.x += p.y * (0.09 + uRainSlant);
  p.y += t * fall;
  vec2 g = p / cell, id = floor(g), f = fract(g);
  float h = rainHash(id + seed), h2 = rainHash(id + seed + 17.0);
  float here = 1.0 - smoothstep(0.0, 0.05, h - mix(${n2(PANE.many[0])}, ${n2(PANE.many[1])}, uRain));
  if (here <= 0.0) return 0.0;
  len = min(0.96, len * mix(${n2(PANE.long[0])}, ${n2(PANE.long[1])}, uRain));
  float dx = abs(f.x - (0.15 + 0.7 * h2)) * cell.x;
  float y = fract(f.y + h * 3.7);
  float along = smoothstep(0.0, 0.3, y) * (1.0 - smoothstep(len - 0.06, len, y)) * step(y, len);
  return here * along * (1.0 - smoothstep(width * 0.35, width, dx)) * (0.6 + 0.4 * h2);
}
float rainLit() { return mix(${n2(PANE.lit[0])}, ${n2(PANE.lit[1])}, uRain) * smoothstep(0.0, 0.05, uRain); }
// (item 1821: the sky's picture 't' at uv spread wide, and the cloud of that over 'c', the sky there)
vec4 skyWide(sampler2D t, vec2 uv) { return textureLod(t, uv, log2(float(textureSize(t, 0).x)) - 3.0); }
vec3 cloudOn(vec3 c, vec3 wide) { return mix(c, mix(wide, dot(wide, vec3(0.30, 0.59, 0.11)) * vec3(0.93, 0.97, 1.06), 0.65), uCloud); }
// (what's out there under the rain: duller, greyer, a little darker)
vec3 rainDull(vec3 c, float k) { return mix(c, c * 0.74 + vec3(0.07, 0.075, 0.085), k * 0.75); }
const vec3 RAIN_INK = vec3(0.72, 0.76, 0.82);
vec3 flashSky(vec3 c, float up) { return mix(c, vec3(0.84, 0.88, 1.0), uFlash * (0.55 + 0.35 * clamp(up, 0.0, 1.0))); }
vec3 flashAll(vec3 c) { return c * (1.0 + 0.35 * uFlash) + vec3(0.03, 0.035, 0.05) * uFlash; }
`

/** the uniforms the chunk reads, for a view's material */
export const rainUniforms = () => ({ uRain: { value: 0 }, uRainT: { value: 0 }, uRainSlant: { value: 0 }, uFlash: { value: 0 }, uCloud: { value: 0 } })
/** (item 1821) how thick the cloud is: the rain's (`rain`, as a view or a room has it), or a thunderstorm's, over an hour before its rain breaks */
export const cloudNow = (rain: number) => Math.max(rain, FLASH_NOW.gloom)
/** (item 1821) a view's rain this frame: eased toward how hard it's raining (`k`), its time run on as fast as that falls, `slant` the wind's */
export function rainPane(u: Record<string, IUniform>, k: number, slant: number, dt: number) {
  u.uRain.value += (k - u.uRain.value) * Math.min(1, dt * 1.5)
  u.uRainT.value += Math.min(dt, 0.1) * panePace(u.uRain.value)
  u.uRainSlant.value = slant
  u.uCloud.value = cloudOver(cloudNow(u.uRain.value))
}

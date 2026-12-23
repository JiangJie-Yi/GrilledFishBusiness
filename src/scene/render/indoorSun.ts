import * as THREE from 'three'

/**
 * The sun (by night the moon), the room's one directional light, shines only out of doors (item 721, the owner's 「光源變的很怪，方向性的光源
 * 做再室外即可，室內不用」): inside the shop's walls (and the dorm upstairs) its share is given as a soft light from all round instead, a little
 * more from above, the room as bright as it was but no side of a thing lit and its other dark, no shadow of the sun's across the floor; out
 * of doors (the street at the door, the eaves, the ground round the building) it's as it was, its shadows with it.
 *
 * Done in three's own lighting chunk (lights_fragment_begin's directional lights, before any program's made: imported first, from main), so
 * every lit material has it with no program of its own: a point's place in the world, from the view's own matrix, against up to BOXES indoor
 * boxes, each a mat4 uniform: world to the box's frame in world units in its first three rows, its half sizes and how soft its edge in its
 * last row (a box whose last is 0 is none: as every material's is that hasn't the uniforms, a shader of its own, or the boxes not set yet).
 * The boxes are set from the scene (app/sceneParts' IndoorSun); `indoorSunPaused` while another canvas draws (the editor's character viewer,
 * its figures stood at the world's middle, in the shop's box, lit by its own lights).
 */
// (the shop's five and the dorm's (item 758: a fourth of the shop's, the boards along its front; item 1338: a fifth, the strip along its open
// side over the boards); item 1649: a sixth, the front's inside face over the room's walls, for the light only (`shadeOnly`))
const BOXES = 7
/** (item 1223) the shop's own boxes, the first ones (the dorm's is the last): where the daylight comes in by the windows only */
const SHOP_BOXES = 6
/**
 * (item 1223, the owner's 「雖然是白天，但光源還是不對，你想看看有光源進來的地方就那幾扇窗，怎裡面亮的跟外面一樣」) The daylight in the shop
 * comes in by its windows and its door: away from them a point indoors has only so much (DAYLIGHT, by the hour) of the sun's share (given
 * back from all round, item 721: it was all of it, and the room was as bright as the street) and of the sky's fill (the hemisphere's, the
 * ambient's, the environment's); by a window all of it, falling away into the room, more in front of it than along its wall, more on a face
 * turned toward it. Each window a mat4 shared by every material's uniforms: its first column its middle in the world and how far in its
 * light goes (world units), its second the way out of it (a unit vector) and how much it lets in (0: none). The dorm upstairs as it was.
 */
const WINDOWS = 6
const WINS: Float32Array[] = []
/**
 * (item 1250, the owner's 「開窗的時候，這一圈應該會明顯亮一點，你可以參考一些漫反射AO原理」; item 1255, 「門打開時，應會有很明顯的光源近來」)
 * The first windows (the round window, the door) each have a box that keeps their light off what it stands between them and (the bar's
 * body from the round window: the kitchen's floor behind it; the till from the door: the floor behind the till), as the indoor boxes are
 * kept (its frame and half sizes, in its last row how long a stretch through it shuts the light out wholly: a graze through its edge lets
 * some by, the edge of its shadow soft); and a spill: the light an open window or door throws in past what the daylight out of doors gives
 * a point (the sun's patch on the floor and the sky through the opening lighting what's about them, given back off it all round, as the
 * light off a bright floor is), in the window's third column (its middle, how big) and its fourth's first (how strong: how open it is)
 */
const OCCS = 2
const OCCM: Float32Array[] = []
/** (item 1250) how far (world units) off its face a point's way to the light is begun, clear of the box it's on the face of */
const OCC_OFF = 0.02
/** (item 1223) the share indoors away from the windows: its first two the sun's and the sky's (1, 1: as out of doors, till it's set); (item
 * 1338) its third the environment's soft light's (the sky's but for the room's switch: the environment's own strength goes with the lamps),
 * its fourth the sun's and the sky's by the windows (by day all the daylight; by night the room's own, as away from them) */
// (item 1473: its second column the colour of the light about the room (its brightness 1) and how far the fill indoors is drawn to it, its
// third's first how much brighter it's made, its second how much the light by a window keeps its own colour: game/world/indoorTone, set by
// setIndoorTone; as it was (none of it, 1) till then)
const DAYLIGHT = new Float32Array(16)
DAYLIGHT[0] = 1
DAYLIGHT[1] = 1
DAYLIGHT[2] = 1
DAYLIGHT[3] = 1
DAYLIGHT[4] = 1
DAYLIGHT[5] = 1
DAYLIGHT[6] = 1
DAYLIGHT[8] = 1
/** each box's matrix, shared by every material's uniforms (a typed array: three's clone of a material's uniforms keeps it, not a copy) */
const MATS: Float32Array[] = []
/** the boxes' edges' softness as set (the last of each matrix), kept while they're paused */
const SOFT = new Float32Array(BOXES)
/** (item 1649) the boxes set `shadeOnly`: what's in them lit as indoors, but the sun's map not drawn by them (insideIndoors, centreIndoors,
 * meshIndoors pass them by): a thin shell over a face (the front's inside face), nothing in it casting, whose being "indoors" would have
 * left the casters round it (the eave's roof, the room's merged stretches by the front) out of the sun's map */
const SHADE_ONLY = new Uint8Array(BOXES)
/** the sun's share inside given back from all round: so much of it whatever way a face looks, and so much more as it looks up */
const FILL_BASE = 0.8, FILL_UP = 0.14

const MARK = 'jgsInside'
const PARS = /* glsl */ `
${Array.from({ length: BOXES }, (_, i) => `uniform mat4 jgsIndoor${i};`).join('\n')}
// (item 721: how far within an indoor box a point in the world lies: 1 well inside, 0 at its walls and out of doors, over its soft edge)
float jgsInBox( mat4 m, vec3 wp ) {
	vec4 h = vec4( m[ 0 ][ 3 ], m[ 1 ][ 3 ], m[ 2 ][ 3 ], m[ 3 ][ 3 ] );
	if ( h.w <= 0.0 ) return 0.0;
	vec3 q = abs( ( m * vec4( wp, 1.0 ) ).xyz ) - h.xyz;
	return clamp( - max( max( q.x, q.y ), q.z ) / h.w, 0.0, 1.0 );
}
// (item 1833: shop how far within the shop's own boxes it is, jgsInShop's, gone through before: only the rest looked at here)
float ${MARK}( vec3 wp, float shop ) {
	return max( ${Array.from({ length: BOXES - SHOP_BOXES }, (_, i) => `jgsInBox( jgsIndoor${SHOP_BOXES + i}, wp )`).reduce((a, b) => `max( ${a}, ${b} )`)}, shop );
}
// (item 1223) the shop's daylight inside: its share away from the windows, and each window's
uniform mat4 jgsIndoorDay;
// (item 1473) the room's fill (c) drawn toward the colour of the light about the room, so far of the way, its brightness kept, and made so
// much brighter; k how far indoors in the shop the point is (0 out of doors and in what hasn't the uniforms: left as it is)
vec3 jgsToned( vec3 c, float k ) {
	if ( k <= 0.0 ) return c;
	vec4 t = jgsIndoorDay[ 1 ];
	vec3 toned = mix( c, dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) * t.rgb, t.a ) * jgsIndoorDay[ 2 ][ 0 ];
	return mix( c, toned, k );
}
${Array.from({ length: WINDOWS }, (_, i) => `uniform mat4 jgsWin${i};`).join('\n')}
float jgsInShop( vec3 wp ) {
	return max( ${Array.from({ length: SHOP_BOXES }, (_, i) => `jgsInBox( jgsIndoor${i}, wp )`).reduce((a, b) => `max( ${a}, ${b} )`)}, 0.0 );
}
// (how much of the daylight out of doors reaches a point indoors (wp, its face's normal n, in the world) by window w: all of it at the window,
// none past its reach; in front of it into the room more than along its wall beside it; on a face turned toward it more)
float jgsWinAt( mat4 w, vec3 wp, vec3 n ) {
	float gain = w[ 1 ][ 3 ];
	if ( gain <= 0.0 ) return 0.0;
	vec3 d = w[ 0 ].xyz - wp;
	float dist = max( length( d ), 1e-4 );
	// (item 1833: past its reach nothing's left of it)
	if ( dist >= w[ 0 ][ 3 ] ) return 0.0;
	vec3 to = d / dist;
	float near = 1.0 - smoothstep( 0.0, w[ 0 ][ 3 ], dist );
	float ahead = 0.35 + 0.65 * smoothstep( - 0.2, 0.6, dot( to, w[ 1 ].xyz ) );
	float facing = 0.55 + 0.45 * max( dot( n, to ), 0.0 );
	return gain * near * ahead * facing;
}
// (item 1250, 1255) how much of the way from a to b is clear of box m (as the indoor boxes: world to its frame, its half sizes; its last row's
// last how long a stretch through it shuts the light out wholly: a graze through its edge lets some by)
${Array.from({ length: OCCS }, (_, i) => `uniform mat4 jgsOcc${i};`).join('\n')}
float jgsClear( mat4 m, vec3 a, vec3 b ) {
	vec4 h = vec4( m[ 0 ][ 3 ], m[ 1 ][ 3 ], m[ 2 ][ 3 ], m[ 3 ][ 3 ] );
	if ( h.w <= 0.0 ) return 1.0;
	vec3 pa = ( m * vec4( a, 1.0 ) ).xyz;
	vec3 d = ( m * vec4( b, 1.0 ) ).xyz - pa;
	d += step( abs( d ), vec3( 1e-6 ) ) * 1e-6;
	vec3 t0 = ( - h.xyz - pa ) / d, t1 = ( h.xyz - pa ) / d;
	vec3 lo = min( t0, t1 ), hi = max( t0, t1 );
	float tIn = max( max( lo.x, lo.y ), max( lo.z, 0.0 ) ), tOut = min( min( hi.x, hi.y ), min( hi.z, 1.0 ) );
	return 1.0 - smoothstep( 0.0, h.w, max( tOut - tIn, 0.0 ) * length( d ) );
}
// (item 1250, 1255) window w's spill at a point: all of it at its middle, falling away as an area light's does, gone by the window's reach;
// on a face turned toward it more
float jgsSpillAt( mat4 w, vec3 wp, vec3 n ) {
	float s = w[ 3 ][ 0 ];
	if ( s <= 0.0 ) return 0.0;
	vec3 d = w[ 2 ].xyz - wp;
	float d2 = dot( d, d ), r2 = w[ 2 ][ 3 ] * w[ 2 ][ 3 ];
	if ( d2 >= w[ 0 ][ 3 ] * w[ 0 ][ 3 ] ) return 0.0;
	float facing = 0.45 + 0.55 * max( dot( n, d * inversesqrt( max( d2, 1e-8 ) ) ), 0.0 );
	return s * r2 / ( r2 + d2 ) * facing * ( 1.0 - smoothstep( 0.5 * w[ 0 ][ 3 ], w[ 0 ][ 3 ], sqrt( d2 ) ) );
}
`
const DIR_START = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'
const DIR_INFO = '\t\tgetDirectionalLightInfo( directionalLight, directLight );\n'
const GRID = '\t#ifdef USE_LIGHT_PROBES_GRID'
/** (item 1833) the sun's loop as three has it from its shadow on, up to where its light's added */
const DIR_ADDED = /(directionalLightShadow = directionalLightShadows\[ i \];[\s\S]*?RE_Direct\( directLight, [^;]*;\n)/
const IBL = 'iblIrradiance += getIBLIrradiance( geometryNormal );'

/** three's chunks with the indoor boxes in: once (a module made again by the dev server finds them in already) */
function patch() {
  const C = THREE.ShaderChunk as Record<string, string>
  if (C.lights_pars_begin.includes(MARK)) return
  const begin = C.lights_fragment_begin
  // (three's own text as this was written against (r186): any other and it's said, not patched wrong)
  const at = [DIR_START, DIR_INFO, GRID].map((s) => begin.split(s).length - 1)
  at.push(C.lights_fragment_maps.split(IBL).length - 1, DIR_ADDED.test(begin) ? 1 : 0)
  if (at.some((n) => n !== 1)) {
    console.error('indoorSun: three\'s lights_fragment_begin is not as expected; the sun shines indoors too', at)
    return
  }
  C.lights_pars_begin += PARS
  C.lights_fragment_begin = begin
    // (the sun's share inside, gathered as it's taken off its direct light: before its shadow, which then falls only out of doors)
    // (item 1223: and, indoors in the shop, how much of the daylight's there: the sky's fill and the sun's share, little away from the windows)
    // (item 1250, 1255: the first windows' light (the round window's, the door's) kept off what their boxes stand between them and a point, a
    // way begun a hair off its face; and their spill, past the daylight's own, gathered (the sun's share by it, given back with it below))
    .replace(DIR_START, `vec3 jgsSunFill = vec3( 0.0 );\nvec3 jgsWp = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;\nfloat jgsShop = jgsInShop( jgsWp );\nfloat jgsIn = ${MARK}( jgsWp, jgsShop );\nfloat jgsSky = 1.0, jgsEnv = 1.0, jgsSunIn = 1.0, jgsSpill = 0.0, jgsTone = 0.0;\n{
	if ( jgsShop > 0.0 ) {
		vec3 jgsN = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz;
		vec3 jgsOff = jgsWp + jgsN * ${OCC_OFF.toFixed(3)};
${Array.from({ length: OCCS }, (_, i) => `\t\tfloat jgsW${i} = jgsWinAt( jgsWin${i}, jgsWp, jgsN ), jgsS${i} = jgsSpillAt( jgsWin${i}, jgsWp, jgsN );
		if ( jgsW${i} > 0.0 ) jgsW${i} *= jgsClear( jgsOcc${i}, jgsOff, jgsWin${i}[ 0 ].xyz );
		if ( jgsS${i} > 0.0 ) jgsS${i} *= jgsClear( jgsOcc${i}, jgsOff, jgsWin${i}[ 2 ].xyz );`).join('\n')}
		float jgsLit = clamp( ${Array.from({ length: WINDOWS }, (_, i) => (i < OCCS ? `jgsW${i}` : `jgsWinAt( jgsWin${i}, jgsWp, jgsN )`)).join(' + ')}, 0.0, 1.0 );
		jgsSunIn = mix( 1.0, mix( jgsIndoorDay[ 0 ][ 0 ], jgsIndoorDay[ 0 ][ 3 ], jgsLit ), jgsShop );
		jgsSky = mix( 1.0, mix( jgsIndoorDay[ 0 ][ 1 ], jgsIndoorDay[ 0 ][ 3 ], jgsLit ), jgsShop );
		jgsEnv = mix( 1.0, mix( jgsIndoorDay[ 0 ][ 2 ], 1.0, jgsLit ), jgsShop );
		jgsSpill = ( ${Array.from({ length: OCCS }, (_, i) => `jgsS${i}`).join(' + ')} ) * jgsShop;
		// (item 1473: by a window, as much of its light's own colour kept as the hour has it (the sun's gold at dusk), the room's away from it)
		jgsTone = jgsShop * ( 1.0 - jgsLit * jgsIndoorDay[ 2 ][ 1 ] );
	}
}\n\n${DIR_START}\n`)
    .replace(DIR_INFO, `${DIR_INFO}\n\t\tjgsSunFill += directLight.color * jgsIn;\n\t\tdirectLight.color *= 1.0 - jgsIn;\n\t\tif ( jgsIn < 1.0 ) {\n`)
    // (item 1833: well indoors, all of the sun's light taken off, its shadow (five looks into its map) and its step on the ramp passed over:
    // most of what's on the screen)
    .replace(DIR_ADDED, `$1\t\t}\n`)
    // (and given back with the room's soft light, from all round, a little more from above; item 1223: indoors in the shop the sky's fill and
    // it as much as comes in by the windows)
    // (item 1250, 1255: and the open window's and door's spill with it)
    // (item 1473: the room's fill in the colour of the light about the room, as the hour and the switch have it (jgsToned); the open window's
    // and door's spill the daylight's own, after it)
    .replace(GRID, `\tirradiance *= jgsSky;\n\tirradiance += jgsSunFill * jgsSunIn * ( ${FILL_BASE.toFixed(3)} + ${FILL_UP.toFixed(3)} * ( vec4( geometryNormal, 0.0 ) * viewMatrix ).y );\n\tirradiance = jgsToned( irradiance, jgsTone );\n\tirradiance += jgsSunFill * jgsSpill;\n\n${GRID}`)
  // (item 1223: the environment's soft light as much as the sky's; item 1338: but for the room's switch, which the environment's own
  // strength has already (app/Scene's IndoorHDRI: the lit room it is, its reflections with it); item 1473: in the room's light's colour too)
  C.lights_fragment_maps = C.lights_fragment_maps.replace(IBL, `iblIrradiance += jgsToned( getIBLIrradiance( geometryNormal ) * jgsEnv, jgsTone );`)
  // (each lit material's own uniforms, cloned from these as its program's made, the matrices shared)
  const lib = THREE.ShaderLib as Record<string, { uniforms: Record<string, THREE.IUniform> }>
  for (let i = 0; i < BOXES; i++) {
    const was = lib.standard.uniforms[`jgsIndoor${i}`]?.value as Float32Array | undefined
    MATS[i] = was ?? new Float32Array(16)
    for (const k of ['standard', 'physical', 'toon', 'lambert', 'phong']) lib[k].uniforms[`jgsIndoor${i}`] = { value: MATS[i] }
  }
  // (item 1223: the windows' and the daylight's, shared the same way)
  for (let i = 0; i < WINDOWS; i++) {
    WINS[i] = (lib.standard.uniforms[`jgsWin${i}`]?.value as Float32Array | undefined) ?? new Float32Array(16)
    for (const k of ['standard', 'physical', 'toon', 'lambert', 'phong']) lib[k].uniforms[`jgsWin${i}`] = { value: WINS[i] }
  }
  for (const k of ['standard', 'physical', 'toon', 'lambert', 'phong']) lib[k].uniforms.jgsIndoorDay = { value: DAYLIGHT }
  // (item 1250, 1255: the boxes that keep the first windows' light off, shared the same way)
  for (let i = 0; i < OCCS; i++) {
    OCCM[i] = (lib.standard.uniforms[`jgsOcc${i}`]?.value as Float32Array | undefined) ?? new Float32Array(16)
    for (const k of ['standard', 'physical', 'toon', 'lambert', 'phong']) lib[k].uniforms[`jgsOcc${i}`] = { value: OCCM[i] }
  }
}
patch()
if (!MATS.length) {
  const lib = THREE.ShaderLib as Record<string, { uniforms: Record<string, THREE.IUniform> }>
  for (let i = 0; i < BOXES; i++) MATS[i] = (lib.standard.uniforms[`jgsIndoor${i}`]?.value as Float32Array | undefined) ?? new Float32Array(16)
  for (let i = 0; i < WINDOWS; i++) WINS[i] = (lib.standard.uniforms[`jgsWin${i}`]?.value as Float32Array | undefined) ?? new Float32Array(16)
  for (let i = 0; i < OCCS; i++) OCCM[i] = (lib.standard.uniforms[`jgsOcc${i}`]?.value as Float32Array | undefined) ?? new Float32Array(16)
}
/** (item 1223) the shop's daylight inside, as the time of day is: how much of the sun's share and of the sky's fill a point indoors away from
 * any window has, of what it would have out of doors (by a window, all of it); (item 1338) and of the environment's soft light (the sky's,
 * but for the room's switch, whose share the environment's own strength has); and by a window, `win` of them (by day 1, the daylight in at
 * it; by night the moon's fill stands for the lamps' light about the room, by a window as away from it, and goes with the room's switch: a
 * window brought it back whole, the floor round the round window and the door as light with the lamps out as on) */
export function setIndoorDaylight(sun: number, sky: number, env = sky, win = 1) {
  const lib = THREE.ShaderLib as Record<string, { uniforms: Record<string, THREE.IUniform> }>
  const e = (lib.standard.uniforms.jgsIndoorDay?.value as Float32Array | undefined) ?? DAYLIGHT
  e[0] = sun
  e[1] = sky
  e[2] = env
  e[3] = win
  TONE_FLASH.sun = sun; TONE_FLASH.win = win
  if (TONE_FLASH.key !== 1 || TONE_FLASH.lit !== 0) { e[0] = sun / TONE_FLASH.key; e[3] = win * (1 + TONE_FLASH.lit) / TONE_FLASH.key }
}
const TONE = new THREE.Color()
/** (item 1473) the colour of the light about the room indoors in the shop (game/world/indoorTone): its fill (the sky's soft light, the sun's
 * given back from all round, the environment's) drawn `amount` (0..1) of the way to `colour`, its brightness kept, and made `gain` times as
 * bright; by a window `keep` (0..1) of it as it is, its own colour; the open window's and door's spill and the lamps' own light as they are */
export function setIndoorTone(colour: THREE.ColorRepresentation, amount: number, gain: number, keep: number) {
  const lib = THREE.ShaderLib as Record<string, { uniforms: Record<string, THREE.IUniform> }>
  const e = (lib.standard.uniforms.jgsIndoorDay?.value as Float32Array | undefined) ?? DAYLIGHT
  TONE.set(colour)
  const l = 0.2126 * TONE.r + 0.7152 * TONE.g + 0.0722 * TONE.b || 1
  e[4] = TONE.r / l
  e[5] = TONE.g / l
  e[6] = TONE.b / l
  e[7] = amount
  e[8] = gain * (1 + TONE_FLASH.k)
  e[9] = keep
  TONE_FLASH.gain = gain
}
const TONE_FLASH = { gain: 1, k: 0, sun: 1, win: 1, key: 1, lit: 0 }
/**
 * (item 1707) a lightning strike's flash, indoors: the key light (out of doors) made `key` times as bright for it, its share in the shop
 * (setIndoorDaylight's sun and window shares) cut by as much, so the room's not lit by every far strike as the street is (the first try: the
 * whole room went bright yellow); by the windows `win` more of it than that (0 none: the flash seen in at them), and a near one's in the room
 * all over, its fill `k` times brighter again (0 none), over the tone's gain (setIndoorTone's). Uniforms' numbers, no program changed
 */
export function setIndoorFlash(k: number, key = 1, win = 0) {
  if (k === TONE_FLASH.k && key === TONE_FLASH.key && win === TONE_FLASH.lit) return
  const lib = THREE.ShaderLib as Record<string, { uniforms: Record<string, THREE.IUniform> }>
  const e = (lib.standard.uniforms.jgsIndoorDay?.value as Float32Array | undefined) ?? DAYLIGHT
  TONE_FLASH.k = k; TONE_FLASH.key = key; TONE_FLASH.lit = win
  e[8] = TONE_FLASH.gain * (1 + k)
  e[0] = TONE_FLASH.sun / key
  e[3] = TONE_FLASH.win * (1 + win) / key
}
/** (item 1223) window `i` the daylight comes in by: its middle in the world, the way out of it (a unit vector in the world), how far into the
 * room its light goes (world units) and how much it lets in (0..1); `null` takes it away */
// (item 1250, 1255: and, for the first ones, where its spill's middle is and how big (world units); how strong it is set as it's opened)
export function setIndoorWindow(i: number, w: { at: THREE.Vector3; out: THREE.Vector3; reach: number; gain: number; spill?: { at: THREE.Vector3; r: number } } | null) {
  const e = WINS[i]
  if (!e) return
  if (!w) { e.fill(0); return }
  e[0] = w.at.x; e[1] = w.at.y; e[2] = w.at.z; e[3] = w.reach
  e[4] = w.out.x; e[5] = w.out.y; e[6] = w.out.z; e[7] = w.gain
  if (w.spill) { e[8] = w.spill.at.x; e[9] = w.spill.at.y; e[10] = w.spill.at.z; e[11] = w.spill.r }
}
/** (item 1833) the windows opened and shut all day (the door), by which they are: what they let in and how strong their spill is, shut and wide open; all
 * between is on the line from the one to the other. The rest of the room's light being as it was, what one gives more or less can so be told by itself
 * (scene/render/keptRoom) */
export const WINDOW_SWINGS = new Map<number, { shut: [number, number]; open: [number, number] }>()
/** (item 1250, 1255) how much window `i` lets in now (its gain, 0..1: how open it is, its blind) and how strong its spill is (0 none): each
 * frame, two numbers in the shared uniforms */
export function setIndoorWindowOpen(i: number, gain: number, spill: number) {
  const e = WINS[i]
  if (!e || (e[0] === 0 && e[1] === 0 && e[2] === 0)) return
  e[7] = gain
  e[12] = i < OCCS ? spill : 0
}
/**
 * (item 1250, 1255) the box that keeps window `i`'s light off what's behind it: `frame` its frame in the world (a group's matrixWorld, its
 * scale the box's units), `min`/`max` its corners in that frame's units, `soft` how long a stretch through it (the frame's units) shuts the
 * light out wholly; `null` takes it away
 */
export function setIndoorOccluder(i: number, box: { frame: THREE.Matrix4; min: THREE.Vector3Tuple; max: THREE.Vector3Tuple; soft: number } | null) {
  const e = OCCM[i]
  if (!e) return
  if (!box) { e.fill(0); return }
  const pos = new THREE.Vector3(), scale = new THREE.Vector3()
  box.frame.decompose(pos, Q, scale)
  const s = scale.x
  C.set((box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, (box.min[2] + box.max[2]) / 2).applyMatrix4(box.frame)
  M.compose(C, Q, ONE).invert()
  e.set(M.elements)
  e[3] = ((box.max[0] - box.min[0]) / 2) * s
  e[7] = ((box.max[1] - box.min[1]) / 2) * s
  e[11] = ((box.max[2] - box.min[2]) / 2) * s
  e[15] = box.soft * s
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), C = new THREE.Vector3()
/**
 * Box `i` indoors: `frame` its frame in the world (a group's matrixWorld: its scale taken as the box's units), `min`/`max` its corners in
 * that frame's own units, `soft` how far in (the frame's units) the sun's gone entirely; `null` takes it away.
 */
// (item 1649: `shadeOnly`, a box for the light only, SHADE_ONLY)
export function setIndoorBox(i: number, box: { frame: THREE.Matrix4; min: THREE.Vector3Tuple; max: THREE.Vector3Tuple; soft: number; shadeOnly?: boolean } | null) {
  const e = MATS[i]
  if (!e) return
  SHADE_ONLY[i] = box?.shadeOnly ? 1 : 0
  if (!box) { e.fill(0); SOFT[i] = 0; boxesSet++; return }
  const pos = new THREE.Vector3(), scale = new THREE.Vector3()
  box.frame.decompose(pos, Q, scale)
  const s = scale.x
  C.set((box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2, (box.min[2] + box.max[2]) / 2).applyMatrix4(box.frame)
  M.compose(C, Q, ONE).invert()
  e.set(M.elements)
  // (its last row: its half sizes and its edge's softness, in the world's units)
  e[3] = ((box.max[0] - box.min[0]) / 2) * s
  e[7] = ((box.max[1] - box.min[1]) / 2) * s
  e[11] = ((box.max[2] - box.min[2]) / 2) * s
  SOFT[i] = box.soft * s
  e[15] = paused ? 0 : SOFT[i]
  boxesSet++
}
/**
 * Whether a sphere in the world (`x, y, z` its middle, `r` its radius) lies wholly within one of the indoor boxes, `margin` (world units)
 * clear of its every side: what's in there casts no sun's shadow anyone sees (the sun's taken off inside, and out of doors the walls and roof
 * round it cast theirs), so the sun's shadow map is drawn without it (app/sceneParts' ShadowPacer). None while they're paused.
 */
export function insideIndoors(x: number, y: number, z: number, r: number, margin: number) {
  for (let i = 0; i < BOXES; i++) {
    const e = MATS[i]
    if (!e || e[15] <= 0 || SHADE_ONLY[i]) continue
    const k = r + margin
    if (Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) + k > e[3]) continue
    if (Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) + k > e[7]) continue
    if (Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14]) + k > e[11]) continue
    return true
  }
  return false
}
/**
 * Whether a point in the world (a piece's middle) lies within one of the indoor boxes, or no more than `out` (world units) outside its
 * sides: the room's furniture by its middle, though its sphere reaches out past a box (item 724: app/sceneParts' ShadowPacer leaves the
 * smaller of these out of the sun's map too; by the room's open side they cast long shadows over the earth outside when the sun was low).
 * None while they're paused.
 */
export function centreIndoors(x: number, y: number, z: number, out: number) {
  for (let i = 0; i < BOXES; i++) {
    const e = MATS[i]
    if (!e || e[15] <= 0 || SHADE_ONLY[i]) continue
    if (Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > e[3] + out) continue
    if (Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) > e[7] + out) continue
    if (Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14]) > e[11] + out) continue
    return true
  }
  return false
}
let paused = false
/** (item 1581) how many times the boxes have been set, taken away, paused or put back: what meshIndoors found for a mesh holds while this hasn't
 * changed */
let boxesSet = 0
/** while another canvas draws (the editor's character viewer): the boxes off, the sun everywhere; and back on */
export function indoorSunPaused(on: boolean) {
  paused = on
  for (let i = 0; i < BOXES; i++) if (MATS[i]) MATS[i][15] = on ? 0 : SOFT[i]
  boxesSet++
}

// ---- (moved here from app/sceneParts' ShadowPacer, item 767: the room merge's drawing (scene/render/cellRuns) leaves its stretches out of
// the sun's map, and every map, by the same rules as the pacer its meshes)
/** how big (its bounding sphere's radius, in the world) a piece must be to cast a shadow: the plates, bottles, cups and little things on
 * the tables cast none (too small to show in a map spanning the shop), so the shadow maps draw a fraction of the meshes (three's shadow pass
 * tests layers against the view's camera, not the light's, so this is done by castShadow) */
export const CASTER_R = 0.3
/** how far (world units) a caster's sphere must be clear of an indoor box's every side for the sun's map to leave it out: the walls, floor
 * and roof round the boxes kept in it (they cast the building's shadow out of doors) */
export const SUN_IN_MARGIN = 0.15
/** (item 724, the owner's 「泥土地有奇怪的陰影」) and a piece smaller than this (its sphere's radius, world units) whose middle's indoors, left
 * out of the sun's map as well: the room's furniture, all of it. By the room's open side their spheres reached out past the box, and with
 * the sun low they cast long shadows out over the earth (the drink fridges, the plate cabinets, the freezer, the sink, the bins); the walls,
 * the floor's base and the whole room's batches are bigger (3.1 to 6.6), and kept */
export const SUN_PIECE_R = 3
/** (how far out of a box's side such a piece's middle may stand: the plate cabinets' backs stand 3.5 cm of the room's units (7 cm of the
 * world's) out past the floor's open edge) */
export const SUN_EDGE = 0.1
/** whether the sun's map is drawn without a caster whose sphere in the world is this (x, y, z its middle, r its radius): wholly within an
 * indoor box, SUN_IN_MARGIN clear of its sides, or a piece under SUN_PIECE_R whose middle's in one (SUN_EDGE out past its side at most) */
export const sunLeavesOut = (x: number, y: number, z: number, r: number) =>
  insideIndoors(x, y, z, r, SUN_IN_MARGIN) || (r < SUN_PIECE_R && centreIndoors(x, y, z, SUN_EDGE))
/** (item 1581) on: the room's own big pieces left out of the sun's map by every point of theirs as well, and the room merge's furniture
 * piece by piece (sunLeavesOutMesh; scene/render/cellRuns' `sunless`); dev: `__sunRoom.on = false` judges them as before, to set one
 * against the other in the same page */
export const SUN_ROOM = { on: true }
if (import.meta.env?.DEV && typeof window !== 'undefined') Object.assign(window, { __sunRoom: SUN_ROOM })
/** (item 1581) the most points meshIndoors goes over in a mesh (the room merge's looks, hundreds of thousands, are judged stretch by stretch
 * by scene/render/cellRuns instead) */
const WHOLE_MAX = 65536
/** (item 1581) what meshIndoors found for each mesh: for its geometry, its matrixWorld then and the boxes then (`boxesSet`) */
const WHOLE = new WeakMap<THREE.Mesh, { g: THREE.BufferGeometry; at: Float64Array; set: number; inside: boolean }>()
/**
 * (item 1581) Whether every point of a mesh (its geometry's, where its matrixWorld puts them) lies within one and the same of the indoor boxes,
 * `margin` (world units) clear of its every side; worked out again only when its geometry, its matrixWorld or the boxes have changed (the
 * room's batches stand still: once). None while they're paused, nor for one of more than WHOLE_MAX points, nor a skinned or instanced one
 * (drawn elsewhere than its geometry's points).
 */
export function meshIndoors(m: THREE.Mesh, margin: number) {
  const g = m.geometry, w = m.matrixWorld.elements
  let c = WHOLE.get(m)
  if (c && c.g === g && c.set === boxesSet) {
    let same = true
    for (let k = 0; k < 16 && same; k++) same = c.at[k] === w[k]
    if (same) return c.inside
  }
  if (!c) { c = { g, at: new Float64Array(16), set: boxesSet, inside: false }; WHOLE.set(m, c) }
  c.g = g; c.set = boxesSet; c.at.set(w)
  c.inside = false
  // (one whose points have gone to the graphics card and been let go of here (the room merge's looks, item 1520: scene/render/worldMerge's
  // positionsOnGpu) can't be gone over: kept, as before)
  const pos = g.attributes.position as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined
  if (!pos || pos.count === 0 || pos.count > WHOLE_MAX || (m as THREE.SkinnedMesh).isSkinnedMesh || (m as THREE.InstancedMesh).isInstancedMesh) return false
  if (!((pos as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (pos as THREE.InterleavedBufferAttribute).data.array : (pos as THREE.BufferAttribute).array)) return false
  // (item 1833: its numbers taken straight out of their list, and the sums written out, not a vector and two calls a point: a tenth of a second
  // of the shop's first frame)
  const list = (pos as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || pos.itemSize !== 3 || pos.normalized ? null : (pos as THREE.BufferAttribute).array
  for (let i = 0; i < BOXES && !c.inside; i++) {
    const e = MATS[i]
    if (!e || e[15] <= 0 || SHADE_ONLY[i]) continue
    let all = true
    for (let k = 0, j = 0; k < pos.count && all; k++, j += 3) {
      const a = list ? list[j] : pos.getX(k), b = list ? list[j + 1] : pos.getY(k), d = list ? list[j + 2] : pos.getZ(k)
      const x = w[0] * a + w[4] * b + w[8] * d + w[12], y = w[1] * a + w[5] * b + w[9] * d + w[13], z = w[2] * a + w[6] * b + w[10] * d + w[14]
      all = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) + margin <= e[3] && Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) + margin <= e[7]
        && Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14]) + margin <= e[11]
    }
    c.inside = all
  }
  return c.inside
}
/**
 * (item 1581, the owner's 「陰影要修正」) whether the sun's map is drawn without a mesh, its sphere in the world `x, y, z` and `r`: by
 * sunLeavesOut, or, one SUN_PIECE_R or bigger whose middle's indoors, every point of it in an indoor box (SUN_IN_MARGIN clear of its sides:
 * meshIndoors). A long piece's sphere reaches far past what it is: the bar's batches (its counters' bodies, and their top and lip with
 * their trim, 6.2 and 6.6 round) reached out past the room's open side by their spheres (and by the corners of their boxes, square to the
 * world's axes, the room turned to them), so were kept in the sun's map with the walls, and the evening sun threw the side
 * counter's long shadow out over the plinth and the earth by the drink fridges, though every point of them is 0.77 in from the open edge
 */
export function sunLeavesOutMesh(m: THREE.Mesh, x: number, y: number, z: number, r: number) {
  if (sunLeavesOut(x, y, z, r)) return true
  if (!SUN_ROOM.on || r < SUN_PIECE_R || !centreIndoors(x, y, z, SUN_EDGE)) return false
  return meshIndoors(m, SUN_IN_MARGIN)
}
/** the sun's shadow map's camera, as the ShadowPacer last found the sun: a draw with it is a draw of the sun's map */
export const SUN_MAP: { camera: THREE.Camera | null } = { camera: null }

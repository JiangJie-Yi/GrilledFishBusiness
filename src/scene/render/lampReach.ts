import * as THREE from 'three'

/**
 * (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」) A lamp reckoned with only where its light gets to. three works out
 * every point and spot light for every pixel it draws: the way to it, how it falls off, its cone, its shadow (five looks into its map), its
 * step on the toon ramp (a look into that), and adds what comes of it, though it's nothing for most of them: the shop's lamps reach a metre
 * or two (the altar's, the freezer's bulb, the drinks cabinets', the pendants'), and some are out. A pixel past a lamp's reach, outside its
 * cone, or of a lamp that's out goes by it now.
 *
 * The picture's the same: from its `distance` on, three's own falling off is 0 (getDistanceAttenuation's window), outside its cone a spot's is
 * (getSpotAttenuation), and so is the light of a lamp with no colour (its intensity 0); what's left out is always 0 times something. The two
 * looks inside (the ramp's, the shadow map's: pictures of one level) are asked for by that level: a look that has to work out its own from
 * the pixels beside it can't be passed over, and Direct3D then works the whole of it out and throws it away.
 *
 * In three's own chunks, before any program's made (imported first, from main), as scene/render/indoorSun's, so every lit material has it and
 * there's not a program more.
 */
const MARK = 'jgsReaches'
const PARS = /* glsl */ `
// (item 1833) whether a lamp's light gets as far as this: lit at all, and its reach (0: without end) longer than the way to it
bool ${MARK}( const in vec3 color, const in vec3 to, const in float reach ) {
	return color != vec3( 0.0 ) && ( reach <= 0.0 || dot( to, to ) < reach * reach );
}
`
/** three's two loops over the lamps (r186): each lamp's light worked out by the first, its shadow after it, added by the last */
const LAMPS = [
  { lamp: 'pointLight', light: 'getPointLightInfo( pointLight, geometryPosition, directLight );', cone: false },
  { lamp: 'spotLight', light: 'getSpotLightInfo( spotLight, geometryPosition, directLight );', cone: true },
]
const ADDED = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );'
const once = (s: string, part: string) => s.split(part).length === 2

/** the loops with every lamp passed over where it doesn't reach (null: three's text isn't what this was written against) */
export function lampsWhereTheyReach(begin: string) {
  let s = begin
  for (const { lamp, light, cone } of LAMPS) {
    if (!once(s, light)) return null
    const from = s.indexOf(light), add = s.indexOf(ADDED, from)
    if (add < 0) return null
    const shadow = s.slice(from + light.length, add), rest = s.slice(add + ADDED.length)
    // (a spot's cone known only once its light's worked out: its shadow and its step on the ramp inside that)
    s = `${s.slice(0, from)}if ( ${MARK}( ${lamp}.color, ${lamp}.position - geometryPosition, ${lamp}.distance ) ) {\n\t\t${light}\n`
      + (cone ? `\t\tif ( directLight.visible ) {${shadow}${ADDED}\n\t\t}\n\t\t}${rest}` : `${shadow}${ADDED}\n\t\t}${rest}`)
  }
  return s
}
const RAMP = 'texture2D( gradientMap, coord )'
/** the toon ramp looked into by its level (null: not as expected) */
export const rampByLevel = (s: string) => once(s, RAMP) ? s.replace(RAMP, 'textureLod( gradientMap, coord, 0.0 )') : null
const TAP = /texture\( shadowMap, (vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \)) \)/g
/** and the shadow maps' five looks (null: not as expected) */
export const shadowByLevel = (s: string) => (s.match(TAP)?.length === 5 ? s.replace(TAP, 'textureLod( shadowMap, $1, 0.0 )') : null)

/** put into three's chunks: once (a module made again by the dev server finds it in already) */
function patch() {
  const C = THREE.ShaderChunk as Record<string, string>
  if (C.lights_pars_begin.includes(MARK)) return
  const begin = lampsWhereTheyReach(C.lights_fragment_begin), ramp = rampByLevel(C.gradientmap_pars_fragment), shadow = shadowByLevel(C.shadowmap_pars_fragment)
  // (three's own text as this was written against: any other and it's said, and left as three has it, slower but right)
  if (!begin || !ramp || !shadow) {
    console.error('lampReach: three\'s lighting is not as expected; every lamp worked out for every pixel', [!!begin, !!ramp, !!shadow])
    return
  }
  C.lights_pars_begin += PARS
  C.lights_fragment_begin = begin
  C.gradientmap_pars_fragment = ramp
  C.shadowmap_pars_fragment = shadow
}
patch()

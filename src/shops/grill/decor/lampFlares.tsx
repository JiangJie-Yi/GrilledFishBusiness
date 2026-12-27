// (item 1712, the owner's 「增加光源的擬真感，及十字光暈」) how each of the shop's lamps glows to the eye (scene/effects/lightFlare: a hot white
// middle, a halo in its colour, a four-pointed star on the bright ones by night), and who can stand between a lamp and the eye: the shop's
// people (bar's FIGURES), each an upright as tall and as broad as they're drawn. Mounted once with the scene (app/Scene), from the first.
import * as THREE from 'three'
import { LightFlares, setFlareBlockers, type Blocker, type FlareLook } from '@/scene/effects/lightFlare'
import { FIGURES } from '@/shops/grill/bar'

/**
 * Each kind of lamp's glow (sizes in the scene's units: the room's walls are 2.3 high). The floodlight's white and sharp, the strongest,
 * its star long and thin (an LED's hard point); the paper lanterns' warm and soft, their stars short and broad (a flame behind paper).
 * (item 1726, the owner's 「十字光源淡一些。室內的不用」: the stars out of doors at half their strength and length (1712's flood 0.8 / 1.1,
 * fish 0.1 / 0.4, band 0.16 / 0.22, round 0.16 / 0.42); the lamps indoors (pendants, the andon, the exit sign, the hood's lamp, the store's
 * bulb) only their halo, no star (arm 0, so the quad's no bigger than the halo either).) The exit sign's green; the bare bulb's warm white. Seen from the side less, from behind none, for those that face one
 * way (the floodlight down its beam, the hood's lamp down into the hood's mouth); the exit sign lit both sides, gone only edge on.
 */
export const FLARE = {
  flood: { colour: '#eef3ff', halo: 0.55, haloK: 0.3, core: 0.75, star: 0.4, arm: 0.55, thin: 0.12, twinkle: 0.8, backBy: -0.35 },
  fish: { colour: '#ffcf96', halo: 0.3, haloK: 0.3, core: 0.22, star: 0.05, arm: 0.2, thin: 0.55, twinkle: 1 },
  band: { colour: '#ffb46a', halo: 0.09, haloK: 0.4, core: 0.3, star: 0.08, arm: 0.11, thin: 0.6, twinkle: 1 },
  pendant: { colour: '#ffd39a', halo: 0.26, haloK: 0.32, core: 0.45, star: 0, arm: 0, thin: 0.4, twinkle: 0.6 },
  andon: { colour: '#ffc47a', halo: 0.2, haloK: 0.3, core: 0.35, star: 0, arm: 0, thin: 0.55, twinkle: 1 },
  exit: { colour: '#59ff9c', halo: 0.2, haloK: 0.35, core: 0.25, star: 0, arm: 0, thin: 0.3, twinkle: 0.3, face: [0, 0, 1], both: true },
  hood: { colour: '#ffdcae', halo: 0.22, haloK: 0.35, core: 0.6, star: 0, arm: 0, thin: 0.25, twinkle: 0.5, face: [0, -1, 0], backBy: -0.1 },
  // (item 1713: the round red lantern under the fish, a flame behind red paper: warmer and redder than the fish's)
  round: { colour: '#ffb488', halo: 0.24, haloK: 0.32, core: 0.28, star: 0.08, arm: 0.21, thin: 0.55, twinkle: 1 },
  // (item 1648: the round lantern over the fish, a flame behind its cream washi: the red one's size and the outdoor star (item 1726's half),
  // the fish's warm white)
  top: { colour: '#ffd9a8', halo: 0.24, haloK: 0.32, core: 0.28, star: 0.08, arm: 0.21, thin: 0.55, twinkle: 1 },
  // (item 1976: the street lamp's globe over the yard behind: a cool white, broad and soft, its star an outdoor lamp's)
  street: { colour: '#dff3ea', halo: 0.5, haloK: 0.32, core: 0.55, star: 0.22, arm: 0.42, thin: 0.3, twinkle: 0.25 },
  bulb: { colour: '#ffe2b4', halo: 0.16, haloK: 0.4, core: 0.7, star: 0, arm: 0, thin: 0.2, twinkle: 0.7 },
} satisfies Record<string, FlareLook>

/** a figure drawn at its own scale 1 is this tall and this broad (the scene's units, its feet at its group's place) */
const FIG_H = 1.6, FIG_R = 0.24
const P = new THREE.Vector3(), S = new THREE.Vector3()
/** shown: it and all it's in */
const shown = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true }
const blockers = (out: Blocker[]) => {
  let n = 0
  for (const o of FIGURES.keys()) {
    if (n >= out.length) break
    if (!o.parent || !shown(o)) continue
    o.getWorldPosition(P)
    o.getWorldScale(S)
    const b = out[n++]
    b.x = P.x; b.y = P.y; b.z = P.z; b.h = FIG_H * Math.abs(S.y); b.r = FIG_R * Math.abs(S.x)
  }
  return n
}
if (import.meta.env?.DEV && typeof window !== 'undefined') {
  (window as unknown as { __flareBlockers?: unknown }).__flareBlockers = () => {
    const out = Array.from({ length: 64 }, () => ({ x: 0, y: 0, z: 0, h: 0, r: 0 }))
    return out.slice(0, blockers(out))
  }
}

setFlareBlockers(blockers)

/**
 * (item 1712, the owner's 「燈籠、提灯的紙透光，看得到骨架的影子」) a paper lantern's paper lit through from the flame inside it: brightest
 * where it faces the eye (the flame straight behind it), dimmer toward its sides (seen through more paper, at a slant), a warm white at its
 * very middle; with `ribs` (how many to its picture's height), the bamboo ribs across it dark against the light. As drawn while out. `lit`
 * how lit (0 .. 1), set by its lamp each frame; `key` its program's name (made with the page: the lamp's in the scene from the first)
 */
export function throughPaper<M extends THREE.MeshBasicMaterial | THREE.MeshToonMaterial>(m: M, lit: { value: number }, key: string, ribs = 0): M {
  // (a toon paper's lit by its own glow (emissive), what's lit through; a flat one's by its colour)
  const toon = (m as THREE.MeshToonMaterial).isMeshToonMaterial === true
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = lit
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vFaceK;\nvoid main() {').replace('#include <project_vertex>',
      '#include <project_vertex>\n  vFaceK = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));')
    const rib = ribs ? `smoothstep(0.38, 0.47, abs(fract(vMapUv.y * ${ribs.toFixed(1)}) - 0.5))` : '0.0'
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uLit;\nvarying float vFaceK;\nvoid main() {').replace(
      toon ? '#include <emissivemap_fragment>' : '#include <map_fragment>', `${toon ? '#include <emissivemap_fragment>' : '#include <map_fragment>'}
  {
    float rib = ${rib};
    float thru = (0.6 + 0.75 * vFaceK * vFaceK) * (1.0 - 0.55 * rib);
    ${toon ? 'totalEmissiveRadiance' : 'diffuseColor.rgb'} *= mix(1.0, thru, uLit);
    ${toon ? 'totalEmissiveRadiance' : 'diffuseColor.rgb'} += uLit * vec3(1.0, 0.8, 0.5) * pow(vFaceK, 6.0) * ${toon ? '0.22' : '0.3'} * (1.0 - rib);
  }`)
  }
  m.customProgramCacheKey = () => key
  return m
}
/** the shop's lamps' glows, all in one draw */
export function LampFlares() {
  return <LightFlares />
}

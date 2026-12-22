// The hearth's bed as it's kept (item 1835): the salt heaped round the charcoal, combed round with the ash rake (灰ならし) in a band along the
// frame as a robatayaki's is before it opens (docs/DETAILS.md 「備長炭的排法」), and gone grey with ash in toward the fire (what lies on it there,
// flakes of ash and bits of charcoal, is hearth's EmberBed). Painted once into the fire pit's own colour and normal pictures (hearth's
// scorchEarth): nothing more to draw. Pure numbers, no three: it can be painted and looked at apart from the game.

/** how far the pit's picture reaches from the middle, each way, as it's drawn (metres: along the table, across it): the model's disc is 3.1
 * across with its picture over all of it, drawn PIT_SCALE x PIT_GROUND as wide, along the table HEARTH_LONG longer still */
const REACH = { along: 1.283, across: 1.116 }
/** the frame's inside, from the middle */
const FRAME = { along: 0.751, across: 0.64 }
/** the combed band: from how far out toward the frame (a rounded oblong's worth, 1 at the frame's inside) to how far, and how many furrows */
const COMB = { from: 0.7, to: 0.985, furrows: 6 }
/** how far from the middle the salt's grey with ash, all the way and not at all */
const ASHY = [0.24, 0.56]
/** the comb's strokes round the bed, each begun a little off the last one's furrows (a hand's, not a lathe's): round to where, how far off */
const STROKES = [[-2.75, 0.1], [-1.9, -0.13], [-0.7, 0.05], [0.35, -0.08], [1.25, 0.14], [2.3, -0.04], [9, 0.1]]

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** a number for a whole place, 0 .. 1, and one running smoothly between them */
const hash = (x: number, y: number) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
const noise = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), a = ease(0, 1, x - i), b = ease(0, 1, y - j)
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
}
/** the same, softer, without its squares: a coarse one and a finer one, each turned its own way */
const drift = (x: number, y: number) => 0.62 * noise(x * 0.8 + y * 0.6, y * 0.8 - x * 0.6) + 0.38 * noise(x * 0.62 - y * 2 + 37, x * 2 + y * 0.62 + 11)

/** how the salt stands where it's combed, `rho` out toward the frame, round at `turn`: 0 a furrow's bottom .. 1 the ridge between two, broad and
 * rounded */
function combed(rho: number, turn: number) {
  let k = 0
  while (turn > STROKES[k][0] + 0.03) k++
  // (from one stroke's furrows into the next's within a finger's breadth)
  const off = STROKES[k][1] + (STROKES[Math.min(k + 1, STROKES.length - 1)][1] - STROKES[k][1]) * ease(STROKES[k][0] - 0.03, STROKES[k][0] + 0.03, turn)
  const n = ((rho - COMB.from) / (COMB.to - COMB.from)) * COMB.furrows + off + 0.07 * Math.sin(3 * turn + 1.3) + 0.04 * Math.sin(8 * turn + 0.4)
  return (0.5 - 0.5 * Math.cos(2 * Math.PI * n)) ** 0.6
}

/**
 * The pit's pictures painted over, `colour` and `normal` their pixels (RGBA, W x H): the colour's salt filling the bed out to under the frame
 * (its earth past it scorched, thinning to nothing at the rim), greyed toward the fire, furrowed; the normal's furrows in place of its pocks
 * where it's combed. `rnd` the rim's fine grain.
 */
export function paintPit(colour: Uint8ClampedArray, normal: Uint8ClampedArray | null, W: number, H: number, rnd: () => number = Math.random) {
  // (the furrows first: how high the salt stands (their slope's read off it), and how much of it's combed)
  const high = new Float32Array(W * H), band = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (((x + 0.5) / W) * 2 - 1) * (REACH.along / FRAME.along), b = (((y + 0.5) / H) * 2 - 1) * (REACH.across / FRAME.across), rho = Math.sqrt(Math.sqrt(a * a * a * a + b * b * b * b))
    if (rho < COMB.from - 0.03 || rho > COMB.to + 0.03) continue
    band[y * W + x] = ease(COMB.from - 0.03, COMB.from + 0.03, rho) * (1 - ease(COMB.to, COMB.to + 0.03, rho))
    high[y * W + x] = combed(rho, Math.atan2(b, a))
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / W - 0.5, v = (y + 0.5) / H - 0.5, r = Math.sqrt(u * u + v * v) * 2, j = y * W + x, i = j * 4
    // (past the salt the earth goes darker and redder-brown toward the rim, the way fired ground does, multiplied in as a stain)
    const k = Math.min(1, Math.max(0, (r - 0.66) / 0.3)), mul = 1 - k
    const R = colour[i], G = colour[i + 1], B = colour[i + 2]
    let er = R * (mul + k * (R / 255) * 0.75), eg = G * (mul + k * (G / 255) * 0.65), eb = B * (mul + k * (B / 255) * 0.6)
    // (the salt fills the ring right out under the stones, pure salt to r = 0.58 whatever tone the model's earth had, and none of the stain over it)
    const saltness = 1 - Math.min(1, Math.max(0, (r - 0.58) / 0.08))
    if (saltness > 0) {
      const grain = 0.84 + (0.16 * (R + G + B)) / 765, m = band[j]
      // (combed, it's smoothed: its furrows in shade, the ridges between them catching the light)
      let salt = (grain + (0.97 - grain) * 0.7 * m) * (1 - 0.26 * m * (1 - Math.min(1, 1.7 * high[j])))
      // (ash in toward the fire, uneven at its edge, a cooler grey than the salt, sooty here and paler there, softly: the picture's 5 mm to a dot,
      // so the bits of charcoal and the flakes in it are EmberBed's, not painted)
      const along = 2 * u * REACH.along, across = 2 * v * REACH.across, far = Math.sqrt(along * along + across * across)
      const ashy = far > ASHY[1] + 0.12 ? 0 : 1 - ease(ASHY[0], ASHY[1], far + 0.22 * (drift(along * 11 + 50, across * 11 + 50) - 0.5))
      if (ashy > 0) salt *= 1 - ashy * (0.19 * ease(0.4, 0.8, drift(along * 24 + 200, across * 24 + 200)) - 0.16 * ease(0.45, 0.85, drift(across * 19 + 300, along * 19 + 300)))
      er += (236 * salt * (1 - 0.42 * ashy) - er) * saltness
      eg += (231 * salt * (1 - 0.385 * ashy) - eg) * saltness
      eb += (220 * salt * (1 - 0.33 * ashy) - eb) * saltness
    }
    colour[i] = er; colour[i + 1] = eg; colour[i + 2] = eb
    const edge = Math.min(1, Math.max(0, (r - 0.7) / 0.28))
    // (powdery: the ring's alpha grained with fine noise, thinning to scattered specks at its edge, not a hard disc)
    if (r >= 0.66) colour[i + 3] *= Math.min(1, (1 - 0.3 * k) * (1 - edge * edge * (3 - 2 * edge)) * (edge > 0.2 ? 0.55 + 0.9 * rnd() : 1))
    if (!normal || !band[j]) continue
    // (their slopes, the furrows a centimetre deep: the picture's red is along it, its green up it, its rows down)
    const nx = (high[j - 1] - high[j + 1]) * ((0.01 * W) / (4 * REACH.along)), ny = (high[j + W] - high[j - W]) * ((0.01 * H) / (4 * REACH.across)), n = 1 / Math.sqrt(nx * nx + ny * ny + 1), m = band[j]
    const keep = 1 - 0.75 * m
    normal[i] = 127.5 + (normal[i] - 127.5) * keep + 127.5 * nx * n * m
    normal[i + 1] = 127.5 + (normal[i + 1] - 127.5) * keep + 127.5 * ny * n * m
    normal[i + 2] += (127.5 + 127.5 * n - normal[i + 2]) * m
  }
}

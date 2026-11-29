/**
 * A normal map from a height picture (a canvas painted in greys: lighter is higher), for what's painted rather than modelled to look raised
 * and sunk in the light (a stamped coin's characters, a hammered face's fine lines): each pixel's slope from its neighbours either side,
 * `strength` how steep a full step from black to white is. The canvas it's drawn into, the same size.
 */
export function normalFromHeight(h: HTMLCanvasElement, strength: number): HTMLCanvasElement {
  const w = h.width, hh = h.height
  const src = h.getContext('2d')!.getImageData(0, 0, w, hh).data
  const out = document.createElement('canvas')
  out.width = w
  out.height = hh
  const g = out.getContext('2d')!
  const img = g.createImageData(w, hh)
  const d = img.data
  // (each pixel's grey read once into a row of numbers, its neighbours taken by their place, the picture's edges held to its last pixel, and
  // the length a square root (item 800: four calls a pixel each clamping its place and a three-way Math.hypot, 232 ms of the page's first
  // load over its five pictures; a 1024 one 40 -> 14 ms, 10 of its 4.2 million bytes a level off)
  const grey = new Float64Array(w * hh)
  for (let i = 0; i < w * hh; i++) grey[i] = src[i * 4] / 255
  for (let y = 0; y < hh; y++) {
    const row = y * w, up = (y > 0 ? y - 1 : 0) * w, down = (y < hh - 1 ? y + 1 : hh - 1) * w
    for (let x = 0; x < w; x++) {
      const left = x > 0 ? x - 1 : 0, right = x < w - 1 ? x + 1 : w - 1
      // (the slope across and down the picture; its rows run down the model's v, as a glTF model's pictures are read)
      const dx = (grey[row + right] - grey[row + left]) * strength
      const dy = (grey[down + x] - grey[up + x]) * strength
      const l = Math.sqrt(dx * dx + dy * dy + 1)
      const i = (y * w + x) * 4
      d[i] = (-dx / l * 0.5 + 0.5) * 255
      d[i + 1] = (dy / l * 0.5 + 0.5) * 255
      d[i + 2] = (1 / l * 0.5 + 0.5) * 255
      d[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  return out
}

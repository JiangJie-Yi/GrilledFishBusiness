/**
 * Looks every `ms` for things that aren't there yet: `missing`, how many; `tell` as that changes, and as the last of them's found, which ends it; `most`
 * looks at the most. (Item 1833: the views' cameras, looked for all through the loading, were drawn again at every look, anything new or not, and each
 * time the shop's tree being made was thrown away and begun again from the top. Where making it took longer than from one look to the next, a slow
 * laptop, it never got to its end while they were looked for: up to 48 seconds.)
 */
export function lookAgain(missing: () => number, tell: () => void, ms: number, most: number) {
  let left = missing(), n = 0
  const t = setInterval(() => {
    const now = missing()
    if (now !== left || !now) tell()
    left = now
    if (!now || ++n >= most) clearInterval(t)
  }, ms)
  return () => clearInterval(t)
}

import { Html as DreiHtml } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Vector3 } from 'three'

/** drei's nearest z-index where none's given (its zIndexRange's own default) */
const NEAREST = 16777271

const nothing = () => {}
function Hold({ on = false }: { on?: boolean }) {
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    if (on) scene.updateMatrixWorld = nothing
    else delete (scene as Partial<typeof scene>).updateMatrixWorld
  })
  return null
}
/**
 * (item 1833) What's in it put up without the whole shop's matrices worked out: drei's <Html> has `scene.updateMatrixWorld()` as it goes up, to
 * know where its one point is, 3 to 4 ms of a frame here and three times that on a weak laptop, every time anyone in a busy shop opens their
 * mouth. React puts a component's neighbours up in order, all in one go, so the one before holds that call still and the one after lets it go
 * again; the point's own place is worked out as it's asked for (asPutUp)
 */
export const HeldStill = ({ children }: { children: ReactNode }) => <><Hold on />{children}<Hold /></>

type Place = NonNullable<ComponentProps<typeof DreiHtml>['calculatePosition']>
const AT = new Vector3()
/** a label's place as drei has it: its point's on the page */
const onPage: Place = (el, camera, size) => {
  AT.setFromMatrixPosition(el.matrixWorld).project(camera)
  return [(AT.x * size.width) / 2 + size.width / 2, (-AT.y * size.height) / 2 + size.height / 2]
}
/** `place`, its point's own matrix (and what it hangs under) worked out the first time it's asked, as it's put up; drei does so itself every
 * frame after */
export const asPutUp = (place: Place = onPage): Place => {
  let first = true
  return (el, camera, size) => {
    if (first) { first = false; el.updateWorldMatrix(true, false) }
    return place(el, camera, size)
  }
}

/**
 * drei's <Html>, put up a frame after it's mounted, once the scene's pointer events are connected (item 580, the Tester's robust b7). The
 * window shrunk to a phone's width and grown back, the 3D was put up again with every model already loaded, and eight of these were drawn in
 * the canvas's first render, which R3F commits there and then, inside the page's own commit: in development React mounts each new effect,
 * takes it down and mounts it again (StrictMode), and drei's <Html> takes its own React root down as it goes, so eight roots were unmounted
 * while the page's React was still committing ("Attempted to synchronously unmount a root while React was already rendering"). A frame on,
 * it's one of R3F's own commits; and with the events connected, the element it's drawn in is the one it keeps (before, the canvas's parent,
 * then that root made again in the events' element). The first load never met it: its labels came after the models. The same props as drei's
 */
export function Html(props: Omit<ComponentProps<typeof DreiHtml>, 'ref'>) {
  const connected = useThree((s) => !!s.events.connected)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])
  // (item 1797) drei gives its page bit its z-index only as its place on the page moves; put up again where it was (its layout effects run
  // again as the room's Suspense shows it once more: a model first needed then), over one standing still, it had none: under the fixed
  // views' soft focus (.grill-focus), its words blurred toward the picture's edges. Given the nearest of its range till drei's own comes
  // (the plain ones: the transformed ones have theirs every frame)
  const inner = useRef<HTMLDivElement>(null)
  useFrame(() => {
    const box = props.transform || props.occlude ? null : inner.current?.parentElement
    if (box && box.style.zIndex === '') box.style.zIndex = `${props.zIndexRange?.[0] ?? NEAREST}`
  })
  const place = useMemo(() => asPutUp(props.calculatePosition), [props.calculatePosition])
  return ready && connected ? <HeldStill><DreiHtml {...props} calculatePosition={place} ref={inner} /></HeldStill> : null
}

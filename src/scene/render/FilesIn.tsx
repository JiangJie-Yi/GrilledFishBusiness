import * as THREE from 'three'
import { use, useEffect, useLayoutEffect, useReducer, useRef, type ReactNode } from 'react'
import { paintMeanwhile } from './paintAhead'

/**
 * The shop's tree made once, when every file of it's there (item 1833, the owner's 「希望在各個平台的 PC 或筆電上都可以跑得很流暢」). The whole shop is
 * under one Suspense, and a model that isn't there yet puts all of it aside: nothing of a tree never shown is kept, so as each one came it was all
 * made again from the top, five times over as the page loaded (the ground's picture painted five times, the stone lantern cut twice, every
 * part's shapes merged again), and all of that while the models themselves were waiting to be read. Every one of them is asked for as the
 * page's modules load (useGLTF.preload), so the shop waits here for the last, and is made then, once.
 * Counted by three's own loading manager, which every loader here tells what it's begun and what it's done with, by its address. Not the sky's
 * light (hdris/): nothing of the shop waits for that, and on a slow line it's the last to come.
 * The once: what's asked for later (a guest's coat, a dish) never takes the shop away again.
 * While it waits, the pictures the shop will want painted at once are (paintAhead's paintFirst).
 */
const manager = THREE.DefaultLoadingManager, { itemStart, itemEnd } = manager
/** what's begun and not done with yet, by its address: how many times over (a model's file, and the reading of it, are told of apart) */
const under = new Map<string, number>()
/** when a file was last heard of (ms), and those waiting for the last of them */
let heard = 0, told: (() => void) | null = null
manager.itemStart = (url) => {
  if (!url.includes('hdris/')) under.set(url, (under.get(url) ?? 0) + 1)
  itemStart(url)
}
manager.itemEnd = (url) => {
  itemEnd(url)
  const n = under.get(url)
  if (n === undefined) return
  heard = performance.now()
  if (n > 1) under.set(url, n - 1)
  else under.delete(url)
  if (!under.size) told?.()
}

/** nothing heard of any file for this long (ms): one of them isn't coming, and the shop's made with what there is, the rest as it was before */
const STUCK_MS = 20_000
let open = false, come: Promise<void> | null = null
/** the last file's in and the shop's tree is being made, a little at a time between the frames; and who's told once it's up */
let making = false
const up = new Set<() => void>()
/** what's to be waited for before the shop's made; null once it may be, and ever after */
export function filesCome(): Promise<void> | null {
  if (open) return null
  if (!under.size) { open = true; return null }
  return (come ??= new Promise((done) => {
    heard = performance.now()
    const go = () => { open = making = true; told = null; clearTimeout(t); done() }
    const look = () => { const left = heard + STUCK_MS - performance.now(); if (left > 0) t = setTimeout(look, left); else go() }
    let t = setTimeout(look, STUCK_MS)
    told = go
    setTimeout(() => { void paintMeanwhile(() => open) })
  }))
}

/** its children, made once the files are in */
export function FilesIn({ children }: { children: ReactNode }) {
  filesCome()
  // (the same promise handed to use() again as it's made after the wait, though it's done with by then: in development React warns of a part that
  // waited with use() and was finished without it)
  if (come) use(come)
  return <>{children}<Up /></>
}
function Up() {
  useLayoutEffect(() => { making = false; for (const f of [...up]) f() }, [])
  return null
}
/**
 * Its children as they were for as long as the shop's tree is being made, and as they are once it's up. Anything new given to the 3D view meanwhile
 * goes before the making, and what's been made of the shop is thrown away and begun again from the top: the page drawn again as the game's clock went on
 * a minute was enough, once a second.
 */
export function StillWhileMade({ children }: { children: ReactNode }) {
  const was = useRef(children)
  const [, again] = useReducer((n: number) => n + 1, 0)
  useEffect(() => { up.add(again); return () => { up.delete(again) } }, [])
  if (!making) was.current = children
  return was.current
}

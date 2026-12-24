import { normalizeRenderer } from '@/scene/render/materialNormalize'
import { watchDrawing } from '@/scene/render/worldMerge'
import { sortByProgram } from '@/scene/render/programSort'
import { cellDrawing } from '@/scene/render/cellRuns'
import { drawTogether } from '@/scene/render/drawTogether'
import { leaveOutHidden } from '@/scene/render/behindRoom'
import { watchFrames } from '@/scene/render/frameWatch'
import { keepRoom } from '@/scene/render/keptRoom'
import { AWAY } from '@/scene/kit/away'
import { hasSteps, runSteps } from '@/scene/kit/sceneHook'
import * as THREE from 'three'
import { QUALITY, webgl2There } from '@/scene/render/quality'

/**
 * The renderer, asking for less each time if the browser won't give a WebGL context: first the usual, then
 * without antialiasing on the default GPU, then the low-power GPU even if it's slow. (A phone's browser that has
 * crashed its GPU on this site may refuse them all until it's restarted: see NO_WEBGL.)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const IS_TOUCH = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches

export const makeRenderer = ({ canvas }: { canvas: any }) => {
  const tries: THREE.WebGLRendererParameters[] = [
    { antialias: QUALITY.antialias, powerPreference: 'high-performance' },
    { antialias: false, powerPreference: 'default' },
    { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false, precision: 'mediump' },
  ]
  let last: unknown
  for (const t of tries) {
    try {
      // (with a stencil: the toilets' warm light is laid only on what's inside their rooms by it, item 733)
      const r = new THREE.WebGLRenderer({ canvas, alpha: true, stencil: true, ...t })
      r.toneMapping = THREE.NoToneMapping
      // (item 800: in the build, a program's first use not held up asking the GPU how its compiling went (three's checkShaderErrors: its logs
      // and link status read back, the main thread waiting for each answer, 358 ms of the load); the dev server still asks, and shows what's
      // wrong. A program that won't compile draws nothing either way)
      r.debug.checkShaderErrors = !!import.meta.env.DEV
      normalizeRenderer(r)
      // (item 804: the room's merged-away meshes hidden to its drawing only (worldMerge's asDrawn); wrapped here, as it's made, under the
      // loading's frame pacer (firstDraws), which puts back the render it found when it stops: wrapped after it, it was dropped, and every
      // merged-away mesh was drawn by itself as well as by the merge, 827 draws shut to 1,764)
      watchDrawing(r)
      // (item 767: what's opaque drawn program by program, then material by material: scene/render/programSort)
      sortByProgram(r)
      // (item 767: a look of the room's merge drawn in one call, its stretches out of the camera's view left out: scene/render/cellRuns)
      cellDrawing(r)
      // (item 1833: what's drawn by itself noted as it's drawn, and drawn together, a call for all of a kind: scene/render/drawTogether)
      drawTogether(r)
      // (item 1833: the still room drawn once while the camera stands still, only what moves each frame: scene/render/keptRoom)
      keepRoom(r)
      // (item 1833: what stands still behind the room left out while the camera stands still: scene/render/behindRoom; the outermost, so what it
      // leaves out costs nothing)
      leaveOutHidden(r)
      // (item 1913: over them all, where each frame's time goes, for the FPS panel, while it's shown: scene/render/frameWatch)
      watchFrames(r)
      // (item 1872: put away, nothing drawn, the shop's nor a picture's; only what a frame of the shop's does besides, before it's drawn: where everything is
      // worked out, and those of the scene's callbacks that are its own running (sceneHook's hookStep))
      const draw = r.render
      r.render = function (this: unknown, scene, camera) {
        if (!AWAY.on) return draw.call(this as THREE.WebGLRenderer, scene, camera)
        if (r.getRenderTarget() !== null || !hasSteps(scene)) return
        scene.updateMatrixWorld()
        if (camera.parent === null) camera.updateMatrixWorld()
        runSteps(scene)
      }
      return r
    } catch (e) {
      last = e
    }
  }
  throw last
}
/** whether this browser will give a WebGL2 context at all, checked once before the 3D view is put up */
export const NO_WEBGL = typeof document !== 'undefined' && !webgl2There()
/** the 3D view's resolution, at most (the owner's: a MacBook Air's Retina at 2 ran its GPU's memory out: the floor and the bar went black, then
 * the GPU process died); never drawn finer than the screen either */
export const DPR_MAX = 1.25

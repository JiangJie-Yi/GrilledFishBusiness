import * as THREE from 'three'
import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import '@/scene/render/indoorSun'
import { lampsWhereTheyReach, rampByLevel, shadowByLevel } from '@/scene/render/lampReach'

const C = THREE.ShaderChunk as Record<string, string>
const count = (s: string, part: string) => s.split(part).length - 1
/** each brace closed, none before it's opened */
const balanced = (s: string) => {
  let n = 0
  for (const c of s) { if (c === '{') n++; else if (c === '}' && --n < 0) return false }
  return n === 0
}
/** the body of three's own loop over one kind of lamp */
const loop = (over: string) => {
  const from = C.lights_fragment_begin.indexOf(`for ( int i = 0; i < ${over}; i ++ )`)
  return C.lights_fragment_begin.slice(from, C.lights_fragment_begin.indexOf('#pragma unroll_loop_end', from))
}

feature('燈照不到的地方不算那盞燈', () => {
  scenario('點光源與聚光燈都先看照不照得到', ({ given, then, and }) => {
    given('three 的燈光程式，太陽與燈的兩個改動都放進去了', (w) => { w.point = loop('NUM_POINT_LIGHTS'); w.spot = loop('NUM_SPOT_LIGHTS') })
    then('照得到才算它的光、影子與明暗階', (w) => {
      for (const [body, lamp] of [[w.point, 'pointLight'], [w.spot, 'spotLight']] as const) {
        const at = body.indexOf(`if ( jgsReaches( ${lamp}.color, ${lamp}.position - geometryPosition, ${lamp}.distance ) ) {`)
        expect(at).toBeGreaterThan(0)
        for (const part of ['LightInfo(', 'Shadow(', 'RE_Direct(']) expect(body.indexOf(part)).toBeGreaterThan(at)
      }
    })
    and('聚光燈在光錐外也不查影子', (w) => {
      const seen = w.spot.indexOf('if ( directLight.visible ) {')
      expect(seen).toBeGreaterThan(w.spot.indexOf('getSpotLightInfo('))
      expect(w.spot.indexOf('getShadow(')).toBeGreaterThan(seen)
    })
    and('括號都成對，迴圈照樣能展開', (w) => {
      expect(balanced(w.point)).toBe(true)
      expect(balanced(w.spot)).toBe(true)
      expect(balanced(C.lights_fragment_begin)).toBe(true)
      expect(count(C.lights_fragment_begin, '#pragma unroll_loop_start')).toBe(count(C.lights_fragment_begin, '#pragma unroll_loop_end'))
    })
    and('人物的頭不接店裡影子的那一句還找得到（people/rigidSkin 靠它改）', () => { expect(count(C.lights_fragment_begin, '&& receiveShadow )')).toBeGreaterThanOrEqual(3) })
  })

  scenario('略過的光本來就是零，畫面不變', ({ given, when, then, and }) => {
    given('three 自己算燈光隨距離變弱的那一段', (w) => {
      const s = C.lights_pars_begin, from = s.indexOf('float getDistanceAttenuation(')
      const text = s.slice(s.indexOf('{', from) + 1, s.indexOf('return distanceFalloff;', from))
      const js = text.replace(/\/\/.*$/gm, '').replace(/\bfloat /g, 'let ').replace(/\b(max|pow)\(/g, 'Math.$1(')
      w.falling = new Function('lightDistance', 'cutoffDistance', 'decayExponent', 'pow2', 'pow4', 'saturate', `${js} return distanceFalloff`)
    })
    when('從剛好在照射距離上，量到更遠', (w) => {
      const p2 = (x: number) => x * x, p4 = (x: number) => x ** 4, sat = (x: number) => Math.min(1, Math.max(0, x))
      w.light = (d: number, reach: number, decay: number) => w.falling(d, reach, decay, p2, p4, sat)
    })
    then('光都是零', (w) => { for (const reach of [0.9, 1.8, 2.4, 5, 18]) for (const decay of [1.2, 1.6, 2]) for (const k of [1, 1.0001, 1.5, 4]) expect(w.light(reach * k, reach, decay)).toBe(0) })
    and('近一點就有光（這條規則沒有把照得到的切掉）', (w) => { expect(w.light(0.8, 0.9, 2)).toBeGreaterThan(0) })
  })

  scenario('太陽在室內不算影子', ({ given, then }) => {
    given('太陽那個迴圈', (w) => { w.sun = loop('NUM_DIR_LIGHTS') })
    then('整個在室內的點略過影子與明暗階，拿掉的份先記下來再還給室內的補光', (w) => {
      const at = w.sun.indexOf('if ( jgsIn < 1.0 ) {')
      expect(at).toBeGreaterThan(w.sun.indexOf('jgsSunFill += directLight.color * jgsIn;'))
      expect(w.sun.indexOf('getShadow(')).toBeGreaterThan(at)
      expect(w.sun.indexOf('RE_Direct(')).toBeGreaterThan(at)
      expect(balanced(w.sun)).toBe(true)
    })
  })

  scenario('three 換了寫法就不動它', ({ given, then }) => {
    given('一段不認得的燈光程式', (w) => { w.other = 'for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { shine( pointLights[ i ] ); }' })
    then('回報不認得，留著 three 原來的', (w) => {
      expect(lampsWhereTheyReach(w.other)).toBeNull()
      expect(rampByLevel(w.other)).toBeNull()
      expect(shadowByLevel(w.other)).toBeNull()
    })
  })
})

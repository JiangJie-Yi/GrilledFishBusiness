import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { turnRoom, type TakenAt } from '@/game/staff/turnRoom'

// (him at the origin facing +z (yaw 0), to turn about to face -z (yaw π); his mittens 0.53 before him, 0.36 rad either side, 0.09 each way)
const REACH = 0.53, SPREAD = 0.36, HALF = 0.09
// (what stands there: boxes x0..x1, z0..z1; taken where a mitten's square overlaps one)
const boxes = (...bs: [number, number, number, number][]): TakenAt => (x, z, h) => bs.some(([x0, x1, z0, z1]) => x + h > x0 && x - h < x1 && z + h > z0 && z - h < z1)
const about = (taken: TakenAt) => turnRoom(taken, 0, 0, 0, Math.PI, REACH, SPREAD, HALF)

feature('老闆原地轉身前先看兩手掃過的地方有沒有空（第 1476 項）', () => {
  scenario('兩邊都空著，照近的那邊轉', ({ when, then }) => {
    let side = 0
    when('他要從面向前轉到面向後，什麼都沒擋', () => { side = turnRoom(() => false, 0, 0, 0, Math.PI - 0.1, REACH, SPREAD, HALF) })
    then('往近的那邊轉（角度變大的那邊）', () => { expect(side).toBe(1) })
  })
  scenario('一邊有櫃檯擋著，往另一邊轉', ({ when, then }) => {
    let side = 0
    when('他左手邊（+x）0.45 外是櫃檯', () => { side = about(boxes([0.45, 1.5, -1, 1])) })
    then('往另一邊轉', () => { expect(side).toBe(-1) })
  })
  scenario('兩邊都有東西擋著（窄門口），哪邊都不能轉', ({ when, then }) => {
    let side = 1
    when('兩邊 0.5 外都是櫃檯', () => { side = about(boxes([0.5, 1.5, -1, 1], [-1.5, -0.5, -1, 1])) })
    then('不能轉', () => { expect(side).toBe(0) })
  })
  scenario('櫃檯只到他身後 0.6，往那邊轉的時候兩手掃不到', ({ when, then }) => {
    let side = 0
    when('一邊的櫃檯從他身後 0.6 才開始，另一邊整排都擋著', () => { side = about(boxes([0.45, 1.5, -2, -0.6], [-1.5, -0.45, -2, 2])) })
    then('往櫃檯那邊轉', () => { expect(side).toBe(1) })
  })
})

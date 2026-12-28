import type * as THREE from 'three'
import { newFigureReach } from '@/scene/people/bodyReach'
import { addSleeves, SLEEVE_ARM } from '@/scene/people/sleeves'

/*
 * (item 1692; items 1699, 1700: the upper arm only, its cuff open) the owner's sleeves: blender/boss.py's BossArmL and BossArmR, each moved
 * by one part of his one shape at the shoulder (`BossUpper`), turned toward his hand's wrist as the room's matrices are brought up to date
 * before it's drawn. Item 1729: every figure's sleeves are made and moved so (scene/people/sleeves); his are its first, named as they were.
 */
export { ArmBone, armOf, bodyRound } from '@/scene/people/sleeves'

/** his shoulder, the wrist his sleeve hangs toward as made, and its length to its cuff (every figure's: scene/people/sleeves) */
export const BOSS_ARM = SLEEVE_ARM
export const ARM_PARTS = ['BossUpperL', 'BossUpperR', 'BossUpperLCuff', 'BossUpperRCuff'] as const

/**
 * His sleeves' parts put on him (the template, `at` the parent of his hands' parts, at rest; his hands' parts rest at nothing, their
 * shapes where they hang), before his one shape's bones are taken; `body` his body's round in that frame.
 */
export function addArmParts(at: THREE.Object3D, body: number[]) {
  addSleeves(at, body, { name: (s) => `BossUpper${s}`, hand: (s) => `BossHand${s}` })
}

/** (item 2012) for one of his figures' body to go after its hands, his arms as short as they are (scene/people/bodyReach): `body` the group his model's in */
export const shortArms = (body: THREE.Object3D) =>
  newFigureReach(body, [body.getObjectByName('BossHandL'), body.getObjectByName('BossHandR')], [body.getObjectByName('BossUpperL'), body.getObjectByName('BossUpperR')])

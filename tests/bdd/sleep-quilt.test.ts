import { expect } from 'vitest'
import { feature, scenario } from './bdd'
import { CHIN_REACH, quiltLength, stirCover } from '@/game/staff/sleepQuilt'

// (roasting/bossBed's ease: how far the quilt's drawn up (BOSS_BED.futon.cover) to how much of it is over him)
const ease = (k: number) => k * k * (3 - 2 * k)
/** blender/futon.py's quilt (0.74 long) stopped 2.5 cm short of his chin; item 1352's 0.95 had his face stand up through its head's end */
const AT_NECK = 1, THROUGH_FACE = 0.95 / 0.74

feature('老闆睡覺時棉被蓋到下巴（第 1398 項）', () => {
  scenario('躺平睡著，棉被拉到下巴上面，停在鬍子前', ({ given, then, and }) => {
    let len = 0
    given('他睡著不動，棉被整條拉上來', () => { len = quiltLength(ease(stirCover(0))) })
    // (item 1675: over his chin and his mouth, short of his moustache: 11.6% longer than at his neck)
    then('棉被的頭那端過了脖子，蓋到下巴（比原本停在脖子的長）', () => { expect(len).toBeGreaterThan(AT_NECK + 0.1) })
    and('還沒蓋到臉（比第 1352 項臉從被子頂穿出來的那個長度短）', () => { expect(len).toBeLessThan(THROUGH_FACE - 0.1) })
    and('棉被的腳那端不動，多出來的長度只往他的頭那邊', () => { expect(quiltLength(1)).toBeCloseTo(1 + CHIN_REACH, 6) })
  })
  scenario('被搖得動一下、抬起頭肩，下巴不會從棉被頂穿出來', ({ given, when, then, and }) => {
    const lens: number[] = []
    given('他睡著，棉被蓋到下巴', () => {})
    when('他被搖了沒醒，頭肩抬起來再躺回去', () => { for (let k = 0; k <= 1.0001; k += 0.1) lens.push(quiltLength(ease(stirCover(Math.sin(Math.PI * k))))) })
    then('抬到最高時，棉被滑回脖子（不比原本停在脖子的長）', () => { expect(Math.min(...lens)).toBeLessThanOrEqual(AT_NECK) })
    and('抬得越高滑得越下面，躺回去又蓋回下巴', () => {
      for (let i = 1; i <= 5; i++) expect(lens[i]).toBeLessThanOrEqual(lens[i - 1])
      expect(lens[lens.length - 1]).toBeCloseTo(lens[0], 6)
    })
  })
  scenario('早上掀開、摺好被子時，不會因為蓋到下巴而變長', ({ then }) => {
    then('掀到腳邊（拉上來的程度 0）時，跟原本一樣摺成三分之一', () => { expect(quiltLength(0)).toBeCloseTo(1 / 3, 6) })
  })
})

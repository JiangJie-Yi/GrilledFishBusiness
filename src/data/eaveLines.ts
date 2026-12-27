// (item 1974) what one says who's come in under the eave out of the rain to wait their turn (`in`), and once it's stopped, off back out to where they'd wait (`dry`): to themselves
import type { Lang } from './i18n'

export const EAVE_SAY: Record<'in' | 'dry', Record<Lang, readonly string[]>> = {
  in: {
    zh: ['先在這裡躲一下雨。', '好在有屋簷。', '雨下得真大。'],
    ja: ['ちょっと雨宿り。', '軒があって助かる。', 'よく降るなあ。'],
    en: ['I’ll wait it out here.', 'Good thing there’s an eave.', 'It’s really coming down.'],
  },
  dry: {
    zh: ['雨停了。', '不下了。'],
    ja: ['やんだかな。', '雨、上がった。'],
    en: ['It’s stopped.', 'Rain’s over.'],
  },
}

type Words = { zh: string; ja: string; en: string }
/** what was changed in the downloaded cats to use them here (CC BY asks that changes be said) */
const SHRUNK: Words = { zh: '貼圖縮小', ja: 'テクスチャを縮小', en: 'textures made smaller' }
/** (item 1222) the stray cat outside: the owner's Bicolor Cat itself (scripts/stray-cat.mjs), what was changed in it to be the game's cat
 * (item 1203's own low-poly cat, its shape sampled from three cats, gone with it, and its two other references with it) */
const CAT_MADE: Words = { zh: '身體、眼睛、鬍鬚合成一個網格，翻正朝內的身體，骨架改綁到遊戲的部位，毛色改畫成四種，貼圖縮小，不用它自己的動畫',
  ja: '体・目・ひげを一つのメッシュにまとめ、内向きの体を表に返し、骨をゲームの部位に付け替え、毛色を四通りに塗り分け、テクスチャを縮小、元のアニメーションは使わず',
  en: "its body, eyes and whiskers made one mesh, its body turned right way out, its joints taken onto the game's parts, its coat recoloured four ways, textures made smaller, its own animation not used" }
/**
 * Models and other work used under a licence that asks for the author to be named, and what was changed in each (CC BY asks for that too):
 * shown in the shop's rating panel's 關於 tab, on the welcome card, and in README.md.
 */
export const CREDITS: { what: Words; title: string; author: string; licence: string; from: string; changed: Words }[] = [
  { what: { zh: '招財貓模型', ja: '招き猫のモデル', en: 'Lucky cat model' }, title: 'Lucky cat with animation cute maneki neko', author: 'Noth+ Studio', licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '揮手動作烘成幾個固定姿勢、手臂上的肉球貼圖抹掉、貼圖縮小', ja: '手招きを数ポーズに焼き込み、腕の肉球を消し、テクスチャを縮小', en: 'its wave baked into a few poses, the paw pads on its arm painted out, textures made smaller' } },
  { what: { zh: '招財貓模型', ja: '招き猫のモデル', en: 'Lucky cat model' }, title: 'Lucky cat maneki neko', author: 'Rice & Soy Sauce (@rice_soysauce)', licence: 'CC BY 4.0', from: 'Sketchfab', changed: SHRUNK },
  { what: { zh: '招財貓模型', ja: '招き猫のモデル', en: 'Lucky cat model' }, title: 'Maneki neko', author: 'Ramujiro (@Ramzus)', licence: 'CC BY 4.0', from: 'Sketchfab', changed: SHRUNK },
  // (item 1222) the stray cat outside: the owner's model of it
  { what: { zh: '野貓模型', ja: '野良猫のモデル', en: 'Stray cat model' }, title: 'Bicolor Cat', author: 'kenchoo', licence: 'CC BY 4.0', from: 'Sketchfab', changed: CAT_MADE },
]
/** the licence's own page */
export const CC_BY_URL = 'https://creativecommons.org/licenses/by/4.0/'
/** who makes the game, its source on GitHub and where it's played (GitHub Pages: the repository's name is its path) */
export const DEVELOPER = 'JiangJie-Yi'
export const DEVELOPER_URL = 'https://github.com/JiangJie-Yi'
export const REPO_URL = 'https://github.com/JiangJie-Yi/GrilledFishBusiness'
export const SITE_URL = 'https://jiangjie-yi.github.io/GrilledFishBusiness/'
/** the game's version (the owner's: up 0.01 with every push), and the AI model it's developed with */
/** the game's version: <gameVersion's whole part>.<commit count> (<short hash>), worked out by vite.config.ts as it builds or serves */
declare const __GAME_VERSION__: string | undefined
export const VERSION: string = typeof __GAME_VERSION__ === 'string' ? __GAME_VERSION__ : '0.01'
/** the version as shown: the site's v and its number; a build on the developer's own machine ('dev', or 'dev (commit)': vite.config's
 * gameVersion) as `dev` says it (開發版) and its commit, no v before it (it read vdev) */
export const versionText = (v: string, dev: string) => (v.startsWith('dev') ? v.replace(/^dev/, dev) : `v${v}`)
export const DEV_MODEL = 'Claude Opus 5.5'

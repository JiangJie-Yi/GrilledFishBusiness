type Words = { zh: string; ja: string; en: string }
/** what was changed in the downloaded cats to use them here (CC BY asks that changes be said): said short, each on one line of the rating
 * panel's About tab (item 1242: the owner's 「這樣太佔區域空間」); README.md says it at length */
const SHRUNK: Words = { zh: '貼圖縮小', ja: 'テクスチャを縮小', en: 'smaller textures' }
/** (item 1222) the stray cat outside: the owner's Bicolor Cat itself (scripts/stray-cat.mjs), what was changed in it to be the game's cat
 * (item 1203's own low-poly cat, its shape sampled from three cats, gone with it, and its two other references with it) */
const CAT_MADE: Words = { zh: '合成一個網格、骨架改綁、毛色畫成四種、貼圖縮小', ja: 'メッシュ統合、リグ変更、毛色四種、テクスチャ縮小',
  en: 'one mesh, re-rigged, four coats, smaller textures' }
/** (item 1405) the till's keys: what they are, and what was changed in each */
const KEY: Words = { zh: '鑰匙模型', ja: '鍵のモデル', en: 'Key model' }
const KEYS_MADE: Words = { zh: '重做成低面數、貼圖重烘', ja: 'ローポリで作り直し、テクスチャ再焼き込み', en: 'remade low-poly, textures rebaked' }
/** (item 1282) a 3D model used, or a texture (its pictures alone, on a model of the game's own): a tab each on the About tab, while there's
 * any of it (no texture since item 1394: the sake barrels' pictures were the one, now all painted by blender/komodaru.py itself) */
export type CreditKind = 'model' | 'texture'
/**
 * Models and other work used under a licence that asks for the author to be named, and what was changed in each (CC BY asks for that too):
 * shown in the shop's rating panel's 關於 tab (the models and the textures each on a tab of their own), on the welcome card, and in
 * README.md.
 */
export const CREDITS: { kind: CreditKind; what: Words; title: string; author: string; licence: string; from: string; changed: Words }[] = [
  { kind: 'model', what: { zh: '招財貓模型', ja: '招き猫のモデル', en: 'Lucky cat model' }, title: 'Lucky cat with animation cute maneki neko', author: 'Noth+ Studio', licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '揮手烘成幾個姿勢、抹掉肉球、貼圖縮小', ja: '動きを焼き込み、肉球を消去、テクスチャ縮小', en: 'wave baked, paw pads out, smaller textures' } },
  { kind: 'model', what: { zh: '招財貓模型', ja: '招き猫のモデル', en: 'Lucky cat model' }, title: 'Lucky cat maneki neko', author: 'Rice & Soy Sauce (@rice_soysauce)', licence: 'CC BY 4.0', from: 'Sketchfab', changed: SHRUNK },
  { kind: 'model', what: { zh: '招財貓模型', ja: '招き猫のモデル', en: 'Lucky cat model' }, title: 'Maneki neko', author: 'Ramujiro (@Ramzus)', licence: 'CC BY 4.0', from: 'Sketchfab', changed: SHRUNK },
  // (item 1222) the stray cat outside: the owner's model of it
  { kind: 'model', what: { zh: '野貓模型', ja: '野良猫のモデル', en: 'Stray cat model' }, title: 'Bicolor Cat', author: 'kenchoo', licence: 'CC BY 4.0', from: 'Sketchfab', changed: CAT_MADE },
  // (item 1260) the stone lantern before the way in: the owner's model, made again low (blender/stonelantern.py), the writing down its post
  // painted out
  { kind: 'model', what: { zh: '石燈籠模型', ja: '石灯籠のモデル', en: 'Stone lantern model' }, title: 'Japanese Stone Lantern', author: 'Sahir Virmani',
    licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '重新拓撲減面、貼圖重烘、抹掉刻字', ja: 'リトポで軽量化、テクスチャ再焼き込み、刻字を消去', en: 'retopologised, textures rebaked, carving removed' } },
  // (item 1780) the takeaways' pulp clamshells, for what's made at the stove, the fryer and the board: the owner's model, made again low
  // (blender/pulpbox.py), its lid on a hinge of its own
  { kind: 'model', what: { zh: '外帶紙餐盒模型', ja: '持ち帰り用紙容器のモデル', en: 'Takeaway pulp box model' }, title: 'Compostable Burger Box - Game Ready', author: '-Arthur-',
    licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '重新拓撲減面、貼圖重烘並調成米白、盒蓋可開合', ja: 'リトポで軽量化、テクスチャを再焼き込みして生成り色に、蓋を開閉式に', en: 'retopologised, textures rebaked and lightened to cream, hinged lid' } },
  // (item 1783) the sets' compartment bento: the owner's model, its tray made again low with cells for the shop's sets (blender/setbento.py),
  // its salad baked in, its own food left out (the order's laid in), a clear lid added
  { kind: 'model', what: { zh: '外帶定食便當模型', ja: '持ち帰り定食弁当のモデル', en: 'Takeaway set bento model' }, title: 'FREE Japanese Bento Box – 3D Food Model',
    author: 'Halabalo067', licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '重新拓撲減面、照店裡的套餐重新分格、烘入生菜絲、拿掉原本的菜、加上透明蓋', ja: 'リトポで軽量化、店の定食に合わせて仕切りを作り直し、千切りキャベツを焼き込み、元の料理は外し、透明の蓋を追加',
      en: 'retopologised, cells laid out for the shop’s sets, salad baked in, its own food left out, clear lid added' } },
  // (items 1390, 1408) the cockroaches of a dirty shop: the owner's model of one, made again as 96 triangles (blender/roach.py)
  { kind: 'model', what: { zh: '蟑螂模型', ja: 'ゴキブリのモデル', en: 'Cockroach model' }, title: 'Cockroach', author: 'CK (@xcellf)', licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '重做成低面數、貼圖重烘、不用骨架', ja: 'ローポリで作り直し、テクスチャ再焼き込み、リグなし', en: 'remade low-poly, textures rebaked, no rig' } },
  // (item 1405) the till's keys: the owner's four models, each made again with few faces, their looks baked into one picture they share
  // (blender/tillkeys.py); all on one ring on the side of the till's walnut stand since item 1589
  { kind: 'model', what: KEY, title: 'Door Key', author: 'GUIBEL', licence: 'CC BY 4.0', from: 'Sketchfab', changed: KEYS_MADE },
  { kind: 'model', what: KEY, title: 'Key with Tag', author: 'AxonFXDesigns', licence: 'CC BY 4.0', from: 'Sketchfab', changed: KEYS_MADE },
  { kind: 'model', what: KEY, title: 'Keys', author: 'stfuaahil', licence: 'CC BY 4.0', from: 'Sketchfab', changed: KEYS_MADE },
  { kind: 'model', what: KEY, title: 'Motorbike key', author: 'sheffrator', licence: 'CC BY 4.0', from: 'Sketchfab', changed: KEYS_MADE },
  // (item 1777) the water dispenser's bottle: the owner's model of one, made again as a low-poly lathe (blender/waterbottle.py), its ribs and
  // label's relief baked into a normal map and its shading into the colour, the water in it a shape of its own
  { kind: 'model', what: { zh: '桶裝水模型', ja: 'ウォーターボトルのモデル', en: 'Water bottle model' }, title: '20L Blue Water Dispenser Bottle', author: 'adityarr',
    licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '重做成低面數、細節烘成貼圖、加上水', ja: 'ローポリで作り直し、細部を焼き込み、水を追加', en: 'remade low-poly, detail baked, water added' } },
  // (item 1786) the cardboard box beside the door a stray kitten plays in: the owner's model, made again as 76 triangles, its four flaps
  // each its own to swing (blender/cardboardbox.py)
  { kind: 'model', what: { zh: '紙箱模型', ja: '段ボール箱のモデル', en: 'Cardboard box model' }, title: 'Cardboard Box – PSX Style', author: 'Claudjr96',
    licence: 'CC BY 4.0', from: 'Sketchfab',
    changed: { zh: '重做成低面數、四片蓋子各自能動、貼圖重畫', ja: 'ローポリで作り直し、四枚のふたを個別に可動、テクスチャ描き直し',
      en: 'remade low-poly, its four flaps each hinged, texture repainted' } },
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
export const DEV_MODEL = 'Claude Opus 5.5、5.6'

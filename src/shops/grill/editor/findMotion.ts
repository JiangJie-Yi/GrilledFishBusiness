// (item 2026) A motion found by whatever one would call it, in any of the three languages: its own name, its kind's, or what else it goes by (「抱箱」 for 扛起來, 「撒鹽」 for 撒調味).
const plain = (s: string) => s.toLocaleLowerCase().replace(/\s+/g, '')
/** what else they go by beside their names (one of the same id does for the staff's and the customers' own) */
const ALSO: Record<string, string> = {
  take: '取料 拿魚 拿串', skewer: '插籤 串魚', lay: '放上烤網 烤魚', turn: '翻串 翻魚', fan: '搧火 扇子 うちわ', season: '撒鹽 鹽巴 胡椒 塩', baste: '醬汁 刷子', dust: '七味 辣粉', lift: '拿下來 起鍋', plate: '擺盤',
  coal: '加炭 木炭 炭', watch: '看火', rush: '看火', chop: '菜刀 切魚', stir: '拌', toss: '炒', shape: '飯糰 おにぎり', scoop: '盛飯 舀水', pour: '倒水 倒酒', heave: '抱箱 搬箱 抱起 箱子 box carry',
  serve: '放盤 送菜 端菜 給客人', clear: '收桌 收碗', wipe: '擦桌子 抹布', wash: '洗盤 洗杯 皿洗い', till: '按收銀 收銀機 收錢', carry: '端菜 托盤', change: '找錢 零錢 おつり', sweep: '打掃 掃把 ほうき', mop: '打掃 拖把',
  fromHigh: '墊腳 踮腳 拿高 上層', fromLow: '彎腰 蹲下 拿低 下層', setDown: '放箱 搬箱 抱箱', slideOpen: '開門 拉開 open door', slideShut: '關門 拉上 close door', shoveDoor: '開門 推門 背頂 肩膀 push door', pushDoor: '開門 推開 閘門 擺動門', openLid: '櫃子 冰箱 拉開',
  greet: '歡迎 點頭 招呼', bow: '敬禮 道歉 謝謝', wave: '招手 再見 掰掰', climb: '上樓 爬樓梯', descend: '下樓', call: '接電話 打電話 手機', swipe: '划手機 看手機 玩手機 スマホ', feed: '貓咪 餵食', sweat: '流汗 熱', neck: '脖子酸 肩膀', reachUp: '伸懶腰',
  shoes: '脫鞋 穿鞋 拖鞋', sitDown: '入座', standUp: '站起來 離座', fridge: '開冰箱 飲料櫃', pay: '買單 結帳 會計', bite: '吃 筷子 夾', sip: '喝酒 喝茶 乾一口', gassho: '合掌 開動', cheers: '碰杯', raise: '舉手 叫人 すみません',
  crane: '張望 看', laugh: '笑', nodOff: '睡 點頭', nodDeep: '睡', startle: '嚇一跳', choke: '嗆 芥末 わさび', jolt: '打雷 嚇一跳',
}
/** `asked` is in it: as it stands, or in Chinese and Japanese with something between (開門: 開拉門) */
function inIt(asked: string, name: string) {
  const s = plain(name)
  if (s.includes(asked)) return true
  if (asked.charCodeAt(0) < 0x3000) return false
  let k = 0
  for (const c of s) if (c === asked[k]) k++
  return k >= asked.length
}
type Said = { zh: string; ja: string; en: string }
/** one asked for so: by its names, or by what else it goes by (`id`); nothing asked, any of them */
export function foundBy(word: string, x: Said, id?: string): boolean {
  const asked = plain(word)
  return !asked || [x.zh, x.ja, x.en].some((s) => inIt(asked, s)) || (!!id && (ALSO[id] ?? '').split(' ').some((s) => !!s && plain(s).includes(asked)))
}

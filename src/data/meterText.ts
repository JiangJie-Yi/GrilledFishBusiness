// (item 1874) What the meters' panels say of each thing running for nothing (game/money/utilities' wasteNow): what's on, and what stops it.
type Say = readonly [zh: string, ja: string, en: string]
export const WASTE_TEXT: Record<'hood' | 'wallfan' | 'lights' | 'lanterns' | 'wcM' | 'wcF' | 'music' | 'lid' | 'cold' | 'doors' | 'tap' | 'wcTapM' | 'wcTapF' | 'dryPot', { on: Say; stop: Say }> = {
  hood: { on: ['火熄了，排煙機還開著', '火は消えたのに排煙機が回っている', 'The fire’s out, the hood’s still on'], stop: ['點一下爐上的排煙機', '炉の上の排煙機をクリック', 'Click the hood over the hearth'] },
  wallfan: { on: ['店關著，壁扇還在轉', '閉店中なのに扇風機が回っている', 'Shut, with the wall fan running'], stop: ['點一下壁扇，或拉它的繩子', '扇風機をクリック、またはひもを引く', 'Click the wall fan, or pull its cord'] },
  lights: { on: ['店關著，店內電燈還亮著', '閉店中なのに店内の照明がついている', 'Shut, with the room’s lights on'], stop: ['關玄關的「店內電燈」開關', '玄関の「店内の照明」スイッチを切る', 'Room lights’ switch, by the entrance'] },
  lanterns: { on: ['店關著，門口的燈還亮著', '閉店中なのに入口の灯りがついている', 'Shut, with the door’s lanterns lit'], stop: ['關玄關的「門口燈籠」開關', '玄関の「入口の提灯」スイッチを切る', 'Lanterns’ switch, by the entrance'] },
  wcM: { on: ['店關著，男廁燈還亮著', '閉店中なのに男性トイレの照明がついている', 'Shut, with the men’s light on'], stop: ['關廁所旁的雙聯開關', 'トイレ脇の2連スイッチを切る', 'The double switch by the toilets'] },
  wcF: { on: ['店關著，女廁燈還亮著', '閉店中なのに女性トイレの照明がついている', 'Shut, with the women’s light on'], stop: ['關廁所旁的雙聯開關', 'トイレ脇の2連スイッチを切る', 'The double switch by the toilets'] },
  music: { on: ['店關著，音箱還在放', '閉店中なのに音楽が流れている', 'Shut, with the speaker playing'], stop: ['點一下音箱關掉', 'スピーカーをクリックして止める', 'Click the speaker to stop it'] },
  lid: { on: ['冷凍櫃的蓋子開著', '冷凍庫のふたが開いている', 'The freezer’s lid is up'], stop: ['點一下把蓋子關上', 'ふたをクリックで閉める', 'Click the lid shut'] },
  cold: { on: ['冷凍櫃設得比 −20℃ 還冷', '冷凍庫が −20℃ より低い設定', 'The freezer’s set under −20℃'], stop: ['溫控旋鈕按右鍵調回 −20℃', '温度つまみを右クリックで −20℃ に', 'Right-click its dial back to −20℃'] },
  doors: { on: ['灶台下的冷藏櫃門開著', '調理台下の冷蔵庫が開いている', 'A cook-table fridge is open'], stop: ['點一下把門關上', '扉をクリックで閉める', 'Click its door shut'] },
  // (item 1970: the soup's burner turned on by hand under an empty pot)
  dryPot: { on: ['湯鍋空的，瓦斯爐還開著', '汁鍋は空なのにコンロがついている', 'The soup pot’s empty, its burner’s on'], stop: ['點一下爐前的瓦斯開關，轉到自動', 'コンロ手前の栓をクリックして自動に', 'Click the cocks at its front, to auto'] },
  tap: { on: ['流理台的水龍頭開著', '流しの蛇口が開いている', 'The sink’s tap is running'], stop: ['點一下水龍頭關掉', '蛇口をクリックで止める', 'Click the tap off'] },
  wcTapM: { on: ['男廁洗手台的水開著', '男性トイレの水が出ている', 'The men’s tap is running'], stop: ['點一下水龍頭關掉', '蛇口をクリックで止める', 'Click the tap off'] },
  wcTapF: { on: ['女廁洗手台的水開著', '女性トイレの水が出ている', 'The women’s tap is running'], stop: ['點一下水龍頭關掉', '蛇口をクリックで止める', 'Click the tap off'] },
}

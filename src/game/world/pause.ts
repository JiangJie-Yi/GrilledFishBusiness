/**
 * (item 1552, the owner's 「按下G會跑出"遊戲暫停"字樣。」) how fast the game runs: stood still while the developer's mode (G) is open, whether
 * the shop's open or shut (it was only while open, f4dc4866: shut, the clock, the cats and the boss went on in it, and nothing said the
 * game had stopped), while the day's closing sheet is up, and (item 1833) while the window's as small as a phone's, the shop out of sight under
 * its card (game/system/device's shopView); else at the speed the player chose (1 or 2)
 */
export const gameSpeed = (speed: number, editing: boolean, sheetUp: boolean, covered = false) => (editing || sheetUp || covered ? 0 : speed)
/** whether the game's paused for the editor: the tag at the top says so (app/screen/AppHud), not on the editor's own page (always in it) */
export const pauseTagShown = (editing: boolean, editorPage: boolean) => editing && !editorPage

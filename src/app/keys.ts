
/** the water and power meter, the month so far (game/utilities), kept in the browser; cleared with a fresh start. (Item 1671: this one, the
 * visits, the day sheets and the owner's tiredness, the game's progress, are written at its save points only, with the game's own:
 * ui/kit/saveStore; the tips taken up and the language are settings, kept the moment they change) */
export const METER_KEY = 'jgs-utilities-1'
/** the customers' visits (game/reputation), kept in the browser; cleared with a fresh start */
export const VISITS_KEY = 'jgs-reputation-1'
/** each day's closing sheet in the books (ui/DaySummary, game/daySummary's DayRecord) */
export const DAYS_KEY = 'jgs-days-1'
/** the day's tips taken up (ui/DayTip, item 175), kept in the browser as the first day's guide is: not shown again in the next game */
export const TIPS_KEY = 'jgs-tips-1'
/** how tired the owner is (item 444, game/bossStamina): his own key, cleared only by starting over */
export const BOSS_FATIGUE_KEY = 'jgs-boss-fatigue-1'
/** (item 1671) the language chosen: a setting, kept the moment it's changed (it was kept with the game's, jgs-game-1, written as it went; the
 * game's kept at its save points now), and through a start over, as the sound and the quality are */
export const LANG_KEY = 'jgs-lang-1'

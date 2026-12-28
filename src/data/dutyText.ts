/** (item 1858) the words of the week's rota: what one of the staff is down for on a night (game/staff/shifts' Duty), short on its cell and in full; (item 1948) and the days it's of */
export type Three = readonly [zh: string, ja: string, en: string]
type OfDuty = Readonly<Record<'off' | 'early' | 'mid' | 'late' | 'all', Three>>
export const DUTY_WORD: OfDuty = { off: ['休', '休', 'Off'], early: ['早', '早', 'Early'], mid: ['中', '中', 'Mid'], late: ['晚', '遅', 'Late'], all: ['整', '通', 'All'] }
export const DUTY_NAME: OfDuty = { off: ['休', '休み', 'Off'], early: ['早班', '早番', 'Early'], mid: ['中班', '中番', 'Middle'], late: ['晚班', '遅番', 'Late'], all: ['整晚', '通し', 'All night'] }
/** a day's weather, by game/world/weather's Sky */
export const SKY_WORD: Readonly<Record<'clear' | 'cloudy' | 'rain' | 'thunder' | 'typhoon', Three>> = { clear: ['晴', '晴れ', 'Clear'], cloudy: ['陰', '曇り', 'Cloudy'], rain: ['雨', '雨', 'Rain'], thunder: ['雷雨', '雷雨', 'Thunderstorm'], typhoon: ['颱風', '台風', 'Typhoon'] }
/** the days of the week, Sunday the first (Date's getDay) */
export const WEEKDAY: readonly Three[] = [['日', '日', 'Sun'], ['一', '月', 'Mon'], ['二', '火', 'Tue'], ['三', '水', 'Wed'], ['四', '木', 'Thu'], ['五', '金', 'Fri'], ['六', '土', 'Sat']]

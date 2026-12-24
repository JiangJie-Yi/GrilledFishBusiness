/** (item 1858) the words of the week's rota: what one of the staff is down for on a night (game/staff/shifts' Duty), short on its cell and in full */
type Three = readonly [zh: string, ja: string, en: string]
type OfDuty = Readonly<Record<'off' | 'early' | 'late' | 'all', Three>>
export const DUTY_WORD: OfDuty = { off: ['休', '休', 'Off'], early: ['早', '早', 'Early'], late: ['晚', '遅', 'Late'], all: ['整', '通', 'All'] }
export const DUTY_NAME: OfDuty = { off: ['休假', '休み', 'Off'], early: ['早段', '早番', 'Early part'], late: ['晚段', '遅番', 'Late part'], all: ['整晚', '通し', 'The whole night'] }

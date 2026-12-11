// (Item 1469) The stools kept from the next customer by someone in the room (GuestBar3D fills it every frame, with SEATS_TAKEN): SEATS_TAKEN's,
// less those whose customer is up and on their way out (game/guests/stoolHold). What Roasting gives the next one a stool by, off the bench or
// coming in; SEATS_TAKEN itself stays everyone's in the room (the owner's talk of anyone being in, the tissues' rounds read it)
import { keep } from '@/game/system/hotKeep'

export const STOOLS_HELD = keep(import.meta.hot, 'STOOLS_HELD', new Set<number>())

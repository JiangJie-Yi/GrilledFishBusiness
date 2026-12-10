import type * as THREE from 'three'

/** (item 1395) the front door's security camera's eye (guestbar/frontWatch's DoorCam puts it at its lens, turned the way it looks: along its own -z, as
 * three's cameras look), for the picture it sends the stock room's TV (dining/doorPicture); null while the shop's front isn't there */
export const DOOR_EYE: { o: THREE.Object3D | null } = { o: null }

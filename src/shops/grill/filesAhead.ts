import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'

// What a part of the shop asked for only as it was first made, asked for with all the rest as the page opens (item 1833): the map of what's what on
// the owner's clothes (staff/Boss's REGIONS_URL). It's 11 KB, but the shop's whole tree was put aside for it and made again (scene/render/FilesIn).
useLoader.preload(THREE.TextureLoader, import.meta.env.BASE_URL + 'textures/boss_regions.png')

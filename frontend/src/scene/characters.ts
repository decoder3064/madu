import * as THREE from 'three'
import { copyModel, fitToHeight, loadModel } from './modelLibrary'
import { applyHouseStyle } from './houseStyle'

const CHARACTERS = '/models/characters'
const CHARACTER_HEIGHT = 1.1
const BLEND_SECONDS = 0.2

export const PLAYER_LOOK = 'character-worker'

const VILLAGER_LOOKS: Record<string, string> = {
  'villager-1': 'character-female-a',
  'villager-2': 'character-male-a',
  'villager-3': 'character-female-b',
}

const SPARE_LOOKS = [
  'character-male-b', 'character-male-c', 'character-male-d', 'character-male-e', 'character-male-f',
  'character-female-c', 'character-female-d', 'character-female-e', 'character-female-f',
]

// Villagers without a chosen look get one from their id, so the same villager always looks the same.
export function lookFor(villagerId: string): string {
  const chosen = VILLAGER_LOOKS[villagerId]
  if (chosen) return chosen
  let total = 0
  for (const character of villagerId) total += character.charCodeAt(0)
  return SPARE_LOOKS[total % SPARE_LOOKS.length]
}

export interface CharacterRig {
  mixer: THREE.AnimationMixer
  idle: THREE.AnimationAction
  walk: THREE.AnimationAction
  walking: boolean
}

export async function loadCharacter(look: string): Promise<{ model: THREE.Object3D; rig: CharacterRig }> {
  const gltf = await loadModel(`${CHARACTERS}/${look}.glb`)
  const model = copyModel(gltf)
  applyHouseStyle(model)
  // Characters use a contact shadow instead; the sun shadow lands too far from such small feet.
  model.traverse((child) => {
    child.castShadow = false
  })
  fitToHeight(model, CHARACTER_HEIGHT)
  const mixer = new THREE.AnimationMixer(model)
  const idle = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, 'idle'))
  const walk = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, 'walk'))
  idle.play()
  return { model, rig: { mixer, idle, walk, walking: false } }
}

export function setWalking(rig: CharacterRig, walking: boolean): void {
  if (rig.walking === walking) return
  rig.walking = walking
  const from = walking ? rig.idle : rig.walk
  const to = walking ? rig.walk : rig.idle
  to.reset().play()
  from.crossFadeTo(to, BLEND_SECONDS, false)
}

const CONTACT_SHADOW_GEOMETRY = new THREE.CircleGeometry(0.28, 12)
const CONTACT_SHADOW_MATERIAL = new THREE.MeshBasicMaterial({
  color: 0x000000,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
})

export function makeContactShadow(): THREE.Mesh {
  const shadow = new THREE.Mesh(CONTACT_SHADOW_GEOMETRY, CONTACT_SHADOW_MATERIAL)
  shadow.rotation.x = -Math.PI / 2
  // Just above the plaza and beach floors so it never flickers against them.
  shadow.position.y = 0.02
  return shadow
}

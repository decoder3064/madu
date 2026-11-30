import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { applyHouseStyle, TOON_STEPS } from './houseStyle'

describe('applyHouseStyle', () => {
  it('swaps each surface for toon shading and keeps its color', () => {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({ color: 0x336699 }),
    )
    applyHouseStyle(mesh)
    const material = mesh.material as THREE.MeshToonMaterial
    expect(material.isMeshToonMaterial).toBe(true)
    expect(material.color.getHex()).toBe(0x336699)
    expect(material.gradientMap).toBe(TOON_STEPS)
  })

  it('makes textures pixel-crisp and turns on shadow casting', () => {
    const texture = new THREE.Texture()
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: texture }))
    applyHouseStyle(mesh)
    expect(texture.magFilter).toBe(THREE.NearestFilter)
    expect(mesh.castShadow).toBe(true)
    expect(mesh.receiveShadow).toBe(false)
  })

  it('converts every surface on a part that has several', () => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), [
      new THREE.MeshStandardMaterial(),
      new THREE.MeshStandardMaterial(),
    ])
    applyHouseStyle(mesh)
    for (const material of mesh.material as THREE.Material[]) {
      expect((material as THREE.MeshToonMaterial).isMeshToonMaterial).toBe(true)
    }
  })
})

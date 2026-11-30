import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { fitToFootprint, fitToHeight } from './modelLibrary'

function boxAt(width: number, height: number, depth: number, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth))
  mesh.position.set(x, y, z)
  const group = new THREE.Group()
  group.add(mesh)
  return group
}

function boundsOf(object: THREE.Object3D) {
  object.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(object)
}

describe('fitToFootprint', () => {
  it('scales evenly so the model fits inside the footprint', () => {
    const model = boxAt(2, 4, 1, 0, 0, 0)
    fitToFootprint(model, 6, 6)
    const size = boundsOf(model).getSize(new THREE.Vector3())
    expect(size.x).toBeCloseTo(6)
    expect(size.z).toBeCloseTo(3)
    expect(size.y).toBeCloseTo(12)
  })

  it('centers the model and stands it on the ground', () => {
    const model = boxAt(2, 2, 2, 5, 7, -3)
    fitToFootprint(model, 2, 2)
    const box = boundsOf(model)
    expect(box.min.y).toBeCloseTo(0)
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0)
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0)
  })
})

describe('fitToHeight', () => {
  it('scales the model to the requested height', () => {
    const model = boxAt(1, 3, 1, 0, 0, 0)
    fitToHeight(model, 1.5)
    expect(boundsOf(model).getSize(new THREE.Vector3()).y).toBeCloseTo(1.5)
  })
})

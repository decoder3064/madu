import * as THREE from 'three'
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneWithSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'

const loader = new GLTFLoader()
const loaded = new Map<string, Promise<GLTF>>()

export function loadModel(url: string): Promise<GLTF> {
  let pending = loaded.get(url)
  if (!pending) {
    pending = loader.loadAsync(url)
    loaded.set(url, pending)
  }
  return pending
}

// Animated characters need a skeleton-aware copy, or every copy would share one skeleton.
export function copyModel(model: GLTF): THREE.Object3D {
  return cloneWithSkeleton(model.scene)
}

function measure(object: THREE.Object3D): THREE.Box3 {
  object.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(object)
}

// Scales evenly to fit inside the footprint, then centers it with its base on the ground.
export function fitToFootprint(object: THREE.Object3D, width: number, depth: number): void {
  const size = measure(object).getSize(new THREE.Vector3())
  const scale = Math.min(width / size.x, depth / size.z)
  object.scale.multiplyScalar(scale)
  settleOnGround(object)
}

export function fitToHeight(object: THREE.Object3D, height: number): void {
  const size = measure(object).getSize(new THREE.Vector3())
  object.scale.multiplyScalar(height / size.y)
  settleOnGround(object)
}

function settleOnGround(object: THREE.Object3D): void {
  const box = measure(object)
  const center = box.getCenter(new THREE.Vector3())
  object.position.x -= center.x
  object.position.z -= center.z
  object.position.y -= box.min.y
}

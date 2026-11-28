import * as THREE from 'three'

// Brightness steps every surface snaps to: shadow, mid, lit.
export const TOON_STEPS = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat)
TOON_STEPS.minFilter = THREE.NearestFilter
TOON_STEPS.magFilter = THREE.NearestFilter
TOON_STEPS.generateMipmaps = false
TOON_STEPS.needsUpdate = true

// Front faces cast shadows so a shadow starts right at a wall's base instead of leaving a lit seam.
export function toonMaterial(color: number): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: TOON_STEPS, shadowSide: THREE.FrontSide })
}

function toToon(original: THREE.Material): THREE.MeshToonMaterial {
  const source = original as THREE.MeshStandardMaterial
  const toon = new THREE.MeshToonMaterial({
    color: source.color ? source.color.clone() : new THREE.Color(0xffffff),
    map: source.map ?? null,
    vertexColors: source.vertexColors,
    transparent: source.transparent,
    alphaTest: source.alphaTest,
    side: source.side,
    gradientMap: TOON_STEPS,
    shadowSide: THREE.FrontSide,
  })
  if (toon.map) {
    toon.map.magFilter = THREE.NearestFilter
    toon.map.minFilter = THREE.NearestFilter
    toon.map.generateMipmaps = false
    toon.map.needsUpdate = true
  }
  original.dispose()
  return toon
}

export function applyHouseStyle(root: THREE.Object3D): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    if (Array.isArray(mesh.material)) {
      const converted: THREE.Material[] = []
      for (const material of mesh.material) converted.push(toToon(material))
      mesh.material = converted
    } else {
      mesh.material = toToon(mesh.material)
    }
    mesh.castShadow = true
    mesh.receiveShadow = false
  })
}

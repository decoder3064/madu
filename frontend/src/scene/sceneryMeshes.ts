import * as THREE from 'three'
import { SceneryKind, SceneryPlacement, VARIANT_COUNTS } from './scenery'
import { copyModel, fitToHeight, loadModel } from './modelLibrary'
import { applyHouseStyle } from './houseStyle'

const NATURE = '/models/nature'

const SCENERY_MODELS: Record<SceneryKind, { files: string[]; height: number }> = {
  tree: {
    files: [
      'CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5',
      'Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5',
    ],
    height: 3.5,
  },
  bush: { files: ['Bush_Common', 'Bush_Common_Flowers'], height: 0.9 },
  flower: { files: ['Flower_3_Group', 'Flower_4_Group'], height: 0.5 },
  fern: { files: ['Fern_1'], height: 0.8 },
  rock: { files: ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'], height: 0.7 },
  grass: { files: ['Grass_Common_Short'], height: 0.4 },
}

// One instanced mesh per model part draws every copy of that model in a single call.
export async function buildSceneryMeshes(placements: SceneryPlacement[]): Promise<THREE.InstancedMesh[]> {
  const meshes: THREE.InstancedMesh[] = []
  const place = new THREE.Matrix4()
  const combined = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)

  for (const kind of Object.keys(SCENERY_MODELS) as SceneryKind[]) {
    const { files, height } = SCENERY_MODELS[kind]
    for (let variant = 0; variant < VARIANT_COUNTS[kind]; variant++) {
      const group = placements.filter((p) => p.kind === kind && p.variant === variant)
      if (group.length === 0) continue

      const template = copyModel(await loadModel(`${NATURE}/${files[variant]}.gltf`))
      applyHouseStyle(template)
      fitToHeight(template, height)
      template.updateMatrixWorld(true)

      template.traverse((child) => {
        const part = child as THREE.Mesh
        if (!part.isMesh) return
        const instances = new THREE.InstancedMesh(part.geometry, part.material, group.length)
        for (let index = 0; index < group.length; index++) {
          const p = group[index]
          turn.setFromAxisAngle(up, p.rotation)
          place.compose(new THREE.Vector3(p.x, 0, p.z), turn, new THREE.Vector3(p.scale, p.scale, p.scale))
          combined.multiplyMatrices(place, part.matrixWorld)
          instances.setMatrixAt(index, combined)
        }
        instances.castShadow = true
        meshes.push(instances)
      })
    }
  }
  return meshes
}

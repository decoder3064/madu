import { describe, it, expect } from 'vitest'
import { planScenery } from './scenery'
import { TownEntity } from '../hooks/parseTownMessage'

function entity(id: string, kind: string, blocks: boolean, x: number, y: number, width: number, height: number): TownEntity {
  return { id, name: id, kind, blocks, x, y, width, height }
}

const TOWN = [
  entity('forest', 'forest', true, 0, 0, 30, 30),
  entity('house', 'building', true, 50, 50, 6, 6),
  entity('plaza', 'zone', false, 60, 20, 10, 10),
  entity('sea', 'water', true, 0, 90, 100, 10),
]

function inside(x: number, z: number, e: TownEntity, margin = 0) {
  return x >= e.x - margin && x < e.x + e.width + margin && z >= e.y - margin && z < e.y + e.height + margin
}

describe('planScenery', () => {
  it('gives the same town for the same seed and a different one for another seed', () => {
    expect(planScenery(TOWN, 100, 100, 7)).toEqual(planScenery(TOWN, 100, 100, 7))
    expect(planScenery(TOWN, 100, 100, 8)).not.toEqual(planScenery(TOWN, 100, 100, 7))
  })

  it('puts trees only inside forests, about one every 3 tiles', () => {
    const trees = planScenery(TOWN, 100, 100, 7).filter((p) => p.kind === 'tree')
    for (const tree of trees) expect(inside(tree.x, tree.z, TOWN[0])).toBe(true)
    expect(trees.length).toBeGreaterThan(60)
    expect(trees.length).toBeLessThan(140)
  })

  it('keeps decorations off floors and away from walls, water, and forests', () => {
    const decorations = planScenery(TOWN, 100, 100, 7).filter((p) => p.kind !== 'tree')
    expect(decorations.length).toBeGreaterThan(0)
    for (const d of decorations) {
      expect(inside(d.x, d.z, TOWN[1], 1)).toBe(false)
      expect(inside(d.x, d.z, TOWN[2])).toBe(false)
      expect(inside(d.x, d.z, TOWN[3], 1)).toBe(false)
      expect(inside(d.x, d.z, TOWN[0], 1)).toBe(false)
    }
  })

  it('keeps decorations to a few hundred pieces at most', () => {
    const decorations = planScenery(TOWN, 100, 100, 7).filter((p) => p.kind !== 'tree')
    expect(decorations.length).toBeLessThan(300)
  })

  it('uses every kind of decoration on a large open map', () => {
    const kinds = new Set(planScenery([], 200, 200, 3).map((p) => p.kind))
    for (const kind of ['grass', 'flower', 'bush', 'fern', 'rock']) expect(kinds.has(kind as never)).toBe(true)
  })
})

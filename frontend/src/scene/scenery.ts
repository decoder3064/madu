import { TownEntity } from '../hooks/parseTownMessage'

export type SceneryKind = 'tree' | 'bush' | 'flower' | 'fern' | 'rock' | 'grass'

export interface SceneryPlacement {
  kind: SceneryKind
  variant: number
  x: number
  z: number
  rotation: number
  scale: number
}

// How many different models each kind has to pick from.
export const VARIANT_COUNTS: Record<SceneryKind, number> = {
  tree: 10,
  bush: 2,
  flower: 2,
  fern: 1,
  rock: 3,
  grass: 1,
}

const TREE_SPACING = 3
const TREE_JITTER = 0.8

// Chance per open grass tile, checked in this order.
const DECORATION_CHANCES: [SceneryKind, number][] = [
  ['grass', 0.04],
  ['flower', 0.02],
  ['bush', 0.015],
  ['fern', 0.01],
  ['rock', 0.008],
]

// Same seed, same numbers every time, so the town looks identical on every load.
function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(random: () => number, count: number): number {
  return Math.floor(random() * count)
}

export function planScenery(
  town: TownEntity[],
  width: number,
  height: number,
  seed: number,
): SceneryPlacement[] {
  const random = seededRandom(seed)
  const placements: SceneryPlacement[] = []

  for (const forest of town.filter((entity) => entity.kind === 'forest')) {
    for (let x = forest.x + 1; x < forest.x + forest.width - 0.5; x += TREE_SPACING) {
      for (let z = forest.y + 1; z < forest.y + forest.height - 0.5; z += TREE_SPACING) {
        placements.push({
          kind: 'tree',
          variant: pick(random, VARIANT_COUNTS.tree),
          x: x + (random() * 2 - 1) * TREE_JITTER,
          z: z + (random() * 2 - 1) * TREE_JITTER,
          rotation: random() * Math.PI * 2,
          scale: 0.8 + random() * 0.45,
        })
      }
    }
  }

  const taken: boolean[][] = []
  for (let y = 0; y < height; y++) taken.push(new Array(width).fill(false))
  for (const entity of town) {
    // Solid things and water get a one-tile margin so decorations don't hug walls or the shoreline.
    const margin = entity.blocks ? 1 : 0
    for (let y = entity.y - margin; y < entity.y + entity.height + margin; y++) {
      for (let x = entity.x - margin; x < entity.x + entity.width + margin; x++) {
        if (y >= 0 && y < height && x >= 0 && x < width) taken[y][x] = true
      }
    }
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (taken[y][x]) continue
      const roll = random()
      let threshold = 0
      for (const [kind, chance] of DECORATION_CHANCES) {
        threshold += chance
        if (roll < threshold) {
          placements.push({
            kind,
            variant: pick(random, VARIANT_COUNTS[kind]),
            x: x + 0.5 + (random() - 0.5) * 0.6,
            z: y + 0.5 + (random() - 0.5) * 0.6,
            rotation: random() * Math.PI * 2,
            scale: 0.8 + random() * 0.4,
          })
          break
        }
      }
    }
  }

  return placements
}

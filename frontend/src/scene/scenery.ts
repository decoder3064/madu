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

const PATCH_COUNT = 45
const PATCH_RADIUS = 1.6
// Most patches hug walls, forests, and shore; the rest land anywhere so a few dot the open meadows.
const EDGE_PATCH_SHARE = 0.75
const EDGE_REACH = 3

// Each patch is one theme, so open grass reads as tended clumps instead of confetti.
const PATCH_THEMES: { kinds: SceneryKind[]; min: number; max: number; weight: number }[] = [
  { kinds: ['flower', 'grass'], min: 3, max: 6, weight: 0.4 },
  { kinds: ['bush', 'fern'], min: 2, max: 4, weight: 0.3 },
  { kinds: ['grass'], min: 3, max: 5, weight: 0.2 },
  { kinds: ['rock'], min: 1, max: 3, weight: 0.1 },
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

function pickTheme(random: () => number) {
  let roll = random()
  for (const theme of PATCH_THEMES) {
    roll -= theme.weight
    if (roll < 0) return theme
  }
  return PATCH_THEMES[0]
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

  const open: [number, number][] = []
  const nearEdge: [number, number][] = []
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (taken[y][x]) continue
      open.push([x, y])
      let besideSomething = false
      for (let dy = -EDGE_REACH; dy <= EDGE_REACH && !besideSomething; dy++) {
        for (let dx = -EDGE_REACH; dx <= EDGE_REACH; dx++) {
          const ny = y + dy
          const nx = x + dx
          if (ny >= 0 && ny < height && nx >= 0 && nx < width && taken[ny][nx]) {
            besideSomething = true
            break
          }
        }
      }
      if (besideSomething) nearEdge.push([x, y])
    }
  }

  for (let patch = 0; patch < PATCH_COUNT && open.length > 0; patch++) {
    const pool = nearEdge.length > 0 && random() < EDGE_PATCH_SHARE ? nearEdge : open
    const [centerX, centerY] = pool[pick(random, pool.length)]
    const theme = pickTheme(random)
    const pieces = theme.min + pick(random, theme.max - theme.min + 1)
    for (let piece = 0; piece < pieces; piece++) {
      const angle = random() * Math.PI * 2
      const distance = Math.sqrt(random()) * PATCH_RADIUS
      const x = centerX + 0.5 + Math.cos(angle) * distance
      const z = centerY + 0.5 + Math.sin(angle) * distance
      const tileX = Math.floor(x)
      const tileY = Math.floor(z)
      // Pieces that spill onto a floor, wall, or shore are dropped rather than nudged.
      if (tileX < 1 || tileY < 1 || tileX >= width - 1 || tileY >= height - 1) continue
      if (taken[tileY][tileX]) continue
      const kind = theme.kinds[pick(random, theme.kinds.length)]
      placements.push({
        kind,
        variant: pick(random, VARIANT_COUNTS[kind]),
        x,
        z,
        rotation: random() * Math.PI * 2,
        scale: 0.8 + random() * 0.4,
      })
    }
  }

  return placements
}

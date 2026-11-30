import { describe, it, expect } from 'vitest'
import { lookFor } from './characters'

describe('lookFor', () => {
  it('gives the named villagers their chosen looks', () => {
    expect(lookFor('villager-1')).toBe('character-female-a')
    expect(lookFor('villager-2')).toBe('character-male-a')
  })

  it('always gives a new villager the same look', () => {
    expect(lookFor('villager-42')).toBe(lookFor('villager-42'))
    expect(lookFor('villager-42').startsWith('character-')).toBe(true)
  })
})

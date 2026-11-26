import { describe, expect, it } from 'vitest'
import { normalizeAccessCode, summarizeCsr } from './partner'

describe('établissements partenaires', () => {
  it('normalise le code d’accès saisi', () => {
    expect(normalizeAccessCode(' campus demo ')).toBe('CAMPUS-DEMO')
    expect(normalizeAccessCode('Campus--Démo!')).toBe('CAMPUS-DEMO')
    expect(normalizeAccessCode('campus_demo')).toBe('CAMPUS-DEMO')
  })

  it('le tableau de bord ne donne que des totaux agrégés', () => {
    const months = [
      { month: '2026-10', exchanges: 4, piecesBackInCirculation: 6, activeMembers: 10 },
      { month: '2026-11', exchanges: 9, piecesBackInCirculation: 12, activeMembers: 20 },
    ]
    expect(summarizeCsr(months, 80)).toEqual({
      exchanges: 13,
      piecesBackInCirculation: 18,
      activeMembers: 20,
      enrolledMembers: 80,
      activeRate: 0.25,
    })
    expect(summarizeCsr([], 0).activeRate).toBeNull()
  })
})

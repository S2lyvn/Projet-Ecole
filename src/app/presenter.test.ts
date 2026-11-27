import { describe, expect, it } from 'vitest'
import { presenterFrom } from './presenter'

describe('presenterFrom', () => {
  it('masque le panneau par défaut', () => {
    expect(presenterFrom('', null)).toBe(false)
    expect(presenterFrom('?from=landing', null)).toBe(false)
  })

  it('affiche le panneau avec ?presentation', () => {
    expect(presenterFrom('?presentation', null)).toBe(true)
    expect(presenterFrom('?from=landing&presentation=1', null)).toBe(true)
  })

  it('garde le choix de l’onglet quand l’adresse ne dit rien', () => {
    expect(presenterFrom('', '1')).toBe(true)
    expect(presenterFrom('', '0')).toBe(false)
  })

  it('?presentation=0 désactive même si l’onglet l’avait activé', () => {
    expect(presenterFrom('?presentation=0', '1')).toBe(false)
  })
})

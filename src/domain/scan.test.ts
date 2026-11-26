import { describe, expect, it } from 'vitest'
import { countValidPieces, isCompletePiece, isDistinctValidPiece, scanProgress } from './scan'
import type { Garment } from './types'

type Piece = Pick<Garment, 'id' | 'name' | 'category' | 'color' | 'photoPath' | 'status'>

function piece(id: string, overrides: Partial<Piece> = {}): Piece {
  return { id, name: `Pièce ${id}`, category: 'tee', color: '#123456', photoPath: `exemple/${id}`, status: 'active', ...overrides }
}

describe('numérisation de l’armoire (simulation)', () => {
  it('une pièce valide a une photo, une catégorie et une couleur, et est encore dans l’armoire', () => {
    expect(isCompletePiece(piece('a'))).toBe(true)
    expect(isCompletePiece(piece('a', { photoPath: null }))).toBe(false)
    expect(isCompletePiece(piece('a', { color: null }))).toBe(false)
    expect(isCompletePiece(piece('a', { status: 'donated' }))).toBe(false)
  })

  it('un doublon (même nom, catégorie et couleur, accents et casse ignorés) ne compte pas', () => {
    const first = piece('a', { name: 'Robe d’été' })
    const copy = piece('b', { name: '  ROBE D’ÉTÉ ' })
    expect(isDistinctValidPiece(copy, [first])).toBe(false)
    expect(isDistinctValidPiece(piece('c', { name: 'Robe d’été', color: '#000000' }), [first])).toBe(true)
    expect(countValidPieces([first, copy, piece('c')])).toBe(2)
  })

  it('la jauge vise 35 (jeton) puis 50 (bilan)', () => {
    const pieces = (n: number) => Array.from({ length: n }, (_, i) => piece(`p${i}`))
    expect(scanProgress(pieces(17))).toMatchObject({ valid: 17, next: 35, toNext: 18, tokenReached: false })
    expect(scanProgress(pieces(35))).toMatchObject({ next: 50, toNext: 15, tokenReached: true, reportReached: false })
    expect(scanProgress(pieces(52))).toMatchObject({ next: null, toNext: 0, reportReached: true, ratio: 1 })
    expect(scanProgress([...pieces(3), piece('x', { photoPath: null })]).ignored).toBe(1)
  })
})

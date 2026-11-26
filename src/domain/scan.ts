// Numérisation de l'Armoire : pièces « valides » et jauge des paliers (business model du 26 novembre 2026).
// SIMULATION CÔTÉ DÉMO : isDistinctValidPiece compare seulement des champs (nom, catégorie, couleur). La vraie
// détection des doublons (comparaison des photos par IA) sera faite côté serveur ; ne jamais s'y fier pour autoriser.
import { REPORT_MILESTONE, SCAN_MILESTONE } from './tokens'
import type { Garment } from './types'

type PieceFields = Pick<Garment, 'id' | 'name' | 'category' | 'color' | 'photoPath' | 'status'>

/** Empreinte grossière d'une pièce, en attendant la comparaison des photos côté serveur. */
function fingerprint(piece: PieceFields): string {
  const name = piece.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
  return `${piece.category}|${(piece.color ?? '').toLowerCase()}|${name}`
}

/** Pièce complète : photo, catégorie et couleur renseignées, encore dans l'armoire. */
export function isCompletePiece(piece: PieceFields): boolean {
  return piece.status === 'active' && piece.photoPath !== null && piece.color !== null && piece.category !== undefined
}

/**
 * Pièce valide = complète ET distincte des pièces valides ajoutées avant elle (simulation, voir l'en-tête).
 * « before » : les pièces de l'armoire qui précèdent celle-ci dans l'ordre d'ajout.
 */
export function isDistinctValidPiece(piece: PieceFields, before: readonly PieceFields[]): boolean {
  if (!isCompletePiece(piece)) return false
  const print = fingerprint(piece)
  return !before.some((other) => other.id !== piece.id && isCompletePiece(other) && fingerprint(other) === print)
}

/** Nombre de pièces valides de l'armoire, dans l'ordre d'ajout. */
export function countValidPieces(garments: readonly PieceFields[]): number {
  return garments.filter((g, index) => isDistinctValidPiece(g, garments.slice(0, index))).length
}

export interface ScanProgress {
  valid: number
  /** Pièces de l'armoire qui ne comptent pas (sans photo, sans couleur ou en double). */
  ignored: number
  tokenMilestone: number
  reportMilestone: number
  tokenReached: boolean
  reportReached: boolean
  /** Prochain palier à atteindre, ou null quand les deux sont atteints. */
  next: number | null
  /** Pièces manquantes pour le prochain palier. */
  toNext: number
  /** Remplissage de la jauge, de 0 à 1 (le palier du bilan est le bout de la jauge). */
  ratio: number
}

export function scanProgress(garments: readonly PieceFields[]): ScanProgress {
  const active = garments.filter((g) => g.status === 'active')
  const valid = countValidPieces(garments)
  const tokenReached = valid >= SCAN_MILESTONE
  const reportReached = valid >= REPORT_MILESTONE
  const next = !tokenReached ? SCAN_MILESTONE : !reportReached ? REPORT_MILESTONE : null
  return {
    valid,
    ignored: Math.max(0, active.length - valid),
    tokenMilestone: SCAN_MILESTONE,
    reportMilestone: REPORT_MILESTONE,
    tokenReached,
    reportReached,
    next,
    toNext: next === null ? 0 : next - valid,
    ratio: Math.min(1, valid / REPORT_MILESTONE),
  }
}

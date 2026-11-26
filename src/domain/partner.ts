// Établissements partenaires (B2B2C, business model du 26 novembre 2026).
// Un membre qui saisit le code d'accès de son établissement rejoint son cercle privé : la licence annuelle,
// à prix fixe selon la taille de l'établissement, couvre tous les membres (pas de quota, pas d'abonnement individuel).
// Aucun montant n'est affiché : le barème n'existe pas encore.
import type { IsoDate } from './types'

export const ESTABLISHMENT_SIZES = ['small', 'medium', 'large'] as const
export type EstablishmentSize = (typeof ESTABLISHMENT_SIZES)[number]

export interface PartnerCircle {
  code: string
  name: string
  size: EstablishmentSize
  /** Lieu de rendez-vous suggéré : le point d'échange physique de l'établissement. */
  exchangePoint: string
  joinedOn: IsoDate
}

/** Code saisi : majuscules, sans espaces ni tirets superflus (« campus demo » = « CAMPUS-DEMO »). */
export function normalizeAccessCode(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Mois du tableau de bord RSE : chiffres agrégés seulement, jamais de donnée individuelle. */
export interface CsrMonth {
  /** « AAAA-MM » */
  month: string
  exchanges: number
  piecesBackInCirculation: number
  activeMembers: number
}

export interface CsrSummary {
  exchanges: number
  piecesBackInCirculation: number
  /** Membres actifs du dernier mois. */
  activeMembers: number
  enrolledMembers: number
  /** Membres actifs / inscrits sur le dernier mois, de 0 à 1 ; null sans inscrits. */
  activeRate: number | null
}

/**
 * Totaux du tableau de bord. Pas d'équivalent en kg ou en CO₂ : il faudra des coefficients sourcés
 * (ADEME, Base Empreinte) avant d'en afficher un.
 */
export function summarizeCsr(months: readonly CsrMonth[], enrolledMembers: number): CsrSummary {
  const last = months.at(-1)
  const activeMembers = last?.activeMembers ?? 0
  return {
    exchanges: months.reduce((sum, m) => sum + m.exchanges, 0),
    piecesBackInCirculation: months.reduce((sum, m) => sum + m.piecesBackInCirculation, 0),
    activeMembers,
    enrolledMembers,
    activeRate: enrolledMembers > 0 ? Math.min(1, activeMembers / enrolledMembers) : null,
  }
}

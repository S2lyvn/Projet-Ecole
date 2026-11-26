// DONNÉES D'EXEMPLE (CLAUDE.md, règle 6) : tableau de bord RSE FICTIF d'un établissement partenaire de démonstration.
// Chiffres agrégés inventés pour la maquette : aucun n'est réel, aucun ne concerne une personne.
import type { CsrMonth } from '../domain/partner'
import { addMonths } from '../domain/dates'
import type { IsoDate } from '../domain/types'

/** Membres inscrits du cercle d'exemple. */
export const SAMPLE_ENROLLED_MEMBERS = 120

// Cohérent avec les définitions du tableau de bord : une pièce publiée dans le cercle n'est pas forcément échangée
// (pièces ≥ échanges), et un membre actif a donné ou reçu au moins une pièce dans le mois (≤ 2 par échange).
const SAMPLE_CURVE: Omit<CsrMonth, 'month'>[] = [
  { exchanges: 6, piecesBackInCirculation: 9, activeMembers: 11 },
  { exchanges: 11, piecesBackInCirculation: 15, activeMembers: 19 },
  { exchanges: 9, piecesBackInCirculation: 14, activeMembers: 16 },
  { exchanges: 17, piecesBackInCirculation: 23, activeMembers: 29 },
  { exchanges: 21, piecesBackInCirculation: 30, activeMembers: 36 },
  { exchanges: 26, piecesBackInCirculation: 34, activeMembers: 43 },
]

/** Les 6 derniers mois, le dernier étant le mois en cours. */
export function sampleCsrMonths(today: IsoDate): CsrMonth[] {
  const first = `${today.slice(0, 7)}-01`
  return SAMPLE_CURVE.map((m, i) => ({ ...m, month: addMonths(first, i - (SAMPLE_CURVE.length - 1)).slice(0, 7) }))
}

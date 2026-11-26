// Ce que l'écran doit savoir des jetons et de l'abonnement, calculé à partir de l'instantané du serveur (simulé).
// Pour AFFICHER seulement : le simulateur (data/localSwaps.ts), puis les RPC Supabase, appliquent les règles.
import { ME, claimRecordsOf } from '../domain/swaps'
import { scanProgress } from '../domain/scan'
import type { ScanProgress } from '../domain/scan'
import {
  balanceOf,
  claimPlanOf,
  claimsLeftThisMonth,
  claimsUsedThisMonth,
  frozenTokens,
  heldTokens,
  nextRenewalDate,
  spendableBalance,
} from '../domain/tokens'
import type { ClaimPlan, ScanBonus } from '../domain/tokens'
import type { IsoDate } from '../domain/types'
import { useWardrobe } from './WardrobeProvider'

export interface Membership {
  plan: ClaimPlan
  /** Avantages de l'abonnement (abonné, ou membre d'un établissement partenaire : la licence couvre tout). */
  premium: boolean
  /** Jetons utilisables pour réclamer. */
  spendable: number
  held: number
  frozen: number
  /** Solde du registre (bonus gelé compris). */
  balance: number
  bonus: ScanBonus | null
  /** null : pas de plafond mensuel. */
  claimsLeft: number | null
  renewal: IsoDate
  scan: ScanProgress
}

export function useMembership(): Membership {
  const { data } = useWardrobe()
  const community = data.swaps
  const plan = claimPlanOf({ subscribed: community.subscribed, partner: community.partner !== null })
  const used = claimsUsedThisMonth(claimRecordsOf(community.swaps, ME), data.today)
  return {
    plan,
    premium: plan !== 'free',
    spendable: spendableBalance(community.ledger, community.scanBonus),
    held: heldTokens(community.ledger),
    frozen: frozenTokens(community.scanBonus),
    balance: balanceOf(community.ledger),
    bonus: community.scanBonus,
    claimsLeft: claimsLeftThisMonth(plan, used),
    renewal: nextRenewalDate(data.today),
    scan: scanProgress(data.garments),
  }
}

// Jetons de réclamation de la bourse d'échange (docs/03-communaute-echange.md).
// Règle : tu fournis un habit, tu reçois 1 jeton ; 1 jeton permet de réclamer 1 habit chez n'importe quel membre,
// quand tu veux (pas d'expiration). Le jeton est donné à la remise confirmée, jamais à la mise en ligne.
// Business model du 26 novembre 2026 : sans abonnement, 1 réclamation par mois calendaire (elle coûte quand même
// 1 jeton) ; l'abonnement lève ce plafond mais ne donne ni ne vend aucun jeton. Seule exception à « jeton gagné à la
// remise » : 1 jeton bonus, une fois par compte, quand l'Armoire atteint SCAN_MILESTONE pièces valides.
// Côté client, ces fonctions servent seulement à AFFICHER et à pré-vérifier avant d'appeler le serveur.
// La vraie règle est appliquée côté serveur (fonctions RPC Supabase, étape 4) : ne jamais s'y fier pour autoriser.
import { addDays, addMonths, daysBetween } from './dates'
import type { IsoDate, IsoDateTime, LedgerEntry } from './types'

/** 1 habit fourni = 1 jeton gagné ; 1 habit réclamé = 1 jeton dépensé, quelle que soit la pièce. */
export const TOKENS_PER_GARMENT = 1

/** On commence par donner une pièce : pas de jeton offert. */
export const WELCOME_TOKENS = 0
export const MAX_OPEN_RESERVATIONS = 3
export const RESERVATION_HOURS = 72

/** Réclamations par mois calendaire sans abonnement (à tester avec 2 ou 3). Compté à la réservation. */
export const FREE_CLAIMS_PER_MONTH = 1
/** Pièces valides dans l'Armoire pour le jeton bonus (à comparer plus tard avec 25 et 50). */
export const SCAN_MILESTONE = 35
/** Palier du bilan de l'armoire : pas de jeton. */
export const REPORT_MILESTONE = 50
/** Jetons crédités au palier de numérisation, une seule fois par compte. */
export const SCAN_BONUS_TOKENS = 1
/** À confirmer : retirer la pièce qui a dégelé le bonus avant ce délai le gèle de nouveau. */
export const BONUS_REFREEZE_DAYS = 7

/**
 * Coût d'une pièce en jetons. Le barème 1 / 2 / 3 (léger / standard / premium) n'est PAS validé :
 * la fonction existe pour que le passage soit simple, mais renvoie toujours TOKENS_PER_GARMENT.
 */
export function tokenCostOf(_item: unknown): number {
  return TOKENS_PER_GARMENT
}

/** Valeur d'échange POTENTIELLE de pièces (« ton armoire dormante vaut X jetons ») : rien n'est gagné avant la remise. */
export function potentialTokens(items: readonly unknown[]): number {
  return items.reduce<number>((sum, item) => sum + tokenCostOf(item), 0)
}

const MS_PER_HOUR = 3_600_000

/** Jetons disponibles = somme du registre (hold négatif, release positif : les blocages sont déjà déduits). */
export function balanceOf(entries: LedgerEntry[]): number {
  return entries.reduce((sum, entry) => sum + entry.amount, 0)
}

/** Jetons actuellement bloqués par des réclamations en cours (hold = -1, release = +1). */
export function heldTokens(entries: LedgerEntry[]): number {
  const net = entries
    .filter((entry) => entry.reason === 'hold' || entry.reason === 'release')
    .reduce((sum, entry) => sum + entry.amount, 0)
  return Math.max(0, -net)
}

// ---------- Jeton bonus de numérisation ----------

/** État du jeton bonus, tenu par le serveur (le simulateur aujourd'hui). */
export type ScanBonus =
  | { status: 'frozen'; reason: 'not_published' | 'withdrawn_early'; creditedOn: IsoDate }
  /** Dégelé par la publication de listingId le jour unlockedOn. */
  | { status: 'usable'; creditedOn: IsoDate; listingId: string; unlockedOn: IsoDate }

/** Le bonus a-t-il déjà été crédité sur ce compte ? (motif scan_milestone dans le registre) */
export function hasScanBonus(entries: LedgerEntry[]): boolean {
  return entries.some((entry) => entry.reason === 'scan_milestone')
}

/** Éligible au bonus : palier atteint et jamais crédité. Une seule fois par compte. */
export function isBonusEligible(validPieces: number, entries: LedgerEntry[]): boolean {
  return validPieces >= SCAN_MILESTONE && !hasScanBonus(entries)
}

/** Jetons gelés (inclus dans le registre, mais pas encore utilisables). */
export function frozenTokens(bonus: ScanBonus | null): number {
  return bonus?.status === 'frozen' ? SCAN_BONUS_TOKENS : 0
}

/**
 * Jetons utilisables pour réclamer : solde du registre moins le bonus gelé.
 * Si le bonus a déjà été dépensé puis regelé, le gel porte sur le prochain jeton gagné.
 */
export function spendableBalance(entries: LedgerEntry[], bonus: ScanBonus | null): number {
  return Math.max(0, balanceOf(entries) - frozenTokens(bonus))
}

/** Retrait de la pièce qui a dégelé le bonus : regel si c'est avant BONUS_REFREEZE_DAYS jours. */
export function bonusRefreezes(unlockedOn: IsoDate, withdrawnOn: IsoDate): boolean {
  return daysBetween(unlockedOn, withdrawnOn) < BONUS_REFREEZE_DAYS
}

/** Dernier jour où un retrait regèle le bonus (affichage). */
export function bonusSecuredOn(unlockedOn: IsoDate): IsoDate {
  return addDays(unlockedOn, BONUS_REFREEZE_DAYS)
}

// ---------- Réclamation du mois et abonnement ----------

/** Accès aux réclamations : quota du mois, abonnement simulé, ou licence d'un établissement partenaire. */
export type ClaimPlan = 'free' | 'subscriber' | 'partner'

export function claimPlanOf(input: { subscribed: boolean; partner: boolean }): ClaimPlan {
  if (input.partner) return 'partner'
  return input.subscribed ? 'subscriber' : 'free'
}

/** Mois calendaire « AAAA-MM » d'une date ou d'un horodatage. */
export function monthOf(value: IsoDate | IsoDateTime): string {
  return value.slice(0, 7)
}

/** Une réclamation de l'utilisateur : quand, et si elle a été annulée (annulation ou expiration). */
export interface ClaimRecord {
  reservedAt: IsoDateTime
  cancelled: boolean
}

/** Réclamations comptées ce mois : faites ce mois-ci, sans celles annulées ou expirées (quota rendu). */
export function claimsUsedThisMonth(claims: readonly ClaimRecord[], today: IsoDate): number {
  const month = monthOf(today)
  return claims.filter((c) => !c.cancelled && monthOf(c.reservedAt) === month).length
}

/** Réclamations restantes ce mois, ou null quand il n'y a pas de plafond (abonné ou membre partenaire). */
export function claimsLeftThisMonth(plan: ClaimPlan, used: number, quota = FREE_CLAIMS_PER_MONTH): number | null {
  if (plan !== 'free') return null
  return Math.max(0, quota - used)
}

/** Renouvellement du quota : le 1er du mois suivant. */
export function nextRenewalDate(today: IsoDate): IsoDate {
  return addMonths(`${monthOf(today)}-01`, 1)
}

// ---------- Pré-vérification d'une réclamation ----------

export type ReserveRefusal =
  | 'not_adult'
  | 'own_listing'
  | 'too_many_reservations'
  | 'insufficient_tokens'
  | 'bonus_frozen'
  | 'monthly_quota_reached'

export interface ReserveCheck {
  isAdult: boolean
  isOwner: boolean
  openReservations: number
  /** Jetons utilisables (bloqués et gelés déjà déduits). */
  balance: number
  cost: number
  /** Jetons gelés (bonus pas encore dégelé) : sert seulement à choisir le bon message. */
  frozen?: number
  /** Réclamations restantes ce mois ; null = pas de plafond mensuel. */
  claimsLeft?: number | null
}

/**
 * Pré-vérification d'une réservation, dans l'ordre : âge, propriétaire, réservations en cours, solde, quota du mois.
 * Le solde passe avant le quota : sans jeton, proposer l'abonnement serait trompeur (il ne donne pas de jeton).
 * Les comparaisons échouent par défaut : un nombre invalide (NaN) entraîne un refus.
 */
export function canReserve(input: ReserveCheck): { ok: true } | { ok: false; reason: ReserveRefusal } {
  if (!input.isAdult) return { ok: false, reason: 'not_adult' }
  if (input.isOwner) return { ok: false, reason: 'own_listing' }
  if (!(input.openReservations < MAX_OPEN_RESERVATIONS)) return { ok: false, reason: 'too_many_reservations' }
  if (!(input.balance >= input.cost)) {
    return { ok: false, reason: (input.frozen ?? 0) > 0 ? 'bonus_frozen' : 'insufficient_tokens' }
  }
  const left = input.claimsLeft ?? null
  if (left !== null && !(left > 0)) return { ok: false, reason: 'monthly_quota_reached' }
  return { ok: true }
}

export const RESERVE_REFUSAL_MESSAGES: Record<ReserveRefusal, string> = {
  not_adult: 'La bourse est ouverte aux 18 ans et plus pour le moment.',
  own_listing: 'C’est ta propre annonce : elle attend quelqu’un d’autre.',
  too_many_reservations: `Tu as déjà ${MAX_OPEN_RESERVATIONS} réservations en cours. Termine ou annule l’une d’elles pour en faire une autre.`,
  insufficient_tokens:
    'Il te faut un jeton. Donne une pièce : tu en gagnes un à la remise. Ou scanne ton armoire : un jeton bonus t’attend à 35 pièces.',
  bonus_frozen: 'Ton jeton bonus est gelé : publie une pièce à l’échange pour le débloquer.',
  monthly_quota_reached:
    'Ta réclamation du mois est utilisée. La prochaine arrive le 1er du mois prochain ; l’abonnement permet de réclamer plus souvent.',
}

/** Sans jeton, quand le bonus a déjà été reçu : on ne promet plus de jeton bonus. */
export const INSUFFICIENT_AFTER_BONUS_MESSAGE = 'Il te faut un jeton. Donne une pièce : tu en gagnes un à la remise.'
export const INSUFFICIENT_AFTER_BONUS_MESSAGE_EN = 'You need a token. Give a piece: you earn one at handover.'

export const RESERVE_REFUSAL_MESSAGES_EN: Record<ReserveRefusal, string> = {
  not_adult: 'The exchange is open to people aged 18 and over for now.',
  own_listing: 'This is your own listing: it is waiting for someone else.',
  too_many_reservations: `You already have ${MAX_OPEN_RESERVATIONS} reservations in progress. Finish or cancel one to make another.`,
  insufficient_tokens:
    'You need a token. Give a piece: you earn one at handover. Or scan your wardrobe: a bonus token awaits at 35 pieces.',
  bonus_frozen: 'Your bonus token is frozen: list a piece to swap to unlock it.',
  monthly_quota_reached:
    'You’ve already made this month’s claim. The next one arrives on the 1st of next month; the subscription lets you claim more often.',
}

// Un horodatage doit porter son fuseau (Z ou ±hh:mm, comme un timestamptz Supabase) :
// sinon Date.parse le lirait à l'heure locale de l'appareil.
const WITH_TIMEZONE = /(Z|[+-]\d{2}:\d{2})$/

function toMs(value: IsoDateTime): number {
  const ms = WITH_TIMEZONE.test(value) ? Date.parse(value) : Number.NaN
  if (Number.isNaN(ms)) throw new Error(`Horodatage invalide : « ${value} »`)
  return ms
}

/** Fin de la réservation : 72 h après sa création. */
export function reservationExpiresAt(reservedAt: IsoDateTime): IsoDateTime {
  return new Date(toMs(reservedAt) + RESERVATION_HOURS * MS_PER_HOUR).toISOString()
}

/** Expirée dès que « now » atteint l'échéance (72 h pile comprises). */
export function isReservationExpired(reservedAt: IsoDateTime, now: IsoDateTime): boolean {
  return toMs(now) >= toMs(reservationExpiresAt(reservedAt))
}

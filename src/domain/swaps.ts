// Bourse d'échange entre membres (docs/03-communaute-echange.md) : types et règles d'affichage.
// Les écritures (réclamer, remettre, jetons) sont faites par le « serveur » : le simulateur local aujourd'hui,
// les fonctions RPC Supabase à l'étape 4. Rien ici ne modifie un solde.
import type { ClaimRecord } from './tokens'
import type { Agreement, GarmentCategory, IsoDateTime, ItemCondition } from './types'

/** Identifiant de l'utilisateur de l'appli dans la bourse. */
export const ME = 'me'

export interface Member {
  id: string
  displayName: string
  neighborhood: string
  /** Note moyenne sur 5, ou null sans avis. */
  rating: number | null
  swapsCount: number
  memberSince: string
}

/** Fiche de la pièce telle qu'elle voyage avec l'annonce : elle arrive remplie chez le receveur. */
export interface ListingItem {
  name: string
  category: GarmentCategory
  color: string | null
  size: string | null
  brand: string | null
  agreement: Agreement
}

export const LISTING_STATUSES = ['open', 'reserved', 'completed', 'cancelled', 'expired'] as const
export type ListingStatus = (typeof LISTING_STATUSES)[number]

export interface SwapListing {
  id: string
  ownerId: string
  /** Pièce du dressing de l'utilisateur quand c'est son annonce ; null pour les autres membres. */
  garmentId: string | null
  item: ListingItem
  condition: ItemCondition
  note: string | null
  city: string
  /** Cercle privé, ou null pour la ville. */
  circle: string | null
  status: ListingStatus
  createdAt: IsoDateTime
}

export const SWAP_STATUSES = ['reserved', 'scheduled', 'completed', 'cancelled', 'no_show', 'refused'] as const
export type SwapStatus = (typeof SWAP_STATUSES)[number]

export interface SwapMessage {
  senderId: string
  body: string
  createdAt: IsoDateTime
}

export interface Swap {
  id: string
  listingId: string
  giverId: string
  receiverId: string
  status: SwapStatus
  meetingPlace: string | null
  /** Créneau choisi (« Demain, 18 h ») ; meeting_at en base à l'étape 4. */
  meetingSlot: string | null
  /** Contenu du QR code de remise (12 caractères). */
  handoverCode: string
  reservedAt: IsoDateTime
  expiresAt: IsoDateTime
  completedAt: IsoDateTime | null
  messages: SwapMessage[]
  /** Note laissée par l'utilisateur après la remise, 1 à 5. */
  myRating: number | null
}

export interface MySizes {
  top: string
  bottom: string
  shoes: string
}

/** Lieux publics suggérés pour la remise : jamais d'adresse personnelle (docs/03). */
export const MEETING_PLACES = [
  'Campus des Cézeaux, hall de la bibliothèque',
  'Place de Jaude, devant la statue de Vercingétorix',
  'Médiathèque de Jaude, entrée principale',
  'Gare de Clermont-Ferrand, hall d’accueil',
  'Clermont School of Business, accueil',
] as const

export const MEETING_SLOTS = ['Demain, 12 h 30', 'Demain, 18 h', 'Après-demain, 12 h 30', 'Samedi, 11 h'] as const

export const SWAP_STATUS_LABELS: Record<SwapStatus, string> = {
  reserved: 'Réservée',
  scheduled: 'Rendez-vous fixé',
  completed: 'Remise faite',
  cancelled: 'Annulé',
  no_show: 'Absence signalée',
  refused: 'Refusée à la remise',
}

/** Échange encore en cours (jeton bloqué côté receveur). */
export function isSwapOpen(swap: Pick<Swap, 'status'>): boolean {
  return swap.status === 'reserved' || swap.status === 'scheduled'
}

/** Réservations en cours de l'utilisateur comme receveur (limite de 3, docs/03). */
export function openReservationsOf(swaps: readonly Swap[], memberId: string): number {
  return swaps.filter((s) => s.receiverId === memberId && isSwapOpen(s)).length
}

/** Réclamations faites par un membre, pour le quota du mois : annulées et expirées rendent le quota. */
export function claimRecordsOf(swaps: readonly Swap[], memberId: string): ClaimRecord[] {
  return swaps
    .filter((s) => s.receiverId === memberId)
    .map((s) => ({ reservedAt: s.reservedAt, cancelled: s.status === 'cancelled' || s.status === 'refused' }))
}

/** Rôle de l'utilisateur dans un échange. */
export function swapRole(swap: Pick<Swap, 'giverId'>, memberId: string): 'giver' | 'receiver' {
  return swap.giverId === memberId ? 'giver' : 'receiver'
}

/** Taille du profil à comparer selon la catégorie de la pièce. */
export function sizeFor(category: GarmentCategory, sizes: MySizes): string | null {
  switch (category) {
    case 'tee':
    case 'long':
    case 'dress':
    case 'outerwear':
      return sizes.top
    case 'pants':
      return sizes.bottom
    case 'shoes':
      return sizes.shoes
    case 'other':
      return null
  }
}

/** La pièce est-elle à ma taille ? Taille absente ou catégorie sans taille : on la montre. */
export function fitsMySizes(item: Pick<ListingItem, 'category' | 'size'>, sizes: MySizes): boolean {
  const mine = sizeFor(item.category, sizes)
  if (mine === null || item.size === null) return true
  return item.size.trim().toLowerCase() === mine.trim().toLowerCase()
}

export type ListingCategoryFilter = 'all' | 'tops' | 'bottoms' | 'dress' | 'shoes' | 'outerwear'

const FILTER_CATEGORIES: Record<Exclude<ListingCategoryFilter, 'all'>, readonly GarmentCategory[]> = {
  tops: ['tee', 'long'],
  bottoms: ['pants'],
  dress: ['dress'],
  shoes: ['shoes'],
  outerwear: ['outerwear'],
}

/** Annonces visibles dans la Bourse : ouvertes, d'autres membres, filtrées par catégorie et taille. */
export function filterListings(
  listings: readonly SwapListing[],
  filters: { category: ListingCategoryFilter; mySizesOnly: boolean; sizes: MySizes; memberId: string },
): SwapListing[] {
  return listings.filter((l) => {
    if (l.status !== 'open' || l.ownerId === filters.memberId) return false
    if (filters.category !== 'all' && !FILTER_CATEGORIES[filters.category].includes(l.item.category)) return false
    return !filters.mySizesOnly || fitsMySizes(l.item, filters.sizes)
  })
}

/** Annonce ouverte ou réservée pour une pièce du dressing (une seule à la fois, index unique de docs/04). */
export function activeListingFor(listings: readonly SwapListing[], garmentId: string): SwapListing | null {
  return listings.find((l) => l.garmentId === garmentId && (l.status === 'open' || l.status === 'reserved')) ?? null
}

/** Pièces du dressing actuellement dans la bourse (annonce ouverte ou réservée). */
export function listedGarmentIds(listings: readonly SwapListing[]): Set<string> {
  const ids = new Set<string>()
  for (const l of listings) {
    if (l.garmentId !== null && (l.status === 'open' || l.status === 'reserved')) ids.add(l.garmentId)
  }
  return ids
}

/** Code de remise à 12 caractères hexadécimaux, déterministe (le serveur le tirera au hasard, docs/04). */
export function handoverCodeFor(seed: string): string {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (let i = 0; i < seed.length; i++) {
    a = Math.imul(a ^ seed.charCodeAt(i), 0x01000193) >>> 0
    b = Math.imul(b + seed.charCodeAt(i), 0x5bd1e995) >>> 0
  }
  return (a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0')).slice(0, 12).toUpperCase()
}

// --- Localisation : quartier seulement, jamais de GPS (CLAUDE.md, règle 5) ---

/**
 * Quartiers de la démo et position approximative de leur centre, en km par rapport à Jaude (est, nord).
 * DONNÉES D'EXEMPLE : ordres de grandeur pour la démonstration, pas des mesures.
 */
export const NEIGHBORHOODS: Record<string, { x: number; y: number }> = {
  Jaude: { x: 0, y: 0 },
  'Saint-Jacques': { x: 0.8, y: -1.3 },
  'Les Cézeaux': { x: 1.6, y: -3.2 },
  Montferrand: { x: 2.3, y: 2.4 },
  Chamalières: { x: -2.1, y: 0.3 },
  'La Gauthière': { x: 0.9, y: 2.9 },
}

export const NEIGHBORHOOD_NAMES = Object.keys(NEIGHBORHOODS)

/** Rayons proposés dans la Bourse ; null = toute la ville. */
export const DISTANCE_FILTERS = [1, 3, 5, null] as const
export type DistanceFilter = (typeof DISTANCE_FILTERS)[number]

/**
 * Distance approximative entre deux quartiers, arrondie au demi-kilomètre (0 dans le même quartier).
 * null si un quartier est inconnu : on ne devine jamais une position.
 */
export function neighborhoodDistanceKm(from: string, to: string): number | null {
  const a = NEIGHBORHOODS[from]
  const b = NEIGHBORHOODS[to]
  if (!a || !b) return null
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 2) / 2
}

/** « Ton quartier », « ~1,5 km » : jamais plus précis que le demi-kilomètre. */
export function formatDistance(km: number | null): string {
  if (km === null) return 'Distance inconnue'
  if (km === 0) return 'Ton quartier'
  return `~${km.toLocaleString('fr-FR')} km`
}

export interface NearbyListing {
  listing: SwapListing
  distanceKm: number | null
}

/**
 * Annonces dans le rayon choisi autour de mon quartier, les plus proches d'abord.
 * Rayon null : toute la ville (distance inconnue en dernier). Avec un rayon, une distance inconnue est exclue.
 */
export function listingsNear(
  listings: readonly SwapListing[],
  members: readonly Member[],
  myNeighborhood: string,
  maxKm: DistanceFilter,
): NearbyListing[] {
  const neighborhoods = new Map(members.map((m) => [m.id, m.neighborhood]))
  return listings
    .map((listing) => {
      const theirs = neighborhoods.get(listing.ownerId)
      return { listing, distanceKm: theirs === undefined ? null : neighborhoodDistanceKm(myNeighborhood, theirs) }
    })
    .filter(({ distanceKm }) => maxKm === null || (distanceKm !== null && distanceKm <= maxKm))
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
}

// --- Carte : les personnes et leurs pièces, regroupées par quartier ---

export interface NeighborhoodPerson {
  member: Member
  listings: SwapListing[]
}

export interface NeighborhoodGroup {
  neighborhood: string
  /** Distance approximative depuis mon quartier, ou null si inconnue. */
  distanceKm: number | null
  people: NeighborhoodPerson[]
  /** Nombre de pièces disponibles dans le quartier. */
  count: number
}

/**
 * Regroupe des annonces (déjà filtrées par rayon) par quartier du donneur, puis par personne.
 * Les quartiers sont triés du plus proche au plus lointain, les personnes par prénom : l'ordre est stable.
 */
export function groupByNeighborhood(nearby: readonly NearbyListing[], members: readonly Member[]): NeighborhoodGroup[] {
  const byId = new Map(members.map((m) => [m.id, m]))
  const groups = new Map<string, NeighborhoodGroup>()
  for (const { listing, distanceKm } of nearby) {
    const member = byId.get(listing.ownerId)
    if (!member) continue
    let group = groups.get(member.neighborhood)
    if (!group) {
      group = { neighborhood: member.neighborhood, distanceKm, people: [], count: 0 }
      groups.set(member.neighborhood, group)
    }
    let person = group.people.find((p) => p.member.id === member.id)
    if (!person) {
      person = { member, listings: [] }
      group.people.push(person)
    }
    person.listings.push(listing)
    group.count += 1
  }
  const result = [...groups.values()]
  for (const g of result) g.people.sort((a, b) => a.member.displayName.localeCompare(b.member.displayName, 'fr'))
  return result.sort(
    (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) || a.neighborhood.localeCompare(b.neighborhood, 'fr'),
  )
}

/** Un quartier est dans le rayon choisi (null = toute la ville) ; position inconnue : hors rayon. */
export function isWithinRadius(mine: string, other: string, maxKm: DistanceFilter): boolean {
  if (maxKm === null) return true
  const km = neighborhoodDistanceKm(mine, other)
  return km !== null && km <= maxKm
}

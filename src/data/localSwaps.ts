// Simulateur de la bourse d'échange : joue le rôle du serveur (fonctions RPC de docs/04-donnees.md).
// Chaque fonction prend l'état et renvoie le nouvel état, sans rien modifier en place. C'est ici, et seulement ici,
// que le registre des jetons change : les écrans passent par SwapRepository (CLAUDE.md, règle 4).
import { normalizeAccessCode } from '../domain/partner'
import type { PartnerCircle } from '../domain/partner'
import { countValidPieces, isDistinctValidPiece } from '../domain/scan'
import {
  RESERVE_REFUSAL_MESSAGES,
  SCAN_BONUS_TOKENS,
  TOKENS_PER_GARMENT,
  bonusRefreezes,
  canReserve,
  claimPlanOf,
  claimsLeftThisMonth,
  claimsUsedThisMonth,
  frozenTokens,
  isBonusEligible,
  reservationExpiresAt,
  spendableBalance,
  tokenCostOf,
} from '../domain/tokens'
import type { ScanBonus } from '../domain/tokens'
import { ME, activeListingFor, claimRecordsOf, handoverCodeFor, isSwapOpen, openReservationsOf } from '../domain/swaps'
import type { Swap, SwapListing } from '../domain/swaps'
import type { Garment, IsoDate, LedgerEntry } from '../domain/types'
import { LISTING_NOT_FOUND_MESSAGE, NOT_FOUND_MESSAGE, SWAP_NOT_FOUND_MESSAGE } from './repository'
import type { PublishListingInput } from './repository'
import { DEMO_PARTNER_CODES, SIMULATED_REPLIES, stamp } from './sampleCommunity'
import type { CommunityState } from './sampleCommunity'

export interface SwapWorld {
  community: CommunityState
  garments: Garment[]
  today: IsoDate
}

type Change<T> = { world: SwapWorld; value: T }

/** Fait avancer l'horloge simulée de quelques minutes et renvoie l'horodatage. */
/** Dernière minute de la journée simulée (les horodatages partent de 9 h UTC) : l'horloge ne passe jamais au lendemain. */
const LAST_MINUTE_OF_DAY = 14 * 60 + 59

function tick(world: SwapWorld, minutes = 1): { world: SwapWorld; at: string } {
  // Bornée : sinon des centaines d'actions dans la journée horodateraient le lendemain (et le mois suivant pour le quota).
  const clock = Math.min(world.community.clock + minutes, LAST_MINUTE_OF_DAY)
  return { world: { ...world, community: { ...world.community, clock } }, at: stamp(world.today, clock) }
}

function nextId(world: SwapWorld, prefix: string): { world: SwapWorld; id: string } {
  const n = world.community.nextNumber
  return { world: { ...world, community: { ...world.community, nextNumber: n + 1 } }, id: `${prefix}${n}` }
}

function findListing(world: SwapWorld, id: string): SwapListing {
  const listing = world.community.listings.find((l) => l.id === id)
  if (!listing) throw new Error(LISTING_NOT_FOUND_MESSAGE)
  return listing
}

function findSwap(world: SwapWorld, id: string): Swap {
  const swap = world.community.swaps.find((s) => s.id === id)
  if (!swap) throw new Error(SWAP_NOT_FOUND_MESSAGE)
  return swap
}

function withListing(world: SwapWorld, listing: SwapListing): SwapWorld {
  const listings = world.community.listings.map((l) => (l.id === listing.id ? listing : l))
  return { ...world, community: { ...world.community, listings } }
}

function withSwap(world: SwapWorld, swap: Swap): SwapWorld {
  const exists = world.community.swaps.some((s) => s.id === swap.id)
  const swaps = exists ? world.community.swaps.map((s) => (s.id === swap.id ? swap : s)) : [...world.community.swaps, swap]
  return { ...world, community: { ...world.community, swaps } }
}

/** Écriture dans le registre de l'utilisateur. Les autres membres n'ont pas de registre dans la simulation. */
function addLedger(world: SwapWorld, entries: Omit<LedgerEntry, 'createdAt'>[], at: string): SwapWorld {
  const ledger = [...world.community.ledger, ...entries.map((e) => ({ ...e, createdAt: at }))]
  return { ...world, community: { ...world.community, ledger } }
}

function assertOpen(swap: Swap): void {
  if (!isSwapOpen(swap)) throw new Error('Cet échange est déjà terminé.')
}

export function publishListing(world: SwapWorld, input: PublishListingInput): Change<SwapListing> {
  const garment = world.garments.find((g) => g.id === input.garmentId)
  if (!garment) throw new Error(NOT_FOUND_MESSAGE)
  if (garment.status !== 'active') throw new Error('Cette pièce n’est plus dans ton dressing.')
  if (activeListingFor(world.community.listings, garment.id)) throw new Error('Cette pièce est déjà proposée à l’échange.')
  if (!world.community.rulesAccepted) throw new Error('Accepte d’abord les règles de la communauté.')
  assertCircleAccess(world, input.circle)
  const note = input.note?.trim() || null
  let w = world
  const idResult = nextId(w, 'l-me-')
  w = idResult.world
  const time = tick(w)
  w = time.world
  const listing: SwapListing = {
    id: idResult.id,
    ownerId: ME,
    garmentId: garment.id,
    item: {
      name: garment.name,
      category: garment.category,
      color: garment.color,
      size: garment.size,
      brand: garment.brand,
      agreement: garment.agreement,
    },
    condition: input.condition,
    note,
    city: w.community.city,
    circle: input.circle,
    status: 'open',
    createdAt: time.at,
  }
  w = { ...w, community: { ...w.community, listings: [...w.community.listings, listing] } }
  // Première pièce valide publiée : le jeton bonus gelé devient utilisable.
  if (w.community.scanBonus?.status === 'frozen' && isValidGarment(w, garment)) {
    w = withBonus(w, { status: 'usable', creditedOn: w.community.scanBonus.creditedOn, listingId: listing.id, unlockedOn: w.today })
  }
  return { world: w, value: listing }
}

function withBonus(world: SwapWorld, scanBonus: ScanBonus | null): SwapWorld {
  return { ...world, community: { ...world.community, scanBonus } }
}

/** Pièce valide au sens du bonus (simulation de la détection des doublons, voir domain/scan.ts). */
function isValidGarment(world: SwapWorld, garment: Garment): boolean {
  const index = world.garments.findIndex((g) => g.id === garment.id)
  return isDistinctValidPiece(garment, world.garments.slice(0, Math.max(0, index)))
}

/** Annonce de l'utilisateur encore en jeu (ouverte ou réservée) sur une pièce valide, hors « exceptId ». */
function otherActiveValidListing(world: SwapWorld, exceptId: string): SwapListing | undefined {
  return world.community.listings.find((l) => {
    if (l.ownerId !== ME || l.id === exceptId || l.garmentId === null) return false
    if (l.status !== 'open' && l.status !== 'reserved') return false
    const garment = world.garments.find((g) => g.id === l.garmentId)
    return garment !== undefined && isValidGarment(world, garment)
  })
}

/**
 * Annonce retirée (par l'utilisateur ou parce que la pièce a quitté l'armoire) : si c'est celle qui a dégelé
 * le bonus, et moins de BONUS_REFREEZE_DAYS jours après, le bonus est de nouveau gelé. Une autre annonce
 * valide encore en jeu reprend le rôle (le délai repart de zéro).
 */
function afterListingWithdrawn(world: SwapWorld, listingId: string): SwapWorld {
  const bonus = world.community.scanBonus
  if (bonus?.status !== 'usable' || bonus.listingId !== listingId) return world
  if (!bonusRefreezes(bonus.unlockedOn, world.today)) return world
  const other = otherActiveValidListing(world, listingId)
  return withBonus(
    world,
    other
      ? { ...bonus, listingId: other.id, unlockedOn: world.today }
      : { status: 'frozen', reason: 'withdrawn_early', creditedOn: bonus.creditedOn },
  )
}

/**
 * Palier de numérisation : 1 jeton bonus (motif scan_milestone), une seule fois par compte, gelé tant
 * qu'aucune pièce valide n'est publiée à l'échange. Appelé après chaque ajout de pièce.
 */
export function checkScanMilestone(world: SwapWorld): Change<boolean> {
  if (!isBonusEligible(countValidPieces(world.garments), world.community.ledger)) return { world, value: false }
  const time = tick(world)
  let w = addLedger(time.world, [{ amount: SCAN_BONUS_TOKENS, reason: 'scan_milestone', swapId: null }], time.at)
  const published = otherActiveValidListing(w, '')
  w = withBonus(
    w,
    published
      ? { status: 'usable', creditedOn: w.today, listingId: published.id, unlockedOn: w.today }
      : { status: 'frozen', reason: 'not_published', creditedOn: w.today },
  )
  return { world: w, value: true }
}

export const UNKNOWN_PARTNER_CODE_MESSAGE = 'Ce code ne correspond à aucun établissement partenaire.'

/** Code d'accès d'un établissement partenaire : le membre rejoint son cercle privé (licence, pas de quota). */
export function joinPartnerCircle(world: SwapWorld, rawCode: string): Change<PartnerCircle> {
  const code = normalizeAccessCode(rawCode)
  if (code === '') throw new Error('Saisis le code donné par ton établissement.')
  const found = DEMO_PARTNER_CODES.find((p) => p.code === code)
  if (!found) throw new Error(UNKNOWN_PARTNER_CODE_MESSAGE)
  const partner: PartnerCircle = { ...found, joinedOn: world.today }
  return { world: { ...world, community: { ...world.community, partner } }, value: partner }
}

/** Quitter le cercle : refusé tant qu'un échange du cercle est en cours ; mes annonces encore ouvertes du cercle sont retirées. */
export function leavePartnerCircle(world: SwapWorld): SwapWorld {
  const name = world.community.partner?.name
  if (!name) return world
  const circleListings = new Set(world.community.listings.filter((l) => l.circle === name).map((l) => l.id))
  const ongoing = world.community.swaps.some(
    (s) => isSwapOpen(s) && circleListings.has(s.listingId) && (s.giverId === ME || s.receiverId === ME),
  )
  if (ongoing) throw new Error('Termine ou annule d’abord tes échanges en cours dans ce cercle.')
  let w = world
  for (const l of world.community.listings) {
    if (l.ownerId === ME && l.circle === name && l.status === 'open') {
      w = afterListingWithdrawn(withListing(w, { ...l, status: 'cancelled' }), l.id)
    }
  }
  return { ...w, community: { ...w.community, partner: null } }
}

/** Annonce d'un cercle d'établissement : réservée à ses membres (contrôle du « serveur », pas seulement de l'affichage). */
function assertCircleAccess(world: SwapWorld, circle: string | null): void {
  if (circle === null) return
  const isPartnerCircle = DEMO_PARTNER_CODES.some((p) => p.name === circle)
  if (isPartnerCircle && world.community.partner?.name !== circle) {
    throw new Error('Cette pièce est réservée aux membres du cercle de son établissement.')
  }
}

export function setSubscribed(world: SwapWorld, subscribed: boolean): SwapWorld {
  return { ...world, community: { ...world.community, subscribed } }
}

export function withdrawListing(world: SwapWorld, listingId: string): SwapWorld {
  const listing = findListing(world, listingId)
  if (listing.ownerId !== ME) throw new Error('Ce n’est pas ton annonce.')
  if (listing.status !== 'open') throw new Error('Cette annonce est réservée : annule d’abord l’échange.')
  return afterListingWithdrawn(withListing(world, { ...listing, status: 'cancelled' }), listing.id)
}

/** Réclamations restantes ce mois pour l'utilisateur (null = pas de plafond). */
export function claimsLeft(world: SwapWorld): number | null {
  const { community } = world
  const plan = claimPlanOf({ subscribed: community.subscribed, partner: community.partner !== null })
  return claimsLeftThisMonth(plan, claimsUsedThisMonth(claimRecordsOf(community.swaps, ME), world.today))
}

/** reserve_listing : contrôles (dont le quota du mois, compté ici), blocage d'1 jeton, annonce réservée. */
export function reserveListing(world: SwapWorld, listingId: string, receiverId = ME): Change<Swap> {
  const listing = findListing(world, listingId)
  if (listing.status !== 'open') throw new Error('Cette pièce vient d’être réservée par quelqu’un d’autre.')
  if (receiverId === ME) assertCircleAccess(world, listing.circle)
  if (receiverId === ME) {
    const check = canReserve({
      isAdult: world.community.isAdult,
      isOwner: listing.ownerId === ME,
      openReservations: openReservationsOf(world.community.swaps, ME),
      balance: spendableBalance(world.community.ledger, world.community.scanBonus),
      cost: tokenCostOf(listing.item),
      frozen: frozenTokens(world.community.scanBonus),
      claimsLeft: claimsLeft(world),
    })
    if (!check.ok) throw new Error(RESERVE_REFUSAL_MESSAGES[check.reason])
  }
  let w = world
  const idResult = nextId(w, 's')
  w = idResult.world
  const time = tick(w)
  w = time.world
  const swap: Swap = {
    id: idResult.id,
    listingId: listing.id,
    giverId: listing.ownerId,
    receiverId,
    status: 'reserved',
    meetingPlace: null,
    meetingSlot: null,
    handoverCode: handoverCodeFor(`${idResult.id}:${listing.id}`),
    reservedAt: time.at,
    expiresAt: reservationExpiresAt(time.at),
    completedAt: null,
    messages: [],
    myRating: null,
  }
  w = withListing(w, { ...listing, status: 'reserved' })
  w = withSwap(w, swap)
  if (receiverId === ME) w = addLedger(w, [{ amount: -TOKENS_PER_GARMENT, reason: 'hold', swapId: swap.id }], time.at)
  return { world: w, value: swap }
}

/** schedule_swap : lieu public et créneau ; le membre fictif confirme. */
export function scheduleSwap(world: SwapWorld, swapId: string, place: string, slot: string): Change<Swap> {
  const swap = findSwap(world, swapId)
  assertOpen(swap)
  if (place.trim() === '' || slot.trim() === '') throw new Error('Choisis un lieu et un créneau.')
  let w = world
  const mine = tick(w)
  w = mine.world
  const reply = tick(w, 2)
  w = reply.world
  const other = swap.giverId === ME ? swap.receiverId : swap.giverId
  const updated: Swap = {
    ...swap,
    status: 'scheduled',
    meetingPlace: place,
    meetingSlot: slot,
    messages: [
      ...swap.messages,
      { senderId: ME, body: `Rendez-vous proposé : ${place}, ${slot.toLowerCase()}.`, createdAt: mine.at },
      { senderId: other, body: 'C’est noté, à bientôt !', createdAt: reply.at },
    ],
  }
  return { world: withSwap(w, updated), value: updated }
}

/** Messagerie liée à l'échange ; le membre fictif répond aussitôt. */
export function sendSwapMessage(world: SwapWorld, swapId: string, body: string): Change<Swap> {
  const swap = findSwap(world, swapId)
  const text = body.trim()
  if (text === '') throw new Error('Écris un message.')
  if (text.length > 1000) throw new Error('Message trop long (1 000 caractères au plus).')
  let w = world
  const mine = tick(w)
  w = mine.world
  const reply = tick(w, 2)
  w = reply.world
  const other = swap.giverId === ME ? swap.receiverId : swap.giverId
  const sentByMe = swap.messages.filter((m) => m.senderId === ME).length
  const updated: Swap = {
    ...swap,
    messages: [
      ...swap.messages,
      { senderId: ME, body: text, createdAt: mine.at },
      { senderId: other, body: SIMULATED_REPLIES[sentByMe % SIMULATED_REPLIES.length], createdAt: reply.at },
    ],
  }
  return { world: withSwap(w, updated), value: updated }
}

/**
 * complete_swap : tout en une fois, comme la transaction serveur de docs/03.
 * Receveur : release + spend, et la pièce arrive dans son dressing avec sa fiche. Donneur : earn, pièce sortie.
 */
export function completeSwap(
  world: SwapWorld,
  swapId: string,
  handoverCode: string,
  newGarmentId: string,
): Change<{ swap: Swap; receivedGarment: Garment | null }> {
  const swap = findSwap(world, swapId)
  assertOpen(swap)
  if (handoverCode.trim().toUpperCase() !== swap.handoverCode) throw new Error('Ce code ne correspond pas à cet échange.')
  const listing = findListing(world, swap.listingId)
  let w = world
  const time = tick(w)
  w = time.world
  const completed: Swap = { ...swap, status: 'completed', completedAt: time.at }
  w = withSwap(w, completed)
  w = withListing(w, { ...listing, status: 'completed' })

  let receivedGarment: Garment | null = null
  if (swap.receiverId === ME) {
    w = addLedger(
      w,
      [
        { amount: TOKENS_PER_GARMENT, reason: 'release', swapId: swap.id },
        { amount: -TOKENS_PER_GARMENT, reason: 'spend', swapId: swap.id },
      ],
      time.at,
    )
    // Zéro saisie : la fiche de l'annonce devient une pièce du dressing.
    receivedGarment = {
      id: newGarmentId,
      name: listing.item.name,
      category: listing.item.category,
      color: listing.item.color,
      size: listing.item.size,
      brand: listing.item.brand,
      photoPath: null,
      agreement: listing.item.agreement,
      source: 'swap',
      originGarmentId: listing.garmentId,
      acquiredAt: w.today,
      lastWornAt: null,
      laundryUntil: null,
      status: 'active',
    }
    w = { ...w, garments: [...w.garments, receivedGarment] }
  } else {
    w = addLedger(w, [{ amount: TOKENS_PER_GARMENT, reason: 'earn', swapId: swap.id }], time.at)
    w = { ...w, garments: w.garments.map((g) => (g.id === listing.garmentId ? { ...g, status: 'swapped_out' } : g)) }
  }
  return { world: w, value: { swap: completed, receivedGarment } }
}

/** cancel_swap : jeton débloqué, annonce remise en ligne. */
export function cancelSwap(world: SwapWorld, swapId: string): Change<Swap> {
  const swap = findSwap(world, swapId)
  assertOpen(swap)
  let w = world
  const time = tick(w)
  w = time.world
  const cancelled: Swap = { ...swap, status: 'cancelled' }
  w = withSwap(w, cancelled)
  const listing = findListing(w, swap.listingId)
  w = withListing(w, { ...listing, status: 'open' })
  if (swap.receiverId === ME) w = addLedger(w, [{ amount: TOKENS_PER_GARMENT, reason: 'release', swapId: swap.id }], time.at)
  return { world: w, value: cancelled }
}

export function rateSwap(world: SwapWorld, swapId: string, rating: number): Change<Swap> {
  const swap = findSwap(world, swapId)
  if (swap.status !== 'completed') throw new Error('Tu pourras noter l’échange après la remise.')
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('La note va de 1 à 5.')
  const rated: Swap = { ...swap, myRating: rating }
  return { world: withSwap(world, rated), value: rated }
}

/** Démo : un membre fictif réserve la première annonce ouverte de l'utilisateur et propose un rendez-vous. */
export function simulateIncomingReservation(world: SwapWorld): Change<Swap> {
  const mine = world.community.listings.find((l) => l.ownerId === ME && l.status === 'open')
  if (!mine) throw new Error('Propose d’abord une pièce à l’échange.')
  // Le membre qui a fait le moins d'échanges en cours.
  const busy = new Set(world.community.swaps.filter(isSwapOpen).map((s) => s.receiverId))
  const member = world.community.members.find((m) => !busy.has(m.id)) ?? world.community.members[0]
  const reserved = reserveListing(world, mine.id, member.id)
  let w = reserved.world
  const time = tick(w)
  w = time.world
  const swap: Swap = {
    ...reserved.value,
    messages: [
      {
        senderId: member.id,
        body: `Bonjour ! Ta pièce « ${mine.item.name} » m’intéresse beaucoup. Tu peux me la remettre cette semaine ?`,
        createdAt: time.at,
      },
    ],
  }
  return { world: withSwap(w, swap), value: swap }
}

/** expire_swaps : réservations sans rendez-vous depuis 72 h annulées, jeton débloqué (appelé chaque jour). */
export function expireReservations(world: SwapWorld): SwapWorld {
  // Fin de la journée simulée : une réservation qui arrive à 72 h dans la journée expire ce jour-là, comme l'annonce l'écran.
  const now = stamp(world.today, LAST_MINUTE_OF_DAY)
  let w = world
  for (const swap of world.community.swaps) {
    if (swap.status === 'reserved' && swap.expiresAt <= now) w = cancelSwap(w, swap.id).world
  }
  return w
}

/** Une pièce donnée, vendue ou archivée ne peut plus être proposée : son annonce ouverte est retirée. */
export function withdrawListingsOfInactive(world: SwapWorld): SwapWorld {
  const inactive = new Set(world.garments.filter((g) => g.status !== 'active').map((g) => g.id))
  const closed: string[] = []
  const gone = (l: SwapListing) =>
    l.ownerId === ME && (l.status === 'open' || l.status === 'reserved') && l.garmentId !== null && inactive.has(l.garmentId)
  // Annonce réservée : l'échange en cours est annulé (le receveur, fictif ici, récupère son jeton côté serveur).
  const swaps = world.community.swaps.map((s) => {
    const listing = world.community.listings.find((l) => l.id === s.listingId)
    return listing && gone(listing) && isSwapOpen(s) ? { ...s, status: 'cancelled' as const } : s
  })
  const listings = world.community.listings.map((l) => {
    if (gone(l)) {
      closed.push(l.id)
      return { ...l, status: 'cancelled' as const }
    }
    return l
  })
  let w: SwapWorld = { ...world, community: { ...world.community, listings, swaps } }
  for (const id of closed) w = afterListingWithdrawn(w, id)
  return w
}

/** Démo : la plus ancienne réservation de l'utilisateur sans rendez-vous expire tout de suite (72 h écoulées). */
export function expireMyOldestReservation(world: SwapWorld): Change<Swap> {
  const swap = world.community.swaps
    .filter((s) => s.receiverId === ME && s.status === 'reserved')
    .sort((a, b) => a.reservedAt.localeCompare(b.reservedAt))[0]
  if (!swap) throw new Error('Réclame d’abord une pièce, sans fixer le rendez-vous.')
  const cancelled = cancelSwap(world, swap.id)
  const listing = findListing(cancelled.world, swap.listingId)
  return { world: withListing(cancelled.world, { ...listing, status: 'open' }), value: cancelled.value }
}

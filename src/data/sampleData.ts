// DONNÉES D'EXEMPLE (CLAUDE.md, règle 6) : dressing fictif repris de seed() du prototype, pour la démo.
// Aucune de ces pièces ni de ces dates n'est réelle. Tout est calculé relativement au jour « today ».
import { addDays } from '../domain/dates'
import { DEFAULT_DORMANCY_DAYS } from '../domain/dormancy'
import { DEFAULT_USAGE_PERIOD } from '../domain/usage'
import type { Agreement, Garment, GarmentCategory, IsoDate, Wear } from '../domain/types'
import type { DailyOutfitState, PendingConfirmation, PurchaseCandidate, UserSettings } from './repository'
import { createSampleCommunity } from './sampleCommunity'
import type { CommunityState } from './sampleCommunity'

// Version 6 : abonnement simulé, cercle partenaire, jeton bonus, photos simulées (un état plus ancien repart des données d'exemple).
export const STATE_VERSION = 6

/** Prénom FICTIF de l'utilisateur de la démo. */
export const DEMO_FIRST_NAME = 'Léa'

/** Photo simulée : la démo n'a ni caméra ni photo réelle (CLAUDE.md, règle 5). */
export function demoPhotoPath(garmentId: string): string {
  return `demo/${garmentId}.jpg`
}

/** Pièces d'exemple FICTIVES ajoutées par « Remplir l'armoire jusqu'au palier » du panneau de démo. */
export const SAMPLE_SCAN_PIECES: { name: string; category: GarmentCategory; color: string; agreement: Agreement }[] = [
  { name: 'Pull torsadé crème', category: 'long', color: '#EFE6D2', agreement: 'm' },
  { name: 'Jupe en jean', category: 'pants', color: '#5B7DB8', agreement: 'f' },
  { name: 'Débardeur blanc', category: 'tee', color: '#F4F2EC', agreement: 'm' },
  { name: 'Trench beige', category: 'outerwear', color: '#C9AE84', agreement: 'm' },
  { name: 'Robe à pois', category: 'dress', color: '#2E3A59', agreement: 'f' },
  { name: 'Mocassins bordeaux', category: 'shoes', color: '#7A2335', agreement: 'mp' },
  { name: 'Cardigan vert bouteille', category: 'long', color: '#2F5D46', agreement: 'm' },
  { name: 'Short en lin', category: 'pants', color: '#D8CBB0', agreement: 'm' },
  { name: 'T-shirt imprimé', category: 'tee', color: '#E07A5F', agreement: 'm' },
  { name: 'Parka marine', category: 'outerwear', color: '#1F2C47', agreement: 'f' },
  { name: 'Robe pull grise', category: 'dress', color: '#8C8C8C', agreement: 'f' },
  { name: 'Sandales camel', category: 'shoes', color: '#B9804A', agreement: 'fp' },
  { name: 'Chemise à carreaux', category: 'long', color: '#9C3D3D', agreement: 'f' },
  { name: 'Pantalon cargo kaki', category: 'pants', color: '#6E6B3F', agreement: 'm' },
  { name: 'Polo bleu ciel', category: 'tee', color: '#9CC3E6', agreement: 'm' },
  { name: 'Veste en velours', category: 'outerwear', color: '#7B5B3A', agreement: 'f' },
  { name: 'Robe longue fleurie', category: 'dress', color: '#D98BA6', agreement: 'f' },
  { name: 'Baskets noires', category: 'shoes', color: '#22252A', agreement: 'fp' },
  { name: 'Sweat lilas', category: 'long', color: '#B9A6E0', agreement: 'm' },
  { name: 'Legging noir', category: 'pants', color: '#1E1F22', agreement: 'm' },
  { name: 'Body côtelé', category: 'tee', color: '#C46A4F', agreement: 'm' },
  { name: 'Blouson aviateur', category: 'outerwear', color: '#5A4632', agreement: 'm' },
  { name: 'Robe chemise kaki', category: 'dress', color: '#7D7A4E', agreement: 'f' },
  { name: 'Bottes de pluie', category: 'shoes', color: '#3E5C4A', agreement: 'fp' },
  { name: 'Pull à col roulé noir', category: 'long', color: '#25262A', agreement: 'm' },
  { name: 'Pantalon à pinces gris', category: 'pants', color: '#7C8088', agreement: 'm' },
  { name: 'Top satiné', category: 'tee', color: '#E8C7A0', agreement: 'm' },
  { name: 'Manteau camel', category: 'outerwear', color: '#B38755', agreement: 'm' },
  { name: 'Robe de soirée bleue', category: 'dress', color: '#2847A0', agreement: 'f' },
  { name: 'Espadrilles rayées', category: 'shoes', color: '#E9DFC9', agreement: 'fp' },
  { name: 'Gilet sans manches', category: 'long', color: '#A3A07A', agreement: 'm' },
  { name: 'Jean flare', category: 'pants', color: '#4C6EA8', agreement: 'm' },
  { name: 'Chemisier à lavallière', category: 'long', color: '#F0D8DE', agreement: 'm' },
  { name: 'Bob en toile', category: 'other', color: '#D8C9A7', agreement: 'm' },
  { name: 'Écharpe en laine', category: 'other', color: '#B5473A', agreement: 'f' },
]

/** État complet de la démo locale, sérialisé tel quel en JSON. */
export interface LocalState {
  version: typeof STATE_VERSION
  today: IsoDate
  garments: Garment[]
  wears: Wear[]
  dailyOutfit: DailyOutfitState
  /** Pièces de la tenue figées au moment de « Je porte cette tenue » ; null tant qu'elle n'est pas validée. */
  validatedGarmentIds: string[] | null
  pending: PendingConfirmation | null
  purchases: PurchaseCandidate[]
  settings: UserSettings
  /** Compteur des nouvelles pièces (ids déterministes). */
  nextGarmentNumber: number
  /** Bourse d'échange simulée : membres fictifs, annonces, échanges, registre des jetons. */
  community: CommunityState
}

interface SampleGarment {
  name: string
  category: GarmentCategory
  color: string
  agreement: Agreement
  /** Jours depuis le dernier port (« last » du prototype). */
  last: number
  /** Jours avant la fin du lavage (« laundryUntil » du prototype), ou null. */
  laundryIn: number | null
}

const SAMPLE_GARMENTS: SampleGarment[] = [
  { name: 'Chemise en lin vert sauge', category: 'long', color: '#4FB596', agreement: 'f', last: 214, laundryIn: null },
  { name: 'Jean droit', category: 'pants', color: '#3F6FD1', agreement: 'm', last: 6, laundryIn: null },
  { name: 'T-shirt gris chiné', category: 'tee', color: '#9AA3B8', agreement: 'm', last: 9, laundryIn: null },
  { name: 'Pull en laine brique', category: 'long', color: '#E0583F', agreement: 'm', last: 4, laundryIn: 1 },
  { name: 'Robe midi noire', category: 'dress', color: '#2B3035', agreement: 'f', last: 41, laundryIn: null },
  { name: 'Baskets blanches', category: 'shoes', color: '#EDEBE4', agreement: 'fp', last: 5, laundryIn: null },
  { name: 'Pantalon chino beige', category: 'pants', color: '#E0BD80', agreement: 'm', last: 28, laundryIn: null },
  { name: 'T-shirt sable', category: 'tee', color: '#D2B97A', agreement: 'm', last: 270, laundryIn: null },
  { name: 'Pantalon noir', category: 'pants', color: '#2B3035', agreement: 'm', last: 20, laundryIn: null },
  { name: 'Pull col rond gris', category: 'long', color: '#8F9DB8', agreement: 'm', last: 335, laundryIn: null },
  { name: 'Robe portefeuille bordeaux', category: 'dress', color: '#B7305F', agreement: 'f', last: 150, laundryIn: null },
  { name: 'Chemise blanche', category: 'long', color: '#E9E6DD', agreement: 'f', last: 62, laundryIn: null },
  { name: 'Jean noir', category: 'pants', color: '#3A4047', agreement: 'm', last: 18, laundryIn: null },
  { name: 'Bottines brunes', category: 'shoes', color: '#A56A40', agreement: 'fp', last: 95, laundryIn: null },
  { name: 'T-shirt blanc', category: 'tee', color: '#EDEBE4', agreement: 'm', last: 11, laundryIn: null },
  { name: 'Veste en jean', category: 'long', color: '#5B8DEF', agreement: 'f', last: 120, laundryIn: null },
  { name: 'Robe grise en maille', category: 'dress', color: '#A9B2C9', agreement: 'f', last: 410, laundryIn: null },
]

interface SamplePurchase {
  name: string
  category: GarmentCategory
  color: string
  agreement: Agreement
  /** Jours depuis la détection. */
  age: number
  sourceLabel: string
}

const SAMPLE_PURCHASES: SamplePurchase[] = [
  { name: 'Pull col rond en laine', category: 'long', color: '#9B8CF2', agreement: 'm', age: 2, sourceLabel: 'E-mail de confirmation' },
  { name: 'Robe chemise bleu nuit', category: 'dress', color: '#2B3F8F', agreement: 'f', age: 6, sourceLabel: 'Ticket de caisse' },
  { name: 'Pantalon large en lin', category: 'pants', color: '#F2D27A', agreement: 'm', age: 9, sourceLabel: 'E-mail de confirmation' },
]

/** Prototype : pending:[3,2,6] = T-shirt gris chiné, Jean droit, Baskets blanches, portés hier. */
const SAMPLE_PENDING_IDS = ['g03', 'g02', 'g06']

export function sampleGarmentId(index: number): string {
  return `g${String(index + 1).padStart(2, '0')}`
}

export const DEFAULT_SETTINGS: UserSettings = {
  dormancyDays: DEFAULT_DORMANCY_DAYS,
  usagePeriod: DEFAULT_USAGE_PERIOD,
  mirrorMode: false,
}

export function createSampleState(today: IsoDate): LocalState {
  const garments: Garment[] = SAMPLE_GARMENTS.map((g, index) => ({
    id: sampleGarmentId(index),
    name: g.name,
    category: g.category,
    color: g.color,
    size: null,
    brand: null,
    // Pièces d'exemple déjà photographiées (photo simulée) : elles comptent dans la jauge de numérisation.
    photoPath: demoPhotoPath(sampleGarmentId(index)),
    agreement: g.agreement,
    source: 'manual',
    originGarmentId: null,
    // Le prototype n'a pas de date d'achat : choix arbitraire, 30 jours avant le dernier port.
    acquiredAt: addDays(today, -(g.last + 30)),
    lastWornAt: addDays(today, -g.last),
    laundryUntil: g.laundryIn === null ? null : addDays(today, g.laundryIn),
    status: 'active',
  }))

  // Un port d'historique par pièce, à sa date de dernier port, pour rester cohérent avec lastWornAt.
  const wears: Wear[] = garments.map((g) => ({ garmentId: g.id, wornOn: g.lastWornAt ?? today, source: 'manual' }))

  const purchases: PurchaseCandidate[] = SAMPLE_PURCHASES.map((p, index) => ({
    id: `p${index + 1}`,
    name: p.name,
    category: p.category,
    color: p.color,
    agreement: p.agreement,
    sourceLabel: p.sourceLabel,
    detectedAt: addDays(today, -p.age),
  }))

  return {
    version: STATE_VERSION,
    today,
    garments,
    wears,
    // Choix assumé : le prototype fixe orphanId:1 (Chemise en lin) ; ici null, la plus oubliée (docs/02-produit.md).
    dailyOutfit: { day: today, orphanId: null, status: 'proposed' },
    validatedGarmentIds: null,
    pending: { wornOn: addDays(today, -1), garmentIds: [...SAMPLE_PENDING_IDS] },
    purchases,
    settings: { ...DEFAULT_SETTINGS },
    nextGarmentNumber: SAMPLE_GARMENTS.length + 1,
    community: createSampleCommunity(today),
  }
}

import { describe, expect, it } from 'vitest'
import { ME } from '../domain/swaps'
import { countValidPieces } from '../domain/scan'
import { BONUS_REFREEZE_DAYS, SCAN_MILESTONE, balanceOf, heldTokens, spendableBalance } from '../domain/tokens'
import { createLocalRepository } from './local'

const TODAY = '2026-10-27'

function setup() {
  return createLocalRepository({ storage: null, startDate: TODAY })
}

async function tokens(repository: ReturnType<typeof setup>) {
  const { ledger } = await repository.getSwapState()
  return { available: balanceOf(ledger), held: heldTokens(ledger) }
}

describe('bourse simulée : réclamer une pièce', () => {
  it('démarre avec 1 jeton gagné en donnant une pièce lors d’un échange passé', async () => {
    const repository = setup()
    const state = await repository.getSwapState()
    expect(await tokens(repository)).toEqual({ available: 1, held: 0 })
    expect(state.listings.filter((l) => l.ownerId !== ME && l.status === 'open')).toHaveLength(10)
    expect(state.swaps.filter((s) => s.status === 'completed')).toHaveLength(1)
  })

  it('réclamer bloque 1 jeton, puis la remise fait entrer la pièce avec sa fiche', async () => {
    const repository = setup()
    // l4 : doudoune. Avec les jetons, un manteau coûte 1 jeton comme un t-shirt.
    const swap = await repository.reserveListing('l4')
    expect(await tokens(repository)).toEqual({ available: 0, held: 1 })
    expect((await repository.getSwapState()).listings.find((l) => l.id === 'l4')?.status).toBe('reserved')

    await repository.scheduleSwap(swap.id, 'Place de Jaude', 'Demain, 18 h')
    await expect(repository.completeSwap(swap.id, 'MAUVAIS')).rejects.toThrow('ne correspond pas')
    const { receivedGarment } = await repository.completeSwap(swap.id, swap.handoverCode)

    expect(await tokens(repository)).toEqual({ available: 0, held: 0 })
    expect(receivedGarment).toMatchObject({ name: 'Doudoune légère kaki', category: 'outerwear', source: 'swap' })
    const garments = await repository.listGarments()
    expect(garments.find((g) => g.id === receivedGarment?.id)?.status).toBe('active')
    const done = (await repository.getSwapState()).swaps.find((s) => s.id === swap.id)
    expect(done?.status).toBe('completed')
  })

  it('refuse sans jeton disponible, avec un message clair', async () => {
    const repository = setup()
    await repository.reserveListing('l1')
    await expect(repository.reserveListing('l2')).rejects.toThrow('Il te faut un jeton')
    expect(await tokens(repository)).toEqual({ available: 0, held: 1 })
  })

  it('annuler rend le jeton et remet l’annonce en ligne', async () => {
    const repository = setup()
    const swap = await repository.reserveListing('l6')
    await repository.cancelSwap(swap.id)
    expect(await tokens(repository)).toEqual({ available: 1, held: 0 })
    expect((await repository.getSwapState()).listings.find((l) => l.id === 'l6')?.status).toBe('open')
  })

  it('le membre répond aux messages', async () => {
    const repository = setup()
    const swap = await repository.reserveListing('l6')
    const updated = await repository.sendSwapMessage(swap.id, 'Bonjour !')
    expect(updated.messages.map((m) => m.senderId)).toEqual([ME, 'm1'])
    await expect(repository.sendSwapMessage(swap.id, '   ')).rejects.toThrow('Écris un message')
  })

  it('une réclamation sans rendez-vous expire après 72 h et rend le jeton', async () => {
    const repository = setup()
    await repository.reserveListing('l6')
    await repository.advanceDay()
    await repository.advanceDay()
    expect(await tokens(repository)).toEqual({ available: 0, held: 1 })
    // Le 3e jour, la réservation atteint 72 h : elle expire ce jour-là (et non le lendemain).
    await repository.advanceDay()
    expect(await tokens(repository)).toEqual({ available: 1, held: 0 })
  })

  it('le jeton n’expire pas', async () => {
    const repository = setup()
    for (let i = 0; i < 40; i++) await repository.advanceDay()
    expect(await tokens(repository)).toEqual({ available: 1, held: 0 })
  })
})

describe('bourse simulée : fournir une pièce', () => {
  it('demande d’accepter les règles avant la première annonce', async () => {
    const repository = setup()
    await expect(
      repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null }),
    ).rejects.toThrow('règles')
  })

  it('publier ne donne rien ; la remise donne 1 jeton et la pièce sort du dressing', async () => {
    const repository = setup()
    await repository.acceptCommunityRules()
    // g10 : Pull col rond gris.
    const listing = await repository.publishListing({ garmentId: 'g10', condition: 'good', note: '  Très doux. ', circle: null })
    expect(listing).toMatchObject({ note: 'Très doux.', ownerId: ME, status: 'open' })
    // Pas de jeton à la mise en ligne : on ne gagne rien avec une annonce fictive.
    expect(await tokens(repository)).toEqual({ available: 1, held: 0 })
    await expect(
      repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null }),
    ).rejects.toThrow('déjà proposée')

    const swap = await repository.simulateIncomingReservation()
    expect(swap.giverId).toBe(ME)
    expect(swap.messages).toHaveLength(1)
    // Le donneur ne bloque rien.
    expect(await tokens(repository)).toEqual({ available: 1, held: 0 })

    await repository.completeSwap(swap.id, swap.handoverCode)
    expect(await tokens(repository)).toEqual({ available: 2, held: 0 })
    expect((await repository.getGarment('g10'))?.status).toBe('swapped_out')
  })

  it('donner une pièce proposée retire son annonce', async () => {
    const repository = setup()
    await repository.acceptCommunityRules()
    const listing = await repository.publishListing({ garmentId: 'g08', condition: 'good', note: null, circle: null })
    await repository.setGarmentStatus('g08', 'donated')
    expect((await repository.getSwapState()).listings.find((l) => l.id === listing.id)?.status).toBe('cancelled')
  })

  it('sans annonce ouverte, la simulation explique quoi faire', async () => {
    const repository = setup()
    await expect(repository.simulateIncomingReservation()).rejects.toThrow('Propose d’abord une pièce')
  })
})

describe('bourse simulée : quartier', () => {
  it('garde le quartier choisi et refuse un quartier inconnu', async () => {
    const repository = setup()
    expect((await repository.getSwapState()).neighborhood).toBe('Saint-Jacques')
    await repository.setMyNeighborhood('Montferrand')
    expect((await repository.getSwapState()).neighborhood).toBe('Montferrand')
    await expect(repository.setMyNeighborhood('12 rue des Gras')).rejects.toThrow('Quartier inconnu')
  })
})

/** Donne une pièce de l'armoire et confirme la remise : +1 jeton. */
async function earnToken(repository: ReturnType<typeof setup>, garmentId: string) {
  await repository.acceptCommunityRules()
  await repository.publishListing({ garmentId, condition: 'good', note: null, circle: null })
  const swap = await repository.simulateIncomingReservation()
  await repository.completeSwap(swap.id, swap.handoverCode)
}

async function spendable(repository: ReturnType<typeof setup>) {
  const { ledger, scanBonus } = await repository.getSwapState()
  return spendableBalance(ledger, scanBonus)
}

describe('bourse simulée : réclamation du mois (business model du 26 novembre)', () => {
  it('la première réclamation du mois est incluse mais coûte 1 jeton', async () => {
    const repository = setup()
    await repository.reserveListing('l1')
    expect(await tokens(repository)).toEqual({ available: 0, held: 1 })
  })

  it('sans abonnement, la deuxième réclamation du mois est refusée, même avec des jetons', async () => {
    const repository = setup()
    await earnToken(repository, 'g10')
    expect(await tokens(repository)).toEqual({ available: 2, held: 0 })
    await repository.reserveListing('l1')
    await expect(repository.reserveListing('l2')).rejects.toThrow('Ta réclamation du mois est utilisée')
    expect(await tokens(repository)).toEqual({ available: 1, held: 1 })
  })

  it('annuler rend le quota avec le jeton', async () => {
    const repository = setup()
    await earnToken(repository, 'g10')
    const swap = await repository.reserveListing('l1')
    await repository.cancelSwap(swap.id)
    await expect(repository.reserveListing('l2')).resolves.toMatchObject({ status: 'reserved' })
  })

  it('une réservation expirée rend le quota avec le jeton', async () => {
    const repository = setup()
    await earnToken(repository, 'g10')
    await repository.reserveListing('l1')
    const expired = await repository.expireReservation()
    expect(expired.status).toBe('cancelled')
    expect(await tokens(repository)).toEqual({ available: 2, held: 0 })
    expect((await repository.getSwapState()).listings.find((l) => l.id === 'l1')?.status).toBe('open')
    await expect(repository.reserveListing('l2')).resolves.toMatchObject({ status: 'reserved' })
  })

  it('le quota revient le 1er du mois suivant', async () => {
    const repository = setup()
    await earnToken(repository, 'g10')
    const swap = await repository.reserveListing('l1')
    // Rendez-vous fixé : la réservation n'expire pas pendant le saut de mois.
    await repository.scheduleSwap(swap.id, 'Place de Jaude', 'Samedi, 11 h')
    await expect(repository.reserveListing('l2')).rejects.toThrow('réclamation du mois')
    expect(await repository.advanceMonth()).toBe('2026-11-01')
    await expect(repository.reserveListing('l2')).resolves.toMatchObject({ status: 'reserved' })
  })

  it('abonné : pas de plafond mensuel, mais toujours 1 jeton par pièce et 3 réservations au plus', async () => {
    const repository = setup()
    await repository.setSubscribed(true)
    await earnToken(repository, 'g10')
    await earnToken(repository, 'g12')
    await earnToken(repository, 'g08')
    const before = balanceOf((await repository.getSwapState()).ledger)
    expect(before).toBe(4)
    await repository.reserveListing('l1')
    await repository.reserveListing('l2')
    await repository.reserveListing('l3')
    expect(await tokens(repository)).toEqual({ available: 1, held: 3 })
    await expect(repository.reserveListing('l4')).rejects.toThrow('3 réservations en cours')
    // L'abonnement n'a ajouté aucun jeton au registre.
    expect((await repository.getSwapState()).ledger.some((e) => e.reason === 'bonus' || e.reason === 'adjustment')).toBe(false)
  })

  it('membre d’un établissement partenaire : pas de quota, et le cercle apparaît dans la bourse', async () => {
    const repository = setup()
    const open = async () => (await repository.getSwapState()).listings.map((l) => l.id)
    expect(await open()).not.toContain('l11')
    await expect(repository.joinPartnerCircle('NIMPORTE')).rejects.toThrow('aucun établissement')
    const partner = await repository.joinPartnerCircle(' campus demo ')
    expect(partner).toMatchObject({ code: 'CAMPUS-DEMO', name: 'Campus d’exemple' })
    expect(partner.exchangePoint).toMatch(/Point d’échange de l’établissement/)
    expect(await open()).toEqual(expect.arrayContaining(['l11', 'l12']))
    await earnToken(repository, 'g10')
    await repository.reserveListing('l11')
    await expect(repository.reserveListing('l12')).resolves.toMatchObject({ status: 'reserved' })
  })
})

describe('bourse simulée : jeton bonus de numérisation', () => {
  it('1 jeton à 35 pièces valides, une seule fois par compte', async () => {
    const repository = setup()
    expect((await repository.getSwapState()).scanBonus).toBeNull()
    const added = await repository.fillWardrobeToMilestone()
    expect(added).toBe(SCAN_MILESTONE - 17)
    expect(countValidPieces(await repository.listGarments())).toBe(SCAN_MILESTONE)
    const state = await repository.getSwapState()
    expect(state.ledger.filter((e) => e.reason === 'scan_milestone')).toEqual([
      expect.objectContaining({ amount: 1, swapId: null }),
    ])
    expect(state.scanBonus).toMatchObject({ status: 'frozen', reason: 'not_published' })

    // Retirer des pièces puis repasser le palier ne redonne rien.
    await repository.setGarmentStatus('g01', 'donated')
    await repository.addGarment({ name: 'Pièce neuve', category: 'tee', color: '#111111', agreement: 'f', photoPath: 'demo/x.jpg' })
    await repository.fillWardrobeToMilestone()
    expect((await repository.getSwapState()).ledger.filter((e) => e.reason === 'scan_milestone')).toHaveLength(1)
  })

  it('une pièce sans photo ou en double ne compte pas', async () => {
    const repository = setup()
    await repository.addGarment({ name: 'Sans photo', category: 'tee', color: '#111111', agreement: 'm' })
    await repository.addGarment({ name: 'Jean droit', category: 'pants', color: '#3F6FD1', agreement: 'm', photoPath: 'demo/d.jpg' })
    expect(countValidPieces(await repository.listGarments())).toBe(17)
  })

  it('reste gelé tant qu’aucune pièce valide n’est publiée à l’échange', async () => {
    const repository = setup()
    await repository.setSubscribed(true)
    await repository.fillWardrobeToMilestone()
    expect(balanceOf((await repository.getSwapState()).ledger)).toBe(2)
    expect(await spendable(repository)).toBe(1)
    await repository.reserveListing('l1')
    await expect(repository.reserveListing('l2')).rejects.toThrow('Ton jeton bonus est gelé')

    await repository.acceptCommunityRules()
    await repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null })
    expect((await repository.getSwapState()).scanBonus).toMatchObject({ status: 'usable', unlockedOn: TODAY })
    await expect(repository.reserveListing('l2')).resolves.toMatchObject({ status: 'reserved' })
  })

  it('publier une pièce sans photo ne dégèle pas le bonus', async () => {
    const repository = setup()
    await repository.fillWardrobeToMilestone()
    const bare = await repository.addGarment({ name: 'Sans photo', category: 'tee', color: '#111111', agreement: 'm' })
    await repository.acceptCommunityRules()
    await repository.publishListing({ garmentId: bare.id, condition: 'good', note: null, circle: null })
    expect((await repository.getSwapState()).scanBonus?.status).toBe('frozen')
  })

  it('retirer la pièce dans les 7 jours regèle le bonus ; après 7 jours, il reste acquis', async () => {
    const repository = setup()
    await repository.fillWardrobeToMilestone()
    await repository.acceptCommunityRules()
    const first = await repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null })
    await repository.advanceDay()
    await repository.withdrawListing(first.id)
    expect((await repository.getSwapState()).scanBonus).toMatchObject({ status: 'frozen', reason: 'withdrawn_early' })
    expect(await spendable(repository)).toBe(1)

    const second = await repository.publishListing({ garmentId: 'g12', condition: 'good', note: null, circle: null })
    expect((await repository.getSwapState()).scanBonus?.status).toBe('usable')
    for (let i = 0; i < BONUS_REFREEZE_DAYS; i += 1) await repository.advanceDay()
    await repository.withdrawListing(second.id)
    expect((await repository.getSwapState()).scanBonus?.status).toBe('usable')
    expect(await spendable(repository)).toBe(2)
  })
})

describe('bourse simulée : contrôles relevés par le testeur', () => {
  it('une annonce de cercle d’établissement est refusée à qui n’en est pas membre', async () => {
    const repository = setup()
    await expect(repository.reserveListing('l11')).rejects.toThrow('réservée aux membres')
    await repository.acceptCommunityRules()
    await expect(
      repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: 'Campus d’exemple' }),
    ).rejects.toThrow('réservée aux membres')
  })

  it('quitter le cercle : refusé pendant un échange du cercle, puis mes annonces du cercle sont retirées', async () => {
    const repository = setup()
    await repository.joinPartnerCircle('CAMPUS-DEMO')
    const swap = await repository.reserveListing('l11')
    await expect(repository.leavePartnerCircle()).rejects.toThrow('échanges en cours')
    await repository.cancelSwap(swap.id)
    await repository.acceptCommunityRules()
    const mine = await repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: 'Campus d’exemple' })
    await repository.leavePartnerCircle()
    const state = await repository.getSwapState()
    expect(state.partner).toBeNull()
    expect(state.listings.find((l) => l.id === mine.id)?.status).toBe('cancelled')
    // L'annonce de l'échange passé reste visible (historique), les autres annonces du cercle non.
    expect(state.listings.map((l) => l.id)).toContain('l11')
    expect(state.listings.map((l) => l.id)).not.toContain('l12')
  })

  it('donner ailleurs une pièce déjà réservée annule l’échange : pas de jeton gagné', async () => {
    const repository = setup()
    await repository.acceptCommunityRules()
    await repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null })
    const swap = await repository.simulateIncomingReservation()
    await repository.setGarmentStatus('g10', 'donated')
    const state = await repository.getSwapState()
    expect(state.swaps.find((s) => s.id === swap.id)?.status).toBe('cancelled')
    await expect(repository.completeSwap(swap.id, swap.handoverCode)).rejects.toThrow('déjà terminé')
    expect(balanceOf(state.ledger)).toBe(1)
  })

  it('l’horloge simulée ne déborde pas sur le lendemain (le quota reste celui du mois)', async () => {
    const repository = createLocalRepository({ storage: null, startDate: '2026-11-30' })
    const swap = await repository.reserveListing('l6')
    for (let i = 0; i < 400; i += 1) await repository.sendSwapMessage(swap.id, 'Coucou')
    await repository.cancelSwap(swap.id)
    const again = await repository.reserveListing('l6')
    expect(again.reservedAt.slice(0, 10)).toBe('2026-11-30')
  })
})

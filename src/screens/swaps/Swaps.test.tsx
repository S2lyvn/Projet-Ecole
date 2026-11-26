// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { balanceOf, heldTokens } from '../../domain/tokens'
import { AppRoutes } from '../../App'
import { WardrobeProvider } from '../../app/WardrobeProvider'
import { ToastProvider } from '../../components/Toast'
import { createLocalRepository } from '../../data/local'
import { TEST_TODAY, renderApp } from '../../test/renderApp'

/** Rend l'appli sur un dépôt préparé à l'avance (jetons gagnés, quota, bonus…). */
function renderWith(repository: ReturnType<typeof createLocalRepository>, path: string) {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <WardrobeProvider repository={repository}>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </WardrobeProvider>
    </MemoryRouter>,
  )
  return { user }
}

/** Donne une pièce (g10) et confirme la remise : l'utilisateur a alors 2 jetons. */
async function withTwoTokens() {
  const repository = createLocalRepository({ storage: null, startDate: TEST_TODAY })
  await repository.acceptCommunityRules()
  await repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null })
  const swap = await repository.simulateIncomingReservation()
  await repository.completeSwap(swap.id, swap.handoverCode)
  return repository
}

describe('Bourse du Cercle (carte de proximité, abonnement)', () => {
  it('montre les quartiers proches avec leurs pièces, les plus proches d’abord', async () => {
    const { user } = renderApp('/echanges', { subscribed: true })
    expect(await screen.findByRole('heading', { level: 1, name: 'Cercle' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Autour de toi' })).toBeInTheDocument()

    // Saint-Jacques, 3 km, à ma taille : le quartier de Sarah est sélectionné, avec ses 2 pièces.
    const home = screen.getByRole('button', { name: /^Saint-Jacques \(ton quartier\) : 2 pièces, Sarah/ })
    expect(home).toHaveAttribute('aria-pressed', 'true')
    const panel = screen.getByRole('region', { name: 'Pièces à Saint-Jacques' })
    expect(within(panel).getByText('Sarah')).toBeInTheDocument()
    expect(within(panel).getByRole('link', { name: /Robe fleurie d’été/ })).toHaveAttribute('href', '/echanges/annonce/l3')

    // Quartier hors rayon (Montferrand, ~4 km) : pas de pastille.
    expect(screen.queryByRole('button', { name: /^Montferrand/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Jaude/ }))
    const jaude = await screen.findByRole('region', { name: 'Pièces à Jaude' })
    expect(within(jaude).getByText('Inès')).toBeInTheDocument()
    expect(within(jaude).getByRole('link', { name: /Pull marin rayé/ })).toBeInTheDocument()
  })

  it('sans abonnement, la Bourse s’ouvre sur la Liste et la Carte est un avantage de l’abonnement', async () => {
    const { user } = renderApp('/echanges')
    const list = await screen.findByRole('list', { name: 'Pièces près de chez toi' })
    // 2 pièces à Saint-Jacques, 1 à Jaude (le T-shirt en S est masqué), 2 aux Cézeaux.
    expect(within(list).getAllByRole('listitem')).toHaveLength(5)
    expect(within(list).getAllByRole('link')[0]).toHaveTextContent('Ton quartier')
    expect(screen.getByRole('region', { name: 'Alertes à ma taille' })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Carte' }))
    const lock = await screen.findByRole('region', { name: 'La carte est incluse dans l’abonnement' })
    expect(within(lock).getByRole('link', { name: 'Voir l’abonnement' })).toHaveAttribute('href', '/abonnement')
    expect(screen.queryByRole('button', { name: /^Saint-Jacques/ })).not.toBeInTheDocument()
  })

  it('le rayon élargit la carte, et un rayon vide propose toute la ville', async () => {
    const { user } = renderApp('/echanges', { subscribed: true })
    await screen.findByRole('heading', { level: 1, name: 'Cercle' })
    await user.click(screen.getByRole('button', { name: '5 km' }))
    // ~3,5 km : Chamalières entre dans le rayon.
    expect(await screen.findByRole('button', { name: /^Chamalières : 2 pièces, Chloé/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '1 km' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Chamalières/ })).not.toBeInTheDocument())
    // À 1 km de Saint-Jacques, seules les pièces de Sarah restent ; en filtrant les chaussures, plus rien.
    await user.click(screen.getByRole('button', { name: 'Filtres' }))
    const sheet = await screen.findByRole('dialog', { name: 'Filtres' })
    await user.click(within(sheet).getByRole('button', { name: 'Chaussures' }))
    await user.click(within(sheet).getByRole('button', { name: /^Voir 0 pièce/ }))
    expect(await screen.findByText('Rien dans ce rayon.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voir toute la ville' }))
    expect(await screen.findByRole('button', { name: /^Chamalières : 1 pièce, Chloé/ })).toBeInTheDocument()
  })

  it('les filtres comptent ce qui a changé, et se réinitialisent', async () => {
    const { user } = renderApp('/echanges')
    await screen.findByRole('heading', { level: 1, name: 'Cercle' })
    await user.click(screen.getByRole('button', { name: 'Filtres' }))
    const sheet = await screen.findByRole('dialog', { name: 'Filtres' })
    await user.click(within(sheet).getByRole('switch', { name: /À ma taille/ }))
    await user.click(within(sheet).getByRole('button', { name: 'Manteaux' }))
    await user.click(within(sheet).getByRole('button', { name: 'Réinitialiser' }))
    expect(within(sheet).getByRole('switch', { name: /À ma taille/ })).toHaveAttribute('aria-checked', 'true')
    expect(within(sheet).getByRole('button', { name: 'Tout' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('change de quartier', async () => {
    const { user, repository } = renderApp('/echanges', { subscribed: true })
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Mon quartier' }), 'Chamalières')
    await waitFor(async () => expect((await repository.getSwapState()).neighborhood).toBe('Chamalières'))
    expect(await screen.findByRole('button', { name: /^Chamalières \(ton quartier\) : 2 pièces, Chloé/ })).toBeInTheDocument()
  })
})

describe('Cercle : jetons, bonus et réclamation du mois', () => {
  it('montre mes jetons, la règle en un appui, et mène à « Donner une pièce »', async () => {
    const { user } = renderApp('/echanges')
    expect(await screen.findByRole('heading', { level: 1, name: 'Cercle' })).toBeInTheDocument()
    const wallet = screen.getByRole('region', { name: 'Mes jetons' })
    expect(wallet).toHaveTextContent('1 jeton')
    expect(within(wallet).getByRole('listitem', { name: 'Réclamations du mois' })).toHaveTextContent(
      'Réclamation du mois : disponible · la prochaine le 1er novembre',
    )
    expect(within(wallet).getByRole('listitem', { name: 'Jeton bonus' })).toHaveTextContent('17/35 pièces scannées')
    expect(screen.queryByText(/1 pièce donnée = 1 jeton/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /^Comment marchent les jetons\s\?$/ }))
    expect(await screen.findByText(/1 pièce donnée = 1 jeton = 1 pièce à réclamer/)).toBeInTheDocument()
    expect(screen.getByText(/pas d’achat de jetons, pas d’euros/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Donner une pièce' })).toHaveAttribute('href', '/armoire?filtre=dort')
  })

  it('liste mes échanges en cours et terminés, puis mes annonces', async () => {
    const { user } = renderApp('/echanges')
    await user.click(await screen.findByRole('tab', { name: /Échanges/ }))
    const swaps = await screen.findByRole('list', { name: 'Mes échanges' })
    expect(within(swaps).getByText('Sweat à capuche gris')).toBeInTheDocument()
    // Je n'ai pas encore mis de pièce de mon armoire en ligne : l'échange passé ne compte pas comme une annonce.
    await user.click(screen.getByRole('tab', { name: /Annonces/ }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Aucune annonce' })).toBeInTheDocument()
  })

  it('quota du mois atteint : message clair, sans reproche, et l’abonnement en option', async () => {
    const repository = await withTwoTokens()
    await repository.reserveListing('l1')
    renderWith(repository, '/echanges/annonce/l2')
    const status = (await screen.findByText('Ta réclamation du mois est utilisée')).closest('[role="status"]') as HTMLElement
    expect(status).not.toBeNull()
    expect(status).toHaveTextContent('La prochaine arrive le 1er novembre')
    expect(within(status).getByRole('link', { name: /^Envie de réclamer plus souvent\s\? Découvre l’abonnement$/ })).toHaveAttribute(
      'href',
      '/abonnement',
    )
    expect(screen.getByRole('button', { name: 'Réclamer cette pièce · 1 jeton' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('abonné : la deuxième réclamation du mois passe', async () => {
    const repository = await withTwoTokens()
    await repository.setSubscribed(true)
    await repository.reserveListing('l1')
    const { user } = renderWith(repository, '/echanges/annonce/l2')
    await user.click(await screen.findByRole('button', { name: 'Réclamer cette pièce · 1 jeton' }))
    expect(await screen.findByRole('heading', { name: 'Fixer le rendez-vous' })).toBeInTheDocument()
  })

  it('le jeton bonus gelé est affiché avec sa raison', async () => {
    const repository = createLocalRepository({ storage: null, startDate: TEST_TODAY })
    await repository.fillWardrobeToMilestone()
    renderWith(repository, '/echanges')
    const bonus = await screen.findByRole('listitem', { name: 'Jeton bonus' })
    expect(bonus).toHaveTextContent('Jeton bonus gelé')
    expect(bonus).toHaveTextContent('publie une pièce à l’échange pour le débloquer')
    // 2 jetons au registre, 1 seul utilisable.
    expect(screen.getByRole('region', { name: 'Mes jetons' })).toHaveTextContent('1 jeton')
  })

  it('« J’ai un code » : le membre rejoint le cercle de son établissement', async () => {
    const { user, repository } = renderApp('/partenaire')
    await user.type(await screen.findByLabelText('J’ai un code'), 'mauvais')
    await user.click(screen.getByRole('button', { name: 'Rejoindre le cercle' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('aucun établissement partenaire')
    await user.clear(screen.getByLabelText('J’ai un code'))
    await user.type(screen.getByLabelText('J’ai un code'), 'campus-demo')
    await user.click(screen.getByRole('button', { name: 'Rejoindre le cercle' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'Campus d’exemple' })).toBeInTheDocument()
    expect(screen.getByText(/Point d’échange de l’établissement/)).toBeInTheDocument()
    expect((await repository.getSwapState()).partner?.code).toBe('CAMPUS-DEMO')

    await user.click(screen.getByRole('link', { name: 'Voir la Bourse' }))
    const wallet = await screen.findByRole('region', { name: 'Mes jetons' })
    expect(within(wallet).getByRole('listitem', { name: 'Réclamations du mois' })).toHaveTextContent('pas de plafond mensuel')
  })
})

describe('Bourse d’échange simulée', () => {
  it('réclamer, fixer le rendez-vous, scanner : la pièce arrive dans le dressing', async () => {
    const { user, repository } = renderApp('/echanges/annonce/l1')
    await user.click(await screen.findByRole('button', { name: 'Réclamer cette pièce · 1 jeton' }))

    expect(await screen.findByRole('heading', { name: 'Fixer le rendez-vous' })).toBeInTheDocument()
    const { ledger } = await repository.getSwapState()
    expect(balanceOf(ledger)).toBe(0)
    expect(heldTokens(ledger)).toBe(1)
    await user.click(screen.getByRole('button', { name: 'Proposer ce rendez-vous' }))

    await user.click(await screen.findByRole('button', { name: /Scanner le code d’Inès/ }))
    expect(await screen.findByRole('heading', { name: 'Remise faite' })).toBeInTheDocument()
    const received = (await repository.listGarments()).find((g) => g.name === 'Pull marin rayé')
    expect(received).toMatchObject({ source: 'swap', size: 'M', status: 'active' })

    await user.click(screen.getByRole('button', { name: '5 sur 5' }))
    expect(await screen.findByText('Merci pour ton avis !')).toBeInTheDocument()
  })

  it('sans jeton disponible, explique comment en gagner un', async () => {
    const { user } = renderApp('/echanges/annonce/l1')
    await user.click(await screen.findByRole('button', { name: 'Réclamer cette pièce · 1 jeton' }))
    await screen.findByRole('heading', { name: 'Fixer le rendez-vous' })
    // Le seul jeton est bloqué : une deuxième réclamation, trouvée sur la carte, est refusée.
    await user.click(screen.getByRole('button', { name: 'Retour à mes échanges' }))
    await user.click(await screen.findByRole('tab', { name: 'Bourse' }))
    await user.click(await screen.findByRole('link', { name: /Jean mom bleu clair/ }))
    expect(await screen.findByText(/Il te faut un jeton/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Réclamer cette pièce · 1 jeton' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('le membre répond dans la messagerie', async () => {
    const { user } = renderApp('/echanges/annonce/l6')
    await user.click(await screen.findByRole('button', { name: /Réclamer cette pièce/ }))
    await user.type(await screen.findByLabelText('Écrire à Inès'), 'Bonjour, ça te va demain ?')
    await user.click(screen.getByRole('button', { name: 'Envoyer' }))
    expect(await screen.findByText('Bonjour, ça te va demain ?')).toBeInTheDocument()
    expect(await screen.findByText('Parfait, ça me va !')).toBeInTheDocument()
  })

  it('proposer une pièce : règles, engagements, puis annonce en ligne', async () => {
    const { user, repository } = renderApp('/echanges/proposer/g10')
    expect(await screen.findByRole('heading', { name: 'Les règles de la communauté' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'J’accepte' }))

    const publish = await screen.findByRole('button', { name: 'Mettre dans la bourse' })
    expect(publish).toBeDisabled()
    await user.click(screen.getByLabelText('La pièce est propre'))
    await user.click(screen.getByLabelText('J’ai signalé les défauts'))
    await user.click(publish)

    expect(await screen.findByRole('list', { name: 'Mes annonces' })).toHaveTextContent('Pull col rond gris')
    const listing = (await repository.getSwapState()).listings.find((l) => l.garmentId === 'g10')
    expect(listing).toMatchObject({ status: 'open' })
    expect(screen.getByRole('list', { name: 'Mes annonces' })).toHaveTextContent('+1 jeton à la remise')
  })

  it('donner une pièce rapporte 1 jeton à la remise', async () => {
    const repository = createLocalRepository({ storage: null, startDate: TEST_TODAY })
    await repository.acceptCommunityRules()
    await repository.publishListing({ garmentId: 'g10', condition: 'good', note: null, circle: null })
    const swap = await repository.simulateIncomingReservation()
    await repository.scheduleSwap(swap.id, 'Place de Jaude', 'Demain, 18 h')
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={[`/echanges/echange/${swap.id}`]}>
        <WardrobeProvider repository={repository}>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </WardrobeProvider>
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: /a scanné mon code/ }))
    expect(await screen.findByText(/Tu as gagné 1 jeton/)).toBeInTheDocument()
    expect(balanceOf((await repository.getSwapState()).ledger)).toBe(2)
    expect(screen.getByRole('link', { name: 'Réclamer une pièce' })).toHaveAttribute('href', '/echanges')
  })
})

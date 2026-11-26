// Rendu de l'appli complète pour les tests d'écrans : données d'exemple en mémoire, jour fixe, routeur en mémoire.
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { AppRoutes } from '../App'
import { WardrobeProvider } from '../app/WardrobeProvider'
import { ToastProvider } from '../components/Toast'
import { createLocalRepository } from '../data/local'

export const TEST_TODAY = '2026-10-27'

export interface RenderOptions {
  /** Abonnement simulé actif dès le départ (Looks complet, Carte, pas de plafond mensuel). */
  subscribed?: boolean
}

export function renderApp(path = '/', options: RenderOptions = {}) {
  const repository = createLocalRepository({ storage: null, startDate: TEST_TODAY })
  // Le simulateur écrit de façon synchrone : l'état est prêt avant le premier chargement des écrans.
  if (options.subscribed) void repository.setSubscribed(true)
  const user = userEvent.setup()
  const utils = render(
    <MemoryRouter initialEntries={[path]}>
      <WardrobeProvider repository={repository}>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </WardrobeProvider>
    </MemoryRouter>,
  )
  return { ...utils, user, repository }
}

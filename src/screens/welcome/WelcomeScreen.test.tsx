// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { firstLaunchPath, hasOnboarded, setOnboarded } from '../../app/onboarding'
import { renderApp } from '../../test/renderApp'

afterEach(() => setOnboarded(false))

describe('accueil guidé', () => {
  it('explique les jetons, la jauge, puis accepte le code de l’école', async () => {
    const { user, repository } = renderApp('/bienvenue')
    expect(await screen.findByRole('heading', { level: 1, name: 'Échange tes pépites, sans argent' })).toBeInTheDocument()
    expect(screen.getByText(/1 pièce donnée = 1 jeton = 1 pièce à réclamer/)).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Suivant' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Scanne ton armoire, gagne un jeton' })).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Pièces scannées' })).toHaveAttribute('aria-valuenow', '17')

    await user.click(screen.getByRole('button', { name: 'Suivant' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Ressors tes pièces oubliées' })).toBeInTheDocument()
    expect(screen.getByText(/tenue construite autour d’une pièce que tu ne portes plus/)).toBeInTheDocument()
    expect(screen.getByText('Étape 3 sur 4')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Suivant' }))
    await screen.findByRole('heading', { level: 1, name: /Ton école ou ton entreprise t’a donné un code/ })
    await user.type(screen.getByLabelText('Code de l’établissement'), 'nimporte')
    await user.click(screen.getByRole('button', { name: 'Valider le code' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('aucun établissement partenaire')
    await user.clear(screen.getByLabelText('Code de l’établissement'))
    await user.type(screen.getByLabelText('Code de l’établissement'), 'campus-demo')
    await user.click(screen.getByRole('button', { name: 'Valider le code' }))
    expect(await screen.findByText(/Bienvenue dans le cercle de Campus d’exemple/)).toBeInTheDocument()
    expect((await repository.getSwapState()).partner?.code).toBe('CAMPUS-DEMO')

    await user.click(screen.getByRole('button', { name: /C’est parti/ }))
    expect(await screen.findByRole('heading', { level: 1, name: /pépites à révéler/ })).toBeInTheDocument()
    expect(hasOnboarded()).toBe(true)
  })

  it('« Passer » mène à l’Accueil, sans code', async () => {
    const { user, repository } = renderApp('/bienvenue')
    await user.click(await screen.findByRole('button', { name: 'Passer' }))
    expect(await screen.findByRole('heading', { level: 1, name: /pépites à révéler/ })).toBeInTheDocument()
    expect((await repository.getSwapState()).partner).toBeNull()
    expect(hasOnboarded()).toBe(true)
  })

  it('au premier lancement seulement, l’adresse de l’Accueil mène à l’accueil guidé', () => {
    expect(firstLaunchPath('/Projet-Ecole/app/', '/Projet-Ecole/app', false)).toBe('/Projet-Ecole/app/bienvenue')
    expect(firstLaunchPath('/app', '/app', false)).toBe('/app/bienvenue')
    // Un lien direct n'est jamais détourné, et l'accueil guidé n'est montré qu'une fois.
    expect(firstLaunchPath('/app/echanges/annonce/l1', '/app', false)).toBeNull()
    expect(firstLaunchPath('/app/', '/app', true)).toBeNull()
  })
})

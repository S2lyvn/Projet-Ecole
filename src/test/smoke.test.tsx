// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from './renderApp'

describe('appli', () => {
  it('affiche les 5 onglets de la maquette et navigue', async () => {
    const { user } = renderApp('/')
    const nav = await screen.findByRole('navigation', { name: 'Navigation principale' })
    const tabs = screen.getAllByRole('link').filter((l) => nav.contains(l))
    expect(tabs.map((t) => t.textContent)).toEqual(['Accueil', 'Armoire', 'Scanner', 'Looks', 'Cercle'])
    expect(await screen.findByRole('heading', { level: 1, name: /Ton armoire a des pépites à révéler/ })).toBeInTheDocument()
    expect(screen.getByText(/Bonjour Léa/)).toBeInTheDocument()
    await user.click(within(nav).getByRole('link', { name: /Armoire/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Armoire' })).toBeInTheDocument()
    await user.click(within(nav).getByRole('link', { name: /Cercle/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Cercle' })).toBeInTheDocument()
  })

  it('l’accueil ne montre aucun montant en euros', async () => {
    const { container } = renderApp('/')
    await screen.findByRole('heading', { level: 1, name: /pépites/ })
    expect(container.textContent).not.toMatch(/€|euro/i)
    expect(screen.getByRole('list', { name: 'Mes repères' })).toHaveTextContent('à gagner en faisant circuler tes pépites')
  })

  it('l’abonnement liste ses avantages, sans prix ni achat de jetons', async () => {
    const { container } = renderApp('/abonnement')
    expect(await screen.findByRole('heading', { level: 1, name: 'Abonnement' })).toBeInTheDocument()
    const perks = screen.getByRole('list', { name: 'Avantages de l’abonnement' })
    expect(within(perks).getAllByRole('listitem')).toHaveLength(4)
    expect(screen.getByRole('region', { name: 'Liste d’attente' })).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/€|\/mois|prix/i)
    expect(container.textContent).toMatch(/ne donne et ne vend aucun jeton/)
  })

  it('le tableau de bord RSE est fictif, agrégé, sans kg ni CO₂ chiffrés', async () => {
    const { container } = renderApp('/partenaire/tableau-de-bord')
    expect(await screen.findByRole('heading', { level: 1, name: 'Tableau de bord RSE' })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Exemple fictif')
    expect(within(screen.getByRole('list', { name: 'Chiffres clés' })).getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByRole('region', { name: 'Définitions' })).toHaveTextContent('Membre actif')
    expect(container.textContent).not.toMatch(/\d\s?(kg|t)\b|\d\s?kgCO|€/)
  })

  it('les anciennes adresses mènent aux nouveaux écrans', async () => {
    renderApp('/bilan')
    expect(await screen.findByRole('heading', { level: 1, name: 'Armoire' })).toBeInTheDocument()
  })

  it('« À sortir » ouvre l’armoire sur les pièces qui dorment', async () => {
    renderApp('/a-sortir')
    expect(await screen.findByRole('button', { name: 'Elles dorment' })).toHaveAttribute('aria-pressed', 'true')
  })
})

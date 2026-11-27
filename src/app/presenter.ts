// Mode présentation : le panneau de démonstration (avancer d'un jour, mode miroir…) ne s'affiche que sur demande,
// pour que les visiteurs venus de la landing voient seulement l'appli.
// Activer : ajouter ?presentation à l'adresse de l'appli. Désactiver : ?presentation=0. Le choix tient le temps de l'onglet.

const KEY = 'deepin.presentation'

/** Décide du mode présentation à partir de l'adresse (prioritaire) et du choix gardé dans l'onglet. */
export function presenterFrom(search: string, stored: string | null): boolean {
  const params = new URLSearchParams(search)
  if (params.has('presentation')) return params.get('presentation') !== '0'
  return stored === '1'
}

/** Lit et mémorise le mode présentation pour l'onglet en cours. */
export function readPresenterMode(): boolean {
  let stored: string | null = null
  try {
    stored = sessionStorage.getItem(KEY)
  } catch {
    /* stockage bloqué : seule l'adresse compte */
  }
  const on = presenterFrom(window.location.search, stored)
  try {
    sessionStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    /* stockage bloqué */
  }
  return on
}

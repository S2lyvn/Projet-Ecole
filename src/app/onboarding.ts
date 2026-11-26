// Accueil guidé : vu une fois par appareil. Préférence locale (comme le thème) : sans stockage, il revient
// simplement au prochain lancement, sans rien bloquer.
const KEY = 'deepin.onboarded'

export function hasOnboarded(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return true
  }
}

export function setOnboarded(done: boolean): void {
  try {
    if (done) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {
    /* stockage bloqué */
  }
}

/**
 * Premier lancement : l'adresse de l'Accueil de l'appli devient celle de l'accueil guidé, AVANT le démarrage du
 * routeur (sinon l'Accueil s'affiche un instant). Un lien direct (annonce, abonnement…) n'est jamais détourné.
 * Renvoie la nouvelle adresse, ou null s'il n'y a rien à faire.
 */
export function firstLaunchPath(pathname: string, basename: string, onboarded: boolean): string | null {
  if (onboarded) return null
  const home = basename.replace(/\/$/, '')
  return pathname === home || pathname === `${home}/` ? `${home}/bienvenue` : null
}

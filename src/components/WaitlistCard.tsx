import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { useLang } from '../app/i18n'
import { track } from '../app/track'

/** Page d'inscription à la file d'attente (systeme.io). Modifiable au build avec VITE_WAITLIST_URL. */
const WAITLIST_URL =
  import.meta.env.VITE_WAITLIST_URL ?? 'https://sullyvan-buatois-chichportich.systeme.io/vitrine#section-e628fc52'

const SEEN_KEY = 'deepin.waitlist.seen'
const DISMISSED_KEY = 'deepin.waitlist.dismissed'
/** L'invitation apparaît après la visite de 2 écrans différents : le visiteur a vu de quoi il s'agit. */
const SCREENS_BEFORE = 2

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* stockage bloqué : la carte reste simplement affichée */
  }
}

/**
 * Invitation à rejoindre la file d'attente (page d'inscription systeme.io), proposée après la visite de la démo.
 * forced : toujours affichée (écran Abonnement), sans « Plus tard ». from : origine envoyée à la mesure d'audience.
 */
export function WaitlistCard({ forced = false, from }: { forced?: boolean; from?: string } = {}) {
  const { pathname } = useLocation()
  const { tr } = useLang()
  const [visible, setVisible] = useState(forced)

  useEffect(() => {
    if (forced) return
    if (read(DISMISSED_KEY) === '1') return
    const seen = new Set<string>(JSON.parse(read(SEEN_KEY) ?? '[]'))
    seen.add(pathname)
    write(SEEN_KEY, JSON.stringify([...seen]))
    if (seen.size >= SCREENS_BEFORE) {
      setVisible(true)
      track('waitlist_card_view')
    }
  }, [pathname, forced])

  if (!visible) return null

  return (
    <section
      aria-label={tr('Liste d’attente', 'Waiting list')}
      className="mt-2 flex flex-col gap-3 rounded-3xl border border-line bg-accent-tint p-4 text-accent-ink"
    >
      <div>
        <h2 className="font-display text-lg font-bold leading-tight">
          {forced
            ? tr('L’abonnement arrive bientôt.', 'The subscription is coming soon.')
            : tr('Tu aimes ? Sois prévenu·e du lancement.', 'Like it? Be the first to know when we launch.')}
        </h2>
        <p className="mt-1 text-[14px] leading-snug">
          {forced
            ? tr(
                'Laisse ton e-mail : on te prévient le jour où l’abonnement ouvre. Un seul e-mail, pas de newsletter.',
                'Leave your e-mail: we’ll tell you the day the subscription opens. A single e-mail, no newsletter.',
              )
            : tr(
                'Rejoins la liste d’attente : un seul e-mail, le jour où DeepIN Armour ouvre. Pas de newsletter.',
                'Join the waiting list: a single e-mail, the day DeepIN Armour opens. No newsletter.',
              )}
        </p>
      </div>
      <div className="flex gap-2">
        <a
          href={WAITLIST_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('waitlist_click', from ? { from } : {})}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-accent px-4 text-[15px] font-bold text-on-accent no-underline"
        >
          {tr('Rejoindre la liste d’attente', 'Join the waiting list')}
        </a>
        {!forced && (
        <button
          type="button"
          onClick={() => {
            track('waitlist_later')
            write(DISMISSED_KEY, '1')
            setVisible(false)
          }}
          className="min-h-[48px] rounded-2xl px-3 text-[14px] font-medium"
        >
          {tr('Plus tard', 'Later')}
        </button>
        )}
      </div>
    </section>
  )
}

// Avantage réservé à l'abonnement (ou à la licence d'un établissement partenaire) : un rappel sobre, sans culpabiliser.
import { Link } from 'react-router'
import { useLang } from '../app/i18n'
import { track } from '../app/track'
import { Icon } from './Icon'

export function PremiumLock({ title, children, from }: { title: string; children?: string; from: string }) {
  const { tr } = useLang()
  return (
    <section
      aria-label={title}
      className="flex items-start gap-3 rounded-3xl border border-dashed border-outline bg-surface p-4"
    >
      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-sun text-on-sun">
        <Icon name="infinity" size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className="m-0 font-display text-[16px] leading-tight font-bold">{title}</h2>
        {children && <p className="m-0 text-sm text-muted">{children}</p>}
        <Link
          to="/abonnement"
          onClick={() => track('subscription_click', { from })}
          className="mt-1 inline-flex min-h-11 items-center text-sm font-bold text-accent-ink underline"
        >
          {tr('Voir l’abonnement', 'See the subscription')}
        </Link>
      </div>
    </section>
  )
}

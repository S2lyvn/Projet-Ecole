// Abonnement (écran de démo) : des avantages propres, indépendants des jetons. Aucun prix, aucun paiement :
// la liste d'attente mesure l'intérêt. L'abonnement ne donne et ne vend jamais de jetons.
import { useEffect } from 'react'
import { countLabel, useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { track } from '../../app/track'
import { useWardrobe } from '../../app/WardrobeProvider'
import { ButtonLink } from '../../components/Button'
import { Icon } from '../../components/Icon'
import type { IconName } from '../../components/Icon'
import { SubScreenHeader } from '../../components/SubScreenHeader'
import { WaitlistCard } from '../../components/WaitlistCard'
import { FREE_CLAIMS_PER_MONTH, MAX_OPEN_RESERVATIONS } from '../../domain/tokens'

export function SubscriptionScreen() {
  const { tr, lang } = useLang()
  const { plan } = useMembership()
  const partner = useWardrobe().data.swaps.partner

  useEffect(() => {
    track('subscription_view')
  }, [])

  const perks: { icon: IconName; title: string; text: string }[] = [
    {
      icon: 'infinity',
      title: tr('Réclamer plus souvent', 'Claim more often'),
      text:
        lang === 'en'
          ? `Without a subscription: ${countLabel(FREE_CLAIMS_PER_MONTH, lang, ['réclamation', 'réclamations'], ['claim', 'claims'])} a month. With it, use your tokens when you like (${MAX_OPEN_RESERVATIONS} claims at a time). Each piece still costs 1 token.`
          : `Sans abonnement : ${countLabel(FREE_CLAIMS_PER_MONTH, lang, ['réclamation', 'réclamations'], ['claim', 'claims'])} par mois. Avec, tu utilises tes jetons quand tu veux (${MAX_OPEN_RESERVATIONS} réclamations à la fois). Chaque pièce coûte toujours 1 jeton.`,
    },
    {
      icon: 'looks',
      title: tr('Looks en illimité', 'Unlimited Looks'),
      text: tr(
        'Autant de propositions que tu veux, construites avec ton armoire, et bientôt le conseil selon la météo.',
        'As many outfit ideas as you like, built from your wardrobe, and soon weather-based advice.',
      ),
    },
    {
      icon: 'pin',
      title: tr('La carte du Cercle', 'The Circle map'),
      text: tr('Les pièces et les membres de chaque quartier, d’un coup d’œil.', 'The pieces and members of each neighbourhood, at a glance.'),
    },
    {
      icon: 'mail',
      title: tr('Alertes à ma taille', 'Alerts in my sizes'),
      text: tr('Prévenu·e quand une pièce à ta taille arrive près de chez toi.', 'Get notified when a piece in your size turns up near you.'),
    },
  ]

  return (
    <>
      <SubScreenHeader
        title={tr('Abonnement', 'Subscription')}
        subtitle={tr('Pour aller plus loin, à ton rythme.', 'For when you want more, at your own pace.')}
        backTo="/echanges"
        backLabel={tr('Retour au Cercle', 'Back to the Circle')}
      />

      {plan !== 'free' && (
        <p role="status" className="m-0 rounded-2xl bg-accent-tint px-4 py-3 text-sm font-bold text-accent-ink">
          {plan === 'partner' && partner
            ? lang === 'en'
              ? `${partner.name}’s licence already gives you all of this.`
              : `La licence de ${partner.name} te donne déjà tout cela.`
            : tr('Abonnement actif (simulé dans la démo).', 'Subscription active (simulated in the demo).')}
        </p>
      )}

      <ul className="m-0 flex list-none flex-col gap-2.5 p-0" aria-label={tr('Avantages de l’abonnement', 'Subscription perks')}>
        {perks.map((p) => (
          <li key={p.title} className="flex items-start gap-3 rounded-3xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)]">
            <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-sun text-on-sun">
              <Icon name={p.icon} size={20} />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <strong className="font-display text-[16px] leading-tight">{p.title}</strong>
              <span className="text-sm text-muted">{p.text}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-1.5 rounded-3xl bg-tile p-4 text-sm leading-snug">
        <p className="m-0 font-bold">{tr('Ce qui ne change pas', 'What stays the same')}</p>
        <p className="m-0">
          {tr(
            'L’abonnement ne donne et ne vend aucun jeton : un jeton se gagne toujours en donnant une pièce. Donner reste gratuit et illimité, l’armoire reste sans limite de pièces.',
            'The subscription never gives or sells tokens: you still earn a token by giving a piece. Giving stays free and unlimited, and your wardrobe has no piece limit.',
          )}
        </p>
      </div>

      <WaitlistCard forced from="abonnement" />

      <ButtonLink to="/partenaire" size="md">
        <Icon name="key" size={18} />
        {tr('Mon école ou mon entreprise est partenaire', 'My school or company is a partner')}
      </ButtonLink>
    </>
  )
}

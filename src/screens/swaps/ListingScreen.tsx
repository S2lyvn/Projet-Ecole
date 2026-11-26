// Fiche d'une annonce de la bourse : la pièce, le membre, et « Réclamer cette pièce » (1 jeton bloqué).
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useWardrobe } from '../../app/WardrobeProvider'
import { Button, ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { Chip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { SubScreenHeader } from '../../components/SubScreenHeader'
import { useToast } from '../../components/Toast'
import { Link } from 'react-router'
import { formatDay, useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { track } from '../../app/track'
import {
  INSUFFICIENT_AFTER_BONUS_MESSAGE,
  INSUFFICIENT_AFTER_BONUS_MESSAGE_EN,
  RESERVE_REFUSAL_MESSAGES,
  RESERVE_REFUSAL_MESSAGES_EN,
  canReserve,
  tokenCostOf,
} from '../../domain/tokens'
import { ME, formatDistance, isSwapOpen, neighborhoodDistanceKm, openReservationsOf } from '../../domain/swaps'
import { CATEGORY_LABELS, CONDITION_LABELS } from '../../domain/wording'
import { ItemTile, MemberLine, SimulationNote, TokenCoin, memberAvatar } from './parts'

export function ListingScreen() {
  const { listingId } = useParams()
  const { data, run } = useWardrobe()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const membership = useMembership()
  const { tr, lang } = useLang()
  const community = data.swaps
  const listing = community.listings.find((l) => l.id === listingId)

  if (!listing) {
    return (
      <>
        <SubScreenHeader title="Annonce" backTo="/echanges" backLabel="Retour à la bourse" />
        <EmptyState title="Annonce introuvable">Elle a peut-être été retirée.</EmptyState>
      </>
    )
  }

  const mine = listing.ownerId === ME
  const owner = community.members.find((m) => m.id === listing.ownerId)
  const swap = community.swaps.find((s) => s.listingId === listing.id && (isSwapOpen(s) || s.status === 'completed'))
  const cost = tokenCostOf(listing.item)
  const check = canReserve({
    isAdult: community.isAdult,
    isOwner: mine,
    openReservations: openReservationsOf(community.swaps, ME),
    balance: membership.spendable,
    cost,
    frozen: membership.frozen,
    claimsLeft: membership.claimsLeft,
  })
  const quotaReached = !check.ok && check.reason === 'monthly_quota_reached'
  const inPartnerCircle = community.partner !== null && listing.circle === community.partner.name

  async function reserve() {
    if (busy || !listing) return
    setBusy(true)
    try {
      const created = await run((r) => r.reserveListing(listing.id))
      navigate(`/echanges/echange/${created.id}`)
      showToast(tr('Réclamée ! Ton jeton est mis de côté jusqu’à la remise.', 'Claimed! Your token is set aside until handover.'))
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Réservation impossible pour le moment.')
      setBusy(false)
    }
  }

  async function withdraw() {
    if (busy || !listing) return
    setBusy(true)
    try {
      await run((r) => r.withdrawListing(listing.id))
      navigate('/echanges?vue=annonces')
      showToast('Annonce retirée. La pièce reste dans ton dressing.')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Action impossible pour le moment.')
      setBusy(false)
    }
  }

  return (
    <>
      <SubScreenHeader
        title={listing.item.name}
        backTo={mine ? '/echanges?vue=annonces' : '/echanges'}
        backLabel={mine ? 'Retour à mes annonces' : 'Retour à la bourse'}
      />

      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="relative flex justify-center"
      >
        <ItemTile item={listing.item} size="hero" />
      </motion.div>

      <div className="flex flex-wrap gap-2">
        <Chip tone="accent">{CATEGORY_LABELS[listing.item.category]}</Chip>
        {listing.item.size && <Chip tone="accent">Taille {listing.item.size}</Chip>}
        <Chip tone="fresh">{CONDITION_LABELS[listing.condition]}</Chip>
        {listing.circle && <Chip tone="wash">{listing.circle}</Chip>}
      </div>

      {listing.note && <p className="m-0 text-[15px] text-pretty">« {listing.note} »</p>}

      {owner && (
        <Card tight className="flex-row! items-center">
          {memberAvatar(owner)}
          <div className="flex min-w-0 flex-col">
            <span className="text-[15px] font-bold">{owner.displayName}</span>
            <MemberLine member={owner} />
            <span className="text-xs text-muted">
              {owner.swapsCount} échanges réussis · membre depuis {owner.memberSince}
            </span>
          </div>
        </Card>
      )}

      <p className="m-0 text-[13px] text-muted">
        {owner && !mine
          ? `${formatDistance(neighborhoodDistanceKm(community.neighborhood, owner.neighborhood))}${
              owner.neighborhood === community.neighborhood ? '' : ` de ton quartier (${community.neighborhood})`
            }. `
          : ''}
        {inPartnerCircle && community.partner
          ? `Remise au point d’échange de l’établissement : ${community.partner.exchangePoint}. `
          : `Remise en main propre dans un lieu public de ${listing.city}. `}
        Jamais d’adresse personnelle.
      </p>

      <div className="mt-auto flex flex-col gap-2.5">
        {mine ? (
          listing.status === 'open' ? (
            <Button disabled={busy} onClick={() => void withdraw()}>
              Retirer l’annonce
            </Button>
          ) : swap ? (
            <ButtonLink to={`/echanges/echange/${swap.id}`} variant="primary" size="lg">
              Voir l’échange
            </ButtonLink>
          ) : null
        ) : swap ? (
          <ButtonLink to={`/echanges/echange/${swap.id}`} variant="primary" size="lg">
            Voir mon échange
          </ButtonLink>
        ) : listing.status !== 'open' ? (
          <EmptyState title="Déjà réservée">Quelqu’un a été plus rapide. D’autres pièces t’attendent.</EmptyState>
        ) : (
          <>
            <Button
              variant="primary"
              size="lg"
              disabled={busy}
              aria-disabled={!check.ok}
              aria-describedby={check.ok ? undefined : 'reserve-refusal'}
              onClick={() => (check.ok ? void reserve() : undefined)}
            >
              <TokenCoin size={24} />
              {lang === 'en' ? `Claim this piece · ${cost} token` : `Réclamer cette pièce · ${cost} jeton`}
            </Button>
            {quotaReached ? (
              <QuotaReached renewal={membership.renewal} />
            ) : (
              !check.ok && (
                <p id="reserve-refusal" className="m-0 text-center text-sm text-amber-ink">
                  {check.reason === 'insufficient_tokens' && membership.bonus !== null
                    ? lang === 'en'
                      ? INSUFFICIENT_AFTER_BONUS_MESSAGE_EN
                      : INSUFFICIENT_AFTER_BONUS_MESSAGE
                    : (lang === 'en' ? RESERVE_REFUSAL_MESSAGES_EN : RESERVE_REFUSAL_MESSAGES)[check.reason]}
                </p>
              )
            )}
            {check.ok && (
              <p className="m-0 text-center text-[13px] text-muted">
                {membership.claimsLeft === null
                  ? tr(
                      'Ton jeton sera mis de côté, puis utilisé quand tu confirmes la remise. Si tu annules, tu le récupères.',
                      'Your token is set aside, then used when you confirm the handover. If you cancel, you get it back.',
                    )
                  : tr(
                      'Ce sera ta réclamation du mois. Ton jeton sera mis de côté jusqu’à la remise ; si tu annules, tu récupères les deux.',
                      'This will be your claim for the month. Your token is set aside until handover; if you cancel, you get both back.',
                    )}
              </p>
            )}
          </>
        )}
        <SimulationNote />
      </div>
    </>
  )
}

/** Quota du mois atteint : explication sans reproche, et l'abonnement comme option (jamais un achat de jetons). */
function QuotaReached({ renewal }: { renewal: string }) {
  const { tr, lang, locale } = useLang()
  useEffect(() => {
    track('quota_reached')
  }, [])
  return (
    <div id="reserve-refusal" role="status" className="flex flex-col gap-2 rounded-3xl bg-accent-tint p-4 text-accent-ink">
      <p className="m-0 font-display text-[17px] leading-tight font-bold">
        {tr('Ta réclamation du mois est utilisée', 'You’ve already made this month’s claim')}
      </p>
      <p className="m-0 text-sm leading-snug">
        {lang === 'en'
          ? `Your next one arrives on ${formatDay(renewal, locale)}. Until then, your tokens stay safe and you can give as much as you like.`
          : `La prochaine arrive le ${formatDay(renewal, locale)}. D’ici là, tes jetons restent de côté, et tu peux donner autant que tu veux.`}
      </p>
      <Link
        to="/abonnement"
        onClick={() => track('subscription_click', { from: 'quota' })}
        className="inline-flex min-h-11 items-center text-sm font-bold underline"
      >
        {tr('Envie de réclamer plus souvent ? Découvre l’abonnement', 'Want to claim more often? See the subscription')}
      </Link>
      <p className="m-0 text-[12px]">
        {tr('Chaque pièce coûte toujours 1 jeton, abonnement ou pas.', 'Each piece still costs 1 token, subscription or not.')}
      </p>
    </div>
  )
}

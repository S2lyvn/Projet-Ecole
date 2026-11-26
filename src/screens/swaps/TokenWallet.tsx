// En haut du Cercle : jetons disponibles, bloqués, jeton bonus (gelé ou utilisable) et réclamations du mois.
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { countLabel, formatDay, useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { track } from '../../app/track'
import { useWardrobe } from '../../app/WardrobeProvider'
import { Icon } from '../../components/Icon'
import { BONUS_REFREEZE_DAYS, FREE_CLAIMS_PER_MONTH, SCAN_MILESTONE, bonusSecuredOn } from '../../domain/tokens'
import { TokenCoin } from './parts'

/** « Réclamation du mois : disponible · la prochaine le 1er décembre » (ou « x sur N » si le quota passe à 2 ou 3). */
function claimsText(left: number, lang: 'fr' | 'en', renewal: string): string {
  if (FREE_CLAIMS_PER_MONTH === 1) {
    return lang === 'en'
      ? `This month’s claim: ${left > 0 ? 'available' : 'done'} · next one on ${renewal}.`
      : `Réclamation du mois : ${left > 0 ? 'disponible' : 'faite'} · la prochaine le ${renewal}.`
  }
  return lang === 'en'
    ? `${left} of ${FREE_CLAIMS_PER_MONTH} claims left this month · renews on ${renewal}.`
    : `${left} sur ${FREE_CLAIMS_PER_MONTH} réclamations restantes ce mois · renouvellement le ${renewal}.`
}

const ROW = 'flex min-h-11 items-center gap-2.5 rounded-2xl bg-surface/70 px-3 py-2 text-[14px] leading-snug text-ink'

export function TokenWallet() {
  const { data } = useWardrobe()
  const m = useMembership()
  const { tr, lang, locale } = useLang()
  const [info, setInfo] = useState(false)
  const tokens = (n: number) => countLabel(n, lang, ['jeton', 'jetons'], ['token', 'tokens'])
  const partner = data.swaps.partner

  return (
    <section aria-label={tr('Mes jetons', 'My tokens')} className="flex flex-col gap-2.5 rounded-3xl bg-accent-tint p-4 text-accent-ink">
      <div className="flex items-center gap-3">
        <div className="flex items-center -space-x-2" aria-hidden="true">
          <AnimatePresence initial={false}>
            {Array.from({ length: Math.min(m.spendable, 4) }, (_, i) => (
              <motion.span
                key={`coin-${i}`}
                initial={{ y: -30, rotate: -90, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 14 } }}
                exit={{ scale: 0, opacity: 0 }}
              >
                <TokenCoin size={34} />
              </motion.span>
            ))}
            {Array.from({ length: Math.min(m.held + m.frozen, 2) }, (_, i) => (
              <motion.span key={`held-${i}`} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                <TokenCoin size={34} muted />
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <motion.span
            key={m.spendable}
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="font-display text-2xl leading-tight font-bold"
          >
            {tokens(m.spendable)}
          </motion.span>
          <span className="text-xs">
            {tr(m.spendable > 1 ? 'disponibles pour réclamer' : 'disponible pour réclamer', 'available to claim')}
          </span>
        </div>
        <button
          type="button"
          aria-expanded={info}
          aria-controls="token-rule"
          aria-label={tr('Comment marchent les jetons ?', 'How do tokens work?')}
          onClick={() => setInfo((v) => !v)}
          className="grid size-11 flex-none place-items-center rounded-full text-lg font-bold"
        >
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-full border-2 border-current text-sm">
            i
          </span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {info && (
          <motion.div
            id="token-rule"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex flex-col gap-1.5 overflow-hidden text-sm leading-snug"
          >
            <p className="m-0">
              {tr(
                '1 pièce donnée = 1 jeton = 1 pièce à réclamer, chez n’importe quel membre. Pas d’expiration, pas d’achat de jetons, pas d’euros.',
                '1 piece given = 1 token = 1 piece to claim, from any member. No expiry, no buying tokens, no euros.',
              )}
            </p>
            <p className="m-0">
              {lang === 'en'
                ? `Without a subscription: ${countLabel(FREE_CLAIMS_PER_MONTH, lang, ['réclamation', 'réclamations'], ['claim', 'claims'])} a month (it resets on the 1st), which uses 1 token as usual. Giving stays free and unlimited.`
                : `Sans abonnement : ${countLabel(FREE_CLAIMS_PER_MONTH, lang, ['réclamation', 'réclamations'], ['claim', 'claims'])} par mois (le compteur repart le 1er), qui utilise 1 jeton comme toujours. Donner reste gratuit et illimité.`}
            </p>
            <p className="m-0">
              {lang === 'en'
                ? `Bonus: 1 token, once, when your wardrobe reaches ${SCAN_MILESTONE} scanned pieces. It unlocks when you list a piece to swap, and stays yours if the piece stays listed for ${BONUS_REFREEZE_DAYS} days.`
                : `Bonus : 1 jeton, une seule fois, quand ton armoire atteint ${SCAN_MILESTONE} pièces scannées. Il se débloque quand tu publies une pièce à l’échange, et il est à toi si elle reste en ligne ${BONUS_REFREEZE_DAYS} jours.`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {m.held > 0 && (
          <li className={ROW}>
            <Icon name="lock" size={18} />
            <span>
              {lang === 'en'
                ? `${tokens(m.held)} set aside for ${m.held > 1 ? 'your claims' : 'your claim'} in progress`
                : `${tokens(m.held)} ${m.held > 1 ? 'mis de côté pour tes réclamations' : 'mis de côté pour ta réclamation'} en cours`}
            </span>
          </li>
        )}

        <li className={ROW} aria-label={tr('Jeton bonus', 'Bonus token')}>
          <Icon name={m.bonus?.status === 'frozen' ? 'snow' : 'gift'} size={18} />
          <span className="min-w-0 flex-1">
            {m.bonus === null ? (
              <>
                {lang === 'en'
                  ? `Bonus token: ${m.scan.valid}/${SCAN_MILESTONE} pieces scanned. `
                  : `Jeton bonus : ${m.scan.valid}/${SCAN_MILESTONE} pièces scannées. `}
                <Link to="/scanner" className="font-bold text-accent-ink underline">
                  {tr('Scanner', 'Scan')}
                </Link>
              </>
            ) : m.bonus.status === 'frozen' ? (
              <>
                <strong>{tr('Jeton bonus gelé', 'Bonus token frozen')}</strong>
                {' · '}
                {m.bonus.reason === 'withdrawn_early'
                  ? lang === 'en'
                    ? `you took your piece down less than ${BONUS_REFREEZE_DAYS} days after listing it. List a piece (the same or another) to get it back. `
                    : `tu as retiré ta pièce moins de ${BONUS_REFREEZE_DAYS} jours après l’avoir publiée. Publie une pièce (la même ou une autre) pour le récupérer. `
                  : tr('publie une pièce à l’échange pour le débloquer. ', 'list a piece to swap to unlock it. ')}
                <Link to="/armoire?filtre=dort" className="font-bold text-accent-ink underline">
                  {tr('Publier une pièce', 'List a piece')}
                </Link>
              </>
            ) : (
              <>
                <strong>{tr('Jeton bonus utilisable', 'Bonus token ready to use')}</strong>
                {data.today < bonusSecuredOn(m.bonus.unlockedOn) &&
                  (lang === 'en'
                    ? ` · keep your piece listed until ${formatDay(bonusSecuredOn(m.bonus.unlockedOn), locale)} to keep it.`
                    : ` · laisse ta pièce en ligne jusqu’au ${formatDay(bonusSecuredOn(m.bonus.unlockedOn), locale)} pour le garder.`)}
              </>
            )}
          </span>
        </li>

        <li className={ROW} aria-label={tr('Réclamations du mois', 'Claims this month')}>
          <Icon name={m.claimsLeft === null ? 'infinity' : 'swap'} size={18} />
          <span className="min-w-0 flex-1">
            {m.plan === 'partner' && partner ? (
              lang === 'en' ? (
                `${partner.name}: claim as often as you like, your school or company has you covered.`
              ) : (
                `${partner.name} : réclame quand tu veux, pas de plafond mensuel grâce à ton établissement.`
              )
            ) : m.plan === 'subscriber' ? (
              tr('Abonnement (démo) : pas de plafond mensuel.', 'Subscription (demo): no monthly cap.')
            ) : (
              <>
                {claimsText(m.claimsLeft ?? 0, lang, formatDay(m.renewal, locale))}{' '}
                <Link
                  to="/abonnement"
                  onClick={() => track('subscription_click', { from: 'portefeuille' })}
                  className="font-bold text-accent-ink underline"
                >
                  {tr('Réclamer plus souvent ?', 'Claim more often?')}
                </Link>
              </>
            )}
          </span>
        </li>
      </ul>
    </section>
  )
}

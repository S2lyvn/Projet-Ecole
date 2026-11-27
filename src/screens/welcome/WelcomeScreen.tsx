// Accueil guidé au premier lancement (recommandé par les tests « clientes » du 26 novembre 2026) :
// 1. la règle des jetons, 2. la jauge de numérisation et le jeton bonus, 3. Looks (tenue autour d'une pièce oubliée),
// 4. le code de l'école ou de l'entreprise.
import { AnimatePresence, motion } from 'motion/react'
import { useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { setOnboarded } from '../../app/onboarding'
import { track } from '../../app/track'
import { useWardrobe } from '../../app/WardrobeProvider'
import { BrandLogo, Butterfly } from '../../components/Brand'
import { Button } from '../../components/Button'
import { GarmentGlyph } from '../../components/GarmentTile'
import { ScanGauge } from '../../components/ScanGauge'
import { UNKNOWN_PARTNER_CODE_MESSAGE } from '../../data/localSwaps'
import { DEMO_PARTNER } from '../../data/sampleCommunity'
import { BONUS_REFREEZE_DAYS, FREE_CLAIMS_PER_MONTH, SCAN_MILESTONE } from '../../domain/tokens'
import { TokenCoin } from '../swaps/parts'

const STEPS = 4
/** Étape du code d'établissement (la dernière). */
const CODE_STEP = STEPS - 1

export function WelcomeScreen() {
  const { tr, lang, setLang } = useLang()
  const { data, run } = useWardrobe()
  const { scan } = useMembership()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const codeId = useId()
  const partner = data.swaps.partner

  function finish(how: 'done' | 'skip') {
    setOnboarded(true)
    // Aucune donnée personnelle : seulement l'étape atteinte et la façon de terminer.
    track('onboarding_done', { how, step: String(step + 1), partner: partner ? 'yes' : 'no' })
    navigate('/', { replace: true })
  }

  async function join() {
    if (busy || code.trim() === '') return
    setBusy(true)
    setError(null)
    try {
      await run((r) => r.joinPartnerCircle(code))
      track('partner_code_entered', { result: 'ok', from: 'onboarding' })
    } catch (e) {
      track('partner_code_entered', { result: 'unknown', from: 'onboarding' })
      setError(
        e instanceof Error && e.message === UNKNOWN_PARTNER_CODE_MESSAGE
          ? tr('Ce code ne correspond à aucun établissement partenaire.', 'This code doesn’t match any partner school or company.')
          : tr('Code impossible à vérifier pour le moment.', 'Could not check the code right now.'),
      )
    } finally {
      setBusy(false)
    }
  }

  const titles = [
    tr('Échange tes pépites, sans argent', 'Swap your gems, no money involved'),
    tr('Scanne ton armoire, gagne un jeton', 'Scan your wardrobe, earn a token'),
    tr('Ressors tes pièces oubliées', 'Bring your forgotten pieces back'),
    tr('Ton école ou ton entreprise t’a donné un code ?', 'Did your school or company give you a code?'),
  ]

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <BrandLogo width={120} />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            className="grid min-h-11 min-w-11 place-items-center rounded-full text-[13px] font-bold text-accent-ink"
          >
            {lang === 'fr' ? 'EN' : 'FR'}
          </button>
          <button type="button" onClick={() => finish('skip')} className="min-h-11 rounded-full px-3 text-sm font-bold text-muted">
            {tr('Passer', 'Skip')}
          </button>
        </div>
      </div>

      <p className="m-0 text-sm font-bold text-muted" aria-live="polite">
        {lang === 'en' ? `Step ${step + 1} of ${STEPS}` : `Étape ${step + 1} sur ${STEPS}`}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          aria-labelledby="screen-title"
          className="flex flex-1 flex-col gap-4"
        >
          <h1
            id="screen-title"
            tabIndex={-1}
            className="m-0 font-display text-[30px] leading-[1.08] font-bold tracking-[-0.02em] text-balance"
          >
            {titles[step]}
          </h1>

          {step === 0 && (
            <>
              <div aria-hidden="true" className="flex items-center justify-center gap-3 py-4">
                <span className="grid size-20 place-items-center rounded-[24px] bg-t0">
                  <GarmentGlyph garment={{ name: 'T-shirt', category: 'tee', color: '#F28CA8' }} size={56} />
                </span>
                <span className="text-2xl font-bold text-muted">=</span>
                <TokenCoin size={64} />
                <span className="text-2xl font-bold text-muted">=</span>
                <span className="grid size-20 place-items-center rounded-[24px] bg-t1">
                  <GarmentGlyph garment={{ name: 'Robe', category: 'dress', color: '#4FB596' }} size={56} />
                </span>
              </div>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-snug">
                <li>{tr('1 pièce donnée = 1 jeton = 1 pièce à réclamer, chez n’importe quel membre.', '1 piece given = 1 token = 1 piece to claim, from any member.')}</li>
                <li>{tr('Le jeton arrive à la remise, en main propre, dans un lieu public.', 'The token arrives at handover, in person, in a public place.')}</li>
                <li>
                  {lang === 'en'
                    ? `${FREE_CLAIMS_PER_MONTH} claim a month is included; giving is free and unlimited.`
                    : `${FREE_CLAIMS_PER_MONTH} réclamation par mois est incluse ; donner est gratuit et illimité.`}
                </li>
                <li>{tr('Pas d’euros, pas d’achat de jetons, pas d’expiration.', 'No euros, no buying tokens, no expiry.')}</li>
              </ul>
            </>
          )}

          {step === 1 && (
            <>
              <p className="m-0 text-[15px] leading-snug">
                {lang === 'en'
                  ? `Add your pieces one by one (photo, category, colour). At ${SCAN_MILESTONE} pieces, you get 1 bonus token, once.`
                  : `Ajoute tes pièces une à une (photo, catégorie, couleur). À ${SCAN_MILESTONE} pièces, tu reçois 1 jeton bonus, une seule fois.`}
              </p>
              <ScanGauge scan={scan} />
              <p className="m-0 rounded-2xl bg-accent-tint px-4 py-3 text-sm leading-snug text-accent-ink">
                {lang === 'en'
                  ? `The bonus unlocks when you list a piece to swap, and it’s yours if the piece stays listed ${BONUS_REFREEZE_DAYS} days.`
                  : `Le bonus se débloque quand tu publies une pièce à l’échange, et il est à toi si elle reste en ligne ${BONUS_REFREEZE_DAYS} jours.`}
              </p>
            </>
          )}

          {step === 2 && (
            <>
              <div aria-hidden="true" className="flex items-end justify-center gap-3 py-4">
                <span className="grid size-16 place-items-center rounded-[20px] bg-t1">
                  <GarmentGlyph garment={{ name: 'Pull', category: 'long', color: '#8FA7C9' }} size={44} />
                </span>
                <span className="relative grid size-24 place-items-center rounded-[26px] bg-t0 ring-2 ring-accent">
                  <GarmentGlyph garment={{ name: 'Robe', category: 'dress', color: '#B98AC9' }} size={64} />
                  <span className="absolute -top-3 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-on-accent">
                    {tr('Oubliée', 'Forgotten')}
                  </span>
                </span>
                <span className="grid size-16 place-items-center rounded-[20px] bg-t2">
                  <GarmentGlyph garment={{ name: 'Baskets', category: 'shoes', color: '#F2EDE4' }} size={44} />
                </span>
              </div>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-snug">
                <li>
                  {tr(
                    'Chaque jour, Looks te propose une tenue construite autour d’une pièce que tu ne portes plus.',
                    'Every day, Looks suggests an outfit built around a piece you no longer wear.',
                  )}
                </li>
                <li>{tr('Tu la portes ? Un geste suffit pour le noter.', 'Wearing it? One tap records it.')}</li>
                <li>
                  {tr(
                    'Gratuit : 1 proposition par jour. Avec l’abonnement : Looks complet, selon ton armoire et la météo.',
                    'Free: 1 suggestion a day. With the subscription: full Looks, based on your wardrobe and the weather.',
                  )}
                </li>
              </ul>
            </>
          )}

          {step === CODE_STEP &&
            (partner ? (
              <div role="status" className="flex flex-col items-start gap-2 rounded-3xl bg-accent-tint p-4 text-accent-ink">
                <Butterfly height={40} />
                <p className="m-0 font-display text-xl font-bold">
                  {lang === 'en' ? `Welcome to ${partner.name}’s circle!` : `Bienvenue dans le cercle de ${partner.name} !`}
                </p>
                <p className="m-0 text-sm">
                  {tr(
                    'Réclame quand tu veux : ton établissement te couvre. Ses pièces apparaissent dans la Bourse.',
                    'Claim as often as you like: your school or company has you covered. Its pieces show on the Swap board.',
                  )}
                </p>
              </div>
            ) : (
              <form
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  void join()
                }}
              >
                <p className="m-0 text-[15px] leading-snug">
                  {tr(
                    'Il t’ouvre le cercle privé de ton établissement : pas de plafond mensuel, et un point d’échange sur place.',
                    'It opens your school or company’s private circle: no monthly cap, and an exchange point on site.',
                  )}
                </p>
                <label htmlFor={codeId} className="text-[15px] font-bold">
                  {tr('Code de l’établissement', 'School or company code')}
                </label>
                <input
                  id={codeId}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-invalid={error !== null}
                  aria-describedby={`${codeId}-hint`}
                  className="min-h-12 rounded-[14px] border border-outline bg-surface px-4 text-[17px] font-bold tracking-[0.06em] text-ink uppercase"
                />
                {error ? (
                  <p id={`${codeId}-hint`} role="alert" className="m-0 text-sm text-amber-ink">
                    {error}
                  </p>
                ) : (
                  <p id={`${codeId}-hint`} className="m-0 text-[13px] text-muted">
                    {lang === 'en'
                      ? `No code? No problem, you can add it later in the Circle. Demo: try ${DEMO_PARTNER.code}.`
                      : `Pas de code ? Aucun souci, tu pourras l’ajouter plus tard dans le Cercle. Démo : essaie ${DEMO_PARTNER.code}.`}
                  </p>
                )}
                <Button type="submit" disabled={busy || code.trim() === ''}>
                  {tr('Valider le code', 'Use this code')}
                </Button>
              </form>
            ))}
        </motion.section>
      </AnimatePresence>

      <div className="flex flex-col gap-3">
        <div aria-hidden="true" className="flex justify-center gap-2">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={['h-2 rounded-full transition-all', i === step ? 'w-6 bg-accent' : 'w-2 bg-outline'].join(' ')} />
          ))}
        </div>
        <div className="flex gap-2.5">
          {step > 0 && (
            <Button className="min-w-0 flex-1" onClick={() => setStep(step - 1)}>
              {tr('Retour', 'Back')}
            </Button>
          )}
          {step < STEPS - 1 ? (
            <Button variant="primary" size="lg" className="min-w-0 flex-[2]" onClick={() => setStep(step + 1)}>
              {tr('Suivant', 'Next')}
            </Button>
          ) : (
            <Button variant="primary" size="lg" className="min-w-0 flex-[2]" onClick={() => finish('done')}>
              {partner ? tr('C’est parti !', 'Let’s go!') : tr('Commencer sans code', 'Start without a code')}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

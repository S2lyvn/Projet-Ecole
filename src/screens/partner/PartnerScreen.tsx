// « J'ai un code » : un membre rejoint le cercle privé de son établissement partenaire (B2B2C).
// La licence de l'établissement couvre tous ses membres : pas de quota, pas d'abonnement individuel.
import { useId, useState } from 'react'
import { useLang } from '../../app/i18n'
import { track } from '../../app/track'
import { useWardrobe } from '../../app/WardrobeProvider'
import { Button, ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { SubScreenHeader } from '../../components/SubScreenHeader'
import { useToast } from '../../components/Toast'
import { UNKNOWN_PARTNER_CODE_MESSAGE } from '../../data/localSwaps'
import { DEMO_PARTNER } from '../../data/sampleCommunity'

export function PartnerScreen() {
  const { data, run, demo } = useWardrobe()
  const { tr, lang } = useLang()
  const { showToast } = useToast()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inputId = useId()
  const partner = data.swaps.partner

  async function join() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const joined = await run((r) => r.joinPartnerCircle(code))
      // Aucune donnée personnelle : on mesure seulement qu'un code valide a été saisi.
      track('partner_code_entered', { result: 'ok' })
      showToast(lang === 'en' ? `Welcome to ${joined.name}’s circle!` : `Bienvenue dans le cercle de ${joined.name} !`)
    } catch (e) {
      track('partner_code_entered', { result: 'unknown' })
      const unknown = e instanceof Error && e.message === UNKNOWN_PARTNER_CODE_MESSAGE
      setError(
        unknown
          ? tr('Ce code ne correspond à aucun établissement partenaire.', 'This code doesn’t match any partner school or company.')
          : tr('Code impossible à vérifier pour le moment.', 'Could not check the code right now.'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <SubScreenHeader
        title={tr('Mon établissement', 'My school or company')}
        subtitle={tr(
          'Ton école ou ton entreprise est partenaire ? Son code t’ouvre son cercle privé.',
          'Is your school or company a partner? Its code opens its private circle.',
        )}
        backTo="/echanges"
        backLabel={tr('Retour au Cercle', 'Back to the Circle')}
      />

      {partner ? (
        <Card className="gap-2!">
          <p className="m-0 text-sm text-muted">{tr('Tu es membre du cercle', 'You are a member of the circle')}</p>
          <h2 className="m-0 font-display text-2xl font-bold">{partner.name}</h2>
          <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>{tr('Réclame quand tu veux : pas de plafond mensuel grâce à ton établissement.', 'Claim as often as you like: your school or company has you covered.')}</li>
            <li>{tr('Les pièces de son cercle privé apparaissent dans la Bourse, avec son étiquette.', 'Pieces from its private circle show on the Swap board, with its label.')}</li>
            <li>
              {tr('Lieu de remise suggéré : ', 'Suggested handover place: ')}
              <strong>{partner.exchangePoint}</strong>
            </li>
          </ul>
          <ButtonLink to="/echanges" variant="primary">
            {tr('Voir la Bourse', 'See the Swap board')}
          </ButtonLink>
          {demo && (
            <Button
              size="sm"
              onClick={() =>
                void run(() => demo.leavePartnerCircle()).catch((e: unknown) =>
                  showToast(e instanceof Error ? e.message : tr('Impossible pour le moment.', 'Not possible right now.')),
                )
              }
            >
              {tr('Quitter le cercle (démo)', 'Leave the circle (demo)')}
            </Button>
          )}
        </Card>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            void join()
          }}
        >
          <label htmlFor={inputId} className="text-[15px] font-bold">
            {tr('J’ai un code', 'I have a code')}
          </label>
          <input
            id={inputId}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={error !== null}
            aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
            className="min-h-12 rounded-[14px] border border-outline bg-surface px-4 text-[17px] font-bold tracking-[0.06em] text-ink uppercase"
          />
          {error ? (
            <p id={`${inputId}-error`} role="alert" className="m-0 text-sm text-amber-ink">
              {error}
            </p>
          ) : (
            <p id={`${inputId}-hint`} className="m-0 text-[13px] text-muted">
              {lang === 'en'
                ? `Demo: try the sample code ${DEMO_PARTNER.code}.`
                : `Démo : essaie le code d’exemple ${DEMO_PARTNER.code}.`}
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" disabled={busy || code.trim() === ''}>
            {tr('Rejoindre le cercle', 'Join the circle')}
          </Button>
        </form>
      )}

      <p className="m-0 text-[13px] text-muted">
        {tr(
          'Ton établissement peut ouvrir DeepIN Armour à tous ses membres, avec une formule annuelle adaptée à sa taille. Il n’est pas encore partenaire ? Parles-en à ton BDE ou au service RSE.',
          'Your school or company can open DeepIN Armour to everyone, with a yearly plan suited to its size. Not a partner yet? Mention it to your student union or CSR team.',
        )}
      </p>
      <ButtonLink to="/partenaire/tableau-de-bord" size="sm">
        {tr('Démo : tableau de bord du référent RSE', 'Demo: the CSR officer’s dashboard')}
      </ButtonLink>
    </>
  )
}

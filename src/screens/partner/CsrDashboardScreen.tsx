// Tableau de bord RSE d'un établissement partenaire (écran de démo pour le référent). DONNÉES FICTIVES, agrégées
// seulement : jamais de donnée individuelle. Pas d'équivalent en kg ni en CO₂ sans coefficients sourcés (ADEME).
import { formatDay, useLang } from '../../app/i18n'
import { useWardrobe } from '../../app/WardrobeProvider'
import { Card } from '../../components/Card'
import { SubScreenHeader } from '../../components/SubScreenHeader'
import { DEMO_PARTNER } from '../../data/sampleCommunity'
import { SAMPLE_ENROLLED_MEMBERS, sampleCsrMonths } from '../../data/samplePartner'
import { summarizeCsr } from '../../domain/partner'

export function CsrDashboardScreen() {
  const { data } = useWardrobe()
  const { tr, lang, locale } = useLang()
  const months = sampleCsrMonths(data.today)
  const summary = summarizeCsr(months, SAMPLE_ENROLLED_MEMBERS)
  const max = Math.max(...months.map((m) => m.exchanges), 1)
  const monthLabel = (month: string) =>
    new Date(`${month}-01T00:00:00Z`).toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' })
  const number = (n: number) => n.toLocaleString(locale)

  const tiles = [
    { label: tr('Membres inscrits', 'Enrolled members'), value: number(summary.enrolledMembers) },
    { label: tr('Échanges', 'Exchanges'), value: number(summary.exchanges) },
    { label: tr('Pièces remises en circulation', 'Pieces back in circulation'), value: number(summary.piecesBackInCirculation) },
    { label: tr('Membres actifs ce mois', 'Active members this month'), value: number(summary.activeMembers) },
    {
      label: tr('Taux de membres actifs', 'Active member rate'),
      value: summary.activeRate === null ? '–' : lang === 'en' ? `${Math.round(summary.activeRate * 100)}%` : `${Math.round(summary.activeRate * 100)}\u202f%`,
    },
  ]

  return (
    <>
      <SubScreenHeader
        title={tr('Tableau de bord RSE', 'CSR dashboard')}
        subtitle={`${DEMO_PARTNER.name} · ${tr('6 derniers mois', 'last 6 months')}`}
        backTo="/partenaire"
        backLabel={tr('Retour', 'Back')}
      />

      <p role="note" className="m-0 rounded-2xl bg-sun px-4 py-2.5 text-[13px] font-bold text-on-sun">
        {tr(
          'Exemple fictif pour la démo : aucun de ces chiffres n’est réel.',
          'Fictitious example for the demo: none of these figures is real.',
        )}
      </p>

      <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0" aria-label={tr('Chiffres clés', 'Key figures')}>
        {tiles.map((t) => (
          <li key={t.label} className="flex flex-col gap-1 rounded-3xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)]">
            <span className="font-display text-[28px] leading-none font-bold tabular-nums">{t.value}</span>
            <span className="text-[13px] leading-tight text-muted">{t.label}</span>
          </li>
        ))}
      </ul>

      <Card className="gap-3!">
        <h2 className="m-0 font-display text-lg font-bold">{tr('Échanges par mois', 'Exchanges per month')}</h2>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{tr('Échanges, pièces et membres actifs par mois', 'Exchanges, pieces and active members per month')}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{tr('Mois', 'Month')}</th>
              <th scope="col">{tr('Échanges', 'Exchanges')}</th>
              <th scope="col">{tr('Pièces', 'Pieces')}</th>
              <th scope="col">{tr('Membres actifs', 'Active members')}</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month}>
                <th scope="row" className="w-12 py-1 text-left text-[13px] font-medium text-muted capitalize">
                  {monthLabel(m.month)}
                </th>
                <td className="py-1">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 rounded-full bg-accent"
                      style={{ width: `${Math.max(6, (m.exchanges / max) * 100)}%` }}
                    />
                    <span className="tabular-nums">{number(m.exchanges)}</span>
                  </span>
                </td>
                <td className="sr-only">{number(m.piecesBackInCirculation)}</td>
                <td className="sr-only">{number(m.activeMembers)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <section aria-labelledby="csr-definitions" className="flex flex-col gap-1.5 rounded-3xl bg-tile p-4 text-[13px] leading-snug">
        <h2 id="csr-definitions" className="m-0 font-display text-[15px] font-bold">
          {tr('Définitions', 'Definitions')}
        </h2>
        <p className="m-0">
          {tr(
            'Échange : remise confirmée par le code de remise (QR). Pièce remise en circulation : pièce publiée dans le cercle. Membre actif : a donné ou reçu au moins une pièce dans le mois. Taux : membres actifs du mois / membres inscrits.',
            'Exchange: handover confirmed with the handover code (QR). Piece back in circulation: piece published in the circle. Active member: gave or received at least one piece in the month. Rate: active members this month / enrolled members.',
          )}
        </p>
        <p className="m-0">
          {tr(
            'Ce sont des indicateurs d’activité, pas d’impact environnemental.',
            'These are activity indicators, not environmental impact.',
          )}
        </p>
      </section>

      <p className="m-0 text-[13px] text-muted">
        {lang === 'en'
          ? `Aggregated figures only, never individual data. No kg or CO₂ equivalents until sourced coefficients are available. Updated on ${formatDay(data.today, locale)}.`
          : `Chiffres agrégés seulement, jamais de donnée individuelle. Pas d’équivalent en kg ni en CO₂ tant que les coefficients sourcés ne sont pas disponibles. Mis à jour le ${formatDay(data.today, locale)}.`}
      </p>
    </>
  )
}

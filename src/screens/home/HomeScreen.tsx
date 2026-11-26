// Accueil (maquette du 26 novembre 2026) : bonjour, les pièces qui dorment (« pépites »), les deux façons de scanner,
// et trois repères calculés à partir de l'armoire. Aucun montant en euros : une pièce vaut des jetons, pas de l'argent.
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { useDormant } from '../../app/dormantValue'
import { countLabel, useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { useWardrobe } from '../../app/WardrobeProvider'
import { BrandLockup, Butterfly } from '../../components/Brand'
import { GarmentGlyph, GarmentTile } from '../../components/GarmentTile'
import { Icon } from '../../components/Icon'
import { ThemeToggle } from '../../components/ThemeToggle'
import { tokenCostOf } from '../../domain/tokens'
import { computeUsage, formatUsagePercent } from '../../domain/usage'
import { TokenCoin } from '../swaps/parts'

const CARD =
  'flex min-h-[148px] flex-col justify-between gap-3 rounded-[26px] p-4 no-underline shadow-[var(--shadow-sm)] transition-transform active:scale-[0.98]'

export function HomeScreen() {
  const { data } = useWardrobe()
  const { tr, lang, setLang } = useLang()
  const m = useMembership()
  const dormant = useDormant()
  const usage = computeUsage(data.garments, data.today, data.settings.usagePeriod)
  const tokens = (n: number) => countLabel(n, lang, ['jeton', 'jetons'], ['token', 'tokens'])
  const sleeping = dormant.pieces.length
  const months = data.settings.usagePeriod === 90 ? 3 : 12

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <BrandLockup height={28} />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            className="grid min-h-11 min-w-11 place-items-center rounded-full text-[13px] font-bold text-accent-ink"
          >
            {lang === 'fr' ? 'EN' : 'FR'}
          </button>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 font-display text-[22px] font-semibold text-accent-ink italic">
            {tr('Bonjour', 'Hello')} {data.swaps.myName},
          </p>
          <h1
            id="screen-title"
            tabIndex={-1}
            className="m-0 font-display text-[28px] leading-[1.08] font-bold tracking-[-0.02em] text-balance"
          >
            {lang === 'en' ? (
              <>
                Your wardrobe has <mark className="rounded-md bg-sun px-1 text-on-sun">gems</mark> to reveal!
              </>
            ) : (
              <>
                Ton armoire a des <mark className="rounded-md bg-sun px-1 text-on-sun">pépites</mark> à révéler&nbsp;!
              </>
            )}
          </h1>
        </div>
        <Link
          to="/echanges"
          aria-label={lang === 'en' ? `${tokens(m.spendable)}, see my Circle` : `${tokens(m.spendable)}, voir mon Cercle`}
          className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full bg-sun px-3 text-sm font-bold text-on-sun no-underline shadow-[var(--shadow-sun)]"
        >
          <TokenCoin size={22} />
          <span className="tabular-nums">{m.spendable}</span>
        </Link>
      </div>

      {/* Héros : pas de photo de personne réelle ; les pièces qui dorment, dessinées, et le papillon de la charte. */}
      <Link
        to="/armoire?filtre=dort"
        className="relative flex min-h-[230px] flex-col justify-end overflow-hidden rounded-[30px] bg-[linear-gradient(160deg,var(--rose),var(--t2)_55%,var(--t3))] p-5 text-ink no-underline shadow-[var(--shadow-md)]"
      >
        <div aria-hidden="true" className="absolute top-5 left-5 flex -space-x-5">
          {dormant.pieces.slice(0, 3).map((g, i) => (
            <motion.span
              key={g.id}
              initial={{ y: 20, opacity: 0, rotate: -6 + i * 6 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.08 * i, type: 'spring', stiffness: 260, damping: 20 }}
              className="grid size-[86px] place-items-center rounded-[22px] bg-surface/80 shadow-[var(--shadow-sm)]"
            >
              <GarmentGlyph garment={g} size={62} />
            </motion.span>
          ))}
        </div>
        <span aria-hidden="true" className="absolute right-6 bottom-20 rotate-12">
          <Butterfly height={44} />
        </span>
        <span className="absolute top-4 right-4 rounded-3xl bg-surface/90 p-2 shadow-[var(--shadow-sm)]">
          <PercentRing
            ratio={usage.ratio}
            caption={tr('portées', 'worn')}
            label={
              lang === 'en'
                ? `${usage.worn} of ${usage.total} pieces worn in the last ${months} months`
                : `${usage.worn} pièces portées sur ${usage.total} ces ${months} derniers mois`
            }
          />
        </span>
        <p className="relative m-0 max-w-[85%] rounded-2xl bg-surface/90 px-3.5 py-2.5 text-[15px] leading-snug font-bold">
          {sleeping === 0
            ? tr('Rien ne dort en ce moment. Bravo !', 'Nothing is sleeping right now. Well done!')
            : lang === 'en'
              ? `${sleeping} ${sleeping === 1 ? 'piece is sleeping right now. Shall we wake it up?' : 'pieces are sleeping right now. Shall we wake them up?'}`
              : `${sleeping} ${sleeping === 1 ? 'pièce dort en ce moment. On la réveille\u202f?' : 'pièces dorment en ce moment. On les réveille\u202f?'}`}
        </p>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/armoire?filtre=dort" className={`${CARD} bg-accent text-on-accent`}>
          <Icon name="scan" size={26} />
          <span className="flex flex-col gap-1">
            <strong className="font-display text-[16px] leading-tight">{tr('Réveiller une pièce dormante', 'Wake up a sleeping piece')}</strong>
            <span className="text-[12px] leading-snug opacity-90">
              {tr('Donner, échanger, transmettre', 'Give, swap, pass on')}
            </span>
          </span>
        </Link>
        {/* Couleurs fixes de la charte (jaune soleil vers rose poudré) : même contraste en thème clair et sombre. */}
        <Link to="/scanner" className={`${CARD} bg-[linear-gradient(150deg,#ffc83d,#f7d4dc)] text-[#3d1a3a]`}>
          <Icon name="wardrobe" size={26} />
          <span className="flex flex-col gap-1">
            <strong className="font-display text-[16px] leading-tight">{tr('Scanner mon armoire', 'Scan my wardrobe')}</strong>
            <span className="text-[12px] leading-snug">
              {lang === 'en'
                ? `${m.scan.valid}/${m.scan.next ?? m.scan.reportMilestone} pieces · ${m.scan.tokenReached ? `report at ${m.scan.reportMilestone}` : `bonus token at ${m.scan.tokenMilestone}`}`
                : `${m.scan.valid}/${m.scan.next ?? m.scan.reportMilestone} pièces · ${m.scan.tokenReached ? `bilan à ${m.scan.reportMilestone}` : `jeton bonus à ${m.scan.tokenMilestone}`}`}
            </span>
          </span>
        </Link>
      </div>

      {!data.swaps.partner && (
        <Link
          to="/partenaire"
          className="flex min-h-12 items-center gap-3 rounded-3xl border border-line bg-surface px-4 py-2.5 text-[14px] font-bold text-ink no-underline"
        >
          <Icon name="key" size={20} />
          <span className="flex-1">{tr('Ton école t’a donné un code ?', 'Did your school give you a code?')}</span>
          <Icon name="chev" size={18} />
        </Link>
      )}

      <ul className="m-0 grid list-none grid-cols-3 gap-2.5 p-0" aria-label={tr('Mes repères', 'My numbers')}>
        {/* La part portée est déjà dans l'anneau : la première tuile montre la réclamation du mois. */}
        <Tile
          value={m.claimsLeft === null ? '∞' : String(m.claimsLeft)}
          label={
            m.claimsLeft === null
              ? tr('réclamations : pas de plafond', 'claims: no cap')
              : m.claimsLeft === 1
                ? tr('réclamation restante ce mois', 'claim left this month')
                : tr('réclamation restante ce mois', 'claims left this month')
          }
        />
        <Tile
          value={String(dormant.value)}
          label={
            lang === 'en'
              ? `${dormant.value === 1 ? 'token' : 'tokens'} you could earn by passing your gems on`
              : `${dormant.value > 1 ? 'jetons' : 'jeton'} à gagner en faisant circuler tes pépites`
          }
        />
        <Tile value={String(m.scan.valid)} label={tr('pièces scannées', 'pieces scanned')} />
      </ul>

      <section aria-labelledby="pepites" className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between">
          <h2 id="pepites" className="m-0 font-display text-[19px] font-bold">
            {tr('Tes pépites qui dorment', 'Your sleeping gems')}
          </h2>
          <Link to="/armoire?filtre=dort" className="text-sm font-bold text-accent-ink">
            {tr('Tout voir', 'See all')}
          </Link>
        </div>
        {sleeping === 0 ? (
          <p className="m-0 text-sm text-muted">{tr('Aucune pour l’instant.', 'None for now.')}</p>
        ) : (
          <ul className="-mx-5 m-0 flex list-none gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
            {dormant.pieces.slice(0, 8).map((g) => (
              <li key={g.id} className="w-[104px] flex-none">
                <Link to={`/echanges/proposer/${g.id}`} className="flex flex-col gap-1.5 text-ink no-underline">
                  <GarmentTile garment={g} size="grid" />
                  <span className="truncate text-[13px] font-medium">{g.name}</span>
                  <span className="text-[12px] text-accent-ink">
                    {lang === 'en' ? `+${tokens(tokenCostOf(g))} at handover` : `+${tokens(tokenCostOf(g))} à la remise`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

/** Anneau de la part portée, avec le pourcentage au centre. */
function PercentRing({ ratio, caption, label }: { ratio: number; caption: string; label: string }) {
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <span role="img" aria-label={label} className="relative grid size-[84px] place-items-center">
      <svg viewBox="0 0 76 76" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="38" cy="38" r={r} fill="none" strokeWidth="8" className="stroke-tile" />
        <motion.circle
          cx="38"
          cy="38"
          r={r}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          className="stroke-sun"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - ratio) }}
          transition={{ type: 'spring', stiffness: 60, damping: 18 }}
        />
      </svg>
      <span className="relative flex flex-col items-center leading-none">
        <strong className="font-display text-[19px] tabular-nums">{formatUsagePercent(ratio)}</strong>
        <span className="mt-0.5 text-[10px] font-bold text-muted">{caption}</span>
      </span>
    </span>
  )
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <li className="flex flex-col gap-1 rounded-3xl border border-line bg-surface p-3 shadow-[var(--shadow-sm)]">
      <span className="font-display text-[22px] leading-none font-bold tabular-nums">{value}</span>
      <span className="text-[11px] leading-tight text-muted">{label}</span>
    </li>
  )
}

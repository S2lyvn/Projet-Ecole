// Accueil (maquette du 26 novembre 2026) : bonjour, les pièces qui dorment (« pépites »), les deux façons de scanner,
// et trois repères calculés à partir de l'armoire. Aucun montant en euros : une pièce vaut des jetons, pas de l'argent.
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { useDormant } from '../../app/dormantValue'
import { countLabel, useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { useWardrobe } from '../../app/WardrobeProvider'
import { BrandLockup } from '../../components/Brand'
import { GarmentTile } from '../../components/GarmentTile'
import { Icon } from '../../components/Icon'
import { tokenCostOf } from '../../domain/tokens'
import { computeUsage, formatUsagePercent } from '../../domain/usage'
import { HeroArt } from './HeroArt'

const CARD =
  'flex min-h-[156px] flex-col justify-between gap-3 rounded-[26px] p-4 no-underline shadow-[var(--shadow-md)] transition-transform active:scale-[0.98]'

/**
 * Photo du héros (maquette) : null = décor dessiné. Pour une vraie photo de l'équipe, la déposer dans
 * public/brand/ (ex. accueil.jpg, avec l'accord de la personne photographiée) et indiquer ici 'brand/accueil.jpg'.
 */
const HOME_PHOTO: string | null = null

export function HomeScreen() {
  const { data } = useWardrobe()
  const { tr, lang, setLang } = useLang()
  const m = useMembership()
  const dormant = useDormant()
  const usage = computeUsage(data.garments, data.today, data.settings.usagePeriod)
  const tokens = (n: number) => countLabel(n, lang, ['jeton', 'jetons'], ['token', 'tokens'])
  const sleeping = dormant.pieces.length
  const months = data.settings.usagePeriod === 90 ? 3 : 12
  const active = data.garments.filter((g) => g.status === 'active')

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <BrandLockup height={30} />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}
            aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            className="grid min-h-11 min-w-9 place-items-center rounded-full text-[12px] font-bold text-muted"
          >
            {lang === 'fr' ? 'EN' : 'FR'}
          </button>
          <Link
            to="/echanges"
            aria-label={lang === 'en' ? `${tokens(m.spendable)}, see my Circle` : `${tokens(m.spendable)}, voir mon Cercle`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#FFF1C7] px-3 whitespace-nowrap text-[13px] font-bold text-[#3d1a3a] no-underline shadow-[var(--shadow-sm)]"
          >
            <span className="text-[#E0A800]">
              <Icon name="sparkle" size={16} />
            </span>
            <span className="tabular-nums">{tokens(m.spendable)}</span>
          </Link>
        </div>
      </header>

      <div className="flex flex-col gap-0.5">
        <p className="m-0 font-script text-[30px] leading-none font-semibold text-accent-ink">
          {tr('Bonjour', 'Hello')} {data.swaps.myName},
        </p>
        <h1
          id="screen-title"
          tabIndex={-1}
          className="m-0 font-display text-[27px] leading-[1.15] font-extrabold tracking-[-0.02em] text-balance text-accent-ink"
        >
          {lang === 'en' ? (
            <>
              Your wardrobe has <span className={MARKER}>gems</span> to reveal!
            </>
          ) : (
            <>
              Ton armoire a des <span className={MARKER}>pépites</span> à révéler&#8239;!
            </>
          )}
        </h1>
      </div>

      {/* Héros : décor dessiné (ou photo de l'équipe), anneau de la part portée, invitation en surimpression. */}
      <Link
        to="/armoire?filtre=dort"
        className="relative flex h-[300px] flex-col justify-end overflow-hidden rounded-[30px] p-5 text-white no-underline shadow-[var(--shadow-md)]"
      >
        {HOME_PHOTO ? (
          <img src={`${import.meta.env.BASE_URL}${HOME_PHOTO}`} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <HeroArt pieces={[...dormant.pieces, ...active].slice(0, 7)} />
        )}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,transparent_38%,rgba(42,12,40,0.82))]" />
        <span className="absolute top-4 right-4 rounded-full bg-[#FFFDF8] p-1.5 text-[#3d1a3a] shadow-[var(--shadow-md)]">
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
        <span className="relative mb-2 self-start rounded-full bg-[#FFF7E8] px-2.5 py-1 text-[11px] font-bold text-[#3d1a3a]">
          {tr('Ton armoire en ce moment', 'Your wardrobe right now')}
        </span>
        <p className="relative m-0 max-w-[92%] font-display text-[21px] leading-[1.2] font-bold text-balance drop-shadow-sm">
          {sleeping === 0
            ? tr('Rien ne dort en ce moment. Bravo !', 'Nothing is sleeping right now. Well done!')
            : lang === 'en'
              ? `${sleeping} ${sleeping === 1 ? 'piece is sleeping right now. Shall we wake it up?' : 'pieces are sleeping right now. Shall we wake them up?'}`
              : `${sleeping} ${sleeping === 1 ? 'pièce dort en ce moment. On la réveille\u202f?' : 'pièces dorment en ce moment. On les réveille\u202f?'}`}
        </p>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/armoire?filtre=dort" className={`${CARD} bg-accent text-on-accent`}>
          <CardTop icon="moon" />
          <span className="flex flex-col gap-1">
            <strong className="font-display text-[16px] leading-tight">{tr('Réveiller une pièce dormante', 'Wake up a sleeping piece')}</strong>
            <span className="text-[12px] leading-snug opacity-85">
              {tr('Donner, échanger, transmettre', 'Give, swap, pass on')}
            </span>
          </span>
        </Link>
        {/* Couleurs fixes de la charte (jaune soleil vers rose poudré) : même contraste en thème clair et sombre. */}
        <Link to="/scanner" className={`${CARD} bg-[linear-gradient(150deg,#ffd970,#f7d4dc)] text-[#3d1a3a]`}>
          <CardTop icon="scan" />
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

      <ul className="m-0 grid list-none grid-cols-3 gap-2.5 p-0" aria-label={tr('Mes repères', 'My numbers')}>
        {/* La part portée est déjà dans l'anneau : la première tuile montre la réclamation du mois. */}
        <Tile
          tone="bg-t0"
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
          tone="bg-t2"
          value={String(dormant.value)}
          label={
            lang === 'en'
              ? `${dormant.value === 1 ? 'token' : 'tokens'} you could earn by passing your gems on`
              : `${dormant.value > 1 ? 'jetons' : 'jeton'} à gagner en faisant circuler tes pépites`
          }
        />
        <Tile tone="bg-t1" value={String(m.scan.valid)} label={tr('pièces scannées', 'pieces scanned')} />
      </ul>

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

      <section aria-labelledby="pepites" className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between">
          <h2 id="pepites" className="m-0 font-display text-[19px] font-bold text-accent-ink">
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
              <li key={g.id} className="w-[112px] flex-none">
                <Link
                  to={`/echanges/proposer/${g.id}`}
                  className="flex flex-col gap-1.5 rounded-[22px] bg-surface p-2 text-ink no-underline shadow-[var(--shadow-sm)]"
                >
                  <GarmentTile garment={g} size="grid" />
                  <span className="truncate px-0.5 text-[13px] font-bold">{g.name}</span>
                  <span className="px-0.5 text-[12px] text-accent-ink">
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

/** Surligneur jaune sous le mot, comme dans la maquette. */
const MARKER = 'bg-[linear-gradient(transparent_var(--marker-top),var(--sun)_var(--marker-top),var(--sun)_94%,transparent_94%)] px-0.5'

/** Haut des cartes d'action : icône dans une pastille, flèche à droite. */
function CardTop({ icon }: { icon: 'moon' | 'scan' }) {
  return (
    <span className="flex items-center justify-between" aria-hidden="true">
      <span className="grid size-9 place-items-center rounded-full bg-white/20">
        <Icon name={icon} size={20} />
      </span>
      <Icon name="arrow" size={20} />
    </span>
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

function Tile({ value, label, tone }: { value: string; label: string; tone: string }) {
  return (
    <li className={`flex flex-col gap-1.5 rounded-[22px] p-3 ${tone}`}>
      <span className="font-display text-[24px] leading-none font-extrabold text-accent-ink tabular-nums">{value}</span>
      <span className="text-[11px] leading-tight text-ink/80">{label}</span>
    </li>
  )
}

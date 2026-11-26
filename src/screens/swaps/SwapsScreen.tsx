// Onglet Cercle : mes jetons (disponibles, bloqués, bonus, réclamations du mois), la Bourse autour de moi,
// mes échanges en cours et mes annonces. Le code d'établissement partenaire est à un appui.
import { AnimatePresence, motion } from 'motion/react'
import { Link, useSearchParams } from 'react-router'
import { useLang } from '../../app/i18n'
import { useWardrobe } from '../../app/WardrobeProvider'
import { ButtonLink } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { ScreenHeader } from '../../components/ScreenHeader'
import { Segmented } from '../../components/Segmented'
import { ME, isSwapOpen, swapRole } from '../../domain/swaps'
import type { SwapListing } from '../../domain/swaps'
import { Bourse } from '../map/MapScreen'
import { ItemTile, SwapStatusChip } from './parts'
import { TokenWallet } from './TokenWallet'

type View = 'bourse' | 'echanges' | 'annonces'

const LISTING_STATUS_LABELS: Record<SwapListing['status'], string> = {
  open: 'En ligne',
  reserved: 'Réservée',
  completed: 'Échangée',
  cancelled: 'Retirée',
  expired: 'Expirée',
}

// Apparition en cascade des lignes (coupée si l'utilisateur réduit les animations : MotionConfig).
const list = { show: { transition: { staggerChildren: 0.04 } } }
const listItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 420, damping: 32 } },
}

const ROW_LINK =
  'flex items-center gap-3 rounded-[20px] border border-line bg-surface p-3 text-ink no-underline shadow-[var(--shadow-sm)] transition-transform active:scale-[0.99]'

export function SwapsScreen() {
  const { data } = useWardrobe()
  const { tr } = useLang()
  const { swaps: community } = data
  const [params, setParams] = useSearchParams()
  const requested = params.get('vue')
  const view: View = requested === 'annonces' || requested === 'echanges' ? requested : 'bourse'

  const openSwaps = community.swaps.filter(isSwapOpen).length
  const myOpenListings = community.listings.filter(
    (l) => l.ownerId === ME && (l.status === 'open' || l.status === 'reserved'),
  ).length

  return (
    <>
      <ScreenHeader title={tr('Cercle', 'Circle')} />

      <TokenWallet />

      <div className="flex gap-2.5">
        <ButtonLink to="/armoire?filtre=dort" variant="primary" className="min-w-0 flex-[2]">
          {tr('Donner une pièce', 'Give a piece')}
        </ButtonLink>
        <ButtonLink to="/partenaire" className="min-w-0 flex-1 gap-1.5! px-2! text-sm! whitespace-nowrap">
          <Icon name="key" size={18} />
          {community.partner ? tr('Mon établissement', 'My school') : tr('J’ai un code', 'I have a code')}
        </ButtonLink>
      </div>

      {community.partner && (
        <p className="m-0 rounded-2xl bg-surface px-3 py-2 text-[13px] text-muted">
          <strong className="text-ink">{community.partner.name}</strong>
          {tr(' : les pièces de son cercle privé apparaissent dans la Bourse, avec son étiquette.', ': pieces from its private circle show on the Swap board, with its label.')}
        </p>
      )}

      <Segmented
        label={tr('Mon cercle', 'My circle')}
        value={view}
        onChange={(v) => setParams(v === 'bourse' ? {} : { vue: v }, { replace: true })}
        options={[
          { value: 'bourse', label: tr('Bourse', 'Swap board') },
          { value: 'echanges', label: tr('Échanges', 'Swaps'), badge: openSwaps },
          { value: 'annonces', label: tr('Annonces', 'Listings'), badge: myOpenListings },
        ]}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          role="tabpanel"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.18 }}
          className="flex flex-col gap-4"
        >
          {view === 'bourse' ? <Bourse /> : view === 'echanges' ? <MySwaps /> : <MyListings />}
        </motion.div>
      </AnimatePresence>
    </>
  )
}

function MySwaps() {
  const { data } = useWardrobe()
  const { swaps: community } = data
  const members = new Map(community.members.map((m) => [m.id, m]))
  const listings = new Map(community.listings.map((l) => [l.id, l]))
  // En cours d'abord, puis les plus récents.
  const sorted = [...community.swaps].sort(
    (a, b) => Number(isSwapOpen(b)) - Number(isSwapOpen(a)) || b.reservedAt.localeCompare(a.reservedAt),
  )

  if (sorted.length === 0) {
    return (
      <EmptyState title="Aucun échange">
        <Link to="/echanges" className="font-bold text-accent-ink underline">
          Trouve une pièce près de chez toi
        </Link>
      </EmptyState>
    )
  }
  return (
    <motion.ul
      variants={list}
      initial="hidden"
      animate="show"
      className="m-0 flex list-none flex-col gap-2.5 p-0"
      aria-label="Mes échanges"
    >
      {sorted.map((swap) => {
        const listing = listings.get(swap.listingId)
        if (!listing) return null
        const role = swapRole(swap, ME)
        const other = members.get(role === 'giver' ? swap.receiverId : swap.giverId)
        return (
          <motion.li key={swap.id} variants={listItem}>
            <Link to={`/echanges/echange/${swap.id}`} className={ROW_LINK}>
              <ItemTile item={listing.item} size="sm" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-[15px] font-bold">{listing.item.name}</span>
                <span className="truncate text-[13px] text-muted">
                  {role === 'giver' ? 'Tu donnes à' : 'Tu reçois de'} {other?.displayName ?? 'un membre'}
                </span>
                <SwapStatusChip swap={swap} />
              </span>
              <Icon name="chev" size={20} />
            </Link>
          </motion.li>
        )
      })}
    </motion.ul>
  )
}

function MyListings() {
  const { data } = useWardrobe()
  const mine = data.swaps.listings
    .filter((l) => l.ownerId === ME && l.garmentId !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  if (mine.length === 0) {
    return <EmptyState title="Aucune annonce">Une pièce qui dort peut vivre chez quelqu’un d’autre.</EmptyState>
  }
  return (
    <motion.ul
      variants={list}
      initial="hidden"
      animate="show"
      className="m-0 flex list-none flex-col gap-2.5 p-0"
      aria-label="Mes annonces"
    >
      {mine.map((l) => (
        <motion.li key={l.id} variants={listItem}>
          <Link to={`/echanges/annonce/${l.id}`} className={ROW_LINK}>
            <ItemTile item={l.item} size="sm" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-[15px] font-bold">{l.item.name}</span>
              <span className="text-[13px] text-muted">
                {LISTING_STATUS_LABELS[l.status]}
                {l.status === 'completed'
                  ? ' · 1 jeton gagné'
                  : l.status === 'open' || l.status === 'reserved'
                    ? ' · +1 jeton à la remise'
                    : ''}
              </span>
            </span>
            <Icon name="chev" size={20} />
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  )
}

// Scanner (onglet central) : ajouter une pièce à l'armoire. SIMULÉ : la démo n'ouvre jamais la caméra
// (CLAUDE.md, règle 5) ; la « photo » est une photo d'exemple. La vraie détection des doublons se fera côté serveur.
import { useId, useState } from 'react'
import { useLang } from '../../app/i18n'
import { useMembership } from '../../app/membership'
import { track } from '../../app/track'
import { useWardrobe } from '../../app/WardrobeProvider'
import { Button } from '../../components/Button'
import { GarmentGlyph } from '../../components/GarmentTile'
import { Icon } from '../../components/Icon'
import { ScanGauge } from '../../components/ScanGauge'
import { ScreenHeader } from '../../components/ScreenHeader'
import { useToast } from '../../components/Toast'
import { demoPhotoPath } from '../../data/sampleData'
import { GARMENT_CATEGORIES } from '../../domain/types'
import type { GarmentCategory } from '../../domain/types'
import { CATEGORY_LABELS } from '../../domain/wording'

const CATEGORY_LABELS_EN: Record<GarmentCategory, string> = {
  tee: 'T-shirt, top',
  long: 'Shirt, jumper, jacket',
  pants: 'Trousers, jeans, skirt',
  dress: 'Dress',
  shoes: 'Shoes',
  outerwear: 'Coat',
  other: 'Other',
}

/** Couleurs proposées : celles de la charte et quelques basiques. */
const COLORS: { value: string; fr: string; en: string }[] = [
  { value: '#2B3035', fr: 'Noir', en: 'Black' },
  { value: '#EDEBE4', fr: 'Blanc cassé', en: 'Off-white' },
  { value: '#9AA3B8', fr: 'Gris', en: 'Grey' },
  { value: '#2B3F8F', fr: 'Bleu marine', en: 'Navy' },
  { value: '#5B8DEF', fr: 'Bleu', en: 'Blue' },
  { value: '#4FB596', fr: 'Vert', en: 'Green' },
  { value: '#E0BD80', fr: 'Beige', en: 'Beige' },
  { value: '#E0583F', fr: 'Rouge brique', en: 'Brick red' },
  { value: '#F28CA8', fr: 'Rose', en: 'Pink' },
  { value: '#5A1E56', fr: 'Violet', en: 'Purple' },
  { value: '#FFC83D', fr: 'Jaune', en: 'Yellow' },
]

export function ScanScreen() {
  const { data, run } = useWardrobe()
  const { tr, lang } = useLang()
  const { showToast } = useToast()
  const { scan } = useMembership()
  const nameId = useId()
  const [name, setName] = useState('')
  const [category, setCategory] = useState<GarmentCategory | null>(null)
  const [color, setColor] = useState<string | null>(null)
  const [photo, setPhoto] = useState(false)
  const [busy, setBusy] = useState(false)
  const ready = name.trim() !== '' && category !== null && color !== null && photo

  async function add() {
    if (!ready || busy || category === null) return
    setBusy(true)
    const hadBonus = data.swaps.scanBonus !== null
    try {
      const { bonus } = await run(async (r) => {
        const garment = await r.addGarment({ name: name.trim(), category, color, agreement: 'f', photoPath: demoPhotoPath(`scan-${data.garments.length + 1}`) })
        return { garment, bonus: (await r.getSwapState()).scanBonus }
      })
      if (!hadBonus && bonus !== null) {
        track('scan_milestone_reached')
        showToast(
          bonus.status === 'usable'
            ? tr('Objectif atteint : 1 jeton bonus, déjà utilisable !', 'Goal reached: 1 bonus token, ready to use!')
            : tr(
                'Objectif atteint : 1 jeton bonus ! Il se débloque quand tu publies une pièce à l’échange.',
                'Goal reached: 1 bonus token! It unlocks when you list a piece to swap.',
              ),
        )
      } else {
        showToast(lang === 'en' ? `${name.trim()} is in your wardrobe.` : `${name.trim()} est dans ton armoire.`)
      }
      setName('')
      setCategory(null)
      setColor(null)
      setPhoto(false)
    } catch (e) {
      showToast(e instanceof Error ? e.message : tr('Ajout impossible pour le moment.', 'Could not add it right now.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <ScreenHeader
        title={tr('Scanner', 'Scan')}
        subtitle={tr('Une pièce à la fois : photo, catégorie, couleur.', 'One piece at a time: photo, category, colour.')}
      />

      <ScanGauge scan={scan} />

      <button
        type="button"
        aria-pressed={photo}
        onClick={() => setPhoto((v) => !v)}
        className={[
          'flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-[26px] border-2 border-dashed text-sm font-bold transition-colors',
          photo ? 'border-accent bg-accent-tint text-accent-ink' : 'border-outline bg-surface text-ink',
        ].join(' ')}
      >
        {photo && category ? (
          <GarmentGlyph garment={{ name, category, color }} size={84} />
        ) : (
          <Icon name={photo ? 'check' : 'camera'} size={34} />
        )}
        {photo ? tr('Photo d’exemple ajoutée', 'Sample photo added') : tr('Ajouter une photo (simulée)', 'Add a photo (simulated)')}
        <span className="text-xs font-normal text-muted">
          {tr('Démo : la caméra ne s’ouvre pas.', 'Demo: the camera does not open.')}
        </span>
      </button>

      <label htmlFor={nameId} className="flex flex-col gap-1.5 text-[13px] font-bold">
        {tr('Nom de la pièce', 'Item name')}
        <input
          id={nameId}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tr('Ex. Pull rayé', 'E.g. Striped jumper')}
          className="min-h-12 rounded-[14px] border border-outline bg-surface px-4 text-[15px] font-normal text-ink"
        />
      </label>

      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1.5 text-[13px] font-bold">{tr('Catégorie', 'Category')}</legend>
        <div className="flex flex-wrap gap-2">
          {GARMENT_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={[
                'min-h-11 rounded-full border px-3.5 text-sm transition-colors',
                category === c ? 'border-accent bg-accent font-bold text-on-accent' : 'border-outline text-ink',
              ].join(' ')}
            >
              {(lang === 'en' ? CATEGORY_LABELS_EN : CATEGORY_LABELS)[c]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1.5 text-[13px] font-bold">{tr('Couleur', 'Colour')}</legend>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-pressed={color === c.value}
              aria-label={lang === 'en' ? c.en : c.fr}
              onClick={() => setColor(c.value)}
              className={[
                'grid size-11 place-items-center rounded-full border-2 transition-transform',
                color === c.value ? 'scale-110 border-accent' : 'border-line',
              ].join(' ')}
            >
              <span aria-hidden="true" className="size-7 rounded-full border border-black/10" style={{ background: c.value }} />
            </button>
          ))}
        </div>
      </fieldset>

      <Button variant="primary" size="lg" disabled={!ready || busy} onClick={() => void add()}>
        {tr('Ajouter à mon armoire', 'Add to my wardrobe')}
      </Button>
      <p className="m-0 text-center text-[12px] text-muted">
        {tr(
          'Une pièce sans photo, sans couleur ou déjà numérisée ne compte pas dans la jauge. Ici, les doublons sont repérés par le nom ; la comparaison des photos viendra plus tard.',
          'Pieces with no photo or colour, or already scanned, don’t count. For now, duplicates are spotted by name; photo matching will come later.',
        )}
      </p>
    </>
  )
}

// Jauge de numérisation de l'armoire : palier du jeton bonus (35 pièces) puis palier du bilan (50 pièces, sans jeton).
import { motion } from 'motion/react'
import { Link } from 'react-router'
import { useLang } from '../app/i18n'
import type { ScanProgress } from '../domain/scan'

export function ScanGauge({ scan, compact = false, link = false }: { scan: ScanProgress; compact?: boolean; link?: boolean }) {
  const { tr, lang } = useLang()
  const tokenAt = (scan.tokenMilestone / scan.reportMilestone) * 100
  const status =
    scan.next === null
      ? tr('Armoire numérisée : bilan disponible.', 'Wardrobe scanned: report available.')
      : scan.next === scan.tokenMilestone
        ? lang === 'en'
          ? `${scan.toNext} more ${scan.toNext === 1 ? 'piece' : 'pieces'} for your bonus token.`
          : `Encore ${scan.toNext} ${scan.toNext === 1 ? 'pièce' : 'pièces'} pour ton jeton bonus.`
        : lang === 'en'
          ? `Bonus reached. ${scan.toNext} more for your wardrobe report (what you wear, what sleeps).`
          : `Bonus atteint. Encore ${scan.toNext} pour le bilan de ton armoire (ce que tu portes, ce qui dort).`

  return (
    <section
      aria-label={tr('Scan de l’armoire', 'Wardrobe scan')}
      className={['flex flex-col gap-2 rounded-3xl border border-line bg-surface shadow-[var(--shadow-sm)]', compact ? 'p-3' : 'p-4'].join(' ')}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-[15px] font-bold">{tr('Armoire scannée', 'Wardrobe scanned')}</span>
        <span className="text-sm tabular-nums">
          <strong className="font-display text-lg">{scan.valid}</strong>
          <span className="text-muted"> / {scan.next ?? scan.reportMilestone}</span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={tr('Pièces scannées', 'Scanned pieces')}
        aria-valuemin={0}
        aria-valuemax={scan.reportMilestone}
        aria-valuenow={Math.min(scan.valid, scan.reportMilestone)}
        aria-valuetext={status}
        className="relative h-3 rounded-full bg-tile"
      >
        <motion.span
          className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,var(--sun),var(--rose))]"
          initial={{ width: 0 }}
          animate={{ width: `${scan.ratio * 100}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 22 }}
        />
        {/* Repère du palier du jeton bonus. */}
        <span aria-hidden="true" className="absolute -top-1 h-5 w-1 rounded-full bg-accent" style={{ left: `calc(${tokenAt}% - 2px)` }} />
      </div>
      <div aria-hidden="true" className="relative h-4 text-[11px] text-muted">
        <span className="absolute -translate-x-1/2 font-bold text-accent-ink" style={{ left: `${tokenAt}%` }}>
          {scan.tokenMilestone} · {tr('jeton', 'token')}
        </span>
        <span className="absolute right-0">{scan.reportMilestone} · {tr('bilan', 'report')}</span>
      </div>
      <p className="m-0 text-[13px] leading-snug">
        {status}
        {scan.ignored > 0 &&
          (lang === 'en'
            ? ` ${scan.ignored} not counted (no photo, no colour or a duplicate).`
            : ` ${scan.ignored} sans photo, sans couleur ou en double : non comptée${scan.ignored > 1 ? 's' : ''}.`)}
      </p>
      {link && scan.next !== null && (
        <Link to="/scanner" className="inline-flex min-h-11 items-center text-sm font-bold text-accent-ink underline">
          {tr('Scanner une pièce', 'Scan a piece')}
        </Link>
      )}
    </section>
  )
}

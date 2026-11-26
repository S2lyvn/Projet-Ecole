import { motion } from 'motion/react'
import { NavLink } from 'react-router'
import { useLang } from '../app/i18n'
import { Icon, type IconName } from './Icon'

type Tab = { to: string; fr: string; en: string; icon: IconName; center?: boolean }

/** Barre de la maquette du 26 novembre 2026 : Accueil, Armoire, Scanner au centre, Looks, Cercle. */
export const TABS: Tab[] = [
  { to: '/', fr: 'Accueil', en: 'Home', icon: 'home' },
  { to: '/armoire', fr: 'Armoire', en: 'Wardrobe', icon: 'wardrobe' },
  { to: '/scanner', fr: 'Scanner', en: 'Scan', icon: 'scan', center: true },
  { to: '/looks', fr: 'Looks', en: 'Looks', icon: 'looks' },
  { to: '/echanges', fr: 'Cercle', en: 'Circle', icon: 'community' },
]

export function TabBar() {
  const { lang } = useLang()
  return (
    <nav
      aria-label={lang === 'en' ? 'Main navigation' : 'Navigation principale'}
      className="flex items-end gap-0.5 border-t border-line bg-surface px-1.5 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]"
    >
      {TABS.map((tab) => {
        const label = lang === 'en' ? tab.en : tab.fr
        if (tab.center) {
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className="relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-end gap-1 text-[11px] leading-none font-bold text-ink"
            >
              {({ isActive }) => (
                <>
                  <motion.span
                    animate={{ scale: isActive ? 1.06 : 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    className={[
                      '-mt-6 grid size-14 place-items-center rounded-full bg-sun text-on-sun shadow-[var(--shadow-sun)] ring-4 ring-surface',
                      isActive ? 'outline-2 outline-offset-2 outline-accent' : '',
                    ].join(' ')}
                  >
                    <Icon name={tab.icon} size={26} />
                  </motion.span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          )
        }
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              [
                'relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[14px] text-[11px] leading-none tracking-[-0.01em] transition-colors',
                isActive ? 'font-bold text-accent-ink' : 'font-medium text-muted',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                {/* La pastille de l'onglet actif glisse d'un onglet à l'autre. */}
                {isActive && (
                  <motion.span
                    layoutId="tab-pill"
                    transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                    className="absolute inset-0 rounded-[14px] bg-accent-tint"
                  />
                )}
                <motion.span
                  className="relative"
                  animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.08 : 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 26 }}
                >
                  <Icon name={tab.icon} />
                </motion.span>
                <span className="relative max-w-full truncate">{label}</span>
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}

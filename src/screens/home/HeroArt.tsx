// Décor du héros de l'Accueil : une armoire ouverte près d'une fenêtre, les pièces de l'utilisateur sur la penderie.
// Dessiné (pas de photo de banque d'images) ; la maquette montrait une photo, à remplacer par une photo de l'équipe
// en réglant HOME_PHOTO (voir HomeScreen.tsx).
import { motion } from 'motion/react'

type Piece = { id: string; color: string | null; category: string }

/** Silhouette suspendue : robe (évasée) ou haut / veste (droite), centrée sur x = 0, sous le cintre. */
function hangingPath(category: string): string {
  if (category === 'dress') return 'M-9 14 Q0 9 9 14 L17 92 L-17 92 Z'
  if (category === 'pants') return 'M-12 14 L12 14 L14 84 L3 84 L0 40 L-3 84 L-14 84 Z'
  return 'M-15 16 Q0 8 15 16 L19 30 L15 32 L15 78 L-15 78 L-15 32 L-19 30 Z'
}

export function HeroArt({ pieces }: { pieces: Piece[] }) {
  // Toujours une penderie bien remplie : les pièces de l'armoire, complétées par des teintes de la charte.
  const fallback = ['#F7D4DC', '#A8C9B5', '#FFC83D', '#5A1E56', '#E0BD80', '#1E4D56', '#D98BA6']
  const hung = Array.from({ length: 7 }, (_, i) => pieces[i] ?? { id: `deco-${i}`, color: fallback[i], category: i % 3 === 0 ? 'dress' : 'long' })

  return (
    <svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <linearGradient id="hero-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FBEBD9" />
          <stop offset="1" stopColor="#F3D2C4" />
        </linearGradient>
        <linearGradient id="hero-light" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".9" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="hero-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C9915E" />
          <stop offset="1" stopColor="#9C6A3F" />
        </linearGradient>
      </defs>

      {/* Mur, fenêtre lumineuse et rayon de soleil */}
      <rect width="360" height="300" fill="url(#hero-wall)" />
      <rect x="14" y="22" width="92" height="190" rx="6" fill="#FFF7E8" stroke="#E6CDB5" strokeWidth="5" />
      <path d="M60 22v190M14 110h92" stroke="#E6CDB5" strokeWidth="4" />
      <rect x="22" y="30" width="34" height="74" fill="#DDEBE6" />
      <rect x="64" y="30" width="34" height="74" fill="#E7F0EC" />
      <path d="M20 22 L150 300 L240 300 L110 22 Z" fill="url(#hero-light)" opacity=".35" />

      {/* Plante */}
      <g fill="#7BA588">
        <ellipse cx="128" cy="40" rx="9" ry="20" transform="rotate(-35 128 40)" />
        <ellipse cx="142" cy="34" rx="8" ry="18" transform="rotate(20 142 34)" />
        <ellipse cx="118" cy="56" rx="8" ry="16" transform="rotate(-70 118 56)" />
      </g>

      {/* Armoire ouverte, penderie */}
      <rect x="150" y="10" width="200" height="300" rx="10" fill="url(#hero-wood)" />
      <rect x="160" y="22" width="180" height="290" rx="6" fill="#5B3A2A" />
      <rect x="160" y="22" width="180" height="290" rx="6" fill="#000" opacity=".18" />
      <rect x="166" y="46" width="168" height="5" rx="2.5" fill="#D9B98F" />

      {/* Étagère du bas : piles de pulls pliés et une boîte */}
      <rect x="166" y="214" width="168" height="5" rx="2.5" fill="#D9B98F" />
      <g stroke="rgba(61,26,58,.25)" strokeWidth="1">
        <rect x="176" y="196" width="46" height="9" rx="3" fill="#A8C9B5" />
        <rect x="174" y="205" width="50" height="9" rx="3" fill="#F7D4DC" />
        <rect x="178" y="187" width="42" height="9" rx="3" fill="#FFC83D" />
        <rect x="236" y="196" width="46" height="9" rx="3" fill="#E9E6DD" />
        <rect x="234" y="205" width="50" height="9" rx="3" fill="#8F9DB8" />
        <rect x="292" y="184" width="34" height="30" rx="4" fill="#E0BD80" />
      </g>

      {hung.map((p, i) => {
        const x = 184 + i * 22.5
        return (
          <motion.g
            key={p.id}
            initial={{ rotate: -6 }}
            animate={{ rotate: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 6, delay: 0.05 * i }}
            style={{ originX: `${x}px`, originY: '48px' }}
          >
            <path d={`M${x} 48 l0 6`} stroke="#D9B98F" strokeWidth="2" />
            <path
              d={hangingPath(p.category)}
              transform={`translate(${x} 48) scale(1.35)`}
              fill={p.color ?? '#B59BB2'}
              stroke="rgba(61,26,58,.28)"
              strokeWidth="1.2"
            />
          </motion.g>
        )
      })}

      {/* Tapis et sol */}
      <rect y="262" width="360" height="38" fill="#E9CBB3" />
      <ellipse cx="96" cy="282" rx="80" ry="12" fill="#F7D4DC" opacity=".9" />
    </svg>
  )
}

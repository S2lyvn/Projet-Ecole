// Pièces qui dorment et pas encore à l'échange, et ce qu'elles valent en jetons (valeur potentielle, rien n'est gagné).
import { useMemo } from 'react'
import { listDormant } from '../domain/dormancy'
import { listedGarmentIds } from '../domain/swaps'
import { potentialTokens } from '../domain/tokens'
import type { Garment } from '../domain/types'
import { useActiveGarments, useWardrobe } from './WardrobeProvider'

export function useDormant(): { pieces: Garment[]; value: number } {
  const { data } = useWardrobe()
  const garments = useActiveGarments()
  return useMemo(() => {
    const listed = listedGarmentIds(data.swaps.listings)
    const pieces = listDormant(garments, data.today, data.settings.dormancyDays).filter((g) => !listed.has(g.id))
    return { pieces, value: potentialTokens(pieces) }
  }, [garments, data.today, data.settings.dormancyDays, data.swaps.listings])
}

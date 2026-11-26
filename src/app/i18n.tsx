// Langue de l'interface : français par défaut, anglais en option. Pas de bibliothèque : chaque texte est écrit
// dans les deux langues à l'endroit où il s'affiche, tr('Bonjour', 'Hello'), pour qu'aucune traduction ne manque.
// Les écrans antérieurs au 26 novembre 2026 sont encore en français seulement (voir docs/05-technique.md).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export const LANGS = ['fr', 'en'] as const
export type Lang = (typeof LANGS)[number]

const STORAGE_KEY = 'deepin.lang'

function readLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'en' ? 'en' : 'fr'
  } catch {
    return 'fr'
  }
}

interface LangValue {
  lang: Lang
  setLang(lang: Lang): void
  /** Le texte dans la langue choisie. */
  tr(fr: string, en: string): string
  /** Format des nombres et des dates de la langue. */
  locale: string
}

const fallback: LangValue = { lang: 'fr', setLang: () => {}, tr: (fr) => frenchSpaces(fr), locale: 'fr-FR' }
const LangContext = createContext<LangValue>(fallback)

export function LangProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(() => initial ?? readLang())

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* stockage bloqué : la langue reste celle de la session */
    }
  }, [])

  const value = useMemo<LangValue>(
    () => ({ lang, setLang, tr: (fr, en) => (lang === 'en' ? en : frenchSpaces(fr)), locale: lang === 'en' ? 'en-GB' : 'fr-FR' }),
    [lang, setLang],
  )
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang(): LangValue {
  return useContext(LangContext)
}

/** Typographie française : espace fine insécable avant : ; ! ? » et après «, pour qu'un « ? » ne tombe jamais seul à la ligne. */
export function frenchSpaces(text: string): string {
  return text.replace(/ ([:;!?»])/g, '\u202f$1').replace(/« /g, '«\u202f')
}

/** « 1 jeton » / « 2 jetons » / « 1 token » / « 2 tokens ». */
export function countLabel(n: number, lang: Lang, fr: [string, string], en: [string, string]): string {
  const [one, many] = lang === 'en' ? en : fr
  return `${n.toLocaleString(lang === 'en' ? 'en-GB' : 'fr-FR')} ${n === 1 || (lang === 'fr' && n === 0) ? one : many}`
}

/** « 1er décembre » / « 1 December ». */
export function formatDay(day: string, locale: string): string {
  const [y, m, d] = day.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const text = date.toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })
  return locale.startsWith('fr') && d === 1 ? text.replace(/^1 /, '1er ') : text
}

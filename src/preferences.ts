import { findTool, type ToolId } from './tools/registry.ts'
import type { Language } from './tools/transforms.ts'

export const storageKey = 'devtools.preferences.v1'
export const themes = ['system', 'dark', 'light'] as const
export type Theme = (typeof themes)[number]
export interface Preferences {
  language: Language
  theme: Theme
  favorites: ToolId[]
  recent: ToolId[]
}

const defaults: Preferences = {
  language: 'en',
  theme: 'system',
  favorites: [],
  recent: [],
}

function ids(value: unknown): ToolId[] {
  if (!Array.isArray(value)) return []
  return [
    ...new Set(
      value.flatMap((item) =>
        typeof item === 'string' ? (findTool(item)?.id ?? []) : [],
      ),
    ),
  ]
}

export function loadPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return {
      language: value.language === 'pt' ? 'pt' : 'en',
      theme:
        value.theme === 'dark' || value.theme === 'light'
          ? value.theme
          : 'system',
      favorites: ids(value.favorites),
      recent: ids(value.recent).slice(0, 6),
    }
  } catch {
    return defaults
  }
}

export function savePreferences({
  language,
  theme,
  favorites,
  recent,
}: Preferences) {
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ language, theme, favorites, recent }),
    )
  } catch {
    /* The app remains usable with storage disabled. */
  }
}

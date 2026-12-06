import {
  parseRecipe,
  serializeRecipe,
  type Stage,
} from './studio/operations.ts'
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

// Separate schema so the original preference record remains backward compatible.
export const studioKey = 'devtools.studio.v1'
export const defaultPreferences = () => ({ ...defaults })

export const layoutLimit = 6
export const layoutNameLimit = 40

export function layoutName(raw: string) {
  const name = raw.trim()
  return name && name.length <= layoutNameLimit && !/[\p{Cc}\p{Cf}]/u.test(name)
    ? name
    : undefined
}

interface WorkspaceLayout {
  name: string
  tools: ToolId[]
}

function layouts(value: unknown): WorkspaceLayout[] {
  if (!Array.isArray(value)) return []
  const result: WorkspaceLayout[] = []
  for (const item of value.slice(0, layoutLimit)) {
    const name = typeof item?.name === 'string' && layoutName(item.name)
    const tools = ids(item?.tools).slice(0, 12)
    if (name && tools.length && !result.some((layout) => layout.name === name))
      result.push({ name, tools })
  }
  return result
}

export interface StudioPreferences {
  recipes: { id: number; stages: Stage[] }[]
  layouts: WorkspaceLayout[]
}

export function loadStudioPreferences(): StudioPreferences {
  const defaults = { recipes: [], layouts: [] }
  try {
    const raw = localStorage.getItem(studioKey) ?? ''
    if (!raw || raw.length > 100_000) return defaults
    const value = JSON.parse(raw)
    const recipes: StudioPreferences['recipes'] = []
    if (Array.isArray(value.recipes)) {
      for (const recipe of value.recipes.slice(0, 12)) {
        if (
          !recipe ||
          !Number.isSafeInteger(recipe.id) ||
          recipe.id < 1 ||
          recipes.some((item) => item.id === recipe.id)
        )
          continue
        try {
          recipes.push({
            id: recipe.id,
            stages: parseRecipe(serializeRecipe(recipe.stages)),
          })
        } catch {
          /* Ignore invalid individual recipes. */
        }
      }
    }
    const legacy = ids(value.workspace).slice(0, 12)
    return {
      recipes,
      layouts: Array.isArray(value.layouts)
        ? layouts(value.layouts)
        : legacy.length
          ? [{ name: 'Workspace', tools: legacy }]
          : [],
    }
  } catch {
    return defaults
  }
}

export function saveStudioPreferences(value: StudioPreferences) {
  try {
    const recipes = value.recipes.slice(0, 12).map(({ id, stages }) => ({
      id,
      stages: parseRecipe(serializeRecipe(stages)),
    }))
    localStorage.setItem(
      studioKey,
      JSON.stringify({ recipes, layouts: layouts(value.layouts) }),
    )
    return true
  } catch {
    return false
  }
}

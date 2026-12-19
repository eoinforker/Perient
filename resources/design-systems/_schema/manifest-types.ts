// Copyright 2026 Open Design contributors.
// Licensed under the Apache License, Version 2.0 (see resources/licenses/open-design/LICENSE).
// Source: nexu-io/open-design (cf58d3857424853f2307c92566c48cdd314c2c12).
// Adapted from design-systems/_schema/manifest.schema.ts (split types into a dedicated module).

/**
 * Canonical contract types for an `od-design-system-project/v1` Design System Project.
 *
 * `DESIGN.md` remains the prose source that agents read. The project manifest is the
 * stable discovery layer around it so pickers and importers can locate canonical prose,
 * compiled tokens, optional component fixtures, and preview/assets directories.
 */

export const DESIGN_SYSTEM_PROJECT_SCHEMA_VERSION = 'od-design-system-project/v1' as const

export type DesignSystemProjectSource =
  | {
      readonly type: 'bundled'
      /** Human-readable origin, e.g. upstream repo/package, when known. */
      readonly origin?: string
    }
  | {
      readonly type: 'local'
      /** Absolute path selected by the user at import time. */
      readonly path: string
      readonly importedAt?: string
    }
  | {
      readonly type: 'github'
      readonly url: string
      readonly branch?: string
      readonly commit?: string
      readonly importedAt?: string
    }
  | {
      readonly type: 'shadcn'
      /** Original user-supplied reference (CLI shorthand or item URL). */
      readonly reference: string
      /** Resolved registry-item JSON URL that was fetched. */
      readonly registryUrl?: string
      /** Registry item name within the source registry. */
      readonly item?: string
      /** Registry homepage, when advertised by registry.json. */
      readonly homepage?: string
      readonly importedAt?: string
    }

export type DesignSystemProjectFiles = {
  /** Canonical design prose for agent prompts. */
  readonly design: 'DESIGN.md'
  /** Canonical compiled token stylesheet. */
  readonly tokens: 'tokens.css'
  /** Optional Design Tokens JSON derived from the TOKEN_SCHEMA contract. */
  readonly designTokens?: 'design-tokens.json'
  /** Optional Tailwind v4 @theme CSS derived from the TOKEN_SCHEMA contract. */
  readonly tailwind?: 'tailwind-v4.css'
  /** Optional standalone component fixture. */
  readonly components?: 'components.html'
}

export type DesignSystemProjectImportMode = 'normalized' | 'hybrid' | 'verbatim'

export type DesignSystemProjectCraft = {
  readonly applies: readonly string[]
  readonly suggested: readonly string[]
  readonly exemptions: readonly string[]
}

export type DesignSystemProjectFont = {
  readonly family: string
  readonly file: string
  readonly weight?: number | string
  readonly style?: string
}

export type DesignSystemProjectPreviewPage = {
  readonly path: string
  readonly role?: string
  readonly title?: string
}

export type DesignSystemProjectPreview = {
  readonly dir: string
  readonly pages: readonly DesignSystemProjectPreviewPage[]
}

export type DesignSystemProjectSourceFiles = {
  readonly scanned?: string
  readonly evidence?: string
  readonly tokens?: string
  readonly report?: string
  readonly snippets?: string
}

export type DesignSystemProjectManifest = {
  readonly schemaVersion: typeof DESIGN_SYSTEM_PROJECT_SCHEMA_VERSION
  /** Folder slug and stable picker id. Must match /^[a-z0-9-]+$/. */
  readonly id: string
  readonly name: string
  readonly category: string
  readonly description?: string
  readonly source: DesignSystemProjectSource
  readonly files: DesignSystemProjectFiles
  /** Optional static assets root. V1 fixes the directory name. */
  readonly assetsDir?: 'assets'
  /** Optional legacy preview root. V1 fixes the directory name. */
  readonly previewDir?: 'preview'
  /** Optional agent-facing router for richer imported packages. */
  readonly usage?: string
  /** Optional rebuildable cache derived from components.html + tokens.css. */
  readonly componentsManifest?: string
  /** Importer mode metadata. Defaults to hybrid for imported packages. */
  readonly importMode?: DesignSystemProjectImportMode
  /** Optional craft metadata consumed by prompt assembly and guard checks. */
  readonly craft?: DesignSystemProjectCraft
  /** Optional webfont files copied into the package. */
  readonly fonts?: readonly DesignSystemProjectFont[]
  /** Optional indexed preview pages for pull-channel and human review. */
  readonly preview?: DesignSystemProjectPreview
  /** Optional imported-source evidence indexes. */
  readonly sourceFiles?: DesignSystemProjectSourceFiles
}

export type DesignSystemManifestValidationResult =
  | { readonly ok: true; readonly manifest: DesignSystemProjectManifest }
  | { readonly ok: false; readonly errors: readonly string[] }

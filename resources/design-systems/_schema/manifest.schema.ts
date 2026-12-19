// Copyright 2026 Open Design contributors.
// Licensed under the Apache License, Version 2.0 (see resources/licenses/open-design/LICENSE).
// Source: nexu-io/open-design (cf58d3857424853f2307c92566c48cdd314c2c12).
// Adapted from design-systems/_schema/manifest.schema.ts (split types and assertions to fit repo line cap).

import {
  expectIsoDateTime,
  expectLiteral,
  expectNonEmptyString,
  expectSafeRelativePath,
  expectSlug,
  expectSlugArray,
  isRecord,
  rejectUnknownKeys
} from './manifest-assertions'
import {
  DESIGN_SYSTEM_PROJECT_SCHEMA_VERSION,
  type DesignSystemManifestValidationResult,
  type DesignSystemProjectManifest,
  type DesignSystemProjectSource
} from './manifest-types'

export * from './manifest-types'

const ALLOWED_TOP_LEVEL_KEYS = new Set([
  'schemaVersion',
  'id',
  'name',
  'category',
  'description',
  'source',
  'files',
  'assetsDir',
  'previewDir',
  'usage',
  'componentsManifest',
  'importMode',
  'craft',
  'fonts',
  'preview',
  'sourceFiles'
])

const ALLOWED_SOURCE_KEYS: Record<DesignSystemProjectSource['type'], ReadonlySet<string>> = {
  bundled: new Set(['type', 'origin']),
  local: new Set(['type', 'path', 'importedAt']),
  github: new Set(['type', 'url', 'branch', 'commit', 'importedAt']),
  shadcn: new Set(['type', 'reference', 'registryUrl', 'item', 'homepage', 'importedAt'])
}

const ALLOWED_FILES_KEYS = new Set(['design', 'tokens', 'designTokens', 'tailwind', 'components'])
const ALLOWED_CRAFT_KEYS = new Set(['applies', 'suggested', 'exemptions'])
const ALLOWED_FONT_KEYS = new Set(['family', 'file', 'weight', 'style'])
const ALLOWED_PREVIEW_KEYS = new Set(['dir', 'pages'])
const ALLOWED_PREVIEW_PAGE_KEYS = new Set(['path', 'role', 'title'])
const ALLOWED_SOURCE_FILES_KEYS = new Set(['scanned', 'evidence', 'tokens', 'report', 'snippets'])

export function parseDesignSystemProjectManifest(
  raw: string
): DesignSystemManifestValidationResult {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    return { ok: false, errors: [`manifest.json is not valid JSON: ${detail}`] }
  }
  return validateDesignSystemProjectManifest(value)
}

export function validateDesignSystemProjectManifest(
  value: unknown
): DesignSystemManifestValidationResult {
  const errors: string[] = []
  if (!isRecord(value)) {
    return { ok: false, errors: ['manifest must be a JSON object'] }
  }

  rejectUnknownKeys(errors, '$', value, ALLOWED_TOP_LEVEL_KEYS)
  expectLiteral(
    errors,
    '$.schemaVersion',
    value.schemaVersion,
    DESIGN_SYSTEM_PROJECT_SCHEMA_VERSION
  )
  expectSlug(errors, '$.id', value.id)
  expectNonEmptyString(errors, '$.name', value.name)
  expectNonEmptyString(errors, '$.category', value.category)
  if (value.description !== undefined) {
    expectNonEmptyString(errors, '$.description', value.description)
  }

  validateSource(errors, value.source)
  validateFiles(errors, value.files)

  if (value.assetsDir !== undefined) {
    expectLiteral(errors, '$.assetsDir', value.assetsDir, 'assets')
  }
  if (value.previewDir !== undefined) {
    expectLiteral(errors, '$.previewDir', value.previewDir, 'preview')
  }
  if (value.usage !== undefined) {
    expectSafeRelativePath(errors, '$.usage', value.usage)
  }
  if (value.componentsManifest !== undefined) {
    expectSafeRelativePath(errors, '$.componentsManifest', value.componentsManifest)
  }
  if (value.importMode !== undefined) {
    validateImportMode(errors, value.importMode)
  }
  if (value.craft !== undefined) {
    validateCraft(errors, value.craft)
  }
  if (value.fonts !== undefined) {
    validateFonts(errors, value.fonts)
  }
  if (value.preview !== undefined) {
    validatePreview(errors, value.preview)
  }
  if (value.sourceFiles !== undefined) {
    validateSourceFiles(errors, value.sourceFiles)
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }
  return { ok: true, manifest: value as DesignSystemProjectManifest }
}

function expectOptionalString(errors: string[], pathLabel: string, value: unknown): void {
  if (value !== undefined) {
    expectNonEmptyString(errors, pathLabel, value)
  }
}

function expectOptionalIso(errors: string[], pathLabel: string, value: unknown): void {
  if (value !== undefined) {
    expectIsoDateTime(errors, pathLabel, value)
  }
}

function validateSource(errors: string[], value: unknown): void {
  if (!isRecord(value)) {
    errors.push('$.source must be an object')
    return
  }

  const { type } = value
  if (type !== 'bundled' && type !== 'local' && type !== 'github' && type !== 'shadcn') {
    errors.push('$.source.type must be one of bundled, local, github, shadcn')
    return
  }

  rejectUnknownKeys(errors, '$.source', value, ALLOWED_SOURCE_KEYS[type])

  if (type === 'bundled') {
    expectOptionalString(errors, '$.source.origin', value.origin)
    return
  }
  if (type === 'local') {
    expectNonEmptyString(errors, '$.source.path', value.path)
    expectOptionalIso(errors, '$.source.importedAt', value.importedAt)
    return
  }
  if (type === 'github') {
    expectNonEmptyString(errors, '$.source.url', value.url)
    expectOptionalString(errors, '$.source.branch', value.branch)
    expectOptionalString(errors, '$.source.commit', value.commit)
    expectOptionalIso(errors, '$.source.importedAt', value.importedAt)
    return
  }

  expectNonEmptyString(errors, '$.source.reference', value.reference)
  expectOptionalString(errors, '$.source.registryUrl', value.registryUrl)
  expectOptionalString(errors, '$.source.item', value.item)
  expectOptionalString(errors, '$.source.homepage', value.homepage)
  expectOptionalIso(errors, '$.source.importedAt', value.importedAt)
}

function validateFiles(errors: string[], value: unknown): void {
  if (!isRecord(value)) {
    errors.push('$.files must be an object')
    return
  }

  rejectUnknownKeys(errors, '$.files', value, ALLOWED_FILES_KEYS)
  expectLiteral(errors, '$.files.design', value.design, 'DESIGN.md')
  expectLiteral(errors, '$.files.tokens', value.tokens, 'tokens.css')
  if (value.designTokens !== undefined) {
    expectLiteral(errors, '$.files.designTokens', value.designTokens, 'design-tokens.json')
  }
  if (value.tailwind !== undefined) {
    expectLiteral(errors, '$.files.tailwind', value.tailwind, 'tailwind-v4.css')
  }
  if (value.components !== undefined) {
    expectLiteral(errors, '$.files.components', value.components, 'components.html')
  }
}

function validateImportMode(errors: string[], value: unknown): void {
  if (value !== 'normalized' && value !== 'hybrid' && value !== 'verbatim') {
    errors.push('$.importMode must be one of normalized, hybrid, verbatim')
  }
}

function validateCraft(errors: string[], value: unknown): void {
  if (!isRecord(value)) {
    errors.push('$.craft must be an object')
    return
  }

  rejectUnknownKeys(errors, '$.craft', value, ALLOWED_CRAFT_KEYS)
  expectSlugArray(errors, '$.craft.applies', value.applies)
  expectSlugArray(errors, '$.craft.suggested', value.suggested)
  expectSlugArray(errors, '$.craft.exemptions', value.exemptions)
}

function validateFonts(errors: string[], value: unknown): void {
  if (!Array.isArray(value)) {
    errors.push('$.fonts must be an array')
    return
  }

  for (const [index, font] of value.entries()) {
    const pathLabel = `$.fonts[${index}]`
    if (!isRecord(font)) {
      errors.push(`${pathLabel} must be an object`)
      continue
    }
    rejectUnknownKeys(errors, pathLabel, font, ALLOWED_FONT_KEYS)
    expectNonEmptyString(errors, `${pathLabel}.family`, font.family)
    expectSafeRelativePath(errors, `${pathLabel}.file`, font.file)
    if (
      font.weight !== undefined &&
      typeof font.weight !== 'number' &&
      typeof font.weight !== 'string'
    ) {
      errors.push(`${pathLabel}.weight must be a number or string`)
    }
    expectOptionalString(errors, `${pathLabel}.style`, font.style)
  }
}

function validatePreview(errors: string[], value: unknown): void {
  if (!isRecord(value)) {
    errors.push('$.preview must be an object')
    return
  }

  rejectUnknownKeys(errors, '$.preview', value, ALLOWED_PREVIEW_KEYS)
  expectSafeRelativePath(errors, '$.preview.dir', value.dir)
  if (!Array.isArray(value.pages)) {
    errors.push('$.preview.pages must be an array')
    return
  }

  for (const [index, page] of value.pages.entries()) {
    const pathLabel = `$.preview.pages[${index}]`
    if (!isRecord(page)) {
      errors.push(`${pathLabel} must be an object`)
      continue
    }
    rejectUnknownKeys(errors, pathLabel, page, ALLOWED_PREVIEW_PAGE_KEYS)
    expectSafeRelativePath(errors, `${pathLabel}.path`, page.path)
    expectOptionalString(errors, `${pathLabel}.role`, page.role)
    expectOptionalString(errors, `${pathLabel}.title`, page.title)
  }
}

function validateSourceFiles(errors: string[], value: unknown): void {
  if (!isRecord(value)) {
    errors.push('$.sourceFiles must be an object')
    return
  }

  rejectUnknownKeys(errors, '$.sourceFiles', value, ALLOWED_SOURCE_FILES_KEYS)
  for (const key of ALLOWED_SOURCE_FILES_KEYS) {
    const sourcePath = value[key]
    if (sourcePath !== undefined) {
      expectSafeRelativePath(errors, `$.sourceFiles.${key}`, sourcePath)
    }
  }
}

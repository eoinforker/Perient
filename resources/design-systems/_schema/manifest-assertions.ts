// Copyright 2026 Open Design contributors.
// Licensed under the Apache License, Version 2.0 (see resources/licenses/open-design/LICENSE).
// Source: nexu-io/open-design (cf58d3857424853f2307c92566c48cdd314c2c12).
// Adapted from design-systems/_schema/manifest.schema.ts (split assertions into a dedicated module).

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function rejectUnknownKeys(
  errors: string[],
  pathLabel: string,
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      errors.push(`${pathLabel}.${key} is not part of the v1 design-system project schema`)
    }
  }
}

export function expectLiteral(
  errors: string[],
  pathLabel: string,
  value: unknown,
  expected: string
): void {
  if (value !== expected) {
    errors.push(`${pathLabel} must be ${JSON.stringify(expected)}`)
  }
}

export function expectNonEmptyString(errors: string[], pathLabel: string, value: unknown): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push(`${pathLabel} must be a non-empty string`)
  }
}

export function expectSlugArray(errors: string[], pathLabel: string, value: unknown): void {
  if (!Array.isArray(value)) {
    errors.push(`${pathLabel} must be an array of lowercase slugs`)
    return
  }

  for (const [index, entry] of value.entries()) {
    if (typeof entry !== 'string' || !SLUG_PATTERN.test(entry)) {
      errors.push(`${pathLabel}[${index}] must be a lowercase slug matching ${SLUG_PATTERN}`)
    }
  }
}

export function expectSafeRelativePath(errors: string[], pathLabel: string, value: unknown): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push(`${pathLabel} must be a non-empty relative path`)
    return
  }

  if (value.startsWith('/') || /^[A-Za-z]:[\\/]/.test(value) || value.includes('\\')) {
    errors.push(`${pathLabel} must be a safe relative path`)
    return
  }

  const segments = value.split('/')
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    errors.push(`${pathLabel} must be a safe relative path without empty, "." or ".." segments`)
  }
}

export function expectSlug(errors: string[], pathLabel: string, value: unknown): void {
  if (typeof value !== 'string' || !SLUG_PATTERN.test(value)) {
    errors.push(`${pathLabel} must be a lowercase slug matching ${SLUG_PATTERN}`)
  }
}

export function expectIsoDateTime(errors: string[], pathLabel: string, value: unknown): void {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    errors.push(`${pathLabel} must be an ISO-like datetime string`)
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

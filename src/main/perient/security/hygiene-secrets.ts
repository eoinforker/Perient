// Adapted from can1357/oh-my-pi (MIT, see resources/licenses/oh-my-pi/LICENSE)
// and Perient/Voveo design, hygiene, and open-weight runner modules.

import type { Stats } from 'node:fs'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import { readContainedFileText } from './contained-fs'
import {
  HYGIENE_MAX_FILE_BYTES,
  HYGIENE_MAX_SECRET_MATCHES,
  VOVEO_SECURITY_DIR,
  voveoSecurityDir,
  type BrandIpCheck
} from './contracts'
import {
  gitignoreCoversTarget,
  isTestPath,
  parseGitignorePatterns,
  SECRET_SCAN_RULES
} from './hygiene-constants'
import { summarizeSecretMatches } from './hygiene-discovery'
import { isPathWithin, toPosixRelative } from './scrub-and-guards'

export type SecretsAuditInput = {
  readonly resolvedCwd: string
  readonly canonicalCwd: string
  readonly files: readonly string[]
  readonly rootNamesLower: ReadonlyMap<string, string>
  readonly includeTests: boolean
}

export async function runSecretsHygieneChecks(input: SecretsAuditInput): Promise<BrandIpCheck[]> {
  const { resolvedCwd, canonicalCwd, files, rootNamesLower, includeTests } = input
  const checks: BrandIpCheck[] = []

  const gitignoreLoaded = await readContainedFileText(
    path.join(resolvedCwd, '.gitignore'),
    resolvedCwd,
    HYGIENE_MAX_FILE_BYTES,
    canonicalCwd
  )
  const gitignorePatterns = parseGitignorePatterns(gitignoreLoaded?.text ?? null)
  const dotenvIgnored = gitignoreCoversTarget(gitignorePatterns, ['.env'])
  const perientPairingIgnored = gitignoreCoversTarget(gitignorePatterns, [
    '.perient/',
    '.perient/pairing.json',
    '.perient-pairing'
  ])
  const perientSecurityIgnored = gitignoreCoversTarget(gitignorePatterns, [
    '.perient/',
    '.perient/security/'
  ])
  const voveoPairingIgnored = gitignoreCoversTarget(gitignorePatterns, [
    '.voveo/',
    '.voveo/pairing.json',
    '.voveo-pairing'
  ])
  const voveoSecurityIgnored = gitignoreCoversTarget(gitignorePatterns, [
    '.voveo/',
    '.voveo/security/'
  ])

  const secretMatches: { location: string; label: string }[] = []
  const seenSecretLocations = new Set<string>()
  let totalSecretHits = 0
  let scannedForSecrets = 0
  let skippedTestFiles = 0

  for (const absFile of files) {
    const rel = toPosixRelative(resolvedCwd, absFile)
    const base = path.basename(absFile).toLowerCase()
    if (!includeTests && isTestPath(rel)) {
      skippedTestFiles += 1
      continue
    }
    if (
      (base === '.env' || base === '.env.local') &&
      gitignoreCoversTarget(gitignorePatterns, [rel])
    ) {
      continue
    }
    let stat: Stats
    try {
      stat = await fs.lstat(absFile)
      if (stat.isSymbolicLink()) {
        const realFile = await fs.realpath(absFile)
        if (!isPathWithin(realFile, canonicalCwd)) {
          continue
        }
        stat = await fs.stat(realFile)
      }
    } catch {
      continue
    }
    if (!stat.isFile() || stat.size > HYGIENE_MAX_FILE_BYTES) {
      continue
    }

    let buf: Buffer
    try {
      buf = await fs.readFile(absFile)
    } catch {
      continue
    }
    if (buf.byteLength > HYGIENE_MAX_FILE_BYTES || buf.subarray(0, 4096).includes(0)) {
      continue
    }

    scannedForSecrets += 1
    const lines = buf.toString('utf8').split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!
      for (const rule of SECRET_SCAN_RULES) {
        if (!rule.re.test(line)) {
          continue
        }
        const location = `${rel}:${i + 1}`
        const key = `${location}\0${rule.label}`
        if (seenSecretLocations.has(key)) {
          continue
        }
        seenSecretLocations.add(key)
        totalSecretHits += 1
        if (secretMatches.length < HYGIENE_MAX_SECRET_MATCHES) {
          secretMatches.push({ location, label: rule.label })
        }
      }
    }
  }

  const skippedNote =
    skippedTestFiles > 0 ? ` (${skippedTestFiles} test/fixture files skipped)` : ''
  if (totalSecretHits > 0) {
    checks.push({
      id: 'secrets-literals',
      category: 'secrets',
      label: 'Hardcoded credentials',
      status: 'fail',
      detail: `Found ${totalSecretHits} likely credential pattern${totalSecretHits === 1 ? '' : 's'} across ${scannedForSecrets} scanned files: ${summarizeSecretMatches(secretMatches)}.`,
      locations: secretMatches.map((match) => `${match.location} (${match.label})`),
      remediation:
        'Remove literal credentials from tracked files, rotate any exposed values, and load via environment or a secret store.'
    })
  } else {
    checks.push({
      id: 'secrets-literals',
      category: 'secrets',
      label: 'Hardcoded credentials',
      status: 'pass',
      detail: `No likely credential patterns detected in ${scannedForSecrets} scanned files${skippedNote}.`
    })
  }

  const dotenvExists = rootNamesLower.has('.env')
  if (dotenvExists && !dotenvIgnored) {
    checks.push({
      id: 'secrets-dotenv',
      category: 'secrets',
      label: '.env ignore protection',
      status: 'fail',
      detail: '.env exists at workspace root and is not ignored by .gitignore.',
      locations: ['.env'],
      remediation:
        'Add `.env` and `.env.local` to `.gitignore` and commit only a sanitized `.env.example`.'
    })
  } else if (dotenvExists) {
    checks.push({
      id: 'secrets-dotenv',
      category: 'secrets',
      label: '.env ignore protection',
      status: 'pass',
      detail: '.env exists at workspace root and is ignored by .gitignore.'
    })
  } else {
    checks.push({
      id: 'secrets-dotenv',
      category: 'secrets',
      label: '.env ignore protection',
      status: 'pass',
      detail: dotenvIgnored
        ? 'No .env file found; .gitignore already ignores .env.'
        : 'No .env file found at workspace root.'
    })
  }

  const pairingSpecs: readonly [string, string, readonly string[]][] = [
    [
      '.perient/pairing.json',
      path.join(resolvedCwd, '.perient', 'pairing.json'),
      ['.perient/', '.perient/pairing.json']
    ],
    ['.perient-pairing', path.join(resolvedCwd, '.perient-pairing'), ['.perient-pairing']],
    [
      '.voveo/pairing.json',
      path.join(resolvedCwd, '.voveo', 'pairing.json'),
      ['.voveo/', '.voveo/pairing.json']
    ],
    ['.voveo-pairing', path.join(resolvedCwd, '.voveo-pairing'), ['.voveo-pairing']]
  ]

  const pairingReasons: string[] = []
  const pairingLocations: string[] = []
  for (const [rel, abs, targets] of pairingSpecs) {
    const stat = await fs.lstat(abs).catch(() => null)
    if (!stat || stat.isSymbolicLink() || !stat.isFile()) {
      continue
    }
    const ignored = gitignoreCoversTarget(gitignorePatterns, targets)
    const broadPerms = process.platform !== 'win32' && (stat.mode & 0o077) !== 0
    if (!ignored) {
      pairingReasons.push(`${rel} is not ignored by .gitignore`)
    }
    if (broadPerms) {
      pairingReasons.push(`${rel} is readable by group/other (expected 0600)`)
    }
    if (!ignored || broadPerms) {
      pairingLocations.push(rel)
    }
  }

  const unignoredSecDirs: string[] = []
  for (const [rel, abs, ignored] of [
    ['.perient/security', path.join(resolvedCwd, '.perient', 'security'), perientSecurityIgnored],
    [VOVEO_SECURITY_DIR, voveoSecurityDir(resolvedCwd), voveoSecurityIgnored]
  ] as const) {
    const stat = await fs.lstat(abs).catch(() => null)
    if (stat && !stat.isSymbolicLink() && stat.isDirectory() && !ignored) {
      unignoredSecDirs.push(rel)
    }
  }

  const stateLabel = '.perient/.voveo local security state'
  const localStateIgnored =
    (perientPairingIgnored && perientSecurityIgnored) ||
    (voveoPairingIgnored && voveoSecurityIgnored)
  if (pairingReasons.length > 0) {
    checks.push({
      id: 'secrets-voveo-state',
      category: 'secrets',
      label: stateLabel,
      status: 'fail',
      detail: `${pairingReasons.join('; ')}.`,
      locations: pairingLocations,
      remediation:
        'Add `.perient/` (and legacy `.voveo/` if present) to `.gitignore` and restrict pairing file permissions to `0600`.'
    })
  } else if (unignoredSecDirs.length > 0) {
    checks.push({
      id: 'secrets-voveo-state',
      category: 'secrets',
      label: stateLabel,
      status: 'warn',
      detail: `${unignoredSecDirs.map((d) => `${d}/`).join(', ')} exists and is not ignored by .gitignore.`,
      locations: unignoredSecDirs,
      remediation:
        'Add `.perient/security/` (or `.perient/`) to `.gitignore` unless you intend to commit normalized SARIF reports.'
    })
  } else if (localStateIgnored) {
    checks.push({
      id: 'secrets-voveo-state',
      category: 'secrets',
      label: stateLabel,
      status: 'pass',
      detail:
        'Local pairing and security state paths (.perient/ or legacy .voveo/) are covered by .gitignore.'
    })
  } else {
    checks.push({
      id: 'secrets-voveo-state',
      category: 'secrets',
      label: stateLabel,
      status: 'warn',
      detail:
        '.gitignore does not yet ignore .perient/ (or legacy .voveo/) pairing/security state (none exists on disk yet).',
      remediation:
        'Add `.perient/` (or `.perient-pairing`, `.perient/pairing.json`, and `.perient/security/`) to `.gitignore`.'
    })
  }

  return checks
}

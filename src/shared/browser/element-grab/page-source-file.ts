export type PageSourcePlace = {
  path: string
  absolute: boolean
  line: number | null
  column: number | null
}

/** Reads `src/App.tsx:11:7`; a drive letter's colon is not a line number. */
export function parsePageSource(source: string): PageSourcePlace | null {
  const found = /^(.+?)(?::(\d+))?(?::(\d+))?$/.exec(source.trim())
  const path = found?.[1]!.replace(/\\/g, '/').replace(/^\.\//, '')
  if (!path) {
    return null
  }
  return {
    path,
    absolute: /^(?:\/|[A-Za-z]:\/)/.test(path),
    line: found[2] ? Number(found[2]) : null,
    column: found[3] ? Number(found[3]) : null
  }
}

/** Dev servers name files from their own root, which may be a folder inside the workspace. */
export function matchPageSourceFile(files: readonly string[], path: string): string | null {
  if (path.split('/').includes('..')) {
    return null
  }
  const matches = files.filter((file) => {
    const plain = file.replace(/\\/g, '/')
    return plain === path || plain.endsWith(`/${path}`)
  })
  return matches.toSorted((a, b) => a.length - b.length)[0] ?? null
}

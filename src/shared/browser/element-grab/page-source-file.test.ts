import { expect, it } from 'vitest'
import { matchPageSourceFile, parsePageSource } from './page-source-file'

it('reads a page source without mistaking a drive letter for a line', () => {
  expect(parsePageSource('src/App.tsx:11:7')).toEqual({
    path: 'src/App.tsx',
    absolute: false,
    line: 11,
    column: 7
  })
  expect(parsePageSource('C:\\work\\App.tsx:3')).toEqual({
    path: 'C:/work/App.tsx',
    absolute: true,
    line: 3,
    column: null
  })
  expect(parsePageSource('C:\\work\\App.tsx')?.path).toBe('C:/work/App.tsx')
})

it('finds the file under a nested dev server root and never climbs out of the workspace', () => {
  const files = ['apps/admin/old/src/App.tsx', 'apps/web/src/App.tsx', 'src/MyApp.tsx']
  expect(matchPageSourceFile(files, 'src/App.tsx')).toBe('apps/web/src/App.tsx')
  expect(matchPageSourceFile(files, 'App.tsx')).toBe('apps/web/src/App.tsx')
  expect(matchPageSourceFile(['../src/App.tsx'], '../src/App.tsx')).toBeNull()
  expect(matchPageSourceFile(files, 'src/Gone.tsx')).toBeNull()
})

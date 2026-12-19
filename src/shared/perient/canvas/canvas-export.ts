import type {
  CanvasArtboard,
  CanvasBoardState,
  CanvasExportDescriptor,
  CanvasExportFormat,
  CanvasExportScale,
  ViteProjectFile,
  ViteProjectScaffold
} from './canvas-types'

function slugifyName(raw: string, fallback: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return slug || fallback
}

function safeInlineStyleBlock(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style')
}

function escapeTitle(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Wrap a single artboard into a self-contained HTML5 document for sandboxed preview or export. */
export function buildStandaloneArtboardHtml(artboard: CanvasArtboard): string {
  const safeCss = safeInlineStyleBlock(artboard.css)
  const safeTitle = escapeTitle(artboard.title)
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>${safeTitle}</title>`,
    `  <style>\n${safeCss}\n  </style>`,
    '</head>',
    '<body>',
    artboard.html,
    '</body>',
    '</html>'
  ].join('\n')
}

/** Build a 1x/2x/3x PNG or PDF export descriptor for an artboard. */
export function buildCanvasExportDescriptor(
  artboard: CanvasArtboard,
  format: CanvasExportFormat,
  scale: CanvasExportScale
): CanvasExportDescriptor {
  const slug = slugifyName(artboard.title, artboard.id)
  const suffix = format === 'png' ? `@${scale}x.png` : `@${scale}x.pdf`
  return {
    fileName: `${slug}${suffix}`,
    format,
    scale,
    widthPx: Math.round(artboard.width * scale),
    heightPx: Math.round(artboard.height * scale),
    artboardId: artboard.id,
    title: artboard.title,
    standaloneHtml: buildStandaloneArtboardHtml(artboard)
  }
}

/** Build export descriptors for all artboards on a Blank Canvas board. */
export function buildAllExportDescriptors(
  board: CanvasBoardState,
  format: CanvasExportFormat,
  scale: CanvasExportScale
): CanvasExportDescriptor[] {
  return board.artboards.map((artboard) => buildCanvasExportDescriptor(artboard, format, scale))
}

/** Generate a runnable standalone Vite + React + Tailwind v4 project scaffold from Blank Canvas. */
export function promoteCanvasToViteProject(
  board: CanvasBoardState,
  options: { projectName?: string; entryArtboardId?: string } = {}
): ViteProjectScaffold {
  const projectName = options.projectName?.trim() || board.title || 'Ceruden Canvas App'
  const slug = slugifyName(projectName, 'ceruden-canvas-app')
  const entry =
    board.artboards.find((ab) => ab.id === options.entryArtboardId) ??
    board.artboards.find((ab) => ab.id === board.selectedArtboardId) ??
    board.artboards[0]

  const entryArtboardId = entry?.id ?? 'default'
  const artboardData = board.artboards.map((ab, idx) => ({
    id: ab.id,
    slug: slugifyName(ab.title, `artboard-${idx + 1}`),
    title: ab.title,
    width: ab.width,
    height: ab.height,
    html: ab.html,
    css: ab.css
  }))

  const files: ViteProjectFile[] = [
    {
      path: 'package.json',
      content: JSON.stringify(
        {
          name: slug,
          private: true,
          version: '0.1.0',
          type: 'module',
          scripts: {
            dev: 'vite',
            build: 'tsc && vite build',
            preview: 'vite preview'
          },
          dependencies: {
            react: '^19.0.0',
            'react-dom': '^19.0.0'
          },
          devDependencies: {
            '@vitejs/plugin-react': '^4.3.4',
            tailwindcss: '^4.0.0',
            '@tailwindcss/vite': '^4.0.0',
            typescript: '^5.7.0',
            vite: '^6.0.0'
          }
        },
        null,
        2
      )
    },
    {
      path: 'vite.config.ts',
      content: [
        "import { defineConfig } from 'vite'",
        "import react from '@vitejs/plugin-react'",
        "import tailwindcss from '@tailwindcss/vite'",
        '',
        'export default defineConfig({',
        '  plugins: [react(), tailwindcss()]',
        '})',
        ''
      ].join('\n')
    },
    {
      path: 'tsconfig.json',
      content: JSON.stringify(
        {
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'Bundler',
            jsx: 'react-jsx',
            strict: true,
            noEmit: true
          },
          include: ['src']
        },
        null,
        2
      )
    },
    {
      path: 'index.html',
      content: [
        '<!doctype html>',
        '<html lang="en">',
        '  <head>',
        '    <meta charset="UTF-8" />',
        '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
        `    <title>${escapeTitle(projectName)}</title>`,
        '  </head>',
        '  <body>',
        '    <div id="root"></div>',
        '    <script type="module" src="/src/main.tsx"></script>',
        '  </body>',
        '</html>',
        ''
      ].join('\n')
    },
    {
      path: 'src/index.css',
      content: ['@import "tailwindcss";', '', entry?.css ?? 'body { margin: 0; }', ''].join('\n')
    },
    {
      path: 'src/main.tsx',
      content: [
        "import { StrictMode } from 'react'",
        "import { createRoot } from 'react-dom/client'",
        "import { App } from './App'",
        "import './index.css'",
        '',
        "createRoot(document.getElementById('root')!).render(",
        '  <StrictMode>',
        '    <App />',
        '  </StrictMode>',
        ')',
        ''
      ].join('\n')
    },
    {
      path: 'src/artboards.ts',
      content: [
        'export type PromotedArtboard = {',
        '  id: string',
        '  slug: string',
        '  title: string',
        '  width: number',
        '  height: number',
        '  html: string',
        '  css: string',
        '}',
        '',
        `export const ARTBOARDS: PromotedArtboard[] = ${JSON.stringify(artboardData, null, 2)}`,
        ''
      ].join('\n')
    },
    {
      path: 'src/App.tsx',
      content: [
        "import { useState } from 'react'",
        "import { ARTBOARDS } from './artboards'",
        '',
        'export function App() {',
        `  const [activeId, setActiveId] = useState(${JSON.stringify(entryArtboardId)})`,
        '  const active = ARTBOARDS.find((item) => item.id === activeId) ?? ARTBOARDS[0]',
        '  if (!active) {',
        '    return <main className="p-8">Empty Ceruden Canvas export.</main>',
        '  }',
        '  return (',
        '    <main className="min-h-screen p-6">',
        '      {ARTBOARDS.length > 1 && (',
        '        <nav className="mb-4 flex flex-wrap gap-2">',
        '          {ARTBOARDS.map((item) => (',
        '            <button',
        '              key={item.id}',
        '              type="button"',
        '              onClick={() => setActiveId(item.id)}',
        '              className="rounded border px-3 py-1 text-xs font-medium"',
        '            >',
        '              {item.title}',
        '            </button>',
        '          ))}',
        '        </nav>',
        '      )}',
        '      <iframe',
        '        title={active.title}',
        '        sandbox=""',
        '        srcDoc={`<style>${active.css}</style>${active.html}`}',
        '        style={{ width: active.width, height: active.height }}',
        '        className="max-w-full rounded-lg border"',
        '      />',
        '    </main>',
        '  )',
        '}',
        ''
      ].join('\n')
    }
  ]

  return { projectName, slug, entryArtboardId, files }
}

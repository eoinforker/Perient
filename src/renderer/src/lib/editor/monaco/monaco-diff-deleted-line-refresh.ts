import type * as Monaco from 'monaco-editor'

// Background tokenization reports many chunks; redraw every deleted line only once it goes quiet.
const TOKENS_SETTLED_MS = 100

type TokenAwareEditor = Monaco.editor.ICodeEditor & {
  // Missing from Monaco's public types.
  onDidChangeModelTokens?: Monaco.IEvent<unknown>
}

// Monaco redraws inline deleted lines only after a model's first full tokenization, so a later
// theme or tokenizer change leaves their color classes pointing into the wrong color map.
export function installMonacoDiffDeletedLineRefresh(monaco: typeof Monaco): void {
  monaco.editor.onDidCreateDiffEditor((diffEditor) => {
    const original: TokenAwareEditor = diffEditor.getOriginalEditor()
    const modified = diffEditor.getModifiedEditor()
    let firstRedraw: number | undefined
    let settledRedraw: number | undefined

    const redrawDeletedLines = (): void => {
      if (!modified.getContainerDomNode().querySelector('.view-lines.line-delete')) {
        return
      }
      // Any outside zone change makes Monaco rebuild its own zones, keeping scroll and other zones.
      modified.changeViewZones((zones) => {
        zones.removeZone(
          zones.addZone({
            afterLineNumber: 0,
            heightInPx: 0,
            domNode: document.createElement('div')
          })
        )
      })
    }

    const tokensSubscription = original.onDidChangeModelTokens?.(() => {
      if (settledRedraw === undefined) {
        // Visible lines are retokenized synchronously, so they need not wait for the rest.
        firstRedraw = window.setTimeout(redrawDeletedLines)
      }
      window.clearTimeout(settledRedraw)
      settledRedraw = window.setTimeout(() => {
        settledRedraw = undefined
        redrawDeletedLines()
      }, TOKENS_SETTLED_MS)
    })
    diffEditor.onDidDispose(() => {
      tokensSubscription?.dispose()
      window.clearTimeout(firstRedraw)
      window.clearTimeout(settledRedraw)
    })
  })
}

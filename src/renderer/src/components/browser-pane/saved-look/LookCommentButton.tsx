import { useState } from 'react'
import { MessageSquarePlus, MessageSquareText, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useBoardComments } from './look-comments'

/** Shown while its part is hovered or focused, and always once the part has a comment. */
const QUIET =
  'opacity-0 group-hover/part:opacity-100 group-focus-within/part:opacity-100 data-[state=open]:opacity-100 pointer-coarse:opacity-100'

export function LookCommentButton({
  part,
  label,
  className
}: {
  part: string | null
  label: string
  className?: string
}): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const { comments, add, remove } = useBoardComments()
  const own = comments.filter((comment) => comment.part === part)
  const text = draft.trim()
  const save = (): void => {
    if (text) {
      add({ part, label, text })
      setDraft('')
      setOpen(false)
    }
  }
  const Icon = own.length > 0 ? MessageSquareText : MessageSquarePlus
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {part === null ? (
          <Button size="xs" variant="ghost">
            <Icon />
            {t('browser.savedLook.comment', 'Comment')}
          </Button>
        ) : (
          <Button
            size={own.length > 0 ? 'xs-tight' : 'icon-xs'}
            variant="ghost"
            aria-label={t('browser.savedLook.commentOn', 'Comment on {{part}}', { part: label })}
            className={cn(own.length === 0 && QUIET, className)}
          >
            <Icon />
            {own.length > 0 ? own.length : null}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-3">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium">{label}</p>
          {own.map(({ id, text: note }) => (
            <div key={id} className="flex items-start gap-1 rounded-md bg-muted py-1 pr-1 pl-2">
              <p className="min-w-0 flex-1 py-0.5 text-xs break-words">{note}</p>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label={t('browser.savedLook.removeComment', 'Remove comment')}
                onClick={() => remove([id])}
              >
                <X />
              </Button>
            </div>
          ))}
          <Textarea
            autoFocus
            value={draft}
            aria-label={t('browser.savedLook.commentOn', 'Comment on {{part}}', { part: label })}
            placeholder={t('browser.savedLook.commentHint', 'What should change?')}
            className="text-xs md:text-xs"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                save()
              }
            }}
          />
          <Button size="xs" className="self-end" disabled={!text} onClick={save}>
            {t('browser.savedLook.addComment', 'Add comment')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

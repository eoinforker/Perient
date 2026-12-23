import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'

export function TaskPageNoProjects(): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-base font-medium text-foreground">
        {t('taskPage.empty.noProjectsTitle', 'No projects to show tasks from')}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {t(
          'taskPage.empty.noProjectsBody',
          'Tasks come from projects hosted on GitHub or GitLab. Add one, or pick one above.'
        )}
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={() => useAppStore.getState().openModal('add-repo')}
      >
        {t('taskPage.empty.addProject', 'Add project')}
      </Button>
    </div>
  )
}
